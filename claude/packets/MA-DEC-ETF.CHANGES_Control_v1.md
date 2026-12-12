# MA-DEC-ETF.CHANGES — make Changes, Overlap and Compare cost bounded reads (measured) — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-12
EXECUTED BY:  Engineering Lead under ETF PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-ETF.CHANGES.REVIEW — independent, **measures** cost (audit §5.1); then the C-9 route inventory (separate lane)
APPROVED BY:  Founder — DML-1212-3 (fix inside the release), DML-1212-7 (plan); Start Approval in MA-DEC-ETF.CHANGES_Status.json
PACKET:       MA-DEC-ETF.CHANGES · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6)
- **C-1 artefact quotes** (HEAD `1d58e8f`, `App/ETF Refresh/src/index.js`):
  - `/api/etf-changes` (`:686–789`), new positions `:722` `AND (p.cusip = c.cusip OR (p.cusip IS NULL AND p.security_name = c.security_name))` inside `NOT EXISTS`; exited positions `:737` (same shape reversed); weight changes `:758` self-`JOIN … OR (c.security_name = p.security_name AND (c.cusip = '000000000' OR c.cusip IS NULL))`.
  - `/api/etf-overlap` (`:792–`) self-`JOIN` with `:837` `OR (a.security_name = b.security_name AND (…))`, `GROUP BY a.security_name`.
  - `/api/etf-compare` (`:899–1021`) pairwise overlap `:1001` the same `OR` shape.
  - Cost evidence: D1 insights 12 Dec — the three Changes queries read 467.1M / 332.98M / 60.8M rows over 6 / 5 / 1 calls (DML-1212-2; `MA-DEC-GOLIVE_Report_stop2.md` §3). Overlap/Compare: **not measured** — that is this packet's job.
  - Indexes on `fund_holdings_monthly` (`ma-dec-hld-cost-0-live-schema.sql:54–58`): `idx_holdings_series_month (series_id, report_month)`, `idx_holdings_cusip (cusip, report_month)`, `idx_holdings_security`, `idx_holdings_month`, `idx_holdings_status_series_month`. `idx_holdings_cusip` is on the January drop list (COST.CR) — if this packet uses it, say so (C-5).
  - Workers Free CPU limit per request applies to any in-Worker diff (the exposure route already carries a size cap "CPU, not rows", `entities-api.js` header W1R3) — a JS diff of two 17k-row months must be **measured** for CPU, not assumed.
- **C-2 pins** on files this packet may change: `App/ETF Refresh/tests/holdings-proxy.test.mjs` (P3 `:100–108`, P6 `:110–116`, P10–P13 `:118–`, list `:148–149`), `holdings-uit-routes.test.mjs:59`, `etf-exposure.test.mjs`, `ops-health.test.mjs` import `src/index.js`; no sha pin on `src/index.js` found (`grep createHash|sha256`). Front end `App/ma-etf.js:1749` (Changes), `:2104` (Overlap), `:2319` (Compare) consume these routes — response shapes must stay **additive**.
- **C-3** — no carried gate conditions.
- **C-4** — this packet makes **no live call** to any of the three routes on the old code. Live D1 use is limited to EXPLAINs and **one** call per route on the **new** code is not possible before deploy; cost is measured on a fixture (below).
- **C-5** — consequences: the release's proxy deploy (S5) now carries this change; runbook v5 must replace S0.10/S5/P1-P3 checks that called these routes; the January index-drop list must be re-checked if `idx_holdings_cusip` is used.

## What
1. **Rewrite the three routes so each call reads a bounded number of rows**, close to the rows of the months involved (target: ≤ 2 × (rows of month A + rows of month B) + small constant), with **no correlated subquery and no cross-column `OR` in a join or `EXISTS`**. Matching semantics unchanged: by CUSIP when present and valid (not NULL, not `000000000`, not empty), else by security name, exactly as today. Prefer SQL forms SQLite can serve from indexes or an automatic index (e.g. split the CUSIP match and the name match into separate equality joins, or `UNION ALL` of the two cases), or a two-query read + in-Worker diff **only if** its CPU is measured within the Free limit for the largest fund.
2. **A hard guard:** if either month exceeds a set row count (choose and justify from measurements; e.g. the exposure cap of 10,000 or higher if measured safe), return the existing JSON with a plain-reason field instead of computing — never an unbounded query. Response shapes stay additive (existing fields unchanged).
3. **Measure on a production-sized fixture** (node:sqlite with the live DDL; two months each for a BND-like fund ≈ 17,400 rows, AGG-like ≈ 13,300, MBB-like ≈ 11,200, plus a small fund ≈ 30): **rows read per call** (SQLite `sqlite3_stmt_status`/VM steps or an instrumented count method, stated) for the **old and new** SQL, results **identical** between old and new for every route and fund (diff the JSON), and wall/CPU time per call for the new code.
4. **EXPLAIN QUERY PLAN on the live schema** (0 rows read; not Sunday; outside freezes) for every new statement; no `SCAN fund_holdings_monthly` without an index.
5. **Tests:** update P3/P6/P10–P13 and `holdings-uit-routes` only where the shapes or months logic require it (state why for each edited line); add tests for the guard and for old-vs-new result equality on the fixture. Mutation check against `1d58e8f`.

## Rules
One commit on `1d58e8f`: `App/ETF Refresh/src/index.js`, the ETF tests and fixtures, this Control and Task, the report, pinned Main Lane records (incl. the audit report and CLAUDE.md); push; **no deploy**. **Prohibited:** any live call to `/api/etf-changes`, `/api/etf-overlap` or `/api/etf-compare` (old code); D1 reads other than EXPLAIN (0 rows); deploys; other routes or Workers; front end; secrets; `.env*`; Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned); `git add -A|.|<dir>`; amend; reset; rebase; pull; force; delete; subagents. **Stop gates:** lock; HEAD ≠ `1d58e8f` or ≠ origin; pins differ; results differ old vs new on any fixture fund; the new code's measured rows exceed the target; CPU for the largest fund cannot be shown within the Free limit (then use the guard and say so); any unexpected suite failure. Report `claude/packets/MA-DEC-ETF.CHANGES_Report.md` with an old-vs-new rows-read table per route and fund. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
