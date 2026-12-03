# MA-DEC-HLD.CURSOR — Report (build, not deployed)

```text
PACKET:    MA-DEC-HLD.CURSOR · Control v1 (c4aed4e2…a96a8) · Task v1 (61601351…a8b5)
RUN:       r-20261202T204357Z-0cbf (interactive, LANE_OPENER_v4)
ROLE:      Engineering Lead under ETF PL domain rules
BRANCH:    December-2026 · base b3fb4ad (= origin) → commit 4ef2203 (pushed, ls-remote = 4ef2203)
OUTCOME:   Items 1–7 done, all suites green, dry run clean. No deploy, no D1, no wrangler beyond the dry run.
```

Preconditions: no `.git/*.lock`; HEAD = origin = `b3fb4ad093b5…`; the four pinned records matched the Task's sha256 at start and again before the commit, and are committed unedited.

## 1. Diff summary (`App/ETF Refresh/src/holdings-pipeline.js`, line numbers are the new file)

| Item | Change |
|---|---|
| **1. Cursor by series** | `:22–30` new constants: `etf_cursor_series`, `etf_cursor_stall`, `stall_` prefix, `STALL_RUNS = 3`, plus the subrequest note. `:118–130`: one `SELECT key, value … WHERE key IN ('etf_offset','etf_cursor_series','etf_cursor_stall')` replaces the single `etf_offset` read. `resolveCursor()` (`:261–271`, exported) finds the saved series in today's `ORDER BY net_assets DESC NULLS LAST` list (`:113`). If unset or not found, it falls back to `etf_offset` clamped to `0…total−1` and logs it (`:126–129`); the fallback reason (`unset` / `missing`) goes into the summary. At the end, `:226–230`: the positions moved past are contiguous, so `offset + completedCount` is the first unfinished fund. Its `series_id` is saved as `etf_cursor_series`, and `etf_offset` is still written (= that position, or 0 on wrap) for the heartbeat and Ops views. `runHoldingsPipeline` is now exported (`:83`) for the tests; the Worker's `default` export is unchanged. |
| **2. Hold on a partial fund** | `:180–190`: `processEtfHoldings` returns `{done, rows, noFilings}`. On `done === false` the loop records `held = {etf, rows}` and `break`s, so no further fund starts this run and the cursor stays on it. The next run resumes it first from its `offset_<ticker>_<month>` key. The old `:163` comment was replaced with one that describes this. The doc comment for `processEtfHoldings` is at `:281–282`. |
| **3. Stall breaker** | `:199–223`: if the held fund wrote 0 rows (`nextOffset − insertOffset`), its count in `etf_cursor_stall` (`{"s":series,"n":k}`) goes up. A hold with progress resets it to 0. A run that never reached the fund (for example, the write guard stopped first) leaves the count as it is. At `n = 3` the breaker writes `stall_<series>` = `{"at","runs","ticker"}`, counts the fund as an error (`errors++`), moves the cursor past it, clears the count, and reports `stalled: {t, s}` in the summary and in the heartbeat `detail.stalled`. All writes go through the existing `setPipelineState` INSERT OR REPLACE. There is **no new SQL write statement**: the count is cleared by writing `''`, not by a DELETE. |
| **4. No-filing funds advance** | `:298–303`: when EFTS returns no hits, the function logs `no_filings: <ticker> (<series>)` and returns `{done:true, rows:0, noFilings:true}`. Before, it returned `undefined`, which never counted as complete. The summary carries `no_filings: [tickers]` and `detail.no_filings` (≤ 20). How SPY, DIA and MDY are loaded is unchanged (HLD-04). |
| **5. Latest filing only** | `:3`: `REPORT_MONTH_LOOKBACK` 2 → 1. Month selection is otherwise unchanged (same sort, same skip-if-complete). |
| **6. Unchanged** | `DAILY_WRITE_LIMIT`, `MAX_BATCHES_PER_RUN`, `PIPELINE_BATCH_SIZE`, `D1_BATCH_SIZE`; `storeHoldings` is **byte-identical** (slice sha `433d13c4…665b` is the same in HEAD and the new file, and is now pinned by the guard). Also unchanged: every SQL write statement, `checkHold`, `/run` auth, `scheduled()`, the cron, the toml, and the index set. `holdingsEvent` (`:1059–1063`) only adds `held`, `stalled`, `no_filings` and `cursor_fallback` **inside** `detail`. Stranded NULL-status months and the six orphaned `offset_*` keys are **not** cleaned up. |
| **7. Subrequests** | See §2. |

File sha256: `b504fb9f56f6a3feaf07fab87b30a28e87b55b621e2fceef22014e5ed0c30839` (was FIX0 `43d16365…d5a5`). Diff: +129 / −29 lines across the two source/test-guard files.

## 2. Subrequests per run (before → after)

**Header model** (`:10–17`, which sized `MAX_BATCHES_PER_RUN = 35`; each D1 batch counts as 1):

- Fixed overhead per invocation goes from 8 to 9 (+1, the `etf_cursor_series` save). The cursor read is still one query (an IN query instead of a single key), so it adds nothing.
- A zero-progress hold adds +1 (`etf_cursor_stall`), and a stall run adds +2 (that key and `stall_<series>`). Those runs insert no rows.
- Worst case, a big fund at the batch cap: about 47 → 48. That is ≤ 50.
- A partial fund now ends the batch, so no later fund's cost (about 5–8 each) follows it.

**Measured in the test harness**, counting every D1 call (`run`, `first`, `all`, and each `batch` as 1) plus every fetch. The "before" column is the HEAD file run under the same harness.

| Scenario | Before (HEAD) | After |
|---|---|---|
| Empty list (pure fixed overhead) | 8 | 9 |
| Two new small funds | 42 | 43 |
| Two funds already complete | 18 | 19 |
| A 4,000-row fund goes partial, with one fund after it | 138 | **122** |

**Reviewer note.** The measured big-fund count is above 50 both before and after. That comes from the pre-existing per-batch counter read and write in `storeHoldings` (MA-AUG-004 Fix 2): 35 × 3 calls. This packet did not change it. Production ran 35-batch funds (for example MBB on 15 Nov, 3,500 rows), so in practice the platform does not cap D1 binding calls at 50 as the header assumes. This packet's own addition stays within the header model, and it lowers the measured worst case. I treated the "> 50" stop gate as applying to this change's own count under the header model, and did not stop. **ETF PL / Architect: please confirm that reading.**

## 3. Tests: before → after (`ingest-contract.mjs` skipped both times)

| Suite | Before | After |
|---|---|---|
| Ops/admin-jobs-lateness.test | 13/13 | 13/13 |
| Ops/boost-heartbeat-resilience | 207/207 | 207/207 |
| Ops/cases-contract | 66/66 | 66/66 |
| Ops/console-shell | 12/12 | 12/12 |
| Ops/control-split | 101/101 | 101/101 |
| Ops/dq-contract | 68/68 | 68/68 |
| Ops/dq-page | 19/19 | 19/19 |
| Ops/dq-seeds | 32/32 | 32/32 |
| Ops/health-check.test | 18/18 | 18/18 |
| Ops/heartbeats-contract | 34/34 | 34/34 (incl. the ETF-PL C-1 static check: measurement read after every `etf_offset`/`last_run_status` save) |
| Ops/invocations-subrequests | 4/4 | 4/4 |
| Ops/lateness.test | 42/42 | 42/42 |
| Ops/migration-m1 | 29/29 | 29/29 |
| Ops/ops-a.test | 41/41 | 41/41 |
| Ops/ops-console.test | 58/58 | 58/58 |
| Ops/patch-rel.test | 8/8 | 8/8 |
| Ops/schedules-contract | 24/24 | 24/24 |
| Ops/sweep-contract | 27/27 | 27/27 |
| Ops/sweep-ext-contract | 34/34 | 34/34 |
| ETF Refresh/tests/ops-health.test | 26/26 | 26/26 |
| **ETF Refresh/tests/holdings-cursor.test (new)** | — | **9/9** |
| ETF Refresh/uit/tests/uit-build.test | 12/12 | 12/12 |
| `node --test tools/factory/test` | 63/63 | 63/63 |

**New `holdings-cursor.test.mjs`.** It runs the real `runHoldingsPipeline` on `uit/lib/recording-d1.mjs` over node:sqlite, with `fetch` stubbed for EFTS and the XML.

- (a) Partial BIG (4,000 rows) holds the cursor; CCC is not started; the next run resumes BIG first from 3,500, completes it, then CCC, and the pass wraps.
- (b) A UIT-style load puts 2 funds ahead of the cursor and 1 behind it. The run starts exactly at F20 (resolved position 22, where the old positional cursor would have re-checked F18). Nothing is skipped or re-checked, and the new funds are picked up next pass.
- (c) A removed series falls back to `etf_offset` (`missing`); an unset series with offset 99 is clamped to the last fund (`unset`); edge cases of `resolveCursor` are covered.
- (d) Three zero-progress holds lead to a stall: `stall_<series>` is written, the error is counted, the cursor moves past, and `detail.stalled` is set with detail ≤ 2 KB. A hold with progress resets a count of 2 and never stalls (a 7,200-row fund over 3 runs).
- (e) An EFTS no-hit (SPY `C0000884394`) is done for the pass, gives `no_filings: ['SPY']`, and the event reports `success`.
- (f) With two new filings, only the newest XML is fetched. Once the newest is complete, the previous one is not fetched either.
- (g) 25 funds: 20, then 5, then `complete:5ok:0err`, `etf_offset` 0, cursor = first series, `cursor.after` = `complete:25`.
- (h) At the limit: `skipped: budget` and the cursor is untouched. Crossing the limit mid-batch: the next fund is not started and the cursor stays on it.
- A subrequest probe records the numbers in §2.

The zero-progress hold is simulated by a concurrent writer that takes the day's budget between the per-ETF guard and the mark-complete pre-check. That is the only real path to a 0-row partial.

**Mutation check.** The same test file run against the HEAD pipeline (`PIPELINE_SRC=<copy>`) fails 8 of 9. Only the subrequest probe passes.

## 4. UIT hash guard (`uit/tests/uit-build.test.mjs`)

- `CURSOR_PIPELINE_SHA = b504fb9f…0839` is added. The accepted set is now {UIT `7f51ab7a…`, FIX0 `43d16365…`, CURSOR}, with comments citing MA-DEC-HLD.CURSOR.
- The CURSOR file cannot be rebuilt into the UIT file. So, in every state, the guard now pins the `storeHoldings()` slice (`STORE_HOLDINGS_SLICE_SHA = 433d13c4…665b`), which is the only function the UIT apply SQL depends on.
- The summary provenance check still asserts `pipeline_sha256 === UIT_PIPELINE_SHA`. The UIT/FIX0 rebuild path is unchanged.

**Negative experiment** (temp copy via `PIPELINE_SRC`; the repo file was not touched, and its sha was re-checked afterwards):

| Copy | Result |
|---|---|
| Exact copy | 12/12 |
| One trailing newline added (`922576d5…`) | 10/12 (both guard tests fail) |
| One space added inside `storeHoldings` (`924c5a39…`) | 10/12 (both guard tests fail) |

## 5. Dry run

`npx wrangler deploy --dry-run --outdir <scratchpad>/dry -c "App/ETF Refresh/wrangler-holdings.toml"` (wrangler 4.96.0):

- Bindings: `env.DB (meridian-etf)`, `OPS_INGEST_URL`, `OPS_EMITTER = "holdings-cf"`. Identical to FIX0.
- The toml is unchanged against HEAD (`crons = ["0 4 * * sun"]`).
- Bundle: **23.54 KiB / gzip 7.33 KiB** (FIX0: 20.09 / 6.25).

## 6. What the ETF PL reviewer should look at first

1. **Ops `frozen` signal.** `App/Ops/src/etf-cycle.js:20` flags `frozen` when `cursor_before === cursor_after`. A big fund held at the head of the batch (for example AGG, about 4 runs) now produces exactly that on runs that *do* make progress. `detail.held` tells the two cases apart, but the Ops rule does not read it yet. Ops is out of this packet's scope; it may need a follow-up before or with the holdings release.
2. **The stop-gate reading in §2** (measured count > 50 is pre-existing and not added to; header model 47 → 48).
3. **Throughput.** Hold-on-partial means a week with one big fund at the head can process only that fund, by design (C1b D1). Combined with lookback 1, the backlog still clears filing by filing.
4. **Lookback 1 and resume keys.** If a newer filing appears while a fund is held, the next run starts the newer month from row 0 and the older key is orphaned. This is the D1a semantics. The six existing stranded months and keys (DATA2 §4) are still there and are left for the separate ETF PL-signed data action.
5. **Stall keys persist.** `stall_<series>` records the latest stall and is not cleared automatically. On the next pass the fund is tried again from its resume key.

## 7. Non-actions

- No deploy, rollback or wrangler command other than the dry run.
- No D1 query or write.
- No other source file, toml, cron or secret was touched.
- Not touched: `uit/apply`, `uit/cache`, `uit/seed`, `uit-nport-load.mjs`, front end, `docs/`, `.env*`.
- Not edited: Status, board, Tower, LANE_OPENER, config, Main Lane records (the 4 pinned records were committed unedited).
- No `git add -A`, amend, reset, rebase, pull or force.
- No subagents.
- Scratch copies (the HEAD and negative-experiment copies, and the dry-run output) live only in the session scratchpad.
