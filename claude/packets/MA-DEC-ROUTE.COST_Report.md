STOPPED AT GATE: C-4 stop rule (> 2× estimate) — the release (a4a9087) CHANGES_SQL run read-only on EEM (1,231 vs 1,244 rows) read 5,946,020 D1 rows in one statement (estimate 33,000). The account is now past the 5M/day read hard limit (≈ 94k before + 5.95M), so D1 is expected to refuse every query, the live site included, until 00:00Z Wed 16 Dec. No further D1 call was made.

# MA-DEC-ROUTE.COST — Report (Control v1, Task v1)

Run `r-20261215T075636Z-903c` · independent Ops/Tech-Ops analyst (did not build ETF.CHANGES) · interactive Claude Code via LANE_OPENER_v4 · Tue 15 Dec 2026, 07:56–08:10Z.

## 0. Incident first (C-14: this session's own calls)

**This run caused today's D1 read overrun.** One statement, mine, at 08:04:23Z:

- `wrangler d1 execute meridian-etf --remote --json --command <a4a9087 CHANGES_SQL, literal params S000004266 / 2026-02 / 2025-11 / 20001 / 20000>` (EEM, the route's exact bind order, `src/index.js:841–842`).
- D1 `meta`: **rows_read 5,946,020**, rows_written 0, duration 3,533.8 ms. Result correct in shape (26 rows: n 2, x 3, w 20, z 1; z = 1,231 / 1,244).
- Estimate given before the call: 33,000 (≈ 2.5k persistent, ≈ 33k if temp rows are billed, scaled from the CHANGES fixture's 13× temp ratio). Actual = **180× the estimate**. The runner then wrote its stop flag; no D1 call after it.
- Account reads before the call: `d1-today` 94,194 rows (08:04:23Z; analytics lag 25–30 min). This run's total: **5,948,924 rows** in 38 calls. Account ≈ **6.04M** > 5M hard limit (DML-1203-1).
- **Expected effect (not verified — verifying needs a D1 call):** every D1 query fails, binding and REST, for the rest of the UTC day: the public site's ETF, entity and bond routes, the Ops console, the health-check sweep (expect its failure alerts), any manual `wrangler d1`. Nothing scheduled in Cloudflare runs on Tue after 06:50Z (enrich 06:00/06:50 done; holdings next Wed 16 04:00Z, after the reset). **Tonight's CHANGES2 build must not need D1 before 00:00Z.**
- Writes: 0 (all 38 calls). No HTTP call to any D1-backed route. No deploy, no code edit.

**Why my safeguards did not catch it.** The Control's stop rule (stop on > 2× estimate) acts after a statement returns, so it cannot bound one statement. My runner's cap check (`spent + 2 × estimate ≤ 1.5M`) bounded the estimate, not the statement. The estimate came from local SQLite (fixture) behaviour, and that was the wrong basis. Two of my own earlier reads in this run had already shown that D1 bills more than local SQLite predicts: L3 read 1,488 rows for a 744-row table with an ORDER BY, and L1 read 331 rows for about 167 + 164 sorted. I should have measured on the smallest served fund first: XLE, 25/26 rows, ≈ 2.6k rows even if quadratic. **Rule for every later lane:** first measure any un-measured statement on D1 at the smallest input that exercises its plan, then scale.

## 1. Preconditions

- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = `origin/December-2026` = `a4a9087` (after `git fetch`).
- LANE_OPENER_v4 sha256 `fc17f98b…b707` matches. Control v1 `7e087808…4a20`, Task v1 `4aa272a2…5440` match the Status file.
- `dispatch.mjs check`: eligible = [MA-DEC-ROUTE.COST], running = []. `begin` → `BEGIN MA-DEC-ROUTE.COST run r-20261215T075636Z-903c`.
- Window: Tue 15 from 07:10Z per the Status `release_note` (DML-1214-2/-5; the Control's "Mon 14" was moved there). Not in a freeze window (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z). Not Sunday.

## 2. Live D1 ledger (C-4)

All via `npx wrangler d1 execute meridian-etf --remote --json --command`, one statement per call, from `App/ETF Refresh/`. `d1-today` (meridian-ops anonymous GET, 0 D1) read at 07:59:56, 08:01:40/41, 08:03:38/41, 08:04:23/28, 08:04:51/52Z: all **94,194 rows read / 15,124 written** (analytics lag; this run's reads are the `meta.rows_read` below).

| Call | Time (Z) | Estimate | rows_read | written |
|---|---|---|---|---|
| L1 `sqlite_master` tables + indexes | 08:01:40 | 400 | 331 | 0 |
| X-* 30 × `EXPLAIN QUERY PLAN` (route statements, §3) | 08:02:30–08:02:50 | 0 each | 0 each | 0 |
| L2 `fund_snapshot_monthly` totals | 08:03:38 | 1,500 | 744 | 0 |
| L3 largest months (ORDER BY holdings_count) | 08:03:39 | 1,500 | 1,488 | 0 |
| L4 `sqlite_sequence` | 08:03:39 | 100 | 38 | 0 |
| L5 `universe_changes_monthly` latest | 08:03:40 | 5 | 1 | 0 |
| L6 `fund_entity_link` | 08:03:41 | 300 | 264 | 0 |
| L7 served months, 4 candidate series | 08:04:07 | 200 | 38 | 0 |
| **M1 release CHANGES_SQL, EEM** | **08:04:23** | **33,000** | **5,946,020** | 0 |
| **Total (38 calls)** | | | **5,948,924** | **0** |

Cap in the Control: total live reads ≤ 1,500,000 — **exceeded by M1 alone.** Evidence (session scratchpad, not committed): `ledger.jsonl` `47571314…7c03`, `q-M1-changes-eem.sql` `95022daa…17f5`, `out-M1-changes-eem.json` `79fc0760…95d9`, `out-L1-schema.json` `f0afd44a…8827`.

## 3. What was established before the stop

- **Release `/api/etf-changes` (a4a9087) is a BLOCKER on D1, measured:** 5,946,020 rows for a 1,231 × 1,244 fund-month pair. That is ≈ 97% of 4 × a × b (6.13M), so it behaves as quadratic on D1. Projected for BND (17.4k × 17.4k): **≈ 1.2 billion rows**, which would also run far past D1's 30 s statement limit (EEM alone took 3.5 s). The local fixture (SQLite 3.51) reads ≈ 2 × rows + temp ≈ 13×. D1's planner or billing differs. My unconfirmed hypothesis: the four `NOT IN (SELECT … FROM <materialized CTE>)` lists are evaluated per outer row on D1, or each ephemeral-table probe is billed. CHANGES.REVIEW's live EXPLAIN reported them as uncorrelated `LIST SUBQUERY`, so the plan text alone does not show this. **Release Overlap (same CTE/pairs construction) is unmeasured and must be presumed the same until measured on the smallest pair.** Compare already fails on D1 (error 7500, CHANGES.REVIEW).
- **D1 bills rows that pass through temp sort B-trees** (L3: 1,488 rows = 744 scanned + 744 sorted; L1: 331 ≈ 167 + 164). Any estimate that counts only table/index rows is low by up to 2× wherever the plan shows `USE TEMP B-TREE`.
- **Plans (30 EXPLAINs) and sizes** are recorded in the inventory, with verdicts where the evidence allows. Highlights: live exposure `SCAN h` + correlated subquery (P11); entity search `SCAN entity_master` (E01); 13F manager search `SCAN managermaster` + `SCAN manageraliases` covering index (T01/T02, aliases ≈ 71k ids issued); `/api/universe-changes` counts every `complete` holdings row (P07, ≈ 0.74M), but `universe_changes_monthly` is **empty** (L5: 1 row read) and its writer `computeUniverseChanges` has no caller, so today the route stops after 1 row.
- Served holdings rows: Σ `holdings_count` = **740,009** over 744 headers, 245 series, 2025-05…2026-09; largest month **BND 17,489** (L2/L3).

## 4. Not done (stopped)

- No release exposure measurement (stock / country), no entity-search, graph, 13F or etf-list measurement. Those rows in the inventory are **estimated** from plan + size, marked so.
- The inventory is **partial**: every route is listed with auth, plan and an estimate or measurement, but the C-9 requirement "measured worst case per route" is met only for the routes with prior or today's measurements.

## 5. Consequences (C-5) — for the Main Lane

1. **Today:** treat D1 as down until 00:00Z Wed 16. No D1 work today (CHANGES2 build must be D1-free; no rehearsal reads). Expect health-check failure alerts and Ops/site errors; they are explained by this run. Confirm the lockout from the Cloudflare dashboard or `d1-today` once analytics catches up (≈ 08:35Z), not with a D1 query.
2. **CHANGES2 (scope "A", DML-1214-4):** a4a9087's Changes design is not shippable on D1 as measured. The build must re-design the comparison for D1 (not only fix Compare's 5-term limit). Its review's live measurement must start at **XLE-size (≤ 30 rows a month)**, read `meta.rows_read`, and scale before any larger fund. Never run it on BND.
3. **Kill switch:** ship the three routes **switched off by default**. Turn them on only after a measured live cost on a mid-size and the largest fund within budget.
4. **C-4 measuring rule (Main Lane controls):** add "an estimate from local SQLite is not an estimate of D1 cost; measure on D1 at the smallest input first". A per-statement stop rule cannot bound a single statement.
5. **Release exposure (x3 meter):** its plan is bounded, but it is **unmeasured on D1** and uses the same MATERIALIZED-CTE + `IN (SELECT …)` shapes. The meter reconciles after a call, so it cannot stop a single over-cost call. Measure it smallest-term-first before go-live (runbook v5).
6. **Runbook v5 / C-10 rehearsal:** every live call in it needs a measured cost on D1 taken smallest-input-first. "≈ 36k / ≈ 0.5M" for BND Changes is withdrawn.

## 6. Non-actions

- Wrote only `claude/MA-DEC-Route_Cost_Inventory.md` (partial) and this report. No commit, push, deploy, code edit, secret or `.env*` read, Status/board/Tower/LANE_OPENER/Main Lane record edit. No subagents. 0 D1 writes.
- No HTTP call to any D1-backed route. The only HTTP calls were the anonymous `d1-today` GET (0 D1) and `wrangler deployments list` reads (Cloudflare API, no D1).
