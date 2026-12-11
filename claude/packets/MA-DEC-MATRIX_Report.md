# MA-DEC-MATRIX — Report (data coverage and freshness matrix, read-only)

```text
PACKET:     MA-DEC-MATRIX · Control v1 (caadc806…fb29) · Task v1 (e5d13e40…8355) — both verified against _Status.json
RUN:        r-20261210T193054Z-3597 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
ROLE:       Analyst with ETF PL, Entities PL and Ops view
WINDOW:     Thu 10 Dec 2026; begin 19:30:54Z; D1 reads 19:32:17Z → 19:36:08Z (after 07:10Z, not Sunday, not 04–05Z, no freeze window)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD 35bd82d = origin/December-2026 (fetched 19:30:59Z)
D1:         10,454 rows read (budget 20,000) · 0 written · no read over the stop rule (> 2× estimate and > 1,000)
OUTPUT:     claude/MA-DEC-Coverage_Freshness_Matrix.md (sha256 a851bfdcf10925fe8d1cc60cf32995cbabd65460f362fa9e1e3230d1878f647f)
OUTCOME:    DONE — every Control item delivered; one finding for the Main Lane (§2, item 1)
```

## 1. What was delivered (Control "What" 1–5)

| Item | Where in the matrix | Status |
|---|---|---|
| 1. One row per dataset: holdings, entities/LEI, exposure, bonds, 13F, Filings, news/market, Ops ledger | §1 table (8 rows) | Done. News and market prices are **not stored in D1** (measured: no such table) |
| 2. Columns: covered, how fresh, refresh, gaps, cost to extend, user questions | §1 table; detail §2 | Done |
| 3. Freshness probes, EXPLAIN first and estimate first | §4; ledger §3 below | Done. DATA2's `idx_filing13f_report_period` **does not exist**. The 13F probe used the live `idx_holding13f_report_period` |
| 4. Holdings distribution and post-release projection, re-stated | §3, §3.1 | Done. Top-50 date re-stated (§2 below) |
| 5. No recommendation; costs per extension, not ranked | §5 | Done |

## 2. Findings for the Main Lane (record only, no recommendation)

1. **The "top 50 current ≈ 3 Jan" projection is for a different top 50 from the one the tier will serve.**
   - HLD.DAYS §8 took DATA2's top-50 backlog (58,717 rows), which is ranked by `etf_master.net_assets` with NULLs last. I reproduced it exactly from live data: 47 due, 58,739 rows.
   - The built tier ranks by `etf_master.net_assets`, falling back to the header's `net_assets` (HLD.DAYS §4.1). That brings in 40 different funds, among them BND (17.4k rows), VXUS, BNDX, VWO, VEA, VTI and VXF. Due rows for that list are ≈ 91.1k.
   - Re-stated (estimate): **top 50 ≈ Fri 15 Jan**; with the 2026-10 wave ≈ 17–20 Jan. **All funds ≈ 17–20 Feb**, unchanged within the estimate.
   - This does not affect correctness or the release. It affects the date the Founder was told for D1b.
2. **Holdings: 8 stranded months, not 6.** The Sun 6 Dec run added SPAB 2026-09 (3,500 rows) and SPDW 2026-09 (1,600 rows), for 23,400 invisible rows in total. The new writer's first-visit delete covers them (PREFLIGHT R1).
3. **The exposure back-fill finished on Wed 9 Dec** (`remaining_holder_months 0`). Today's run was `skipped` with reason `empty_input`, which is the expected state. DATA2 had projected 10–11 Dec.
4. **13F is about 3 quarters behind.** The newest period stored is 2025-12-31; 2026 Q1–Q3 filings are public. There is no recurring job.
5. **Filings stop around mid-2026.** The newest dates in the most recently inserted rows are 18 Jun (filings), 6 Aug (facts) and 6 Jul (events).
6. **No instrument-to-entity mapping has been inserted since 5 Aug.** Securities first held after then get no exposure mapping until a mapper run, and those runs are held until KI-DEC-DUP-SEED (S-3).
7. **`entity_master` max id jumped 715,038 → 745,455 with a single row (7 Dec 06:50Z).** Ids are not counts. The row count stays ≈ 43.2k (the 9 Dec full scan). The jump's cause was not investigated (out of scope).
8. **The boost is paused, as decided.** The local log (9–10 Dec) and the last ledger end event (2 Dec) match the recorded pause: `ops_job_pause` pause_id 4, 2 Dec 19:36:55Z → 15 Jan 2027 (December Decisions Log, 2 Dec). Record only.

## 3. Query ledger

Every statement was a single `SELECT`, sent through a scratchpad helper. The helper:

- refuses anything else;
- refuses any call that would take the run past 20,000 rows;
- runs `EXPLAIN QUERY PLAN` first (0 rows each);
- refuses a plan with a table SCAN unless explicitly allowed;
- sets a stop flag on > 2× estimate **and** > 1,000 rows.

"Est." was set before each call. Times are UTC, 10 Dec.

| # | Time | Est. | Plan | rows_read | Running |
|---|---|---|---|---|---|
| S01 | 19:32:17 | 350 | SCAN sqlite_master (schema, `_cf_%` excluded) | 167 | 167 |
| P01a | 19:32:4x | 50 | — SQL syntax error from shell word-splitting; not executed | 0 | 167 |
| P01b | 19:32:56 | 50 | refused by the helper's SCAN guard (`SCAN CONSTANT ROW`, no table); not executed | 0 | 167 |
| P01 | 19:33:01 | 50 | `MAX(rowid)` × 25 tables — SEARCH each | 25 | 192 |
| H00a, H10a | 19:33:08–09 | 2 each | refused by the SCAN guard (covering-index walk with LIMIT 1); not executed | 0 | 192 |
| H01a | 19:33:08 | 2 | SEARCH `idx_holding13f_report_period` (`< ''`, an empty seed from the refused H00a) | 1 | 193 |
| H00 | 19:33:18 | 2 | SCAN … COVERING INDEX `idx_holding13f_report_period` ORDER BY DESC LIMIT 1 | 1 | 194 |
| H01–H04 | 19:33:19–22 | 2 each | SEARCH `idx_holding13f_report_period` (`report_period < ?`) LIMIT 1 | 1 each (4) | 198 |
| H10 | 19:33:23 | 2 | same index ASC LIMIT 1 | 1 | 199 |
| F01 | 19:33:33 | 21 | `filing13f` rowid DESC LIMIT 20 | 20 | 219 |
| F02 | 19:33:34 | 4 | `managerissuerpositionquarterly` rowid DESC LIMIT 3 | 3 | 222 |
| F03 | 19:33:36 | 21 | `issuerfilingmaster` rowid DESC LIMIT 20 | 20 | 242 |
| F04 | 19:33:37 | 6 | `financialfact_reported` id DESC LIMIT 5 | 5 | 247 |
| F05 | 19:33:38 | 6 | `issuereventstream` id DESC LIMIT 5 | 5 | 252 |
| F06 | 19:33:39 | 4 | `issuerperiodsummary` id DESC LIMIT 3 | 3 | 255 |
| E01 | 19:33:48 | 270 | SCAN `etf_master` (264) | 264 | 519 |
| E02 | 19:33:49 | 830 | SCAN `fund_snapshot_monthly` (headers) | 742 | 1,261 |
| E03 | 19:33:50 | 30 | `holdings_pipeline_state` PK × 7 keys | 11 | 1,272 |
| E04 | 19:33:52 | 30 | `holdings_pipeline_state` PK range `offset_*` | 9 | 1,281 |
| E05 | 19:34:22 | 760 | SCAN `fund_snapshot_monthly` (`net_assets`, for the tier ranking) | 742 | 2,023 |
| B01 | 19:34:29 | 1,200 | SCAN `bond_issuance` + temp B-trees (aggregates) | 943 | 2,966 |
| B02 | 19:34:30 | 1,200 | SCAN `bond_issuance` + temp B-tree GROUP BY | **1,886** (1.57×, under the 2× rule) | 4,852 |
| B03 | 19:34:31 | 40 | SCAN `bond_issuer_link` + GROUP BY | 68 | 4,920 |
| B04 | 19:34:32 | 3 | SCAN `fi_serving_gate` (1 row) | 1 | 4,921 |
| X01 | 19:34:45 | 400 | SCAN `fund_exposure_coverage` | 366 | 5,287 |
| X02 | 19:34:46 | 2 | `entity_exposure_monthly` PK DESC LIMIT 1 | 1 | 5,288 |
| X03–X09 | 19:34:47–54 | 2 each | PK seeks `report_month < ?` LIMIT 1 | 1 each (7) | 5,295 |
| O01 | 19:35:03 | 300 | SEARCH `ops_job_run` `idx_ops_job_run_received` (≥ 1 Dec), phase end | 138 | 5,433 |
| O02 | 19:35:11 | 6 | SEARCH `ops_job_run` `idx_ops_job_run_job_at` (expbf, ≥ 9 Dec) | 5 | 5,438 |
| N01–N05 | 19:35:25–29 | 4 each | rowid/PK DESC LIMIT 3 on `entity_master`, `firds_instrument_reference`, `entity_isin_map`, `instrument_master`, `instrument_entity_map` | 3 each (15) | 5,453 |
| H11 | 19:36:08 | 5,002 | SEARCH COVERING INDEX `idx_holding13f_report_period` (= '2025-12-31') LIMIT 5,001, counted | 5,001 | **10,454** |

- **Rows written: 0** on every call.
- The largest single read was 5,001 (H11, capped by design).
- `rowid DESC LIMIT n` plans show as `SCAN t`, but each read n rows, as estimated.
- **Lesson for the next estimator:** a GROUP BY through a temp B-tree read 2 rows per table row (B02: 943 rows → 1,886). Estimate it like DATA2's "2 per key" rule.
- Raw outputs, the helper (`q.mjs`), the ledger (`ledger.jsonl`) and the computation (`hld.mjs`) are in the session scratchpad, outside the repo.

## 4. Sources per cell

| Matrix cell | Live (this run) | Record |
|---|---|---|
| Holdings: covered, fresh, distribution, stranded, UITs, due counts | E01–E05, O01 | DATA HLD-01 (30 Nov comparison), DATA2 §5 (quarterly structure, 58,717 rows), HLD.DAYS §4.1 and §8 (tier rule, capacity, projection), REHEARSAL.ONLINE §4 (6 Dec baseline), DML-1205-9 and DML-1206-1 (schedule, limits) |
| Holdings: cost | — | DATA2 §6 and §10, DML-1203-7/-8 (index drops irreversible), HLD.DAYS §8 |
| Exposure | X01–X09, O01–O02, N04–N05, P01 | DATA2 §8.1 (munis, STIV), DML-1209-4 / EXP-D2 (over-cap), DML-1209-3 (S-3) |
| Entities and LEI | N01–N03, P01, local FIRDS and boost logs | ASSESS.OPS §2 and §4, DATA §5 (GLEIF 21 Oct), DML-1209-1/-3 (merges, seed shells, search ≈ 43k), DUP.APPLY v1 N1 (43,227-row scan), DML-1205-5 (FIRDS ≈ 401k → ≈ 212 reads) |
| Bonds | B01–B04 | BND.CHECK §1 and §5 (F3 cost, 12,069 facts), BND.BUILD.REVIEW, DML-1207-3, DML-1208-3/-4 |
| 13F | H00–H11, F01–F02, P01 | DATA §5, job manifest (manual seeds, `meridian-13f` shell) |
| Filings | F03–F06, P01 | DATA §5, job manifest (backfill offset 2605, ≈ 105k writes), ASSESS.OPS §2 (plist retired 27 Nov) |
| News and market | S01 (no table) | DATA §5 (`ma-market.js`) |
| Ops ledger | O01–O02, P01 | ASSESS.OPS §2 and §8, OPS.ALARM (checkpoint 2027-06-30, read in `13F Seed/check-pipeline-health.js:51`), DML-1205-7/-8 (dead-man) |

## 5. Limits of this run

- **No global date index** exists on `filing13f`, `issuerfilingmaster`, `financialfact_reported`, `issuereventstream` or `bond_offering_fact`. For those, freshness is "newest dates among the most recently inserted rows", a floor and not a proven maximum.
- Row counts are `MAX(rowid)` bounds, except `entity_master` (row count from the 9 Dec scan) and `bond_issuance` (counted).
- No SEC or EDGAR request was made. "Due a newer filing" uses HLD.DAYS's calendar rule, not EFTS. DATA2's EFTS counts are the evidence that the rule matches reality, and my reproduction of its top-50 figure (58,739 vs 58,717) supports that.
- The top-50 re-statement assumes each due filing is about the size of the stored month.

## 6. Non-actions

- **D1:** 0 writes, no `--file`, no PRAGMA. The single `--command` SELECTs went via `wrangler` (OAuth), using `wrangler-holdings.toml` only for the database binding.
- **No:** deploy, code edit, commit, push, secrets or `.env*` opened, or subagent.
- **Files written:** the matrix and this report only.
- **Files read and not changed:** the local log files (`firds-seed.log`, `entities-enrich-boost.log`) and `13F Seed/check-pipeline-health.js:51`.
- **Not touched:** Status files, `STATUS_BOARD.md`, factory files, LANE_OPENER files and Main Lane records. `13F Seed/gleif-seed.js` was not opened.
