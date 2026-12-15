# MA-DEC-DIFF.MEASURE kit (C-17 ladder) — built by MA-DEC-DIFF.BUILD, files only

**This kit makes no D1 call.** It holds, for every statement the switched routes send, the exact SQL from
`App/ETF Refresh/src/index.js` and the parameter sets for the C-17 ladder (MA-DEC-DIFF.EST §3 plan C and §6).
MA-DEC-DIFF.MEASURE runs it, read-only, smallest input first. Nothing here is a D1 cost: every figure in this
folder is an input size or a budget, never a measured rows_read.

- `build-kit.mjs` writes `statements/`, `rendered/` and `ladder.json` from the source. Re-run it after any SQL change;
  `tests/measure-kit.test.mjs` fails when the kit is stale.
- `statements/<name>.sql` — the statement exactly as the proxy prepares it (`?N` placeholders).
- `rendered/<step>.sql` — that statement with the rung's parameters as SQL literals, because
  `wrangler d1 execute --command` cannot bind parameters. `rendered/<step>.explain.sql` is the same with
  `EXPLAIN QUERY PLAN` in front (0 rows: run it first).
- `ladder.json` — every rung: statement, parameters in bind order, budget (plan C), candidate, source, status.

Run one file per call, for example:
`npx wrangler d1 execute meridian-etf --remote --json --command "$(cat rendered/C1-changes.explain.sql)"`, then the
same without `.explain`; record `meta.rows_read` of each call.

## Rules (C-17, DIFF.EST §3 — summarised; the MEASURE Control governs)
- Non-cron weekday after 07:10Z, outside freeze windows; read `d1-today` first; do not start above 3.0M reads that day.
- Per statement: EXPLAIN first, then C1 (XLE), C2 (≈ 250 → here ≈ 500, see below), C3 (≈ 1.2k), C4 (≈ 5k), C5 (BND/AGG).
  Each step ≤ 10 × the one before. Stop on the first error, when rows_read ÷ (rows in) grows by > 1.5 × from one step to
  the next, or when a step exceeds 2 × its budget. Never re-run a step. C5 only after the ratio held on two steps in a row.
- Changes first, then Overlap, then the two Compare statements (a 3-fund Compare call = 3 fund statements + 3 pair
  statements in one batch), then Exposure.
- **H1 vs H2 (one XLE pair, ≤ 3k each):** `C1-changes` (gate MATERIALIZED + joined, anti-joins), `C1-changes-h1-inlined`
  (gate as a plain CTE read by `(SELECT ok FROM fits)` per row) and `C1-changes-h2-notin` (gate joined, `NOT IN (SELECT …)`
  lists). The three return the same rows (tested on the fixture); only their cost can differ.
- **Exposure:** ladder on |tc| (distinct usable CUSIPs among the hits), not only on hits: E1 (≈ 1), E2 (≈ 10), E3 (≈ 100);
  stop if rows_read ÷ |tc| grows. `E*-exposure-sizing` returns `hits` and `tc` for a term, but it reads the same hit
  set as the full statement (the newest served month of every series), so it costs about as much as one exposure call
  (EXPOSURE estimate up to ≈ 0.72M rows, **unmeasured**): give the exposure ladder its own day, E1 first.

## Step R — resolve served months first (header rows only)
Candidates come from committed reports only (no D1 lookup in this build). Months can have moved since; any rung marked
UNCONFIRMED has no rendered file (or a month that may be stranded) until MEASURE runs its `R-` file
(`statements/resolve-months.sql` = `COMPLETE_MONTHS_SQL`, the route's own month pick, 2 newest served months) and renders the rung with the months it returns.
**No fund of ≈ 250 rows per month is in the committed records:** C2 uses IVV/VOO (≈ 507/519 in November), so C2 is a
≈ 500-row rung, ≈ 20 × C1 — over the 10 × step rule; MEASURE should pick a ≈ 250-row fund from step-R output instead,
or split C2.

| Step | File | Fund | Status | Source |
|---|---|---|---|---|
| R-XLE | `rendered/R-XLE.sql` | XLE S000006410 | confirmed | MA-DEC-ETF.CHANGES.REVIEW_Report.md L1 (served months, holdings_count) |
| R-IVV | `rendered/R-IVV.sql` | IVV S000004310 | UNCONFIRMED — ≈ 500, no ≈ 250 fund is in the committed records; months unknown | MA-NOV-DIAG.HEALTH_Report.md:19 (latest 2026-03, 507 holdings, November) |
| R-VOO | `rendered/R-VOO.sql` | VOO S000002839 | UNCONFIRMED — months unknown | MA-NOV-DIAG.HEALTH_Report.md:19 (latest 2026-03, 519 holdings, November) |
| R-EEM | `rendered/R-EEM.sql` | EEM S000004266 | confirmed (14 Dec) | MA-DEC-ROUTE.COST_Report.md §0 (the route's exact bind, measured) |
| R-AVEM | `rendered/R-AVEM.sql` | AVEM S000066454 | UNCONFIRMED — 2026-05 is from the HLD.COST 1a list (may be a stranded month, deleted by the COST migration); previous month unknown | MA-DEC-HLD.COST.FIX.REVIEW_Report.md:132 |
| R-BNDX | `rendered/R-BNDX.sql` | BNDX S000035729 | UNCONFIRMED — 1a list month (may be stranded) | MA-DEC-HLD.COST.FIX.REVIEW_Report.md:134 |
| R-AGG | `rendered/R-AGG.sql` | AGG S000004362 | confirmed (served) | MA-DEC-ETF.CHANGES.REVIEW_Report.md L1 |
| R-BND | `rendered/R-BND.sql` | BND S000002564 | confirmed (served) | MA-DEC-ETF.CHANGES.REVIEW_Report.md L1 |

## Ladder index
| Step | Statement | Rendered | Budget (rows, plan C) | Parameters (bind order) | Candidate |
|---|---|---|---|---|---|
| C1-changes | `statements/changes.sql` | `rendered/C1-changes.sql` (+ `.explain.sql`) | 3,000 | `S000006410`, `2026-06`, `2026-03`, 20001, 20000 | S000006410: confirmed |
| C1-changes-h1-inlined | `statements/changes-h1-inlined.sql` | `rendered/C1-changes-h1-inlined.sql` (+ `.explain.sql`) | 3,000 | `S000006410`, `2026-06`, `2026-03`, 20001, 20000 | S000006410: confirmed |
| C1-changes-h2-notin | `statements/changes-h2-notin.sql` | `rendered/C1-changes-h2-notin.sql` (+ `.explain.sql`) | 3,000 | `S000006410`, `2026-06`, `2026-03`, 20001, 20000 | S000006410: confirmed |
| C2-changes | `statements/changes.sql` | — (resolve months first: step R) | 30,000 | `S000004310`, `<served month 1>`, `<served month 2>`, 20001, 20000 | S000004310: **UNCONFIRMED** |
| C3-changes | `statements/changes.sql` | `rendered/C3-changes.sql` (+ `.explain.sql`) | 150,000 | `S000004266`, `2026-02`, `2025-11`, 20001, 20000 | S000004266: confirmed |
| C4-changes | `statements/changes.sql` | — (resolve months first: step R) | 600,000 | `S000066454`, `2026-05`, `<previous served month>`, 20001, 20000 | S000066454: **UNCONFIRMED** |
| C5-changes | `statements/changes.sql` | `rendered/C5-changes.sql` (+ `.explain.sql`) | — | `S000002564`, `2026-03`, `2025-12`, 20001, 20000 | S000002564: confirmed |
| C1-overlap | `statements/overlap.sql` | `rendered/C1-overlap.sql` (+ `.explain.sql`) | 3,000 | `S000006410`, `2026-06`, `S000006410`, `2026-03`, 20001, 20000 | S000006410: confirmed |
| C2-overlap | `statements/overlap.sql` | — (resolve months first: step R) | 30,000 | `S000004310`, `<served month 1>`, `S000002839`, `<served month 1>`, 20001, 20000 | S000004310 / S000002839: **UNCONFIRMED** |
| C3-overlap | `statements/overlap.sql` | `rendered/C3-overlap.sql` (+ `.explain.sql`) | 150,000 | `S000004266`, `2026-02`, `S000004266`, `2025-11`, 20001, 20000 | S000004266: confirmed |
| C4-overlap | `statements/overlap.sql` | `rendered/C4-overlap.sql` (+ `.explain.sql`) | 600,000 | `S000066454`, `2026-05`, `S000035729`, `2026-07`, 20001, 20000 | S000066454 / S000035729: **UNCONFIRMED** |
| C5-overlap | `statements/overlap.sql` | `rendered/C5-overlap.sql` (+ `.explain.sql`) | — | `S000002564`, `2026-03`, `S000004362`, `2026-05`, 20001, 20000 | S000002564 / S000004362: confirmed |
| C1-compare-fund | `statements/compare-fund.sql` | `rendered/C1-compare-fund.sql` (+ `.explain.sql`) | 3,000 | `S000006410`, `2026-06`, 20001, 20000 | S000006410: confirmed |
| C2-compare-fund | `statements/compare-fund.sql` | — (resolve months first: step R) | 30,000 | `S000004310`, `<served month 1>`, 20001, 20000 | S000004310: **UNCONFIRMED** |
| C3-compare-fund | `statements/compare-fund.sql` | `rendered/C3-compare-fund.sql` (+ `.explain.sql`) | 150,000 | `S000004266`, `2026-02`, 20001, 20000 | S000004266: confirmed |
| C4-compare-fund | `statements/compare-fund.sql` | `rendered/C4-compare-fund.sql` (+ `.explain.sql`) | 600,000 | `S000066454`, `2026-05`, 20001, 20000 | S000066454: **UNCONFIRMED** |
| C5-compare-fund | `statements/compare-fund.sql` | `rendered/C5-compare-fund.sql` (+ `.explain.sql`) | — | `S000002564`, `2026-03`, 20001, 20000 | S000002564: confirmed |
| C1-compare-pair | `statements/compare-pair.sql` | `rendered/C1-compare-pair.sql` (+ `.explain.sql`) | 3,000 | `S000006410`, `2026-06`, `S000006410`, `2026-03`, 20001, 20000 | S000006410: confirmed |
| C2-compare-pair | `statements/compare-pair.sql` | — (resolve months first: step R) | 30,000 | `S000004310`, `<served month 1>`, `S000002839`, `<served month 1>`, 20001, 20000 | S000004310 / S000002839: **UNCONFIRMED** |
| C3-compare-pair | `statements/compare-pair.sql` | `rendered/C3-compare-pair.sql` (+ `.explain.sql`) | 150,000 | `S000004266`, `2026-02`, `S000004266`, `2025-11`, 20001, 20000 | S000004266: confirmed |
| C4-compare-pair | `statements/compare-pair.sql` | `rendered/C4-compare-pair.sql` (+ `.explain.sql`) | 600,000 | `S000066454`, `2026-05`, `S000035729`, `2026-07`, 20001, 20000 | S000066454 / S000035729: **UNCONFIRMED** |
| C5-compare-pair | `statements/compare-pair.sql` | `rendered/C5-compare-pair.sql` (+ `.explain.sql`) | — | `S000002564`, `2026-03`, `S000004362`, `2026-05`, 20001, 20000 | S000002564 / S000004362: confirmed |
| E1-exposure-sizing | `statements/exposure-sizing.sql` | `rendered/E1-exposure-sizing.sql` (+ `.explain.sql`) | — | `NVDA`, `%NVDA%`, 1000 | term NVDA: **UNCONFIRMED** |
| E1-exposure | `statements/exposure-stock.sql` | `rendered/E1-exposure.sql` (+ `.explain.sql`) | — | `NVDA`, `%NVDA%`, 50, 1000, 13000 | term NVDA: **UNCONFIRMED** |
| E2-exposure-sizing | `statements/exposure-sizing.sql` | `rendered/E2-exposure-sizing.sql` (+ `.explain.sql`) | — | `APPLE`, `%APPLE%`, 1000 | term APPLE: **UNCONFIRMED** |
| E2-exposure | `statements/exposure-stock.sql` | `rendered/E2-exposure.sql` (+ `.explain.sql`) | — | `APPLE`, `%APPLE%`, 50, 1000, 13000 | term APPLE: **UNCONFIRMED** |
| E3-exposure-sizing | `statements/exposure-sizing.sql` | `rendered/E3-exposure-sizing.sql` (+ `.explain.sql`) | — | `CORP`, `%CORP%`, 1000 | term CORP: **UNCONFIRMED** |
| E3-exposure | `statements/exposure-stock.sql` | `rendered/E3-exposure.sql` (+ `.explain.sql`) | — | `CORP`, `%CORP%`, 50, 1000, 13000 | term CORP: **UNCONFIRMED** |

## Placeholders this measurement sets (src/index.js)
- `DIFF_MAX_ROWS` = 20,000 — **PLACEHOLDER — set from MA-DEC-DIFF.MEASURE** (the per-fund-month row cap; carried from a4a9087).
- `DIFF_CLAIM_RESERVE` = 500,000 (= the whole daily budget, so one uncached call at a time) — **PLACEHOLDER — set from
  MA-DEC-DIFF.MEASURE** (the measured worst uncached call under the chosen cap).
- The rendered files bind `20001, 20000` (cap + 1, cap). If MEASURE lowers the cap, re-render with the new values.
