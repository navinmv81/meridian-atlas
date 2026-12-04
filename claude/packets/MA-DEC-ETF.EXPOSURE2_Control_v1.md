# MA-DEC-ETF.EXPOSURE2 — exposure read budget (b′), CUSIP trend bound (F1), smart apostrophes (F2) — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Engineering Lead under ETF Product Lead domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-ETF.EXPOSURE2.REVIEW — independent Architect review with ETF PL sign-off
APPROVED BY:  Founder — DML-1204-4 (go-live condition), DML-1204-5 (single go-live); Start Approval in MA-DEC-ETF.EXPOSURE2_Status.json. Deploys in the go-live (meridian-proxy, runbook step 4a)
PACKET:       MA-DEC-ETF.EXPOSURE2 · Control v1 · usage class medium · write owner Engineering Lead
```

## Source
`claude/packets/MA-DEC-ETF.EXPOSURE.REVIEW_Report.md` §5 option (b′), §8 F1, F2, F3. Branch `December-2026`, HEAD `0d0ff32` = origin.

## What (`App/ETF Refresh/src/index.js`, the `/api/etf-exposure` route and helpers only)
1. **(b′) Metered miss budget.** On a cache **miss** only (hits untouched): one primary-key read of today's counter before computing; if the day's metered rows ≥ `EXPOSURE_DAILY_ROWS_BUDGET` (constant, **1,500,000**, i.e. 30% of the 5M/day hard limit), refuse with **503** `{ok:false,error:"busy: exposure search is resting until 00:00 UTC — try a recent search or later"}`, `Retry-After` = seconds to 00:00 UTC, not cached. Otherwise compute, then one UPSERT adding the statement's `meta.rows_read` (fall back to a fixed estimate of 250,000 if `meta` is absent) to the counter. Counter: `holdings_pipeline_state` key `exposure_rows_YYYY-MM-DD` (UTC date; sorts before `offset_`, invisible to rollback R0 — confirm). A counter read/write failure must **fail closed for the uncached path** (503, not compute) and never break cache hits. Stale counter keys: no clean-up needed in December (one row per day); note it.
2. **F1 — CUSIP trend bound.** The trend's CUSIP branch must respect the same bound as the other identity branches: cap the number of rows it may read (e.g. skip the CUSIP path, or limit per CUSIP, when its estimated rows exceed the cap); placeholder-like CUSIPs (`000000000`, `999999999`, all-same-digit, non-alphanumeric) excluded. Prove with the review's E3 case (1 hit → ≥ 20,001 rows today) that the read is now bounded.
3. **F2 — smart apostrophes.** Map U+2018/U+2019 (and U+02BC) to `'` before validation and before keying.
4. **Cache generation** `EXPOSURE_CACHE_GEN` → `x2`. Response shapes unchanged otherwise; `x-exposure-cache` header kept; add `x-exposure-budget: <used>/<budget>` on misses (for release verification).

## Tests (under `App/ETF Refresh/tests/`)
Budget: under budget computes and adds `rows_read`; at/over budget → 503 + Retry-After, nothing computed, nothing cached; cache hit served even when over budget; counter read error → 503 on miss, hit still served; day rollover uses a new key. F1: E3 case bounded; placeholder CUSIPs ignored. F2: `L’OREAL`, `O’REILLY` accepted and keyed as `L'OREAL`. Golden: all 22 golden queries still byte-equal (gen bump changes keys, not bodies). Mutation check against `0d0ff32`. All suites green (ETF Refresh, uit, Corporate Atlas, Ops minus `ingest-contract.mjs`, factory).

## Checks
EXPLAIN (0 rows) for the counter read/UPSERT and any changed trend SQL; writes per miss stated (≈ 2–3); dry run of meridian-proxy; bindings/vars/routes unchanged.

## Commit
One commit on `0d0ff32`: changed source and tests, this packet's Control and Task, the Main Lane records pinned in the Task. Push `December-2026`. No deploy.

## Prohibited
D1 table reads or writes (EXPLAIN and system tables only, ≤ 500 rows); deploys; other routes/Workers; front end; secrets, `.env*`; Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned); `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete; subagents. Not on Sunday for any D1 call.

## Stop gates
Lock; HEAD ≠ `0d0ff32` or ≠ origin; a pinned record differs; a golden body changes; any suite failing; the budget cannot fail closed. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
