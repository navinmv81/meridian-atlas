# MA-DEC-HLD.CURSOR.REVIEW — Report (independent review + ETF PL sign-off + observability)

```text
PACKET:    MA-DEC-HLD.CURSOR.REVIEW · Control v2 (d5d7527c…8128) · Task v2 (c0d8be41…ec4ce)
RUN:       r-20261203T065154Z-a071 (interactive, LANE_OPENER_v4) · session 13888a7e… ≠ build session 2bd31205…
ROLE:      Architect (REVIEW-A) + ETF Product Lead sign-off section
REVIEWED:  MA-DEC-HLD.CURSOR · Control v1 (c4aed4e2…a96a8) · Report 89dc8e42…36cd (verified) · diff b3fb4ad..4ef2203 -- "App/ETF Refresh/"
VERDICT:   PASS_WITH_NOTES — the code does what items 1–7 ask and nothing more. One condition BLOCKS THE HOLDINGS RELEASE (not this code): F1, the Ops false `job_frozen` case.
Q2:        (a) — D1 binding calls are evidently under the 1,000 internal limit; fetches are separately ≤ 42 (was ≤ 61). No action.
ETF PL:    SIGNED WITH CONDITIONS (C1–C3, §5)
```

Preconditions: branch `December-2026`; HEAD = `origin/December-2026` = `4ef22036…` (contains `4ef2203`); no `.git/*.lock`; CURSOR Control/Task/Report sha256 match the Status file and the Control. Pipeline file sha `b504fb9f…0839` = the guard's `CURSOR_PIPELINE_SHA`.

## 1. Findings

| # | Type | Blocks? | Finding |
|---|---|---|---|
| F1 | **must-fix before the holdings release** (Ops, not this packet) | Blocks the release, not this PASS | **False `job_frozen` sev3 cases.** The case is raised by `App/Ops/src/lateness.js:184–191` `jobState()` (via `ops-api.js:779–783`), not only by the `etf-cycle.js:20` metric the build named. Its F4 branch fires when the latest success/partial run has `items_attempted > 0 && items_progressed === 0`. A fund held at the **head** of the batch (resumed first, still not finished) gives exactly that: `completed = 0`, `attempted = 20`. My E2 experiment (13,200-row fund) shows `cursor before 0 / after 0`, event `partial`, three runs in a row, so the "last 3 same `cursor_after`" branch also fires. Per pass I estimate about **10 head-held runs** (BND 3, AGG 2, MBB 2, VXUS/SPAB/BNDX 1 each, from DATA §row counts) → about 10 false sev3 cases, each with a new dedupe key (`job_frozen:<job>:<cursor>:<date>`). That reverses the C1b D3 clean-up. Fix is §5 C1. |
| F2 | note | No | **Order changes are fixed for inserts and removals, not for a re-rank of existing funds.** Test (b) proves inserts ahead of the cursor. My E1 (move a done fund behind the cursor, an undone one to the top): one cheap re-check (EFTS + 2 reads, no XML) and one fund deferred to the next pass, not lost. Any cursor over a list that re-sorts on `net_assets` has this; it is bounded and harmless. The Control's "must not skip or re-check" holds for the UIT/downgrade cases DATA2 §4 found. |
| F3 | note | No | **The stall breaker is a safety net that is nearly unreachable, and it cannot catch an invocation that dies.** A zero-row hold needs the per-ETF guard to pass and then the budget to be gone before the first insert or the mark-complete pre-check. Only a concurrent writer of the same counter does that (cron + `/run` on one day), which is how test (d) simulates it. It never fires on progress: rows = `nextOffset − insertOffset`, and every non-final batch advances it (E2: 4 runs, no stall). A fund that kills the whole invocation (exception outside the per-ETF `try`, platform limit, CPU kill) saves no state, so the cursor stays put and no count is kept. Ops would see that as `job_failed`/`job_lost`, not as a stall. Acceptable; record it. |
| F4 | note | No | **Throughput cost of hold-on-partial is real** (ETF PL §5). A head-held run uses at most 35 batches = 3,500 rows ≈ 31.5k writes of the 80k guard: about 40% of the day. |
| F5 | note | No | **The 35-batch cap was sized on a model production disproves** (Q2). The header comment `:9–15` ("50 subrequests … fetch + D1 calls combined") is wrong. Correct it the next time the file is touched; it is pinned now. Raising `MAX_BATCHES_PER_RUN` (bounded by the write guard to about 88 batches) is the largest single throughput lever left. It is a constant change, so it needs its own packet and ETF PL sign-off. |
| F6 | note | No | `last_run_status` `complete:<n>ok:<e>err` counts stalled and errored funds in both `ok` and `err` (E3: `complete:1ok:1err` for one stalled fund). This is pre-existing (errors already did it) and cosmetic. |
| F7 | note | No | The test file's `subrequests` probe asserts only the fixed overhead (≤ 9). That is fine now that Q2 is settled. |

**Item-by-item (Q1).**

1. **Cursor by series.** `resolveCursor()` takes the saved series first, then falls back to `etf_offset` clamped to `0…total−1`. It handles `[]`, negatives and `NaN`. The single IN-query read uses only constants (no injection path). `etf_offset` is still written as the resolved position. ✔
2. **Hold on partial.** `break` on `done === false`; no later fund starts; the `:163` comment is fixed. Moved-past positions are contiguous, so `offset + completedCount` is the first unfinished fund. ✔
3. **Stall breaker.** Counts only the same series. A hold with progress resets it. A budget-skipped run leaves the count alone (E3). Any forward move clears it (E4, E5). At `n = 3` it writes `stall_<series>`, counts an error and advances. If the stalled fund is the last one, the pass wraps and records `complete` (E3). The next pass retries the fund from its resume key (E3: XXX completed 200/200). ✔
4. **No-filing advance.** `{done:true, noFilings:true}` replaces `undefined`. Loading is unchanged. ✔
5. **Lookback 1.** Only the constant changed (test f: one XML fetched, older month never fetched). ✔
6. **Unchanged.** Old vs new: the set of SQL write statements is identical (8 statement texts, same counts). `DAILY_WRITE_LIMIT`, `MAX_BATCHES_PER_RUN`, `PIPELINE_BATCH_SIZE` and `D1_BATCH_SIZE` are identical. `storeHoldings` slice sha matches. No change to `checkHold`, `/run` auth, `scheduled()`, the toml or the cron. `holdingsEvent` adds keys **inside** `detail` only. New state rows go through the existing `setPipelineState`. ✔
7. **Subrequests.** See Q2. The build's reading of its stop gate (count this change's own addition under the header model) is confirmed: +1 fixed (+2 on a stall run), and the measured big-fund run falls from 138 to 122 (my E2: 122/119/119/118). ✔

**Wrap.** Test (g) and E3 show the pass wraps to 0, `etf_cursor_series` = the first series, `last_run_status complete:…`, and `cursor.after complete:<total>`.

**Rollback safety (checked).** The old code reads only `etf_offset`, which the new code keeps writing as the correct position. The new keys (`etf_cursor_series`, `etf_cursor_stall`, `stall_*`) are ignored by the old code. A `wrangler rollback` needs no data step.

## 2. Q3 — tests

Temp copy: `git archive 4ef2203 App tools docs "13F Seed"` in the session scratchpad. The repo was not touched; `git status` is unchanged apart from the files the dispatcher wrote.

| Suite | Result |
|---|---|
| ETF `tests/holdings-cursor.test.mjs` | 9/9 |
| ETF `tests/ops-health.test.mjs` | 26/26 |
| ETF `uit/tests/uit-build.test.mjs` | 12/12 |
| Ops (19 suites, `ingest-contract.mjs` skipped) | all pass. Counts equal the build's: 13, 207, 66, 12, 101, 68, 19, 18, 34, 4, 42, 29, 41, 58, 8, 24, 27, 34. `dq-seeds`: 31 + 1 SKIP in the temp copy (a spec file outside the archive), 32/32 in the shared checkout (a read-only run) |
| `node --test tools/factory/test` | 63/63 |

- The first temp run of `health-check.test` failed only because `13F Seed/` was missing from the archive. With it added: 18/18.
- **Mutation check (repeated).** The `b3fb4ad` pipeline with only `export` added to `runHoldingsPipeline` (4-line diff) fails **8 of 9** new tests. Only the subrequest probe passes.
  - (a)–(f) fail on behaviour. Example: "CCC is not started after BIG goes partial".
  - (g) and (h) fail on the new `etf_cursor_series` key. The old code would pass their wrap and guard behaviour.
  - The plain old file fails 9/9 (no export). The build's "8 of 9" is confirmed with the export added.
- **UIT guard negative experiment (repeated).** Copies placed next to the real file (`PIPELINE_SRC`):

  | Copy | Result |
  |---|---|
  | Exact | 12/12 |
  | Trailing newline | 10/12 |
  | `DAILY_WRITE_LIMIT` 80k→90k | 10/12 |
  | `STALL_RUNS` 3→4 | 10/12 |
  | One space inside `storeHoldings` | 10/12 |

  The guard is still strict: the full-file sha is pinned, and the `storeHoldings` slice is pinned on top of it. Copies placed *outside* `src/` fail other tests (8/12 for an exact copy) because of relative paths, so the experiment must be run with the copy in `src/`.
- **Weakened assertions.** None. Only `uit-build.test.mjs` changed: the accepted set grew by one exact sha, and the UIT-rebuild assertion is replaced by the `storeHoldings` slice pin for that one sha. The provenance check still asserts `pipeline_sha256 === UIT_PIPELINE_SHA`.

## 3. Q2 — subrequests: verdict **(a)**

**Documentation (read 3 Dec).**

- Workers limits page: Free has "Subrequests per invocation 50" and "Subrequests to internal services 1,000". It defines a subrequest as "any request a Worker makes using the Fetch API or to Cloudflare services like R2, KV, or D1".
- D1 limits page: "Queries per Worker invocation … 1000 (Workers Paid) / 50 (Free)". It says a `db.batch()` counts as one query.

**Production evidence on disk (it contradicts a 50-call D1 cap).**

1. **Every Sunday run inserts thousands of rows, then saves the cursor and emits the end event.** DATA §per-row table: 8 Nov 7,173 rows, 22 Nov 7,442, 29 Nov 7,379. DATA2 §4 (event 658, 15 Nov): LQD 3,167 rows completed, MBB "3,500 rows × 9.0, `MAX_BATCHES_PER_RUN` hit", ONEQ 800, MCHI and KRE.
   - Each 100-row batch costs 3 D1 calls: `db.batch`, the counter read and the counter upsert (`storeHoldings`/`incrementWriteCount`).
   - 15 Nov alone was about 82 batches, so ≈ 250 calls, plus ≈ 8–9 per fund and the fixed overhead: **≈ 300 D1 calls**.
   - The saves come **last**: `etf_offset`, `last_run_status`, then the heartbeat fetch. The next run started from the saved position ("On 22 Nov the run began at MCHI", DATA2 §4), and the end event exists (event 658). So the invocation finished after ≈ 300 D1 calls.
   - The same holds for all four observed Sundays (DATA2 §7.1: cursors 120→133→137→149→163, each with an end event).
2. **Cloudflare's own count excludes D1.** MA-OCT-002b.DEPLOY_Report §M4: "holdings Sun 1 Nov **21** … The field counts outbound fetches only, so D1 binding calls are excluded."

**Reading.** Holdings' D1 binding calls are counted against the 1,000 internal-services limit, not 50. In practice the D1 page's "50 (Free)" is not enforced against bindings.

**Bounds after this change.**

- D1 calls per run are capped by the write guard: at most ≈ 88 full batches (80k ÷ 9 ÷ 100) plus up to 20 partial ones, so ≈ 330, plus about 10 per fund (≈ 200) and 9 fixed. That is **≈ 550, under 1,000**.
- **Fetches** (bound by 50): 1 EFTS + at most `REPORT_MONTH_LOOKBACK` XML per fund, so 20 × 2 + 1 end heartbeat (+1 if `OPS_HEARTBEAT_START`) = **≤ 42**. Before, with lookback 2, the theoretical worst case was 20 × 3 + 1 = 61, over the limit. Lookback 1 removes that risk.
- Measured production fetches: 21.

**Residual risk.** If Cloudflare ever enforces the documented D1 50, each run would die mid-batch *before* its saves and repeat forever. The first observed Sunday (checklist §7) would show it: no end event and an unchanged `etf_offset`. No guard is required now.

## 4. Q5 — D1 daily limits (enforced since 1 Sep 2026)

- **Rule.** The D1 pricing FAQ says that when the account hits the daily read or write limit, "you will not be able to run queries against D1". That covers **all** queries, reads included, and so includes the public site's D1-backed API and the Ops sweep, until 00:00 UTC.
- **This change adds no risk.**
  - The guard and constants are unchanged.
  - New state writes are +1 to +3 rows per run.
  - Hold-on-partial *lowers* writes in big-fund runs.
  - Lookback 1 removes second-month writes.
- **The risk is the guard's scope.** `DAILY_WRITE_LIMIT` counts only holdings' own `writes_today_*`. Sundays already end at 80.4k–81.8k (overshoot of up to about 2k: the last batch plus mark-complete). That leaves about 18k for every other writer on the account that day. Holdings fires at 04:00 UTC, so crossing 100k would cost about 20 hours of D1 outage.
- **On the planned Sun/Wed/Fri schedule:**
  - Wednesday and Friday are also expbf and enrich days (06:00 / 06:50). Those jobs check account-level analytics (`d1-today`, F-5 ceiling) and back off, so they are safe *after* holdings.
  - Holdings itself would not see writes made earlier that day (00:00–04:00 UTC: Ops ingest and sweep, local jobs, any manual `/run` or back-fill run). It also would not see a Monday-style 34–37k day if a schedule ever overlaps entities-seed.
- **Statement.** The days packet must show, for each run day, holdings guard + overshoot + every other same-day writer < 100k. Otherwise holdings should read account-level writes (as enrich does) or run with a lower per-day guard on shared days. This is a requirement for the days packet, not a design here. It is not a blocker for the cursor release on today's Sunday-only cron.

## 5. Q4 — ETF Product Lead sign-off: **SIGNED WITH CONDITIONS**

**Domain safety.**

- Not changed: any write path, the budget constants, `storeHoldings`, the UIT apply path (the slice is pinned) or the `holdingsEvent` contract (additive inside `detail`; `items_attempted`/`items_progressed`/`cursor` keep their meaning).
- The UIT guard is strict.
- Rollback is data-safe (§1).

**Hold-on-partial + lookback 1.**

- **Correctness: acceptable.** No fund is ever stranded behind the cursor again. That ends the 18,300-row / ≈ 165k-write losses (DATA2 §4).
- **D1a orphaned resume key.** If a newer filing appears while a fund is held, the next run starts the new month from row 0. The older month's NULL rows and `offset_*` key are orphaned. That is the intended "latest only" semantics: users see the newest complete month either way, and NULL rows are never served. The cost is wasted writes, up to 31.5k per orphaned run. The exposure is highest on the longest holds: BND about 5 runs, so at weekly cadence about a 5-in-13 chance per pass. Three runs a week cuts that by about two-thirds.
- **Throughput: acceptable but slower.** Head-held runs use ≤ 40% of the day's guard. Over a pass that is about 10 runs × ~48k unused ≈ 480k writes ≈ 44k rows, roughly 6 Sunday-equivalents on a 33-week sweep. The Founder approved this trade-off in C1b D1. The recovery lever is F5 (raise `MAX_BATCHES_PER_RUN` once Q2 is accepted), not reverting the hold.

**Conditions.**

- **C1 (blocks the holdings release; Ops packet, its own review).** Before or with the holdings deploy, Ops must stop treating a *held-with-progress* run as frozen.
  - In `App/Ops/src/lateness.js` run mapping (`:154–171`), add `held = detail.held || null` and `held_w` = the `w` of the last `detail.per_etf` entry whose `t === held`.
  - In `jobState()` (`:184–191`), exclude runs with `held && held_w > 0` from both branches (the last-3-same-cursor check and F4).
  - Make the same change in `App/Ops/src/sweep-ext.js:29–36` `frozenBranches()` (it must keep parity) and in `App/Ops/src/etf-cycle.js:20` `frozen`.
  - A held run with `w = 0`, or any run with `detail.stalled`, must still count as frozen or failed progress.
  - Tests: extend `lateness.test.mjs`, `sweep-contract.mjs` and `heartbeats-contract.mjs` with a head-held run with progress (no case), a held run with w = 0 (case), and three held runs with progress (no case).
  - No holdings change is needed: `detail.held` and `per_etf[].w` already exist when `measure` is on (the heartbeat is enabled).
- **C2 (release).** Run the first-Sunday checks in §7 and record them in the release report.
- **C3 (data, already planned).** The separate ETF PL-signed clean-up of the six stranded months must also handle keys orphaned by D1a from now on: `offset_<ticker>_<month>` whose month is no longer the fund's newest filing, and their NULL rows. It should be a repeatable check, not a one-off.

## 6. Q7 — Observability (recommendation only; no config change)

**Rules (Observability pricing page, effective 1 Dec 2026).** Free: "Included ingestion 0.5 GB per day", "Seven days of retention", "Extra ingestion: Not available". "On Free, Cloudflare stops ingesting new data when you reach the daily limit. Ingestion resumes … at 00:00 UTC." The Workers Logs page confirms Workers Logs moved to this pricing on 1 Dec. Before that, Free was 200k events/day with 3-day retention.

**(a) Enabled in the repo.** Main Lane's list is confirmed exactly.

| Worker | `[observability]` | Trigger |
|---|---|---|
| meridian-ops | `enabled = true` | HTTP (ingest from heartbeats; Access-gated console; sweep from the Mac, 4 a day) |
| meridian-control | `enabled = true` | HTTP (Access-gated, Founder only) |
| meridian-entities-enrich | `enabled = true` | cron `0 6 * * *`, `50 6 * * *` (+ expbf in the 06:00 run, Tue–Sat) |
| meridian-entities-figi | `enabled = true` | `/run` only |
| meridian-entities-seed | `enabled = true` | cron `0 4 * * mon` |
| meridian-entities-delta, meridian-firds | `enabled = true` | not deployed / no cron |
| meridian-holdings, meridian-proxy, entities-api, 13f, filings, bootstrap | none | — |

**(b) Estimated daily volume.** Assumptions:

- An invocation event is about 1.5–2 KB with enriched attributes.
- A `console.*` event is about 0.7–1 KB.
- Ops and control: ≤ 300 and ≤ 100 requests a day (Founder console use plus ingest; an assumption, not measured).

| Worker | Invocations/day | Log lines per invocation | ≈ per day |
|---|---|---|---|
| meridian-ops | ≤ ~300 (ingest about 10–15, sweep 4, console) | 0–1 (12 `console.*` sites, all on error or edge paths) | ≤ 0.7 MB |
| meridian-control | ≤ ~100 | 0 (1 site, unhandled error) | ≤ 0.2 MB |
| entities-enrich | 2–3 | Phase 2/3 per-GLEIF-call lines (≈ 44 entities × 1–3) + expbf ≤ 1 per batch → ≤ ~250 | ≤ 0.3 MB |
| entities-seed | 1 a week | ~15 | ~0 |
| entities-figi | manual only | ~11 | ~0 |
| **Total** | | | **≈ 1–1.5 MB/day ≈ 0.2–0.3% of 0.5 GB** |

**(c) Risk of reaching 0.5 GB/day: negligible.**

- There is a hard ceiling: Workers Free caps the account at 100,000 requests a day. At 2 KB a request, invocation logs top out at about 0.2 GB even under a flood.
- None of the enabled Workers serves public traffic. Access-gated requests are refused before the Worker runs; ingest is key-checked.
- **No `head_sampling_rate` is needed.** Revisit only if a Worker starts logging per row or per holding.

**(d) Enable `[observability] enabled = true` on meridian-holdings in the holdings release: yes, recommended.**

- It costs nothing on Free, and it would have kept the 22 Nov ONEQ error that DATA2 could not recover.
- **Expected volume:** 1 invocation event plus at most about 70 lines a run (≈ 3 per fund over 20 funds, plus about 5 fixed and the stall, no-filings and fallback lines). That is about 0.1 MB a run, about 0.3 MB a week on Sun/Wed/Fri, plus unauthenticated `GET /` hits (each one invocation event, no lines).
- The lines carry tickers, series IDs and counts. No secret or key is logged (the heartbeat logs only HTTP status).
- **Conditions:** it must be an explicit, approved toml diff in the release packet; it is not a binding, so the dry-run "bindings/vars/cron unchanged" check still holds. Use `head_sampling_rate = 1` (the default) so every cron run is kept.

## 7. Q6 — pre-release checklist (holdings release, Thu 10 – Fri 11 Dec; first observed Sunday 13 Dec)

1. **Order:** Ops C1 change built, reviewed and deployed **first**, or in the same window before Sunday. Then holdings.
2. **Before the deploy (read-only):** record the live meridian-holdings version id (rollback target). Read `holdings_pipeline_state`:
   - `etf_offset` (expect 163 + whatever 6 Dec added);
   - `last_run_status`;
   - no `etf_cursor_series` key;
   - `hold_all_jobs` false;
   - the six `offset_*` keys.
   Expect the first run to fall back with `cursor_fallback: 'unset'`, starting at the old `etf_offset`. That is correct, because it is the position the old code saved. If `etf_master` order changed after that save, the first run inherits the old positional behaviour once. That is acceptable; note it in the release report.
3. **Deploy:** pipeline sha `b504fb9f…0839` at `4ef2203` (or a later approved commit). Dry run: bindings, vars and cron unchanged; only the optional `[observability]` block differs (§6d). Do not change the cron or the guard in the same release (the days packet is separate, §4).
4. **Rollback:** `wrangler rollback <recorded id> -c "App/ETF Refresh/wrangler-holdings.toml"`. No data step: the old code ignores the new keys and reads `etf_offset`, which stays correct.
5. **Sunday 13 Dec (from the `ops_job_run` end event and state, read-only):**
   - an end event exists;
   - `detail.cursor_fallback = 'unset'` on this first run only;
   - `etf_cursor_series` is written and matches the fund at the new `etf_offset`;
   - `rows_written` ≤ about 82k, and the account's daily D1 writes for 13 Dec are < 100k;
   - `detail.held` set ⇔ the next run starts on that fund;
   - `detail.no_filings` lists SPY, DIA or MDY when they are reached (SPY was at position 180);
   - no `job_frozen` case is raised for a held-with-progress run (proves C1);
   - with observability on, the run's log lines are retained.
   - If there is no end event and `etf_offset` is unchanged, treat it as the Q2 residual risk and hold the job.
6. **Second run:** no `cursor_fallback`; it starts exactly at `etf_cursor_series`.
7. **Follow-ups (not blocking):** F5 `MAX_BATCHES_PER_RUN` / header comment packet; C3 data clean-up; days packet with the §4 requirement.

## 8. Non-actions

- No D1, wrangler, deploy, commit, push, secret or `.env*` access.
- No installs, no subagents, no `project.mjs`.
- No edits to any source, test, Status, board, Tower, LANE_OPENER or Main Lane record.
- All suites and experiments ran in the session scratchpad. The one exception is a read-only `dq-seeds` run in the shared checkout to confirm its 32nd check; it wrote nothing, as `git status` shows.
- The Cloudflare docs were read in the built-in browser: the Workers limits, D1 limits, D1 pricing, Workers Logs and Observability pricing pages.
- The only file written is this report.
