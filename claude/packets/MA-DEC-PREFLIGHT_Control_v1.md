# MA-DEC-PREFLIGHT — the code fixes required before go-live — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead (ETF, Entities and Ops domain rules each for its own files) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-PREFLIGHT.REVIEW — independent Architect review
APPROVED BY:  Founder — Start Approval in MA-DEC-PREFLIGHT_Status.json. Deploys only in the go-live
PACKET:       MA-DEC-PREFLIGHT · Control v1 · usage class heavy · write owner Engineering Lead
```

## Sources
`MA-DEC-HLD.DAYS.REVIEW_Report.md` (sha prefix `817c8047`) §1 Q8 and §3; `MA-DEC-OPS.SECURE.REVIEW_Report.md` N1; DML-1205-8, DML-1206-1. Branch `December-2026`, HEAD `a3473f1` = origin. **Today is Sunday: no D1 of any kind (no EXPLAIN).**

## What (five fixes, each with a test)
1. **R1 — budget-checked orphan delete** (`App/ETF Refresh/src/holdings-pipeline.js` `storeHoldings`, ≈ `:695–703`). Before deleting rows of a (series, month) on a first visit, read the count (indexed). If `writesToday + n × 10 ≥ limit`, return budget-stopped without deleting. Otherwise delete in ≤ 1,000-row chunks, counting and checking the guard after each chunk. Show the new statement's index from the existing live-schema EXPLAIN evidence in prior reports, or mark "EXPLAIN at go-live step 0" — do not run D1. Keep header-last and resume semantics.
2. **R2 — non-cron-day limit 15,000** (`DAILY_WRITE_LIMITS`): Sun 80,000; Wed/Fri 55,000; Mon/Tue/Thu/Sat 15,000. Update holdings-days (1) and the report's projection delta.
3. **F1 — Ops frozen exemption for tier runs** (`App/Ops/src/lateness.js` ≈ `:196–203`, `sweep-ext.js` `frozenBranches()`, `etf-cycle.js` `frozen`): a run whose heartbeat `detail.tier` is non-empty and `items_progressed > 0` is progress, not frozen. One shared helper if the three sites can use it without breaking domain boundaries (Ops files only).
4. **F3 — service binding for `d1-today`** (`App/Corporate Atlas/wrangler-entities-enrich.toml` add `[[services]] binding = "OPS" service = "meridian-ops"`; `entities-enrich.js` `analyticsWritesToday`): call `env.OPS.fetch("https://ops/api/ops/cf/d1-today", { redirect: "manual" })` when bound, the URL as fallback, `redirect: "manual"` on both; a 3xx/4xx/5xx or bad body reads as "no data" (fail closed, as today). Confirm in the report that the route has no in-Worker auth that a binding call would fail.
5. **SECURE N1 — `deadmanPing` never throws** (`entities-enrich.js`): wrap its body in try/catch, return false; test that a synchronous throw inside it does not fail the enrich run.

## Tests / checks
A test per fix that fails on `a3473f1` (mutation check). All suites green except the known `ops-a` docs-mirror item. UIT guard re-pin if `holdings-pipeline.js` slice changes (accepted set + new sha; negative experiment). Dry runs (no deploy) of meridian-holdings, meridian-entities-enrich (binding shows `OPS`) and meridian-ops: bindings/vars otherwise unchanged. Update the go-live checklist text **only in the report** (§ "go-live inputs"): versions to record, F2/F5/F6/G-CPU steps from DAYS.REVIEW §4.

## Commit / prohibited / stop gates
One commit on `a3473f1`: changed sources, toml, tests, re-pins, this Control and Task, pinned Main Lane records; push; no deploy. **Prohibited:** any D1 (today is Sunday), deploys, Cloudflare API calls, secrets, `.env*`, the exposure route, front end, other Workers, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `a3473f1` or ≠ origin; pins differ; a fix needs a new table, route, cron or secret; a fix crosses a domain boundary (imports between domain files); any unexpected suite failure. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
