# MA-DEC-PREFLIGHT2 — R1 ends on a re-count, not on meta.changes; test gaps; R1 stop reported as progress — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead (ETF and Ops domain rules for their own files) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-PREFLIGHT2.REVIEW (light) — independent reviewer
APPROVED BY:  Founder — Start Approval in MA-DEC-PREFLIGHT2_Status.json. Deploys only in the go-live
PACKET:       MA-DEC-PREFLIGHT2 · Control v1 · usage class light · write owner Engineering Lead
```

## Sources
`MA-DEC-PREFLIGHT.REVIEW_Report.md` (sha prefix `35ae2d39`) §3 C3 and §4 N1–N4; DML-1206-3. Branch `December-2026`, HEAD `ce2a544` = origin. **Sunday: no D1.**

## What
1. **C3.** In `storeHoldings` (`App/ETF Refresh/src/holdings-pipeline.js` ≈ `:735–755`), stop relying on `meta.changes` to decide the stale rows are gone: after the chunk loop, re-run the existing (series, month) `COUNT`; if > 0, loop again under the same per-chunk pre-check, or return `budgetStopped` — never insert while stale rows remain. `meta.changes` may still be used for counting writes. Test: a mock reporting `changes: 0` (and one over-reporting) with rows left → no insert, no header.
2. **N1.** A behavioural test that pins the post-chunk guard (`:745–751`) after the last chunk.
3. **N2.** A boundary test for `>=` in the R1 pre-check.
4. **N3.** An F3 test: 302 with a valid-looking JSON body → null (fail-closed), on binding and URL paths.
5. **N4.** A run that only deleted stale rows (R1 budget-stop) must not raise `job_frozen`: report the delete as progress in the holdings heartbeat `detail` (e.g. `stale_rows_deleted`) and have the three Ops sites (`lateness.js`, `sweep-ext.js`, `etf-cycle.js`) treat `stale_rows_deleted > 0` as progress, the same way as the F1 tier exemption. Tests in both domains; no cross-domain import.

## Tests / checks
Each new test fails on `ce2a544` where it covers a code change (C3, N4); N1–N3 must fail under the corresponding mutation. Full suites green except the known `ops-a` docs-mirror item (and `fi-009-worker` only in archive trees). UIT re-pin (accepted set + new sha; negative experiment). Dry runs of meridian-holdings and meridian-ops: bindings/vars unchanged.

## Commit / prohibited / stop gates
One commit on `ce2a544`: changed sources, tests, re-pins, this Control and Task, pinned Main Lane records; push; no deploy. **Prohibited:** any D1, deploys, Cloudflare API calls, secrets, `.env*`, other Workers or routes, front end, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `ce2a544` or ≠ origin; pins differ; a fix needs a new table, route, cron or secret; any unexpected suite failure. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
