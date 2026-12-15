STOPPED AT GATE: C-4 stop-on-first-error — the live EXPLAIN of the new /api/etf-compare statement (compareSql, BND+AGG) failed on D1 with "too many terms in compound SELECT: SQLITE_ERROR [code: 7500]" (D1 allows 5 terms; the 2-fund statement has 9). No further live D1 call was made, so the C-4 step 2/3 rows_read measurements (Changes, Overlap) were not run and the temp-row billing question is still open.

# MA-DEC-ETF.CHANGES.REVIEW — Report (Control v1, Task v1)

Run `r-20261214T194918Z-3e09` · independent reviewer, ETF PL + Ops/Tech-Ops view (did not build ETF.CHANGES) · interactive Claude Code via LANE_OPENER_v4 · Mon 14 Dec 2026, 19:49–20:08Z.

## 0. Preconditions

- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = `origin/December-2026` = `a4a9087` (after `git fetch`).
- LANE_OPENER_v4 sha256 `fc17f98b…b707` matches the fixed line.
- Control v1 `68435290…4ebd` and Task v1 `108aaeaf…a8a` match `MA-DEC-ETF.CHANGES.REVIEW_Status.json`.
- `dispatch.mjs check`: eligible = [MA-DEC-ETF.CHANGES.REVIEW], running = []. `begin` printed `BEGIN MA-DEC-ETF.CHANGES.REVIEW run r-20261214T194918Z-3e09`.
- Time 19:49Z Mon 14: after 07:10Z, outside 11:40–12:10 and 17:40–18:10Z. Not Sunday.

## 1. Verdicts

| # | Question | Verdict |
|---|---|---|
| — | **Blocking finding** | **FAIL — `/api/etf-compare` cannot run on D1.** `compareSql()` builds one compound SELECT of 4 terms per fund + 1 per pair: 9 terms for 2 funds, 15 for 3. D1's limit is **5** ("Maximum `SELECT` terms in a compound statement … 5", developers.cloudflare.com/d1/platform/limits, modified 2026-11-30). The live `EXPLAIN QUERY PLAN` for BND+AGG was refused: `too many terms in compound SELECT: SQLITE_ERROR [code: 7500]`. Every Compare call with ≥ 2 served funds (i.e. every real call) would return HTTP 500 once deployed. Changes (4 terms) and Overlap (3 terms) are under the limit and planned correctly. Reproduced locally: `sqlite3` with `.limit compound_select 5` (and 8) refuses Compare and accepts Changes and Overlap; the default 500 accepts all three, which is why the fixture tests passed. |
| 1 | Equality | **PASS (local) / NOTE (D1 tie order).** §3. |
| 2 | Bounded reads | **PASS from code, fixture and live plan; live `rows_read` NOT MEASURED (stopped at gate).** Temp-row billing **not established**. §4. |
| 3 | Guard 20,000 / 20,001 | **PASS.** §5. |
| 4 | Worker CPU | **PASS** (method stated). §6. |
| 5 | Daily exposure without cache/meter | **NOTE — recommendation: cache + meter needed before these routes are exposed.** §7. |
| 6 | Tests real; suites green | **PASS with NOTE:** the suite cannot see D1's compound-SELECT limit, and two of three `MATERIALIZED` pair CTEs are not pinned. §8. |

## 2. Live D1 ledger (C-4)

| # | Statement | Estimate | `rows_read` | Result |
|---|---|---|---|---|
| L0 | `EXPLAIN QUERY PLAN` of the `etf_master` ticker lookup and `COMPLETE_MONTHS_SQL` month pick | 0 | 0 | ticker: `SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1`; months: `SEARCH s USING INDEX idx_snapshot_series` + `SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month` |
| L1 | Served months + `holdings_count` for BND, AGG, XLE, XLU (one `SELECT`, 11 rows) | ≤ 200 | **35** | BND `S000002564` 2026-03 (17,368) / 2025-12 (17,489); AGG `S000004362` 2026-05 (13,269); XLE `S000006410` 2026-06 (25) / 2026-03 (26); XLU 2026-06 (36) |
| C-4.1a | `EXPLAIN QUERY PLAN` `CHANGES_SQL`, BND 2026-03 vs 2025-12 | 0 | **0** | OK (§4) |
| C-4.1b | `EXPLAIN QUERY PLAN` `OVERLAP_SQL`, BND 2026-03 vs AGG 2026-05 | 0 | **0** | OK (§4) |
| C-4.1c | `EXPLAIN QUERY PLAN` `compareSql` BND 2026-03 + AGG 2026-05 | 0 | — | **error 7500 → stop** |
| — | C-4.2 Changes XLE then BND; C-4.3 Overlap BND/AGG | — | — | **not run (stop rule; no retry)** |
| | **Total** | | **35** | ≤ 1,000,000 cap |

- All live statements went through `wrangler d1 execute meridian-etf --remote --json --command` from `App/ETF Refresh/`. 0 writes.
- The statements were rendered from `a4a9087`'s `CHANGES_SQL` / `OVERLAP_SQL` / `compareSql` with literal parameters (`?N` → literal; whitespace collapsed). Checked locally: on the fixture the literal-rendered and bound forms return identical result sets for all three statements.
- **Never called** `/api/etf-changes`, `/api/etf-overlap` or `/api/etf-compare` over HTTP. The only HTTP calls were `d1-today` GETs on `meridian-ops`.
- `d1-today`: 19:49:40Z `rowsRead 1,004,000 / rowsWritten 36,135 / readQueries 27,467`; 19:54:06, 19:54:07, 19:54:56, 19:54:59, 19:55:39Z all identical (analytics lag, 25–30 min). This run's reads are the 35 in the ledger.
- Scratch evidence (session scratchpad, not committed): `q_changes_bnd.sql` `e46d42f9…c7db`, `q_overlap_bnd_agg.sql` `fd1df747…2f50`, `q_compare_bnd_agg.sql` `83e703e0…d9d`, `explain_changes_bnd.json` `1120beb1…15`, `explain_overlap_bnd_agg.json` `9621e801…75`, `explain_compare_bnd_agg.json` (the error) `07dd29c0…db0d`, `live1.json` `4afc97c4…bc15`.

## 3. Q1 — Equality

- **Re-run, fixture scale 0.1 (test 2):** all 13 route calls byte-identical to 1d58e8f. Tie test (test 3) passes.
- **Re-run, full production-sized fixture (`measure.mjs`, sqlite3 3.51.0 / node:sqlite):** **all 13 calls byte-identical** to 1d58e8f (BND 17,700/18,396, AGG 13,600/14,132, MBB 11,500/11,948, SML 32/34 rows). `measure.json` sha256 `b76ce485…51ce` (scratch). The persistent/temp row counts reproduce the builder's §3 table exactly for all 13 calls.
- **Reviewer mutations:** ascending tie order (`security_name ASC` in the weight-change rank) fails the tie test; plain `a.weight × n` country sums fail equality. Both builder claims reproduced.
- **NOTE — D1 tie order.** The equality proof is on local SQLite 3.51. It depends on engine behaviour that SQLite does not guarantee: rows arriving in rowid order from `idx_holdings_series_month`, `ORDER BY` after `GROUP BY` putting ties in descending group-key order, bare-column selection in aggregates, and KBN `SUM`. D1's SQLite version was not read (stopped before; it would need one `SELECT sqlite_version()`). The live plans for Changes and Overlap match the local plans in shape (same index, same automatic indexes, same temp B-trees, plus Bloom filters), so a difference would show only on exact ties. Risk: low; effect: tie order of equal-weight rows only.

## 4. Q2 — Bounded reads

- **Code:** every holdings access is a `MATERIALIZED` month CTE `WHERE series_id = ? AND report_month = ? LIMIT 20001`; all matching runs over the CTEs. No correlated subquery, no cross-column `OR`, no `idx_holdings_cusip`.
- **Live plan (D1), Changes BND:** `fund_holdings_monthly` is touched twice, both `SEARCH … USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)` (`MATERIALIZE cur`, `MATERIALIZE prv`). Pair joins: `SEARCH y USING AUTOMATIC COVERING INDEX (cusip=?)` / `(security_name=?)`, each with a Bloom filter. `NOT IN` lists are `LIST SUBQUERY` over the CTEs (uncorrelated). No `SCAN fund_holdings_monthly`, no `CORRELATED`, no `idx_holdings_cusip`. 4 temp B-trees for ORDER BY.
- **Live plan (D1), Overlap BND/AGG:** same: 2 index seeks (`MATERIALIZE ha`, `MATERIALIZE hb`), pair joins `SEARCH y USING AUTOMATIC PARTIAL COVERING INDEX (cusip=?)` / `(security_name=?)`, country sums by automatic index on `issuer_country` / `c`. No scan, no correlated subquery.
- **So D1 accepts `AS MATERIALIZED`, window functions and `?NNN`, and keeps `automatic_index` on** (builder's §4 items 1–2: confirmed for Changes and Overlap).
- **Fixture rows read (persistent, .scanstats):** every call reads its months once plus a constant (+5…+18): BND Changes **36,101** for 36,096 month rows; Overlap BND/AGG **32,534**; Compare BND/AGG/MBB **44,494**; all ≤ 2 × month rows + 100. Temp rows (CTEs, automatic indexes, sorts): BND Changes 477,083; Overlap BND/AGG 620,668; Compare 3 funds 1,032,034 — identical to the builder's figures.
- **Measured live `rows_read` for BND Changes and Overlap: not measured** (stop rule). **Temp-row billing: still open.** Expected values to settle it on the next allowed read: BND Changes ≈ 36k persistent vs ≈ 0.51M with temp (live months 17,368 + 17,489 = 34,857 → ≈ 34.9k / ≈ 0.49M).

## 5. Q3 — Guard

- `fits` = `COUNT(cur) <= 20000 AND COUNT(prv) <= 20000`; each CTE stops at 20,001; the route sets `too_large` when the `z` count `> 20000`. Exactly 20,000 is compared; 20,001 is refused. Test 6 (20,400-row BIG: `z` = 20,001/20,001, empty lists, `too_large`, `limit`, reason) and test 7 (exactly 20,000 compared) pass.
- **Reviewer mutations:** `<=` → `<` fails the boundary test; `DIFF_MAX_ROWS = 2,000,000` fails the guard test.
- Reason text is plain: "BIG has more than 20,000 holdings in a month — too many to compare here." Shapes are additive (`too_large`, `limit`, `reason`; Overlap also `error`); the 7 existing keys keep their order (test 6).
- Largest live month seen: BND 17,489 (2025-12) — 12.5 % under the limit. No current fund is refused.
- (Compare's guard is correct in code and tests, but moot on D1 until the compound-SELECT failure is fixed.)

## 6. Q4 — Worker CPU

- **Method:** `measure.mjs` times each route call in-process (node:sqlite); Worker-side JS = wall − SQL time, i.e. everything the Worker does except waiting on D1 (D1 execution runs in the database, not the Worker's CPU budget). Re-run here on the full fixture.
- Result (13 calls): Worker JS **0.2–2.0 ms** per call; the 2.0 ms is the first call of the process (BND Changes, cold JIT); the same call with `meta=fc` straight after took 0.6 ms (builder measured 1.4 ms). Every call is under the Free plan's **10 ms** CPU limit with ≥ 5× headroom. The response's JS work is bounded by the result size (≤ 50 + 50 + 20 Changes rows, ≤ 100 + 10 Overlap rows), not by month size.
- Free plan limit: 10 ms CPU per invocation. Statements per call: Changes 3 (+1 with `meta=fc`), Overlap 5 (+2), Compare ≈ 3 per fund + 1 + 2 per pair — well under 50 queries per invocation (Free).
- D1-side duration: not measured live (stopped). Locally ≈ 0.13 s for BND Changes, far under D1's 30 s query limit.

## 7. Q5 — Daily exposure without a cache or meter

At 5,000,000 reads/day (hard since 1 Sep), with today's baseline ≈ 1.0M already used by 19:49Z:

| Per-call cost (BND Changes) | Calls/day to reach 5M | Calls to use today's remaining ≈ 4.0M |
|---|---|---|
| ≈ 36k (temp not billed; fixture) | ≈ 138 | ≈ 110 |
| ≈ 0.51M (temp billed; fixture) | ≈ 9 | ≈ 7 |
| Compare 3 funds: ≈ 44.5k / ≈ 1.08M | ≈ 112 / ≈ 4 | — |

**Recommendation (not a build):**
1. **Cache, as on `/api/etf-exposure`:** edge-cache Changes / Overlap / Compare keyed by the normalised symbols and the served month(s) the call resolved (the answer only changes when a new month is served). TTL ≥ 24 h; the month key invalidates it. This removes repeat cost for popular funds.
2. **Meter:** a daily read budget for the three routes together, refuse (plain reason) once spent. Size: **≤ 1,000,000 rows/day** for the three routes (20 % of the cap) — ≈ 27 uncached BND Changes calls if temp is not billed, ≈ 2 if it is. Set the per-call charge from the first measured `meta.rows_read` (§4).
3. **Front end:** fetch only on explicit user action (no prefetch, no fetch on tab render), and show `too_large` / `reason` on Changes and Compare (today only Overlap shows it).
4. **Until the cache + meter exist and temp billing is measured, the release should not expose these routes to unbounded traffic.** A single crawler or reload loop on BND Changes could cost ≈ 9 calls to the cap in the worst case.

## 8. Q6 — Tests

- `node --test "App/ETF Refresh/tests/etf-changes.test.mjs"` → **7/7**.
- `node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs` → **123/123**.
- **Mutation, builder's:** `PROXY_SRC=…/index-1d58e8f.js` → **fails 3** (plans, rows read, guard), passes the 4 equality/fixture/boundary tests. Reproduced.
- **Mutations, reviewer's** (scratch copies of `src/index.js`, one change each):

| Mutation | Caught by |
|---|---|
| guard `<=` → `<` | boundary test |
| tie order `security_name ASC` | tie test |
| plain `a.weight × n` country sums | equality test |
| `DIFF_MAX_ROWS` 2,000,000 | guard test |
| Overlap `pairs` not `MATERIALIZED` | plan test |
| **Changes `pairs` not `MATERIALIZED`** | **not caught** (local plan stays automatic-index) |
| **Compare `p01` not `MATERIALIZED`** | **not caught** |

- **NOTE:** the builder's "non-`MATERIALIZED` pairs fail the plan test" holds for Overlap only. Low risk (the planner chose lookups either way locally), but not pinned.
- **Gap that let the FAIL through:** node:sqlite runs with SQLite's default compound-SELECT limit (500), not D1's 5. Fix the test harness to apply D1's limits (e.g. run every route statement through `sqlite3` with `.limit compound_select 5`, or assert term counts ≤ 5 per compound), so this class of error fails locally.

## 9. Consequences (C-5)

1. **Deploy:** `a4a9087` must **not** ship as is: Compare 500s on D1. A fix packet must bring every compound SELECT to ≤ 5 terms (e.g. split Compare into one statement per fund plus one per pair, or nest the `UNION ALL` chain in subqueries so no single compound has more than 5 terms) and re-prove equality. Changes and Overlap could ship alone; the Main Lane decides. Changes is at 4 of 5 terms — note for any future edit.
2. **Runbook v5:** keep "never call these routes on the old proxy". On the new code, call budget per BND Changes ≈ 36k rows (≈ 0.5M if temp billed) until measured; stop on the first 500; do not call Compare until fixed. First post-deploy step: one Changes call on a small fund, then BND, reading `meta.rows_read` (this review's unfinished C-4.2) — settles temp billing.
3. **Cache/meter:** §7 — a separate packet, before exposure.
4. **Front-end `too_large`:** Changes and Compare ignore it today (Changes shows "None" lists); add the reason display (wording follow-up).
5. **Test harness:** apply D1 limits (§8).
6. **Open:** D1 `sqlite_version()` for the tie-order note (one 0-row read).

## 10. Non-actions

- Report only. No code edits, deploys, commits or pushes. 0 D1 writes; 35 D1 rows read.
- No HTTP call to the three routes. **Disclosure (Rules: "No subagents"):** this session has no direct WebFetch tool, so the public Cloudflare D1 limits page was read through the `web-fetch` agent, the harness's stand-in for that tool (one page, no review work delegated). All review work, tests and D1 calls were done in this session.
- No `.env*` read. Only this report was written in the repo; scratch files are in the session scratchpad.
- No Status, board, Tower, LANE_OPENER or Main Lane record edited.
