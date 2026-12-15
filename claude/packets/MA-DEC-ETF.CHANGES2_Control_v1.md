# MA-DEC-ETF.CHANGES2 — Changes/Overlap/Compare release-ready: D1 limits, cache, shared meter, kill switch — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-14 (for Tue 15)
EXECUTED BY:  Engineering Lead under ETF PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-ETF.CHANGES2.REVIEW — independent, measures live cost on D1 (incl. temp billing and Compare)
APPROVED BY:  Founder — DML-1214-4 ("A"); Start Approval in MA-DEC-ETF.CHANGES2_Status.json
PACKET:       MA-DEC-ETF.CHANGES2 · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6)
- **C-1 artefact quotes** (`App/ETF Refresh/src/index.js` at `a4a9087`):
  - `compareSql(funds)` (`:131–157`) joins `parts.join('\nUNION ALL\n')` — 4 terms per fund + 1 per pair; D1 refused the 2-fund render with error 7500 "too many terms in compound SELECT" (limit 5) — `MA-DEC-ETF.CHANGES.REVIEW_Report.md` (sha prefix `2275fd2a01cfa20e`) §0, C-4.1c.
  - `CHANGES_SQL` (`:71`; `UNION ALL` at `:82, :86, :90` = 4 terms) and `OVERLAP_SQL` (`:109`; `:122, :125` = 3 terms) passed live EXPLAIN on D1 (review C-4.1a/b).
  - The exposure route's SQL (`UNION ALL` at `:308, :310, :330`) ships in the same release — its term count must also be checked against D1's limit (C-5).
  - Existing meter pattern to reuse: EXPOSURE3 reserve-before-compute (`:218–235`, `exposure_meter_YYYY-MM-DD` key in `holdings_pipeline_state`, claim/reconcile, fail closed, 503 + Retry-After); cache via `caches.default` with a generation key (`EXPOSURE_CACHE_GEN = 'x3'`, `:237`).
  - Front end: `App/ma-etf.js` Changes `:1749`, Overlap `:2104`, Compare `:2319`; Changes ignores `too_large` (ETF.CHANGES report §7.5).
  - D1 limits: the review read Cloudflare's published limits (compound SELECT 5); harness must enforce D1's limits, not SQLite defaults.
- **C-2 pins:** `holdings-proxy.test.mjs` (P3 `:100–108`, P6 `:110–116`, P10–P13 `:118–`, `:148–149`), `holdings-uit-routes.test.mjs:59`, `etf-changes.test.mjs`, `etf-exposure.test.mjs`, `ops-health.test.mjs`; `uit-build.test.mjs` pins only `holdings-pipeline.js` (untouched here). No sha pin on `src/index.js` or `ma-etf.js`.
- **C-3:** none carried.
- **C-4:** this build makes **no live call**; live EXPLAINs only Wed 16 in the review. Never call the three routes or `/api/etf-exposure` on the live (old) proxy.
- **C-5 consequences:** budgets — exposure meter 2.5M Mon–Sat / 1.0M Sun unchanged; the new diff meter defaults to **500,000 rows/day** for the three routes together, so exposure + diff + measured background (≈ 1.0M by 07:18 on a Monday) ≤ 4.5M; meter writes (claim + reconcile) per uncached call go to `holdings_pipeline_state` (ETF domain) and count against the 100k writes/day; runbook v5 must cover the kill switch, the meter key and cache generation; `docs/` regenerated in the release packet (front-end change).

## What
1. **D1 limits harness first:** run every SQL statement the release's proxy can send (all routes, incl. exposure) through a SQLite configured with D1's published limits (at least compound SELECT = 5, max SQL length, max bound parameters, max columns) and fail the suite on any violation. Report the list of limits applied and their source.
2. **Compare ≤ 5 terms:** restructure so no compound SELECT exceeds 5 terms for 2–5 funds (e.g. one statement per fund + one per pair in a single `db.batch`, or nested subqueries); answers byte-identical to `1d58e8f` on the production-sized fixture; bounded reads kept (each fund-month read once per call).
3. **Edge cache** for the three routes: `caches.default`, key = route + normalised symbols + the served month(s) resolved + `meta` flag + a new generation constant; TTL ≥ 24 h; never cache errors or refusals.
4. **Shared daily read meter** for the three routes together, reusing the EXPOSURE3 reserve-before-compute pattern with its own key (e.g. `diff_meter_YYYY-MM-DD`), budget constant **500,000 rows/day**, per-call reserve set from the fixture's bounded rows (state the figure; the review replaces it with the live measurement), fail closed, plain 503 refusal with Retry-After; cache hits never charged.
5. **Kill switch:** one constant/var (e.g. `DIFF_ROUTES_ENABLED`), default **on**; when off, the three routes return a plain "temporarily unavailable" JSON **before any D1 call**; the release can ship with it off by changing only that value (runbook v5 documents both).
6. **Front end** (`ma-etf.js`): show `too_large`/`reason` and the meter/switch refusals as plain messages on Changes, Overlap and Compare; fetch only on explicit user action (state whether any prefetch exists today; remove it if so). Additive shapes only.
7. **Tests:** D1-limit harness; old-vs-new equality on the full fixture for all three routes; guard boundaries; cache key and hit/miss; meter claim/refuse/fail-closed (concurrency case as EXPOSURE3's tests); kill switch makes zero D1 calls; front-end message tests. Mutation check against `a4a9087`.

## Rules
One commit on the then-current HEAD (expected `a4a9087` unless ROUTE.COST commits nothing — it does not): `App/ETF Refresh/src/index.js`, `App/ma-etf.js`, ETF tests and fixtures, front-end tests, this Control and Task, the report, pinned Main Lane records; push; **no deploy; do not regenerate `docs/` or change stamps** (release packet). **Prohibited:** any live call to the three routes or exposure; D1 (none needed); deploys; other Workers; secrets; `.env*`; Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned); `git add -A|.|<dir>`; amend; reset; rebase; pull; force; delete; subagents. **Stop gates:** lock; HEAD ≠ the Task's base or ≠ origin; pins differ; any release statement fails the D1-limit harness and cannot be fixed within this packet's files; old vs new answers differ; reads not bounded; any unexpected suite failure. Report `claude/packets/MA-DEC-ETF.CHANGES2_Report.md` with: limits applied, term counts per statement, rows-read table (fixture), the meter's per-call reserve, the kill-switch test. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
