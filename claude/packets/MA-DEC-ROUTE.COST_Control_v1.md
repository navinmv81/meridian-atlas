# MA-DEC-ROUTE.COST — public-route cost inventory (C-9), measured, before the release — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-12 (for Mon 14 Dec)
EXECUTED BY:  Independent Ops/Tech-Ops analyst (did not build ETF.CHANGES; not the Main Lane) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — DML-1212-6 (C-9), DML-1212-7; Start Approval in MA-DEC-ROUTE.COST_Status.json
PACKET:       MA-DEC-ROUTE.COST · Control v1 · usage class heavy · write owner analyst (one inventory + report)
```

## Main Lane pre-issue check (DML-1212-6)
- **C-1:** Workers that read D1 and expose HTTP routes, from the source at `a4a9087`: meridian-proxy (`App/ETF Refresh/src/index.js`, plus `worker-13f.js`, `worker-filings.js` if routed through it), meridian-entities-api (`App/Corporate Atlas/src/entities-api.js`), meridian-ops (`App/Ops/src/ops-api.js`, `control-api.js`, `cases.js`), meridian-control, meridian-holdings (`/run` only), meridian-entities-enrich (`/run`), meridian-entities-seed/-figi/-delta if they expose routes. Known costly cases: `GET /status` (removed), `/api/etf-exposure` ≈ 1.9M uncached on the **live** (old) proxy, entity search ≈ 43k LIKE scan, `/api/etf-changes|overlap|compare` quadratic on the live proxy.
- **C-2:** none — inventory only.
- **C-3:** none carried.
- **C-4 — measuring rule:** measure by `EXPLAIN QUERY PLAN` (0 rows) **plus** a fixture or a direct read-only `wrangler d1 execute --command` of the route's SQL with **an estimate first, `d1-today` before and after, stop on first error or > 2× estimate, never retry**. **Never call over HTTP**: any route whose plan shows a correlated subquery, cross-column OR, leading-wildcard LIKE, a self-join or a per-fund GROUP BY on the live code; and **never** `/api/etf-changes`, `/api/etf-overlap`, `/api/etf-compare` or `/api/etf-exposure` on the live proxy. For those, measure the **release (new) code's SQL** directly and estimate the live (old) code from its plan and row counts, marked "estimated". **Total live reads ≤ 1,500,000.**
- **C-5:** results feed runbook v5 (every live check's measured cost) and the release-readiness review (C-11).

## Window
Mon 14 Dec after 07:10Z (after MA-DEC-ETF.CHANGES.REVIEW ends); not freeze windows; not Sunday.

## What — write `claude/MA-DEC-Route_Cost_Inventory.md`
One row per HTTP route per Worker: method + path; public / Access-gated / secret-gated; tables and indexes used; **worst-case rows read per uncached call** for the largest fund / broadest term / largest page, measured (method, date) or estimated (why); cache or meter in front of it; **calls per day to reach 5M**; **release vs live** difference; verdict: OK (< 50k), WATCH (50k–500k), **BLOCKER (> 500k per call) or needs guard**. Then a short list of what must change before the 19 Dec release and what can wait for January — a recommendation for the Main Lane and the Founder, no build.

## Rules
Writes only the inventory and `claude/packets/MA-DEC-ROUTE.COST_Report.md`; no commit; no D1 writes, deploys, code edits, secrets, `.env*`. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
