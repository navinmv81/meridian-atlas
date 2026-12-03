# MA-DEC-HLD.COST.CR — Report (change request: cut writes per holding — analysis only)

```text
PACKET:     MA-DEC-HLD.COST.CR · Control v1 (4c9f5e3c…5a70) · Task v1 (987500…e5b8) — both verified against _Status.json
RUN:        r-20261203T202609Z-c005 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
ROLE:       ETF Product Lead, with an Entities Product Lead section (CR §7)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD f099080 = origin/December-2026 (fetched 20:26Z) · Thu 3 Dec 20:26Z (not Sunday, not 04–05Z, no freeze window)
D1:         501 rows read (budget 2,000; stop 1,600) · 0 written · D1 work 20:27:25Z → 20:30:57Z
OUTCOME:    complete — CR written: claude/packets/MA-DEC-HLD.COST_Change_Request.md
```

## 1. Result in five lines

- **Recommended:**
  - drop 4 indexes with **zero live readers**: `idx_holdings_security`, `idx_holdings_cusip`, `idx_fhm_isin`, `idx_holdings_month`;
  - replace the per-row `snapshot_status` UPDATE with **"the header row is written last, and its existence = complete"**.
- **Writes per holding: 11 → ≈ 5** (insert 9 → 5; mark-complete 2 → 0; +≈ 3 writes per fund-month for the header).
- **All 4 drops are effectively irreversible on Free.** Each rebuild is a single `CREATE INDEX` over ≈ 0.70–0.72M rows, about 7× the 100k/day hard limit, and one statement cannot be split across days.
- **No live query changes plan** when the 4 are dropped (29/29). The one plan that changes, P16, reads fewer rows.
- **Pre-existing findings outside scope:**
  - `/api/etf-exposure` does uncached full-table scans (R5);
  - `/api/etf-changes`, `/api/etf-overlap` and `/api/etf-compare` already serve partial months (the CR fixes this);
  - `computeUniverseChanges` / `refreshPhaseReadinessCache` are dead code;
  - 4 of the 7 live indexes are in no migration file.

## 2. Query ledger

| # | UTC | Statement (via `npx wrangler d1 execute meridian-etf --remote --json --command`) | rows_read | rows_written | Rule |
|---|---|---|---|---|---|
| Q1 | 20:27:25 | `SELECT name, tbl_name, sql FROM sqlite_master WHERE type='index' AND tbl_name IN ('fund_holdings_monthly','fund_snapshot_monthly')` | 167 | 0 | step 1 (sqlite_master) |
| Q2 | 20:27:46 | `SELECT tbl, idx, stat FROM sqlite_stat1 WHERE tbl IN (…)` → **error: no such table: sqlite_stat1** | 0 | 0 | sqlite_stat1 lookup |
| Q3 | 20:28:42 | `SELECT type, name, tbl_name, sql FROM sqlite_master WHERE tbl_name IN (11 tables joined by the readers) AND sql IS NOT NULL` (schema for the local planner model) | 167 | 0 | sqlite_master |
| Q4–Q7 | 20:30:48–50 | 29 × `EXPLAIN QUERY PLAN …` in 4 calls (P1–P20, H1–H4, E1, B1–B2, N1, D1) | 0 (each) | 0 | EXPLAIN |
| Q8 | 20:30:57 | `SELECT type, name, tbl_name FROM sqlite_master WHERE type IN ('view','trigger') AND sql LIKE '%fund_holdings_monthly%'` → none | 167 | 0 | sqlite_master |
| | | **Total** | **501** | **0** | |

- **No query read table rows.**
- **Q2 consequence:** D1 keeps no planner statistics. The table's row count therefore comes from a known figure, not `sqlite_stat1`: DATA (30 Nov) read the whole table at **703,818 rows**. It has grown by ≈ 9–18k rows/week since.
- **Q3 was used for a local check:** an in-memory SQLite 3.51.2 copy of the exact live schema, with no statistics, matches live D1 index choice on **29/29** statements. Three plans differ only cosmetically: a `CREATE BLOOM FILTER` line on P17/P19, and the join order of the coverage probe on B1. The "after drop" plans in §4 come from that model; no index was dropped on D1.
- The helper scripts, raw outputs and model are in the session scratchpad, outside the repo.

## 3. Index table (live, Q1)

| Index | Columns | Repo source | Live readers (of 29) | Drop → effect | Saving / row | Verdict |
|---|---|---|---|---|---|---|
| `idx_holdings_series_month` | (series_id, report_month) | schema-phase1-holdings.sql | P2–P13, P17, P19, H1–H4 | many fall to `idx_holdings_month` / scans | 1 | **Keep** |
| `idx_holdings_status_series_month` | (snapshot_status, series_id, report_month) | **none** (fixtures + June doc only) | P1, P14, P15, P18, P20, E1, B1 (`INDEXED BY`), B2, D1 | B1 **errors**; P14/D1 scan | 1 (+1 on UPDATE) | **Keep** |
| `idx_holdings_security_name` | (UPPER(TRIM(security_name))) | **none** (June doc only) | N1 (enrich Phase 1, daily) | N1 → `idx_fhm_isin (isin>?)` range | 1 | **Keep** |
| `idx_holdings_security` | (security_ticker, report_month) | schema-phase1-holdings.sql | **none** | no plan change | 1 | **Drop** |
| `idx_holdings_cusip` | (cusip, report_month) | schema-phase1-holdings.sql | **none live** (MA-OCT-009 §4.4 PepsiCo check: one-off, passed; gate open since 30 Oct; `tests/fi-009-explain.mjs` S3 still asserts it) | no plan change | 1 | **Drop** (retire the S3 assertion) |
| `idx_fhm_isin` | (isin) WHERE isin IS NOT NULL | **none** (hand-made 17 Jun; `gate1-instrument-resume.js` one-off) | **none** | no plan change | 1 per ISIN row | **Drop** |
| `idx_holdings_month` | (report_month) | **none** (fixture + June doc) | P16 only (already a full index scan) | P16 → `SCAN` table (fewer reads); removes the UIT.BUILD 87k-row trap | 1 | **Drop** |
| `idx_snapshot_series` (header table) | (series_id, report_month) | schema-phase1-holdings.sql | B1, P17, P19 | duplicate of the PK autoindex | ≈ 1 per fund-month | out of scope (note) |

**Write model.** Insert = 1 row + 7 index entries + 1 `sqlite_sequence` = 9, which matches DATA2's measured 9.0. The UPDATE = 1 row + 1 status-index entry = 2, matching the measured 2.0. After the change: 1 + 3 + 1 = **5**.

## 4. Reader table (every live reader of `fund_holdings_monthly`)

Callers: meridian-proxy `App/ETF Refresh/src/index.js` (front end `ma-etf.js`: holdings-stored :1222, etf-changes :1749, etf-overlap :2104, etf-compare :2319, etf-exposure :2578, universe-changes :2826); meridian-holdings `holdings-pipeline.js`; meridian-entities-api `entities-api.js` R-EXP1 (front end `ma-entities.js:3146/3255/3268`); entities-enrich `exp-backfill.js` (06:00) and Phase 1; entities-seed Step 3 (Mon 04:00). The exact SQL for each `#` is in the CR evidence script (literal-substituted, shape-only literals).

| # | Caller / route | Live plan on fund_holdings_monthly (D1 EXPLAIN) | Changes if the 4 drop-candidates are dropped |
|---|---|---|---|
| P1 | proxy /api/etf-holdings-stored (latest month) | SEARCH idx_holdings_status_series_month | none |
| P2 | proxy /api/etf-holdings-stored (rows) | SEARCH idx_holdings_series_month | none |
| P3 | proxy /api/etf-changes (2 latest months) | SEARCH idx_holdings_series_month | none |
| P4 | proxy /api/etf-changes (new positions) | SEARCH idx_holdings_series_month | none |
| P5 | proxy /api/etf-changes (weight changes join) | SEARCH idx_holdings_series_month | none |
| P6 | proxy /api/etf-overlap (latest month, any status) | SEARCH idx_holdings_series_month | none |
| P7 | proxy /api/etf-overlap (shared join) | SEARCH idx_holdings_series_month | none |
| P8 | proxy /api/etf-overlap (total weight) | SEARCH idx_holdings_series_month | none |
| P9 | proxy /api/etf-overlap (country join) | SEARCH idx_holdings_series_month | none |
| P10 | proxy /api/etf-compare (top10, latest-month subquery) | SEARCH idx_holdings_series_month | none |
| P11 | proxy /api/etf-compare (countries) | SEARCH idx_holdings_series_month | none |
| P12 | proxy /api/etf-compare (concentration) | SEARCH idx_holdings_series_month | none |
| P13 | proxy /api/etf-compare (pairwise overlap) | SEARCH idx_holdings_series_month | none |
| P14 | proxy /api/etf-exposure (any complete) | SEARCH idx_holdings_status_series_month | none |
| P15 | proxy /api/etf-exposure ?stock (rows) | SCAN (whole table) + per-row correlated SEARCH idx_holdings_status_series_month (R5) | none |
| P16 | proxy /api/etf-exposure ?stock (trend) | SCAN idx_holdings_month | idx_holdings_month → SCAN (table) |
| P17 | proxy /api/etf-exposure ?stock&meta=fc | SCAN idx_holdings_series_month (full index scan; R5) | none |
| P18 | proxy /api/etf-exposure ?country (rows) | SCAN (whole table) + per-row correlated SEARCH idx_holdings_status_series_month (R5) | none |
| P19 | proxy /api/etf-exposure ?country&meta=fc | SCAN idx_holdings_series_month (full index scan; R5) | none |
| P20 | proxy /api/universe-changes (stats) | SEARCH idx_holdings_status_series_month | none |
| H1 | holdings processEtfHoldings completeness COUNT | SEARCH idx_holdings_series_month | none |
| H2 | holdings storeHoldings DELETE stale month | SEARCH idx_holdings_series_month | none |
| H3 | holdings storeHoldings mark-complete UPDATE | SEARCH idx_holdings_series_month | none |
| H4 | holdings coverage_depth COUNT(DISTINCT month) | SEARCH idx_holdings_series_month | none |
| E1 | entities-api R-EXP1 /api/exposure/etf/:symbol | SEARCH idx_holdings_status_series_month (7 subqueries incl. the `ns` skip-scan; `h` range; no table scan) | none |
| B1 | entities-enrich expbf candidates | SEARCH idx_holdings_status_series_month (`INDEXED BY` — errors if this index is dropped) | none |
| B2 | entities-enrich expbf batch (h CTE; count stmt, same CTE as the inserts) | SEARCH idx_holdings_status_series_month | none |
| N1 | entities-enrich Phase 1 isin lookup | SEARCH idx_holdings_security_name | none |
| D1 | entities-seed Step 3 issuer DISTINCT | SEARCH idx_holdings_status_series_month | none |

**Not live (checked and marked retired or one-off; nothing to change):**

- `catchup-script.js`: "One-time catch-up", 29 ETFs.
- `uit/uit-nport-load.mjs` and `uit-dryrun.mjs`: the UIT apply, done 27 Nov.
- `gate1-instrument-resume.js`, `gate3-exposure.js`, the `gate3v2/*.sql` files, `isin-backfill*.js`, `task_6a_instrument_normalization.mjs`: June–October one-offs.
- `computeUniverseChanges()` and `refreshPhaseReadinessCache()` in `holdings-pipeline.js`: defined but **never called** (dead code). `/api/universe-changes` therefore serves whatever `universe_changes_monthly` last held.
- `App/Ops`: no reference to the table.
- `entities-delta.js`: comment only.

**No views or triggers (Q8).**

## 5. Rollback-cost table

| Drop | Rebuild writes (≈ rows) | 100k/day hard limit | Splittable? | Label | If ever needed |
|---|---|---|---|---|---|
| `idx_holdings_security` | ≈ 0.70–0.72M | ≈ 7× over | No (one `CREATE INDEX`) | **Effectively irreversible** | planned D1 outage day (≈ 24 h, all writers paused, one index per day), or shadow-table copy ≈ 65+ days |
| `idx_holdings_cusip` | ≈ 0.70–0.72M | ≈ 7× | No | **Effectively irreversible** | same |
| `idx_holdings_month` | ≈ 0.70–0.72M | ≈ 7× | No | **Effectively irreversible** | same |
| `idx_fhm_isin` | ≤ 0.72M | up to 7× | No | **Effectively irreversible** | same |
| `DROP INDEX` itself | 1 write, ≈ 319 reads each (ENT-CR1, ML-1029-1) | — | — | cheap | — |
| Status-UPDATE removal | code rollback + ≤ 3,500 × 2 writes per in-flight held fund | fits | yes | **Reversible** | CR §8 |

## 6. UPDATE-removal design (summary; full text in CR §6–§7)

- **Invariant:** a fund-month is served if and only if its `fund_snapshot_monthly` header exists. The header is written **last**: deleted first on a re-fetch, written after the final row. Rows are inserted as `'complete'`.
- **Legacy sweep:** `UPDATE … SET 'complete' WHERE … AND snapshot_status IS NULL` on completion. It costs 0 writes for fresh months and completes the 6 stranded months if they are resumed.
- **Migration:** delete the headers of the 6 `offset_*` months (≈ 18 writes). Stranded and orphaned NULL rows stay invisible until C3.
- **Readers to change:**
  - **Proxy:** P1 (+ header EXISTS); P14; P15/P18 (newest complete month from the header, not a per-row correlated MAX); P3, P6, P10–P13, P17/P19 (newest month from the header — this fixes the pre-existing partial-month leak).
  - **R-EXP1** (Entities): `latest`/`asked`/`previous_month` and the `ns` skip-scan move to `fund_snapshot_monthly`, plus an `EXP_CACHE_GEN` bump.
  - **No change:** expbf (fed by headers already; keep its `INDEXED BY`), entities-seed (accept), enrich Phase 1.
- **UIT:** the loader replays NULL + UPDATE. Its rows are already complete, with headers. Re-pin `UIT_PIPELINE_SHA` and the `storeHoldings` slice.
- **Cursor fix `4ef2203`:** compatible. Held funds and orphaned months are invisible by construction. Re-pin `CURSOR_PIPELINE_SHA`. The Ops C1 fix is independent.
- **Saving:** −2 writes per row, +≈ 3 per fund-month.

## 7. Budget (summary; CR §9)

| | Writes | Reads | Limit check |
|---|---|---|---|
| Migration day (4 drops + 6 header deletes + checks) | ≈ 22 | ≈ 2k | ≪ 58k rule / 100k / 5M; not Sunday, not freeze windows, holdings paused |
| Steady state c | 11 → **≈ 5** | reader family (b) lower; R-EXP1 ≈ unchanged | — |
| Legacy sweep (once, only if resumed) | ≤ 36.6k in total | ≈ 1 per month | inside the holdings guard |
| Lever effect, Sunday only (80k/wk) | 16.0k rows/wk, sweep **14.8 wk** (was 32.6) | | inflow 18.3k: not alone |
| Lever effect, Sun/Wed/Fri (≈ 190k/wk) | 38k rows/wk, sweep **≈ 6.2 wk**; top-50 ≈ 1.5 wk | | keeps pace; meets D1b |

## 8. Decision request (one; CR §12)

**Which cost cut for the holdings release?**

1. **Recommended — full set:** drop the 4 unused indexes + header-gated completion (c 11 → 5). **The drops are irreversible on Free.** Build Mon 7–Tue 8, review Wed 9, deploy Thu 10–Fri 11 with holdings.
2. **Reversible part only:** header-gated completion now (c 11 → 9); index drops to January.
3. **Defer the whole cost cut to January** (the C1b fallback if not green by Wed 9 Dec).

## 9. Findings outside this CR's scope (for the Main Lane)

| # | Finding | Severity | Suggested home |
|---|---|---|---|
| X1 | `/api/etf-exposure` (stock and country) plans as a **whole-table `SCAN h`** with a per-row correlated `MAX` subquery, and the `meta=fc` variants as a full index scan. Uncached. Estimated ≥ 0.7M rows per call (**not measured**: the read rule forbade it). A few calls a day could approach the 5M hard limit | High (risk) | Its own Ops/ETF packet: cache, or serve from `entity_exposure_monthly`; measure `meta.rows_read` first |
| X2 | `/api/etf-changes`, `/api/etf-overlap`, `/api/etf-compare` and the exposure meta pick the newest month **whatever its status**, so they serve partial or stranded months today (e.g. MBB 2026-08, 3,500/11,211) | Medium | Fixed by this CR's reader change (§6); separate fix if Option 3 |
| X3 | Schema drift: 4 of 7 live indexes and the `snapshot_status` column are absent from `schema-phase1-holdings.sql` | Low | Build packet: a live-schema migration file |
| X4 | `computeUniverseChanges` and `refreshPhaseReadinessCache` are never called; `/api/universe-changes` serves a stale table | Low | ETF PL backlog |
| X5 | `fund_snapshot_monthly.idx_snapshot_series` duplicates its PK autoindex | Info | Optional, cheap and reversible (small table) |

## 10. Non-actions

- **D1:** 501 rows read. No D1 write, DDL, `--file` or PRAGMA, and no query that read table rows.
- **No change to code, schema, index, toml or cron. No deploy and no git write.**
- **No secrets** or `.env*` opened.
- **No subagent.** `13F Seed/gleif-seed.js` was not opened.
- **Files written (2):** `claude/packets/MA-DEC-HLD.COST_Change_Request.md` and this report.
- **Not touched:** status files, the board, `claude/factory/`, the LANE_OPENER files and Main Lane records.
