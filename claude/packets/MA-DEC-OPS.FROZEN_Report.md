# MA-DEC-OPS.FROZEN — Report (Ops: held-with-progress holdings runs are not frozen + CLAUDE.md facts — build only)

```text
RUN:       r-20261203T193213Z-a85a (interactive, LANE_OPENER_v4 sha256 fc17f98b…b707 verified)
ROLE:      Operations Lead
CONTROL:   MA-DEC-OPS.FROZEN_Control_v1.md  9edc3895…c0e9 (verified)
TASK:      MA-DEC-OPS.FROZEN_Task_v1.md     5f086a74…a6a0 (verified)
BASE:      December-2026 4ef2203 = origin (verified); all 9 pinned records matched before work and again before commit
COMMIT:    f099080240a216dbd4453e656f1f0ead20d82d47, pushed; ls-remote origin December-2026 = f099080
OUTCOME:   Built and tested; NOT deployed. Ready for MA-DEC-OPS.FROZEN.REVIEW.
```

## Rule implemented (identical in all three files)
A run is **held-with-progress** when `detail.held` is set, the **last** `detail.per_etf` entry with `t === held` has `w > 0`, and `detail.stalled` is absent.
Such a run never counts toward either frozen branch:

- **Last-3-same-cursor branch:** all three runs must also be non-held-with-progress.
- **F4 branch:** the latest run must be non-held-with-progress.

A held run with `w = 0` or `null`, and any `stalled` run, still counts as no progress. Interpretation note for the reviewer: a held-with-progress run *breaks* the frozen condition; it is not filtered out of the run list. Filtering would let an older, already-reported run become "latest" for F4, and give the case a new dedupe marker. The holdings Worker clears `held` when it sets `stalled` (`holdings-pipeline.js:203–213`), so the `stalled` check is defence in depth.

## Part A — diffs (items 1–5)
1. **`App/Ops/src/lateness.js` `groupRuns()` run mapping:** adds `held = detail.held || null`, `held_w` = the `w` of the last `per_etf` entry with `t === held` (null if absent or not measured), and `stalled: !!detail.stalled`. `stalled` is the one field beyond item 1's two; item 2's own wording needs it. All three come from `detail`, which the run mapping already parses.
2. **`lateness.js` `jobState()`:** new `heldWithProgress(r) = !!r.held && r.held_w > 0 && !r.stalled`. Added `&& !heldWithProgress(r)` inside the last-3 `every()`, and `&& !heldWithProgress(last)` on F4. The comment is updated.
3. **`App/Ops/src/sweep-ext.js` `frozenBranches()`:** same predicate (`heldWithProgress(row)`, reads `row.detail` via the file's existing `parse`). The same two clauses are added to `cursor` and `f4`. Parity with `jobState()` is asserted in tests for all 5 cases.
4. **`App/Ops/src/etf-cycle.js` `frozen`:** same predicate on `latestRun.d` (already parsed). `frozen` now also requires `!heldWithProgress(latestRun.d)`.
5. Nothing else changed. Diff: 3 files, +31 / −6. No new D1 query: `L2_SQL` and the `holdingsCycle` query already select `detail`. No other job's behaviour changes: the predicate is false for any run without `detail.held`, and only `meridian-holdings` emits `held`. `ops-api.js` is untouched.

## Part B — tests
The five cases were added to all three named suites:

- **(i)** One head-held run with progress (cursor 0→0, attempted 20, progressed 0, BND w 31,500): no case.
- **(ii)** A held run with `w = 0`: case. `lateness.test.mjs` also checks `w = null`.
- **(iii)** Three consecutive held runs with progress, same cursor: no case.
- **(iv)** Three runs with the same cursor and no `held`: case (unchanged behaviour).
- **(v)** A `stalled` run, even with `held` and `w > 0` in its detail: no progress, so a case.

Where each suite checks them:

- **`lateness.test.mjs`:** `jobState(groupRuns(…))` for i–v, plus a `held_w` = last-entry check.
- **`heartbeats-contract.mjs`:** `cycleFrom(…).metrics.frozen` for i–v.
- **`sweep-contract.mjs`:**
  - `frozenBranches()` for i–v, with parity against `jobState()`.
  - **End to end through the real sweep handler**, with holdings as the only emitting job: `job_frozen` for `cf.meridian-holdings` is raised exactly for ii, iv and v, and not for i and iii.
  - One fixture fix during the build: the first draft put the three-run case on 4/11/18 Oct, and 4 Oct falls outside the sweep's 14-day lookback. It moved to 6/12/18 Oct.

**Negative control:** with the HEAD (pre-change) versions of the three source files, the new tests fail:

- lateness: 3 failures (i, iii, held_w);
- sweep-contract: 4 failures (unit i and iii; end-to-end i and iii — the old code raised a false `job_frozen`);
- heartbeats: 2 failures (i, iii).

The edited sources were restored and checked with `cmp`.

| Suite | Before | After |
|---|---|---|
| App/Ops/tests/lateness.test.mjs | 42/0 | **49/0** (+7) |
| App/Ops/tests/heartbeats-contract.mjs | 34/0 | **39/0** (+5) |
| App/Ops/tests/sweep-contract.mjs | 27/0 | **37/0** (+10) |
| admin-jobs-lateness 13 · boost-heartbeat-resilience 207 · cases-contract 66 · console-shell 12 · control-split 101/101 · dq-contract 68 · dq-page 19 · dq-seeds 32 · health-check 18 · invocations-subrequests 4 · migration-m1 29 · ops-a 41 · ops-console 58 · patch-rel 8 · schedules-contract 24 · sweep-ext-contract 34 | all pass, 0 failed | unchanged, all pass |
| App/ETF Refresh/tests/holdings-cursor.test.mjs | 9/9 | 9/9 |
| App/ETF Refresh/tests/ops-health.test.mjs | 26/26 | 26/26 |
| node --test tools/factory/test | 63/63 | 63/63 |

`ingest-contract.mjs` was skipped per the Control.

## Part C — CLAUDE.md (items 6–7)
6. **D1 line:** the soft-caps sentence is replaced verbatim with the Control's "Hard limits since 1 Sep 2026 … (DML-1203-1)." text.
7. **New DEPLOY_BRANCH sub-bullet** (after the `meridian-entities-api` bullet), verbatim: "Worker versions changed in December (Release Ledger December): meridian-control `0b832475-…f193` (rollback `c442209c…`), meridian-holdings `b12dc029-…049b` (rollback `888af088…`)."
   - The "Last updated" line now reads `2026-12-03 (MA-DEC-OPS.FROZEN)`.
   - Diff: +3 / −2 lines (one of the + lines is the new bullet). Nothing else changed.

## Part D — release prep (no deploy)
- **Live meridian-ops version (rollback target):** `d9c3c386-e6e1-45bd-afd9-26cc3a06d409`. It went live 2026-11-05T20:46:47Z as a Secret Change on top of the `7c0ad2e` code deploy `2af53666…`. Confirmed with `wrangler deployments status`.
  - Rollback: `npx wrangler rollback d9c3c386-e6e1-45bd-afd9-26cc3a06d409 -c App/Ops/wrangler-ops.toml`.
- **Dry run** (`--dry-run --outdir` under the session scratchpad, outside the repo) passed for the new source (exit 0) and for the HEAD source.
  - The bindings and vars output is identical: `env.DB (meridian-etf)` plus 14 environment variables.
  - `wrangler-ops.toml` is unchanged, and the bundle has no routes.
  - Secret names, read-only: `CF_ANALYTICS_TOKEN`, `CF_WORKERS_READ_TOKEN`, `OPS_INGEST_KEYS`. Unchanged; nothing was set.
- **Bundle size:** 146.83 KiB / gzip 38.98 KiB before → 147.87 KiB / gzip 39.28 KiB after (+1.04 KiB / +0.30 KiB).
- **Bundle contents:** 8 sources (`lateness`, `schedules`, `etf-cycle`, `dq-page`, `cases`, `sweep-ext`, `console-page`, `ops-api`).
  - `git diff 7c0ad2e HEAD` over those 8 files and the toml is empty, so this packet is the only code delta from what is live.
  - `b3a9be8` (SEC.FIX0.BUILD) touched only `control-api.js`, which belongs to meridian-control and is not in this bundle.

## Non-actions
- No deploy (non-dry-run) and no rollback. No D1 query or write.
- No change to other Workers, tomls, crons or secrets, the holdings source, the front end, `docs/`, or registry rows. No case clean-up.
- No `.env*` read or written.
- No Status, board, Tower, LANE_OPENER, config or Main Lane record edited. The pinned records were committed unedited, and the hashes were re-verified before the commit.
- `MA-DEC-OPS.FROZEN_Status.json` was not committed (not pinned).
- No `git add -A/./<dir>`, amend, reset, rebase, pull, force or delete. No subagents.
- This report is written after the commit, so it is uncommitted, as the Task orders.

## For the release (from CURSOR.REVIEW §7)
Deploy meridian-ops before or in the same window as holdings, ahead of Sunday 13 Dec. The first-Sunday check "no `job_frozen` case for a held-with-progress run" proves this change live.
