# MA-DEC-HLD.COST — Runbook: header-gated completion (cost-cut option 2) release

```text
WRITTEN BY:  MA-DEC-HLD.COST.BUILD (Engineering Lead), 2026-12-03 — build only; nothing here has been run
FOR:         the holdings release packet (Release lane), after MA-DEC-HLD.COST.REVIEW
SPEC:        MA-DEC-HLD.COST.CR.REVIEW_Report.md §5, §6, §8 (items 10, 18, 19), §9 M4, M6 · CR §8, §10 (option 2 only)
FILES:       App/ETF Refresh/migrations/ma-dec-hld-cost-{0-live-schema,1-precheck,2-delete,3-postcheck,rollback}.sql
```

## 1. The contract

A `(series_id, report_month)` is **served only when its `fund_snapshot_monthly` header exists and it has `snapshot_status = 'complete'` rows.**

- **Writer (meridian-holdings).** On a (re-)fetch it deletes the header first, then the month's rows. It inserts rows as `'complete'`. When the last row is in, it runs the budget pre-check, then the legacy sweep (only if the month has NULL rows), then writes the header **last**, then deletes the resume key.
- **Readers (meridian-proxy, meridian-entities-api R-EXP1).** They resolve months on the header **and** `EXISTS` a complete row. This is correct under both the old writer and the new writer.
- **No index is dropped (option 2).** c goes from 11 to ≈ 9 writes per holding.

## 2. Rollback targets (recorded 2026-12-03 21:28Z, `wrangler deployments list`)

| Worker | Live version now (rollback target) | Config |
|---|---|---|
| meridian-holdings | `b12dc029-1da4-44be-925d-e459b8fc049b` (pre-cursor-fix; the cursor fix `4ef2203` ships with this release) | `App/ETF Refresh/wrangler-holdings.toml` |
| meridian-proxy | `9253b611-341b-4c70-8e24-d2b3bc642553` | `App/ETF Refresh/wrangler.toml` |
| meridian-entities-api | `e35d7c55-013f-4bf5-8bb2-a7d75fe60eca` | `App/Corporate Atlas/wrangler-entities-api.toml` |

**Re-read all three with `wrangler deployments list --name <worker>` at the start of the release.** If any of them differs, record the new value and use it as the rollback target.

## 3. Deploy order (one weekday, one session)

Run on one weekday that is not Sunday. Stay outside 04:00–05:00Z (holdings, entities-seed) and 06:00Z (entities-enrich / expbf), and outside the freeze windows.

The holdings cron fires only on Sunday at 04:00Z, so holdings is effectively paused from step 2 to step 4: do not call `/run`. If the session cannot finish before Sunday, set `hold_all_jobs` = `'true'` before stopping. Clear it only after step 4. Note that this holds every job that checks the switch.

The review allows the migration before the readers (§6 "Order"), and this runbook uses that order:

| # | Step | Check before moving on |
|---|---|---|
| 0 | Confirm the release commit's suites are green. Confirm MA-DEC-HLD.COST.REVIEW passed. Re-read the rollback targets (§2). | — |
| 1 | **Migration pre-check** — `ma-dec-hld-cost-1-precheck.sql` statements 1a, 1b, 1c, one `--command` each. **Keep the 1b JSON**: it is the header backup for rollback R3. | 1a = exactly AVEM 2026-05 · BND 2026-06 · BNDX 2026-07 · IGLB 2026-08 · MBB 2026-08 · ONEQ 2026-08, and 1c = exactly their 6 `offset_*` keys. **Anything else: STOP** (review M6). |
| 2 | **Migration delete** — `ma-dec-hld-cost-2-delete.sql`. It is fail-closed: it deletes nothing unless the set still has exactly 6 members. | `meta.changes` = 6; `meta.rows_written` ≈ 18 |
| 3 | **Migration post-check** — `ma-dec-hld-cost-3-postcheck.sql` (3a; 3b with the six pairs from 1a; 3c) | 3a n = 0; 3b n = 0; 3c = the same 6 keys and values as 1c |
| 4a | **Readers: meridian-proxy** — `wrangler deploy -c wrangler.toml` | `/api/etf-holdings-stored?symbol=SPY`: `report_month` = SPY's newest header month. `/api/etf-changes?symbol=QQQ`: `current_month` / `previous_month` are header months. `/api/etf-holdings-stored?symbol=MBB&month=2026-08` → 404. |
| 4b | **Readers: meridian-entities-api** — `wrangler deploy -c wrangler-entities-api.toml`. `EXP_CACHE_GEN` is `g4`, so the edge cache starts cold. | `/api/exposure/etf/SPY` → 200; `newest_stored_month` is the same as or later than before the deploy (note the before value first) |
| 5 | **Writer: meridian-holdings** — `wrangler deploy -c wrangler-holdings.toml` (cursor fix + COST). Clear `hold_all_jobs` if step 0 set it. | `deployments list` shows the new version at 100% |

**Why the migration goes first.**

- Old readers are unaffected by it (review §6). The old etf-snapshot and A4 then show the previous complete month, which is correct.
- After the migration, no header month with NULL rows exists, and the new writer never creates one. The R-EXP1 `previous_month` probe then never meets the one plan D1 resolves non-covering (§7 finding 1).

**Why readers before the writer.** The dual-condition readers are correct under both writers (M2). The new writer under old readers is **not** correct: old readers would serve held months, whose rows are already `'complete'`.

## 4. Rollback (review M4) — the order is fixed

| Situation | What to do |
|---|---|
| **Full rollback** (wrong months served, R-EXP1 `newest_stored_month` regresses, holdings run errors, §5 checks fail) | **1.** `wrangler rollback b12dc029-1da4-44be-925d-e459b8fc049b -c "App/ETF Refresh/wrangler-holdings.toml"` **first**. **2.** Before any old-code run, run `ma-dec-hld-cost-rollback.sql` R0, then R1 for every key it lists (complete → NULL for header-less key months), then R2 (expect 0 for each key). **3.** Roll back meridian-proxy (`9253b611…`), then meridian-entities-api (`e35d7c55…`). **4.** Optional R3: restore the migration's deleted headers from the 1b backup. Without R3, the old writer re-fetches those months from row 0 on the next pass. |
| **Writer only** | Allowed, and safe with the dual-condition readers. Months the new writer had started and the old writer then resumes finish **without a header**, because the old writer writes headers only at offset 0. They stay invisible to the new readers and are **re-fetched on the next pass**, at re-fetch DELETE cost (≈ 9 writes per stored row). R1 is still required before any old-code run if the old readers come back later. |
| **Readers only** | **FORBIDDEN while the new writer is live.** Old P1/P15/R-EXP1 filter only `'complete'`, so they would serve held partial months. Roll back the writer first. |
| Index part | Nothing to roll back. Option 2 drops no index. |

**Verification after a full rollback:**

- For every `offset_*` key, R2 returns 0.
- P1 and R-EXP1 return the same months as before the deploy for 5 sampled funds.
- The next holdings run marks complete as before.

## 5. Release checks — Sunday 13 Dec 04:00Z run and Monday 14 Dec (review item 18)

| Check | How | Pass |
|---|---|---|
| No header for held funds | The Sunday heartbeat's `held` ticker → `SELECT 1 FROM fund_snapshot_monthly WHERE series_id = ? AND report_month = ?` (PK probe) for its `offset_*` key month | no row |
| R-EXP1 `newest_stored_month` | `/api/exposure/etf/<sampled fund>` before Sunday and on Monday | same or later; never earlier |
| P1 / P3 / P6 months = header months | For 5 sampled funds, compare `/api/etf-holdings-stored`, `/api/etf-changes` and `/api/etf-overlap` months with the newest header month that has complete rows | equal |
| Writes | heartbeat `writes_today` (and `writes_today_after`) | < 80,000 including the legacy sweep and the first-chunk deletes now counted (N4) |
| c (writes per holding) | heartbeat `per_etf` `w` / that fund's rows inserted this run, for fresh full months | ≈ 9.0 (build measurement: 9.003 at 1,000 rows, 9.001 at 3,000 rows; old writer 11.0) |
| Legacy months | Any of the 6 key months resumed this run | that month is all `'complete'` and has a header |

## 6. Calendar note (review item 19, N6 — no change in this release)

expbf builds its candidates at 06:00Z and its batch reads `h` later in the same run. It does not re-check the header between the two.

- **While holdings runs only on Sunday at 04:00Z,** expbf skips Sunday and Monday, so the two jobs never overlap.
- **When the Sun/Wed/Fri holdings schedule lands,** that packet must do one of two things:
  - add Friday (UTC day 5) to `SKIP_UTC_DAYS` in `exp-backfill.js`, or
  - explicitly accept the 04:00 / 06:00 separation.

  Otherwise a month re-fetched between candidate and batch could be read partial.

## 7. Notes for the reviewer and the release lane

1. **Live plan finding (build EXPLAIN #10).** On D1, R-EXP1's `previous_month` EXISTS probe plans as `SEARCH f EXISTS USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)`. That is non-covering. Every other probe uses the covering `idx_holdings_status_series_month`, and local SQLite chose the covering index for all of them.
   - **Cost:** a served older month costs 2 reads, the same as before. A header month whose rows are all NULL (old-writer state) costs up to its row count, only on a cold cache miss for that fund, and only if the probe reaches that month.
   - **When this cannot happen:** after the migration (step 1–3 before the readers) and with the new writer, such months do not exist.
   - **When it can come back:** only after a writer-only rollback, while the old writer has a month in progress.
   - **Why it was not pinned with `INDEXED BY`:** `exp-route.test.mjs`'s counting-view tests run R-EXP1 over a view, and `INDEXED BY` cannot be used on a view. Pinning it is a reviewer decision.
2. **Subrequests per fund-month** (recording-D1 harness, every D1 call counted):
   - Header DELETE: +1.
   - First-chunk delete accounting: +2 (one `incrementWriteCount`). This is the N4 count.
   - Legacy NULL count: +1, replacing the old mark-complete UPDATE.
   - Header-write accounting: +2.
   - M3 header probe: +1 per resume.

   | Harness case | Before | After |
   |---|---|---|
   | Two fresh funds in one run | 43 | 49 |
   | 4,000-row partial run | 122 | 124 |
   | Fixed overhead | 9 | 9 (unchanged) |

3. **UIT loader.** `uit-nport-load.mjs` is bound to the pre-CR writer. It fails closed on the new writer, and a test proves it. Its deterministic rebuild now replays the byte-pinned fixture `App/ETF Refresh/tests/fixtures/uit-writer-f099080/holdings-pipeline.js` (= `CURSOR_PIPELINE_SHA`).
