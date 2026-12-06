# MA-DEC-PREFLIGHT2.REVIEW — Report (independent light review of `9006cbe`: R1 re-count, N1–N4)

```text
PACKET:     MA-DEC-PREFLIGHT2.REVIEW · Control v1 (a353fa6d…ede1) · Task v1 (f481272d…9809) — both match _Status.json
RUN:        r-20261206T104039Z-fa62 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   Independent reviewer, ETF PL + Ops view (did not build MA-DEC-PREFLIGHT2)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD = origin/December-2026 = 9006cbe88857… ·
            pins matched: Decisions Log 6dcd9156…9c1b, PREFLIGHT2_Report b1c44ddd…5e37 (prefix b1c44dddf6decb30 ✓), PREFLIGHT2_Status 25de00f7…8888
SCOPE:      diff ce2a544..9006cbe (code: holdings-pipeline.js, Ops lateness/sweep-ext/etf-cycle; tests; UIT re-pin), build report,
            PREFLIGHT.REVIEW §3 C3 and §4 N1–N4
ACTIONS:    read + tests only. Tests and mutations ran in a `git archive 9006cbe` tree in the session scratchpad (outside the repo);
            fi-009-worker and uit-build were also run in the repo tree (read-only; `git status` line count unchanged before/after).
            No D1, no deploy, no Cloudflare call, no secret, no .env*, no subagent, no edit except this report.
VERDICT:    PASS_WITH_NOTES. No new go-live condition. PREFLIGHT.REVIEW C3 is closed by the fix. C1 and C2 carry forward unchanged.
```

## 1. Summary

- **C3 is fixed.** The stale-row delete now ends on a COUNT re-run, not on `meta.changes`. The only way out of the block into the insert is a re-count of 0. A pass that deletes nothing stops the fund without inserting, so the loop always ends.
- **N4 is fixed.** `stale_rows_deleted` is computed from counts, not from the meter. It reaches the heartbeat on every return path. All three Ops sites treat only `> 0` as progress.
- **N1–N3:** each new test fails under its mutation. My own 11 mutations were all caught by behavioural tests, without relying on the UIT sha pin.
- **The FIRDS "[writes unchanged]" flake:** it did not recur in 29 runs. The likely cause is test-harness timing (a 2 s ingest-POST ceiling against an in-process test server), not a data defect. It does not block go-live. See Q4.

## 2. Answers

### Q1 — C3 (R1 ends on a re-count): PASS

**No path inserts or writes the header while stale rows remain.**
- The block is `holdings-pipeline.js:725–785`. There are four exits:
  - **Pre-check stop** (`:743–748`) → `stopped()`. No key, no insert.
  - **Post-chunk guard stop** (`:765–770`) → `stopped()`.
  - **No-progress stop** (`:776–781`) → `stopped()`.
  - **Re-count is 0** (`:774–775`) → `break` → insert.
- `stopped()` (`:735–738`) always returns `budgetStopped: true`. `processEtfHoldings` returns on it before any key save or insert (`:565`).
- The `break` at `:772` only ends a *pass*. The decision is always the re-count at `:774`.
- The header INSERT (`:907`) is after the insert loop, so it is reachable only through the `:775` break.
- **Old trap closed.** The inner `staleLeft -= changes` can still go wrong when the meter lies, but the outer re-count replaces `staleLeft` with the real number.
- **Tests:** C3 (1) `changes: 0`, C3 (2) `changes: 5000` and C3 (3) no-op delete all assert "every DELETE before the first insert, no stale row left / no header".

**The loop always ends.**
- **Inner loop.** Each iteration either returns, or lowers `staleLeft` by `changes`. If `changes` is below the chunk size (including 0 or NaN → `|| 0`), the pass breaks. Otherwise `staleLeft` falls by ≥ 1,000, so it reaches ≤ 0 and breaks.
- **Outer loop.** A pass that continues needs `count < passStart` (`:776`). The count is a non-negative integer, so the number of passes is at most `staleFirst + 1`.
- If the count never reaches 0 (a no-op DELETE), the first pass that removes nothing returns `budgetStopped`. My "no-progress stop removed" mutation was caught by C3 (3): the mock's 50-call bound tripped instead of a hang.

**Index and read cost.**
- **Index.** The re-count is byte-for-byte the same `SELECT COUNT(*) … WHERE series_id = ? AND report_month = ?` as before (`:727–729`). It uses the `idx_holdings_series_month` predicate from the prior EXPLAIN evidence. **C1 (EXPLAIN at go-live step 0) still covers it.** No new statement text was added.
- **Read budget.** The pipeline has no read meter. Only writes are budgeted, and none is added. The extra reads are small:
  - **Truthful D1:** + 1 COUNT per first visit, reading ≈ 0 rows (it returns 0).
  - **Stop after a chunk:** + 1 COUNT of the rows left.
  - **Worst case (meter always reports 0):** one pass per 1,000 rows, each re-count reading what is left. That is ≈ 13 counts and ≈ 90k index rows for a 13k-row month. This is about 2% of the 5M/day account limit, so it is a note, not a risk.
- **D1-call bound** (PREFLIGHT.REVIEW Q1, < 1,000 calls) still holds. Each chunk now costs at most 4 calls (DELETE, counter read, counter upsert, COUNT), and chunks are still bounded by the budget.
- **No-stale case.** A first visit with `staleFirst = 0` still runs the header DELETE and a no-op chunk DELETE, as before. It now also runs one re-count. That costs nothing to safety; see N-a.

### Q2 — N4 (delete reported as progress): PASS

- **Value from counts, not the meter.** `staleDeleted` is `staleFirst` when the re-count reaches 0 (`:784`), or `staleFirst − COUNT` on a stop after at least one chunk (`:736`). It is 0 on a stop before the first chunk. A lying meter therefore cannot invent progress.
- **Every return path carries it.**
  - `storeHoldings`: the stops via `stopped()`, the pre-header return (`:892`), and the final return (`:963`).
  - `processEtfHoldings`: the budget-stop path (`:565`), done (`:572`) and partial (`:577`), with destructuring default `= 0` (`:558`).
  - Paths that never reach `storeHoldings` (no filings, no match) carry no field. `visit()` reads it as `res.staleDeleted || 0` (`:239`).
  - **One gap.** On a *thrown* error after a delete, the count is lost. That run already counts the fund as progressed (errored funds count, `:221`), so it is never judged frozen for that reason. Note N-b.
- **The run summary carries it.** `stale_rows_deleted: staleRowsDeleted` (`:369`). `holdingsEvent` adds it to `detail` only when it is `> 0` (`:1402`).
- **Ops treats only `> 0` as progress.** `staleDeleteProgress` (`lateness.js:205–207`) is `Number(detail.stale_rows_deleted) > 0`. It is used in:
  - `lateness.js:178/208` (cursor×3 branch and F4 branch, through `progressRun`);
  - `sweep-ext.js:39`;
  - `etf-cycle.js:31`.
  My `> 0 → >= 0` mutation is caught (2 fails).
- **A truly stuck run still raises `job_frozen`.** With 0 deleted, the field is absent, so all three sites behave as before. N4 (3) asserts this.
  - **Can it mask a real stall?** Rows deleted are permanent, so a month can report progress only while its count is falling. After that the fund either inserts or stops with 0 deleted, which is frozen again.
- **Detail ≤ 2 KB.** One integer field. Ingest refuses detail over 2 KB (`ops-api.js:671`), and N4 asserts ≤ 2 KB on the delete-only event.
- **No cross-domain import.**
  - `sweep-ext.js:16` and `etf-cycle.js:11` import only `./lateness.js`.
  - `lateness.js` has no import.
  - The pipeline imports only `./ops-heartbeat.js` (`:83`).
  - `preflight-f1` F1 (6) is re-pinned to the exact two-name import line.
- **Deploy order is stated.** Build report §4 says the field works only once both meridian-ops and meridian-holdings are live. PREFLIGHT §4 deploys Ops at step 1, before holdings at step 4. Until step 4, PREFLIGHT.REVIEW N4's go-live note still applies. I agree.

### Q3 — N1–N3 (and C3/N4) tests fail under their mutations: PASS

Mutations were run in a scratch copy of `9006cbe`. Each pipeline mutation was run against `holdings-days.test.mjs` only, so the UIT sha pin does not count towards the result.

| Mutation | Failing tests |
|---|---|
| N1: post-chunk guard → `if (false)` | 1 |
| N2: pre-check `>=` → `>` | 1 |
| C3: re-count ignored (`staleLeft = 0`) | 3 |
| C3: no-progress stop removed | 1 (ends on mock bound, no hang) |
| N4: on-stop re-count removed (`staleDeleted` stays 0) | 2 |
| N4: field dropped from `holdingsEvent` | 1 |
| N3: F3 `!r.ok` → `r.status >= 400` (`entities-enrich.js:68`) | 1 (`preflight-enrich`) |
| N4: rule `> 0` → `>= 0` | 2 |
| N4: `lateness.js` drops `stale_progress` | 2 |
| N4: `sweep-ext.js` drops the rule | 3 |
| N4: `etf-cycle.js` drops the rule | 3 |

**11/11 caught.** The `inflateDeletes` harness fix (unwrapping for `batch`) is correct and needed. Without it the N1 test could not reach an insert.

### Q4 — FIRDS `firds-ops-seed` "[writes unchanged]": flaky test, not a defect; not a go-live blocker

**Re-runs.** No failure in 29 runs of `9006cbe`:
- 8 runs in isolation (9/9 each);
- 18 runs as 6 concurrent copies × 3 rounds;
- 3 full Entities suites. Each of these had 264 pass, 1 fail, 26 skip, and the one fail is `fi-009-worker`, which needs `.git` history that a `git archive` tree lacks. It passes in the repo tree (1/1), as OPS.JOBS.REVIEW already recorded.

**Likely cause: test-harness timing.**
- The new seed posts its `start` and terminal events to Ops through `lib/ops-outbox.mjs`, with a hard **2 s ceiling** (`scripts/firds-local-seed.mjs:101`, `ops-outbox.mjs:62`). The `start` event is sent without waiting (`:154`).
- In the test, the "Ops" is a real `ops-api.js` behind an HTTP server in the *same* `node --test` process (`firds-ops-seed.test.mjs:185–199`).
- "[writes unchanged]" is the first test that touches that server, so its first request is the cold one. The build measured it at 2.3 s under a full parallel suite. If that request passes 2 s, the seed spools the event, and the test's ingest assertions (`recv` = `[start 201, success 201]`, two `HTTP 201` heartbeat lines) fail.
- **Demonstration.** In a scratch copy with the ceiling forced to 1 ms, "[writes unchanged]" fails with `actual [['success', 201]]` (start spooled). Its earlier assertions still pass: the same write statements and the same final rows.
- **Not captured.** The build kept no failing output, so this cause is not proven. It is the only clock-dependent path I found: no clock values go into the SQL, and the parser's wall-clock cap is 30 min.

**Must it be fixed before go-live?** No.
- PREFLIGHT2 does not touch the FIRDS files. They last changed in `9281c50`.
- In production, a timed-out event is spooled and replayed by design (OPS.JOBS). The data path (writes and rows) does not depend on it.
- **Later (test-only).** Warm the test server before the first seed run, or let the test pass a larger ceiling. Note N-c.

### Q5 — Suites and UIT re-pin: PASS

**Suites** (scratch `git archive 9006cbe`, Node v24):
- **ETF** (`tests/*` + `uit/tests/*`): 105/105.
- **Ops `*.test.mjs`:** all pass except `ops-a` `[REL.GO M-2] docs/ mirror → ["ma-etf.js","ma-ops.js"]`. This is the known item.
- **Entities:** 264 pass, 26 skip. The only fail is `fi-009-worker` in the archive tree (environment), and it passes in the repo.

**UIT re-pin.**
- `holdings-pipeline.js` sha256 on disk is `a66883a4…ca24`, equal to `PREFLIGHT2_PIPELINE_SHA` (`uit-build.test.mjs:67`).
- `uit-build` is 13/13 in the repo tree.
- The self-verifying PREFLIGHT block fixture and the undo chain are covered by that suite, which passed.

## 3. Go-live conditions

- **None new.** PREFLIGHT.REVIEW **C3 is closed** by the fix. The optional post-delete check "stored COUNT = `holdings_count`" stays a cheap confirmation, not a condition.
- **C1** (EXPLAIN at step 0, covering the same COUNT statement now also run after each pass) and **C2** (enrich deploy window and `env.OPS` binding) carry forward unchanged.
- **N4 timing.** `stale_rows_deleted` suppresses a false `job_frozen` only after both Ops (step 1) and holdings (step 4) are live. Before step 4, keep PREFLIGHT.REVIEW N4's go-live note.

## 4. Notes (none blocks)

- **N-a.** The `staleFirst = 0` first visit costs one extra COUNT read, plus the no-op chunk DELETE it already ran before. An `if (staleFirst === 0)` short-cut (header DELETE only) would save both. This is a nit, and it would need a UIT re-pin.
- **N-b.** A throw after some deletes loses `staleDeleted` for that run. Harmless, because an errored fund already counts as progressed.
- **N-c.** FIRDS test timing (Q4): a test-only hardening for a later packet. If it fails again, keep the full TAP output.
- **N-d.** With a meter that always reports 0, the re-count reads add up to about n²/2,000 index rows. That is ≈ 90k for 13k rows. It is not metered by the pipeline but is well under the account read limit.

## 5. Sign-offs

- **ETF PL:** C3 and N1–N3 accepted. The holdings code is ready for go-live step 4, subject to C1.
- **Ops:** N4 accepted. The three sites agree, a genuinely stuck run still raises `job_frozen`, and there is no cross-domain import.

## 6. Non-actions

- No D1, Cloudflare API call, deploy, secret, `.env*` or subagent.
- No edit except this report. No commit, no push.
- Not touched: Status, STATUS_BOARD, the Control Tower, LANE_OPENER, Main Lane records, `13F Seed/gleif-seed.js`, `_to_delete/`.
- Scratch trees and mutants are in the session scratchpad, outside the repo.
