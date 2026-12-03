# MA-DEC-HLD.COST.CR.REVIEW — Report (independent review of the cost-cut CR, option 2: header-gated completion)

```text
PACKET:     MA-DEC-HLD.COST.CR.REVIEW · Control v1 (f5b09101…4ddcc0) · Task v1 (5d769ea6…2c08f) — both verified against _Status.json
RUN:        r-20261203T204900Z-5046 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified) · session 5ad7f4c8… (≠ CR author 9cbafa9c…)
ROLE:       Architect (REVIEW-A), with ETF PL and Entities PL sign-off sections
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD f099080 = origin/December-2026 (fetched 20:49Z) · Thu 3 Dec 20:49Z (no freeze window)
INPUTS:     MA-DEC-HLD.COST_Change_Request.md · MA-DEC-HLD.COST.CR_Report.md (sha256 e20381a8…c9e6b, verified) · DML-1203-8
            holdings-pipeline.js @ f099080 (cursor fix 4ef2203) · ETF Refresh/src/index.js · entities-api.js R-EXP1 · exp-backfill.js
            entities-seed.js · uit/uit-nport-load.mjs · uit/tests/uit-build.test.mjs · tests/exp-route.test.mjs · DATA2 report §4/§7.3
D1:         1 call, 10 × EXPLAIN QUERY PLAN, 0 rows read, 0 written (20:52Z). Budget 1,000.
VERDICT:    PASS_WITH_NOTES — option 2 is sound and the build packet may be written, carrying must-fix items M1–M6 below.
```

## 1. Result in five lines

- **The invariant holds for the new writer if the build makes two ordering/guard changes** (M1: legacy sweep *before* the header; M3: a resume that finds a header clears its key instead of re-inserting). Without them there are two narrow windows that serve a partial or duplicated month.
- **Readers should resolve months on "header AND a complete row"** (M2), not on the header alone. That one extra covering-index seek makes every changed reader correct under *both* writers. This makes the readers-first deploy window safe, and also a writer-only rollback. With header-only readers, R-EXP1 shows an empty exposure for BND/BNDX/MBB/AVEM/IGLB/ONEQ between the reader deploy and the migration.
- **No reader becomes more expensive** (10 EXPLAINs, §3). Family (b) and P15/P18 read substantially less. R-EXP1 is unchanged ± 1 seek.
- **c ≈ 9 is right** (9 per row + ≈ 3 per fund-month). The migration is ≈ 18 writes (≈ 1.6k reads if M6's predicate is used). Sun/Wed/Fri: ≈ 21.1k rows/week against 18.3k inflow, so it keeps pace with ≈ 15% margin; the full sweep takes ≈ 11 weeks.
- **Option 2 does not depend on the deferred index drops.** Every new plan uses `idx_holdings_status_series_month`, `idx_holdings_series_month`, `idx_snapshot_series` or the header PK, and all of these are kept. The build must strip the drop-specific steps from CR §10 (N8).

## 2. Query ledger

| # | UTC | Statement (`npx wrangler d1 execute meridian-etf --remote --json --command`) | Plan (D1) | rows_read | rows_written |
|---|---|---|---|---|---|
| X1 | 20:52 | `UPDATE fund_holdings_monthly SET snapshot_status='complete' WHERE series_id=? AND report_month=? AND snapshot_status IS NULL` (legacy sweep) | SEARCH idx_holdings_status_series_month (status=? AND series=? AND month=?) | 0 | 0 |
| X2 | 20:52 | `SELECT series_id, report_month, COUNT(*) … WHERE snapshot_status IS NULL GROUP BY 1,2` (day-one check, form A) | SEARCH COVERING idx_holdings_status_series_month (status=?) | 0 | 0 |
| X3 | 20:52 | `SELECT s.series_id, s.report_month FROM fund_snapshot_monthly s WHERE EXISTS (NULL row of that month)` (day-one check, form B) | SCAN s COVERING idx_snapshot_series + SEARCH f EXISTS COVERING status index | 0 | 0 |
| X4 | 20:52 | P1 as in CR §6.3 (status + header EXISTS, `ORDER BY report_month DESC LIMIT 1`) | SEARCH h COVERING status index (status, series) + SEARCH s EXISTS PK | 0 | 0 |
| X5 | 20:52 | Family (b) month pick, dual condition: header for series + EXISTS complete row, `DESC LIMIT 2` | SEARCH s COVERING idx_snapshot_series (series) + SEARCH f EXISTS COVERING status index | 0 | 0 |
| X6 | 20:52 | P15 rewrite: `lm` = newest header month per series → join holdings on (series, month) → etf_master | SCAN header COVERING idx_snapshot_series → SEARCH h idx_holdings_series_month (series, month) → SEARCH m PK; temp b-tree ORDER BY | 0 | 0 |
| X7 | 20:52 | R-EXP1 `ns` step over the header: `series_id < ? ORDER BY series_id DESC, report_month DESC LIMIT 1` | SEARCH COVERING idx_snapshot_series (series_id<?) | 0 | 0 |
| X8 | 20:52 | X7 + EXISTS complete row (dual condition) | SEARCH COVERING idx_snapshot_series (series_id<?) + SEARCH f EXISTS COVERING status index | 0 | 0 |
| X9 | 20:52 | `DELETE FROM fund_snapshot_monthly WHERE series_id=? AND report_month=?` (writer first step / migration) | SEARCH PK autoindex (series=? AND month=?) | 0 | 0 |
| X10 | 20:52 | `SELECT DISTINCT report_month FROM fund_snapshot_monthly WHERE series_id=? ORDER BY report_month DESC LIMIT 2` (P3 replacement) | SEARCH COVERING idx_snapshot_series (series=?) | 0 | 0 |
| | | **Total** | | **0** | **0** |

**Local experiment (scratchpad, in-memory SQLite, header table only):**
- The `ns` *first* step over the header, with no WHERE, plans as `SCAN fund_snapshot_monthly USING COVERING INDEX idx_snapshot_series`. It reads 1 row because of LIMIT 1, but `exp-route.test.mjs`'s `BIG_TABLES` rule rejects any `SCAN fund_snapshot_monthly`.
- Adding `WHERE series_id > ''` makes it `SEARCH … (series_id>?)`. See M5.

## 3. Q1 — the invariant

**Stated invariant (CR §6):** a fund-month is served iff its header exists. The header is written last and deleted first on a re-fetch. Rows are inserted as `'complete'`.

| Path (code at f099080) | New behaviour | Holds? |
|---|---|---|
| Fresh month, single run (`storeHoldings`, `insertOffset=0`) | DELETE header → DELETE rows → INSERT `'complete'` → budget pre-check → header → sweep (0 rows) → `processEtfHoldings` deletes no key (none) | **Yes** |
| Crash/throw between last row batch and header | Rows `'complete'`, no header → invisible. If no key existed (fund ≤ 3,500 rows), the next pass finds no header and re-fetches from 0, which is clean. If an older key exists, the resume re-inserts rows `key..end`, giving duplicates that then go live with the header. **Pre-existing** (today the duplicates are marked complete too). | Yes for visibility; duplicate hazard pre-existing |
| Crash **after header write, before key DELETE** (`processEtfHoldings:369`) | The next pass sees the key → resume path (no header check) → inserts rows `key..end` again as `'complete'` while the header exists. **Duplicates are served immediately.** | **No — M3** |
| Write-guard break mid-fund (`:538`) | `done=false` → key saved → no header → invisible | **Yes** |
| `MAX_BATCHES_PER_RUN` (35 × 100) hit | Same as above | **Yes** |
| Deferred header (`:560` pre-check at limit) | Rows complete, key = `holdings.length`, no header. The next run skips the loop and writes the header. The stall breaker may error it after 3 zero-row runs; it stays invisible until resumed | **Yes** |
| Held fund (cursor fix: hold on `done=false`) | No header → invisible to every header-gated reader. The previous complete month is still served | **Yes** |
| Resume of a **legacy** month (0..k NULL, k..end new `'complete'`) | CR order: header, **then** sweep. Between the two statements (or if the sweep throws or the run dies), header-gated readers that filter `'complete'` serve rows `k..end` only: a partial month | **No — M1** (sweep first, then header) |
| D1a orphaned months (key for an older month, newer filing exists; lookback 1) | The older month is never resumed. After the migration it has no header → invisible by construction | **Yes** |
| Re-fetch of a header month (completeness check `:331–341` fails) | Header deleted first → the month disappears and readers fall back to the previous header month until it is rewritten. Under the new writer a header month is never short (header ⇒ all rows), so this only happens to legacy data. This is desired, not a loss | **Yes** (no complete month disappears) |
| First chunk: crash between header DELETE and rows DELETE | Old rows (complete) remain without a header → invisible; the next pass re-fetches | **Yes** |
| UIT loader (`uit-nport-load.mjs`, one-off, applied 27 Nov) | Its apply SQL already writes rows NULL → UPDATE → **header last** (`:150–155`), so it is compatible. With the new writer its recording rules R3–R6 (`:98–101`) no longer match, and it throws `unrecognised statement`, failing closed | **Yes** (N5) |
| Legacy sweep on fresh months | X1: an indexed equality on (NULL, series, month): ≈ 1 read, 0 writes | **Yes** |
| Mixed months today | The old writer inserts NULL and the UPDATE marks all rows, so every month today is all-NULL or all-complete (DATA2: 6 all-NULL ranges = 18,300 rows = the 6 keys) | — |

**Conclusion.** With M1 (sweep before header) and M3 (resume finds header ⇒ clear key, skip), there is no window in which a header-gated reader sees a partial month, and no complete month disappears. The remaining crash-mid-fund duplicate hazard (resume from an older key) is pre-existing and unchanged.

## 4. Q2 — reader coverage and cost

**The CR's table covers every reader of `fund_holdings_monthly`** that I found (P1–P20, H1–H4, E1, B1–B2, N1, D1). It omits these **header-table readers**, which are all fine:

| Reader | Where | Effect of header-last | Cost |
|---|---|---|---|
| `/api/etf-list` A4 freshness (`ROW_NUMBER` over all headers) and its `meta=fc` (`MAX(filing_date) GROUP BY series_id`) | index.js:177–203 | Shows the newest *complete* month's filing date. That is more correct than today, where the in-progress month's date shows as soon as the old writer starts it | unchanged (≈ 806 headers per call, pre-existing) |
| `/api/etf-snapshot` (`LIMIT 3`) | index.js:256 | Complete months only | unchanged |
| `meta=fc` newest-header lookups in changes/overlap | index.js:458, 552–553 | Aligned with the new month pick | unchanged |
| `/api/etf-compare` snapshot (`ORDER BY report_month DESC LIMIT 1`) | index.js:596 | Today it can disagree with top10/countries (holdings newest month). After the change both come from the header | unchanged |
| `/api/universe-changes` meta (`MAX(filing_date) WHERE report_month=?`) | index.js:1001 | — | unchanged |
| Pipeline H1 completeness / H4 `coverage_depth` | holdings-pipeline.js:331–341, 600–606 | H4 counts header-less months (pre-existing with NULL rows) | unchanged |

**P2 with `?month=`** (index.js:310–316): the rows query has no status or header filter. The CR lists P2 in family (b) (§5) but §6.4 does not change it. The front end never sends `month=` (ma-etf.js:1222 only sends `symbol` + `meta=fc`), so only direct API callers are affected. The fix is cheap: the route already fetches `snapshot`, so it should return 404 when that is null (N1).

**Cost of each changed reader (plans §2; reads estimated, not measured):**

| Reader | Today | After (as recommended, M2) | Direction |
|---|---|---|---|
| P1 | ≈ 1–2 (covering status seek) | X4: + 1 PK seek per month stepped (normally 1) ≈ 2–4 | ≈ same |
| P3 | `DISTINCT report_month` over the series range of the newest 2 months: ≈ rows of 2 months (hundreds to tens of thousands of index entries) | X5/X10: ≈ 2–6 | **down** |
| P6, P10–P13 month subqueries | ≈ 1 index entry | X5: ≈ 2–4 | ≈ same |
| P14 | ≈ 1 | `SELECT 1 FROM fund_snapshot_monthly LIMIT 1` ≈ 1 | same |
| P15/P18 | SCAN h whole table (≈ 0.72M) + a correlated MAX seek per row | X6: ≈ 806 header entries (+ 1 EXISTS seek each under M2) + rows of the newest months only (≈ V ≈ 0.24M) | **down ≈ 3×** (still large: R5/X1 stays its own packet) |
| P17/P19 meta | full index scans | unchanged by this CR | same |
| R-EXP1 `latest`/`asked`/`previous_month` | 1 covering seek each | header seek + 1 EXISTS seek each | ≈ same (+≤ 3) |
| R-EXP1 `ns` | ≈ 242 covering seeks | X7/X8: ≈ 242 header seeks (+ 1 EXISTS each under M2 ≈ +242) | ≈ same to +242 per cold miss (cached per gen) |

**No reader becomes more expensive** beyond a handful of seeks. The dual condition (M2) costs at most one covering-index seek per probed month.

## 5. Q3 — R-EXP1 (Entities PL)

- **Moving `latest`/`asked`/`previous_month`/`ns` to `fund_snapshot_monthly` is correct for the new writer**, where a header implies a complete month. `h` keeps `snapshot_status='complete'`, so it reads exactly the header month's rows. The W1R5 rule ("a partial load never moves `newest_stored_month`") holds because partial loads have no header.
- **It is not correct under the old writer.** The old writer writes the header *first* (holdings-pipeline.js:457). Header-only probes would then pick an in-progress month while `h` returns 0 complete rows: either an empty exposure or a cap refusal driven by the header's `holdings_count`. Concretely, the 6 stranded months have headers today (DATA2 §4: BND 2026-06, BNDX 2026-07, MBB 2026-08, AVEM 2026-05, IGLB 2026-08, ONEQ 2026-08). In the CR's order (readers → migration), those six funds would serve a wrong R-EXP1 in the gap. **Fix: M2.** Each probe takes the newest header month that also has `EXISTS` a complete row (X5/X8 plans: covering seeks). This is then correct under both writers.
- **`EXP_CACHE_GEN` bump (g3 → g4) is sufficient and required.** The key is built only from contract + gen + symbol + month (entities-api.js:1112–1119). No other cache layer holds the R-EXP1 SQL result.
- **Deploy windows:**

| Window | Header-only readers (CR as written) | Dual-condition readers (M2) |
|---|---|---|
| New readers, old writer (before the migration or writer deploy; or after a writer-only rollback) | R-EXP1 empty or refused for funds whose newest header is in progress. Family (b) serves in-progress NULL rows (same as today's leak) | Correct: in-progress months have no complete rows and are skipped |
| Old readers, new writer (readers-only rollback) | **Wrong:** old P1/P15/R-EXP1 filter only `'complete'`, so they serve held partial months, whose rows are now `'complete'` without a header | **Same — not tolerable.** Readers-only rollback must be forbidden while the new writer is live (M4) |

- **Rollback of each half alone:**
  - **Writer alone:** safe with M2. Months the new writer started and the old writer then resumes finish without a header, because the old writer writes headers only at offset 0. They stay invisible to the new readers and are re-fetched on the next pass, at re-fetch DELETE cost. Record this in the runbook.
  - **Readers alone:** not allowed (above).
  - **Full rollback:** writer first, then readers. The CR §8 step-2 reset (`'complete'` → NULL for header-less months with a key) is still required before any old *reader* serves.

## 6. Q4 — migration

- **Deleting the 6 `offset_*` headers is correct.** Each costs ≈ 3 writes (row + PK autoindex + `idx_snapshot_series`; X9 is a PK seek), ≈ 18 in total. The keys stay, so a resume completes the month (sweep, then header). An orphaned key stays invisible.
- **Other day-one data that breaks the invariant.** Any header whose month still has NULL rows but no key: the "crash before the UPDATE, header written first, no key" strand. There, the completeness check skipped the month for ever (`:340`), because stored ≥ expected while all rows are NULL. DATA2 found the NULL ranges equal to the 6 keys, but the migration should not rely on keys. **M6:** drive the delete from the data. Use X3 (scan of 806 header entries + 1 covering seek each ≈ 1.6k reads), or X2 (reads each NULL row once ≈ 18.3k). The expected result is exactly the 6 key months; anything else is a stop-and-report.
- **Is "header ⇒ all rows" true for all-complete months today?** Yes, by construction. The old UPDATE runs only when `done`, and a re-fetch deletes before re-inserting NULLs. So a short month always contains NULL rows and is caught by X3. Duplicate-inflated months (pre-existing crash case) are not detectable cheaply. They are out of scope.
- **Order:** the migration can safely precede the reader deploy. Old readers are unaffected; the old etf-snapshot and A4 then show the previous complete month, which is correct. Holdings must be paused from the migration until the writer deploy (CR §10 B4 says so).

## 7. Q5 — budget and limits

| Item | Writes | Reads | vs 58k rule / 100k / 5M |
|---|---|---|---|
| Migration: 6 header deletes (+ M6 X3 pre-check, post-check of 6 PK probes) | ≈ 18 | ≈ 1.6k (X3) + ≈ 12 | ≪ all |
| Steady state, per holding | **9** (row + 7 index entries + `sqlite_sequence`) | — | — |
| Per fund-month | header INSERT ≈ 3 (fresh) + header DELETE ≈ 3 only on a re-fetch; sweep 0 | sweep ≈ 1 | — |
| **c** | **≈ 9.003** for a 1,000-row fund: **c ≈ 9 is right** | | |
| Re-fetch DELETE per row | ≈ 9 (unchanged in option 2; CR §9's "5" is option 1) | | **not counted by the write guard today** (N4) |
| Legacy sweep, per stranded month if resumed | 2 × NULL rows ≤ 7,000 (keys are ≤ 3,500) | ≈ NULL rows | Counted after the fact, pre-checked only "at limit": 79,999 + 7,000 < 100k, so it fits, but see N4 |
| Full refresh (V = 237,261) | 2.14M | | Sunday-only 80k/wk → **26.7 wk**; Sun/Wed/Fri ≈ 190k/wk → **≈ 11.2 wk**, ≈ 21.1k rows/wk vs 18.3k inflow (keeps pace, ≈ 15% margin); top-50 latest-only 58.7k rows ≈ 528k writes ≈ **2.8 wk** — matches DML-1203-8 |

## 8. Q6 — is CR §10 enough for a build packet? What it must add

The outline (files, tests, pins, deploy order) is a sound skeleton. The build packet must add the following.

**Writer (`holdings-pipeline.js`)**

1. **M1:** on `done`, run the pre-check, then the **sweep, then the header**, then the existing post-steps. The sweep and header must be skipped when the pre-check defers.
2. **M3:** on the resume path (`offsetRow` exists), first probe the header by PK. If it exists, delete the key and return `done:true, rows:0`. This costs ≈ 2 reads.
3. **N4:**
   - The sweep pre-check requires headroom ≥ 2 × the NULL count for that month: `COUNT(*) … snapshot_status IS NULL AND series=? AND month=?`, a covering range ≤ 3,500.
   - Add the first-chunk DELETE's `meta.rows_written` to the guard.
4. Header write: `INSERT OR REPLACE` with the values parsed in this run, as today.

**Readers**

5. **M2:** dual-condition month resolution (header + `EXISTS` complete row) in P1, P3, P6, P10–P13, P15/P18 `lm`, and R-EXP1 `latest`/`asked`/`previous_month`/`ns`. Exact SQL as in X4/X5/X6/X8. P14 → header `LIMIT 1`. Header-only readers (A4, etf-snapshot, meta) stay as they are.
6. **M5:** the R-EXP1 `ns` first step gets a bound (`WHERE series_id > ''`), so it plans as SEARCH and `exp-route.test.mjs` `BIG_TABLES` stays green. Bump `EXP_CACHE_GEN` to `g4`.
7. **N1:** P2 `?month=` returns 404 when the month has no header.
8. P16 trend, P17/P19 meta and P20 stats are unchanged and documented (N3).

**Migration and rollback files**

9. **M6:** a pre-check SQL (X3), the expected set (the 6 key months), a stop-if-different rule, the delete SQL, and the post-check (6 PK probes return none).
10. The rollback SQL as in CR §8, plus **M4** as a runbook rule:
    - roll back writer → readers, in that order;
    - never roll back the readers alone while the new writer is live;
    - after a writer-only rollback, months begun by the new writer are re-fetched.
11. Record the live schema in a migration file (X3 drift note from the CR), without dropping anything.

**Tests**

12. `holdings-cursor.test.mjs`:
    - the header is written last;
    - the sweep runs before the header;
    - a held fund has no header;
    - a crash after the header and before the key delete makes the next run clear the key with no inserts;
    - the deferred header write;
    - a legacy month with a NULL prefix ends all-complete with a header;
    - a fresh month's sweep writes 0.
13. Proxy tests: a fund with a header-less newest month serves the previous month on P1, P3, P6, compare and P15. P2 `?month=` returns 404.
14. `exp-route.test.mjs`:
    - an old-writer fixture (header present, rows NULL) does not move `latest` or `newest_stored_month`;
    - a header-less complete fixture is invisible;
    - the BIG_TABLES plan rule passes;
    - the gen is `g4`.
15. `exp-backfill.test.mjs`: candidates unchanged; keep the `INDEXED BY … EXISTS`.
16. Re-pins. Note that `CURSOR_PIPELINE_SHA` and `STORE_HOLDINGS_SLICE_SHA` live in **`uit/tests/uit-build.test.mjs`**, not in `holdings-cursor.test.mjs` as CR §6.6 says (N5). Add the new sha to `ACCEPTED_PIPELINE_SHAS`, and mark `uit-nport-load.mjs` as bound to the pre-CR slice (it fails closed by design).

**Removed from CR §10 for option 2 (N8)**

17. B4 step (3) `DROP INDEX × 4`, the "29 plans against a schema without the 4 indexes" test, and the fi-009 S3 retirement are all removed. B5's check is `w / rows ≈ 9.0`, not 5.0.

**Observation and calendar**

18. Sun 13 Dec checks: no header for held funds; R-EXP1 `newest_stored_month` unchanged or later; P1/P3/P6 months = header months; `writes_today` < 80k with the sweep included.
19. **N6:** when Sun/Wed/Fri lands, add Fri (5) to `SKIP_UTC_DAYS` in expbf, or accept the 04:00/06:00 separation. A batch whose month is re-fetched between candidate and batch would read a partial `'complete'` month.

## 9. Findings

| # | Type | Finding | Blocks build packet? |
|---|---|---|---|
| M1 | must-fix | Legacy sweep after the header serves a partial month in the window, or permanently if the sweep fails. Sweep first, then header | No — carried into build |
| M2 | must-fix | Header-only month resolution is wrong under the old writer (readers-first window, writer-only rollback). R-EXP1 would be empty or refused for 6 funds. Use header + EXISTS complete row | No — carried |
| M3 | must-fix | A crash after the header write and before the key DELETE causes a resume that re-inserts rows while the header is live, so duplicates are served. The resume path must check the header | No — carried |
| M4 | must-fix (runbook) | Readers-only rollback is unsafe while the new writer is live; the order is writer → readers. CR §8 implies it but does not forbid it | No — carried |
| M5 | must-fix | The header-based `ns` first step plans as `SCAN fund_snapshot_monthly` (local check) and fails `exp-route.test.mjs` BIG_TABLES. Add `series_id > ''` | No — carried |
| M6 | must-fix | The migration should be data-driven (X3, ≈ 1.6k reads), expecting exactly the 6 key months, not driven by the key list alone | No — carried |
| N1 | note | P2 `?month=` serves any month unfiltered; return 404 without a header (front end unaffected) | No |
| N2 | note | The reader table omits 6 header-table readers; all fine, no cost change (§4) | No |
| N3 | note | P16 trend, H4 `coverage_depth` and P20 stats count header-less months. P16/H4 do so already today; P20 newly counts held `'complete'` rows, but only if `current_month` matches (`universe_changes_monthly` is stale; dead writer) | No |
| N4 | note | Sweep pre-check only "at limit" (≤ 7k writes past the guard; fits under 100k); the first-chunk DELETE is uncounted by the guard (pre-existing, ≤ ≈ 31.5k on a ≤ 3,500-row re-fetch). Count both | No |
| N5 | note | Pin names and locations: `CURSOR_PIPELINE_SHA` and `STORE_HOLDINGS_SLICE_SHA` are in `uit-build.test.mjs`; the UIT loader fails closed on the new writer (acceptable, one-off) | No |
| N6 | note | expbf: candidate → batch is not re-validated against the header. Low risk (04:00 vs 06:00); Fri not in `SKIP_UTC_DAYS` once Sun/Wed/Fri ships | No |
| N7 | note (optional) | After the migration, the completeness `COUNT(*)` at `:337` is redundant (header ⇒ complete), ≈ V reads per pass. Keep for now; revisit with C3 | No |
| N8 | note | Strip the option-1-only items from CR §10 (drops, 29-plan no-index test, fi-009 S3, c ≈ 5 targets) | No |
| N9 | note | +1 D1 call per completed fund-month (the sweep): negligible against the subrequest limit | No |

## 10. Sign-offs

- **ETF Product Lead — SIGNED WITH CONDITIONS:** M1, M3, M4, M6, N1 and N4 in the build; c ≈ 9 accepted; the migration is data-driven and holdings stay paused from the migration to the writer deploy.
- **Entities Product Lead — SIGNED WITH CONDITIONS:**
  - R-EXP1 uses dual-condition probes (M2) and the bounded `ns` first step (M5);
  - `EXP_CACHE_GEN` = `g4`;
  - `exp-route.test.mjs` gains the old-writer and header-less fixtures;
  - expbf keeps its `INDEXED BY … EXISTS`;
  - entities-seed: accept early names from held partial months, no change;
  - entities-enrich N1: no change.

## 11. Verdict

**PASS_WITH_NOTES.** Option 2 (header-gated completion, no index drops) is a sound design. It fixes X2 (partial months served by changes/overlap/compare), lowers reads on the changed routes, and cuts c from 11 to ≈ 9 without depending on the deferred drops. M1–M6 are design corrections the build packet must carry; none requires a new Founder decision. The PASS authorises writing the build packet only — no build, deploy or D1 change.

## 12. Non-actions

- **D1:** 1 call, 10 EXPLAINs, 0 rows read, 0 written. No DDL, no `--file`, no PRAGMA, no table rows read.
- **No code, schema, toml or cron change. No deploy, no commit, no push.** No secrets or `.env*` opened. No subagent. `13F Seed/gleif-seed.js` not opened.
- **One file written:** this report. A local in-memory SQLite check ran in the session scratchpad, outside the repo.
- **Not touched:** status files, `STATUS_BOARD.md`, `claude/factory/`, LANE_OPENER files, Main Lane records.
