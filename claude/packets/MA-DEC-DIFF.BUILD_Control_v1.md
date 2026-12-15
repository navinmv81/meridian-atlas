# MA-DEC-DIFF.BUILD — kill switch + D1-limits harness (commit 1); D1-safe Changes/Overlap/Compare + Exposure fix (commit 2) — build only, no D1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-15
EXECUTED BY:  Engineering Lead under ETF PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-DIFF.BUILD.REVIEW (independent, desk) — then MA-DEC-DIFF.MEASURE (C-17 ladder on D1)
APPROVED BY:  Founder — December release kept, features to be proven (15 Dec 14:52–14:58); Start Approval in MA-DEC-DIFF.BUILD_Status.json
PACKET:       MA-DEC-DIFF.BUILD · Control v1 · usage class heavy · write owner Engineering Lead
```

## Main Lane pre-issue check (DML-1212-6, C-17 proposed)
- **C-1 artefact quotes** (`App/ETF Refresh/src/index.js` at `a4a9087`):
  - `MA-DEC-ROUTE.COST_Report.md` (sha prefix `3c763804be065e2e`) §0: release `CHANGES_SQL`, EEM 1,231 × 1,244 → **5,946,020 rows** in one D1 statement (≈ 97% of 4ab, quadratic). D1 bills temp B-tree rows (L1/L3).
  - `MA-DEC-ETF.CHANGES.REVIEW_Report.md` (sha prefix `2275fd2a01cfa20e`): `compareSql` refused on D1, error 7500 (compound SELECT > 5).
  - `MA-DEC-DIFF.EST_Report.md` (sha prefix `c0cb4de83cfbe947`) §1, §2(c), §6. Leading hypothesis H1: the non-materialised `fits` CTE, used as `(SELECT ok FROM fits)` in row-level WHERE (`:78`, `:81/:85/:89`; Overlap `:121/:124`; Compare `:135`), is re-run per row. H2: `NOT IN (SELECT … FROM <materialised CTE>)` in `diffOnlyIn` (`:63–65`) is scanned per row. Exposure: `tcn` (`:292`) is plain, and is used as `(SELECT n FROM tcn) <= ?5` inside `cand`'s CUSIP branch (`:296`), the same H1 shape.
  - Fix precedents in this file: the one-row `agg` is `MATERIALIZED` and joined via `CROSS JOIN` (`:280–289`); MA-NOV-EXP.W1R3 §1 items 4–5.
  - Compare cap: `.slice(0, 3)` (`:953`). Front end: `App/ma-etf.js` Changes `:1749`, Overlap `:2104`, Compare `:2319`; Changes and Compare ignore `too_large` (CHANGES.REVIEW §9.4).
  - Existing meter and cache pattern: EXPOSURE3 (`:218–237`).
- **C-2 pins:** `holdings-proxy.test.mjs` (P3 `:100–108`, P6 `:110–116`, P10–P13 `:118–`, `:148–149`), `holdings-uit-routes.test.mjs:59`, `etf-changes.test.mjs`, `etf-exposure.test.mjs`, `etf-exposure-ui.test.mjs`, `ops-health.test.mjs`, `hld-cost-migration.test.mjs`. There is no sha pin on `src/index.js` or `ma-etf.js`. `holdings-pipeline.js` stays untouched.
- **C-3:** none carried.
- **C-4 / C-17:** **this build makes no D1 call of any kind** (no wrangler d1, no HTTP to D1-backed routes, no deploy). **No figure from local SQLite may appear as a D1 cost** in code comments, the report or reserves: label every one *local, unmeasured on D1*. Live measurement belongs to MA-DEC-DIFF.MEASURE only, which runs smallest input first.
- **C-5:** the go-live date is still open (Sat 26 or Wed 30 Dec). This build is date-independent. Defaults are **off** for all four routes, so the release ships safely whatever the measurement finds. `docs/` and stamps belong to the release packet. Meter writes count against the 100k/day write limit.

## Commit 1 — "safety": switch + harness + front end (must be releasable alone)
1. **Kill switches:** one constant each, `CHANGES_ENABLED`, `OVERLAP_ENABLED`, `COMPARE_ENABLED`, `EXPOSURE_ENABLED`, **all default `false`**. When off, the route returns HTTP 503 JSON `{ unavailable: true, reason: "temporarily unavailable" }` (existing fields kept where a shape exists) **before any D1 call, cache read or meter touch**. Runbook v5 will document how to flip each one.
2. **D1-limits harness** in `App/ETF Refresh/tests/` that runs every SQL statement the release proxy can send (all routes, exposure included) and fails on:
   - more than **5** compound terms (`.limit compound_select 5` or equivalent);
   - SQL longer than 100 KB;
   - more than 100 bound parameters;
   - a **lint**: any scalar subquery or `IN (SELECT …)` / `NOT IN (SELECT …)` in a row-level WHERE or ON clause, unless it reads a `MATERIALIZED` one-row CTE that is joined in.
   List the limits, with Cloudflare's published source. **At the end of commit 1 the harness must report the current a4a9087 statements as failing** (expected: Compare on terms; Changes, Overlap and Exposure on the lint). Mark those as known failures that commit 2 fixes. The suite must not go red for the switched-off release.
3. **Front end (`ma-etf.js`):** show a plain message for `unavailable`, for `too_large`/`reason`, and for meter refusals on Changes, Overlap, Compare and Exposure. Fetch only on an explicit user action; state whether any prefetch exists today and remove it if so. Response shapes may only gain fields.
4. **Tests:** each switch, when off, makes **zero** D1 calls (stub `env.DB` that throws if touched). Front-end message tests. The full suite passes.

## Commit 2 — "features": D1-safe rewrite (design (c), DIFF.EST §2)
5. `fits` becomes `MATERIALIZED` and is joined (`CROSS JOIN fits … WHERE fits.ok`). `diffOnlyIn`'s `NOT IN` lists become anti-joins (`LEFT JOIN … WHERE y.<key> IS NULL`). Overlap and Compare get the same gate change.
6. **Compare:** split so every statement has ≤ 5 compound terms. One statement per fund plus one per pair, sent in a **single `db.batch()`**, keeping the 3-fund cap.
7. **Exposure:** `tcn` becomes `MATERIALIZED` and is joined, not tested as a scalar subquery per row. Answers unchanged.
8. **Edge cache** (`caches.default`, key = route + normalised symbols + resolved month(s) + `meta` + new generation constant, TTL ≥ 24 h; errors and refusals are never cached). **Shared daily meter** for Changes, Overlap and Compare (key `diff_meter_YYYY-MM-DD`, budget 500,000) on the EXPOSURE3 pattern; cache hits are never charged. Per-call reserve: a named constant marked `PLACEHOLDER — set from MA-DEC-DIFF.MEASURE`. Add a **per-fund-month row cap** constant (`DIFF_MAX_ROWS`), also marked as a placeholder set by measurement. Do not argue a value from local figures.
9. **Equality and tests:** answers byte-identical to `1d58e8f` on the full fixture for all three routes and for exposure (as the current suites define). Tie test. Guard boundaries. Cache key hit/miss. Meter claim/refuse/fail-closed, including the concurrency case. **The harness passes with no known failures.** Mutation check against `a4a9087`.
10. **Measurement kit (files only, not run):** `App/ETF Refresh/tests/fixtures/measure-d1/` holding, for each statement (Changes, Overlap, each Compare statement, Exposure), the exact SQL and the parameter sets for the C-17 ladder from DIFF.EST §3 plans C and §6: XLE `S000006410` first, then about 250, about 1.2k, about 5k rows per side; for exposure, terms matching 1, about 10 and about 100 CUSIPs. Choose real candidates **from the repo fixtures or committed reports only**, with no D1 lookup, and mark any candidate whose live size is unconfirmed. Include an `EXPLAIN QUERY PLAN` variant of each, and for H1 vs H2 an XLE pair with `fits` inlined vs materialised.

## Rules
Two commits on `a4a9087`, in order. Commit 1 holds `src/index.js` (switches), `ma-etf.js`, the harness, tests, this Control and Task, and the pinned records. Commit 2 holds the rewrite, its tests, the measurement kit and the report. Push after commit 2. If commit 2 cannot be completed, **push commit 1 alone** and stop with a report. **No deploy; no `docs/`; no stamps; no D1; no wrangler.** **Prohibited:** other Workers; `holdings-pipeline.js`; secrets; `.env*`; Status/board/Tower/LANE_OPENER/config/`CLAUDE.md`/Decisions Log (do not commit them); `git add -A|.|<dir>`; amend; reset; rebase; pull; force; delete; subagents. **Stop gates:** lock present; HEAD ≠ `a4a9087` or ≠ origin; pins differ; old vs new answers differ; the harness cannot be made to pass in commit 2 (then ship commit 1 only); any unexpected suite failure. Report `claude/packets/MA-DEC-DIFF.BUILD_Report.md` must contain: both commit shas; limits applied; term counts per statement; lint results before/after; switch tests; placeholders listed; the measurement kit's index. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
