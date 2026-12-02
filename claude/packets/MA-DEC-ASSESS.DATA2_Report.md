STOPPED AT GATE: read-rule item 5 — query B5b (entity_merge_redirect PK probe) read 38 rows against an estimate of 18 (more than 2x); D1 work halted at 82,612 rows read (budget 130k, stop 104k); report finished from data already read

# MA-DEC-ASSESS.DATA2 — Report (data assessment completion, cursor defect, catch-up levers)

```text
PACKET:     MA-DEC-ASSESS.DATA2 · Control v1 (95fedb39…ba89) · Task v1 (6c8fb367…0956) — both verified against _Status.json
RUN:        r-20261201T084852Z-daa3 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   ETF Product Lead (Parts A, D) + Entities Product Lead (Parts B, C) lenses
WINDOW:     Tue 1 Dec 2026, D1 work 08:49:43Z → 08:57:20Z; SEC GETs 08:51–08:52Z (not Sunday, not 04–05Z, no freeze window)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD 0681d2f = origin/December-2026 (fetched 08:48Z)
INPUT:      MA-DEC-ASSESS.DATA_Report.md sha256 f01357f7…435d (verified), read in full
D1 READS:   82,612 rows (budget 130k, stop 104k) — under budget; stopped by read-rule item 5, see §1
D1 WRITES:  0
SEC GETs:   244 of ≤ 300 (efts.sec.gov only; 3 HTTP 500s retried once each); ≈ 3.8 req/s
OUTCOME:    STOPPED AT GATE (read-rule 5). Parts D1, D2, D3 and A are complete; B is partly delivered; C was not run. Gaps are in §11.
```

## 1. The gate, plainly

- **What happened.** B5b probed `entity_merge_redirect` by primary key for 18 entity ids. I estimated 18 rows, and it read 38. That is more than 2× the estimate, so read-rule item 5 required me to stop. It is 20 rows over, about 0.0004% of the day's read allowance. Nothing was harmed and nothing was written.
- **Why the estimate was wrong, and why that is on me.** I had two warnings and missed both:
  - D1b had already shown that an index lookup that returns table rows costs about 2 reads per row (241 rows returned, 490 read).
  - B5a, one second earlier, read 36 rows for 17 primary-key hits.
  - On top of that, I added a needless `OR duplicate_id IN (SELECT 0)` term, which turned the plan into a MULTI-INDEX OR.
- **The rule for any re-issue.** Estimate primary-key and index lookups at **2 reads per probed key**, and covering-index ranges at 1 per row plus 1. Every other entry in the ledger matched that rule.
- **After the gate.** No further D1 query was issued. B5c and B5d were blocked by the helper's stop flag before they reached D1 (0 rows each). Part C and the coverage re-read were not run.

## 2. Reused from DATA (not re-queried)

| What | Value | Source |
|---|---|---|
| Universe | 241 qualifying ETFs; 735 fund-months; ~704k live holdings rows | §3 HLD-01, §2 |
| Freshness ("age vs 2026-09") | 7 / 17 / 30 / 52 / 42 / 41 / 44 / 8 | §3 HLD-01 |
| Guards | `PIPELINE_BATCH_SIZE` 20; `MAX_BATCHES_PER_RUN` 35 (3,500 rows); `DAILY_WRITE_LIMIT` 80k | §3 HLD-02 |
| Writes per row | ≈ 11 (refined in §6.1) | §3 HLD-02 |
| Full pass | 237,261 rows ≈ 2.61M writes ≈ 33 Sundays | §3 HLD-02 |
| Large-fund list | 17 funds over 3,500 rows | §3 HLD-02 |
| Coverage | `fund_exposure_coverage` match-rate statistics; 149/241 funds | §4 EXP-D1 |
| Back-fill | 228 eligible / 71 done; 16.1k holdings per run day | §4 EXP-D4 |
| EXP-D5 | 013 artifacts; TSMC set; proposed first set ≈ 1,500 writes | §4 EXP-D5 |
| Options | HLD-03 Options 1–4; Sun+Wed+Fri ≈ 190k writes/week after the back-fill ends | §3 HLD-03 |

Consistency check: I recomputed the age distribution from this run's own `fund_snapshot_monthly` read (D1c). It reproduces DATA exactly (7/17/30/52/42/41/44/8).

## 3. Query ledger

How to read it:

- Every query was a single `SELECT` sent through a helper. The helper refuses anything else, any estimate above 50k, and any query that would push the running total past 104k.
- `EXPLAIN QUERY PLAN` ran before each query and read 0 rows every time.
- "Est." was written before the query ran. All times are UTC on 1 Dec.

| # | Time | Est. | Plan | rows_read | Running |
|---|---|---|---|---|---|
| Q01 | 08:49:43 | 5 | `MAX(rowid)` × 3 (holdings_pipeline_state 3,379 · fund_snapshot_monthly 806 · ops_job_run 1,004) — SEARCH | 3 | 3 |
| D1a | 08:49:48 | 3,379 | SCAN holdings_pipeline_state (non-counter keys + Nov counters) | 83 | 86 |
| D1b | 08:50:08 | 264 | SEARCH etf_master USING INDEX idx_etf_master_nport + temp B-tree (pipeline order) | 490 | 576 |
| D1c | 08:50:09 | 806 | SCAN fund_snapshot_monthly (all headers) | 735 | 1,311 |
| A01 | 08:50:15 | 30 | SEARCH ops_job_run idx_ops_job_run_job_at (holdings, since 1 Oct) | 5 | 1,316 |
| N_AVEM | 08:51:08 | 3,500 | COVERING INDEX idx_holdings_status_series_month (NULL, S000066454, 2026-05) LIMIT 6,999 | 3,501 | 4,817 |
| N_BND | 08:51:09 | 3,500 | same (S000002564, 2026-06) | 3,501 | 8,318 |
| N_BNDX | 08:51:10 | 3,500 | same (S000035729, 2026-07) | 3,501 | 11,819 |
| N_IGLB | 08:51:11 | 3,500 | same (S000026651, 2026-08) | 3,501 | 15,320 |
| N_MBB | 08:51:13 | 3,500 | same (S000013702, 2026-08) | 3,501 | 18,821 |
| N_ONEQ | 08:51:14 | 800 | same (S000006011, 2026-08) LIMIT 1,599 | 801 | 19,622 |
| D3cal | 08:54:20 | 400 | INDEX idx_holdings_status_series_month (SCHG 2026-08, weights; calibration: 1 read per row) | 196 | 19,818 |
| D3_AGG | 08:54:29 | 13,269 | same, AGG 2026-05 weights | 13,270 | 33,088 |
| D3_MBB | 08:54:30 | 11,146 | same, MBB 2026-05 | 11,147 | 44,235 |
| D3_VXUS | 08:54:31 | 8,878 | same, VXUS 2026-04 | 8,879 | 53,114 |
| D3_SPAB | 08:54:33 | 8,343 | same, SPAB 2026-03 | 8,344 | 61,458 |
| A2 × 10 | 08:55:05–16 | 4,757 total | same index, one fund-month each: SCHG 05/08, SCHM 05/08, KRE 03/06, TLT 02/05, SCHF 05/08 | 4,763 total (each = est + 1) | 66,221 |
| B1_SCHG | 08:56:03 | 975 | R-EXP1-style look-through (holdings → instrument_entity_map PK → 3× redirect PK), GROUP BY tier, asset_cat | 771 | 66,992 |
| B1_EWT | 08:56:05 | 445 | same, EWT 2026-05 | 343 | 67,335 |
| B1_HYG | 08:56:06 | 6,620 | same, HYG 2026-05 | 5,183 | 72,518 |
| B1_HYD | 08:56:07 | 10,520 | same, HYD 2026-07 | 4,261 | 76,779 |
| B1_SCHF | 08:56:09 | 7,390 | same, SCHF 2026-08 | 5,743 | 82,522 |
| B4a | 08:56:42 | 5 | ops_job_registry PK (expbf) | 1 | 82,523 |
| B4b | 08:56:43 | 20 | ops_job_pause idx_ops_job_pause_job_end (expbf) | 2 | 82,525 |
| B4c | 08:56:44 | 20 | ops_job_run idx_ops_job_run_job_at (expbf, since 26 Nov) | 13 | 82,538 |
| B5a | 08:57:19 | 18 | entity_master INTEGER PRIMARY KEY × 18 | 36 (= 2×, at the limit) | 82,574 |
| **B5b** | 08:57:20 | 18 | entity_merge_redirect MULTI-INDEX OR, PK × 18 | **38 (> 2× — gate)** | **82,612** |

- No query came near the 50k per-query cap; the largest read was 13,270.
- No correlated subquery joined a per-fund list to a protected table. Every query on a protected table was for one fund.
- Raw outputs and the helper are in the session scratchpad (outside the repo).

## 4. Part D1 — cursor defect: **CONFIRMED**

**The code.** All lines are in `App/ETF Refresh/src/holdings-pipeline.js`.

- `:161–162`: `const done = await processEtfHoldings(db, etf); if (done) completedCount++;` A `done === false` result does not break the loop, so later ETFs in the batch still run.
- `:163` claims the opposite: "If done === false the ETF has a saved resume offset — etf_offset stays pointing at it". It does not.
- `:176`: `const newOffset = offset + completedCount;` This is a count of completions, not the position of the first unfinished ETF.
- `:197`: `offset_after: … : newOffset`. The heartbeat reports this same positional value.
- `:238–240`: `const offsetKey = \`offset_${ticker}_${reportMonth}\`;` The resume key is tied to the month. When the fund is next reached and a newer filing exists, that newer month has no key and is inserted from row 0. The old key is orphaned.

**The run that proves it — Sunday 15 Nov** (ops_job_run event 658, A01):

| Pos. (237-fund order) | ETF | Writes | Outcome |
|---|---|---|---|
| 133 | KRE | 330 | completed (deferred mark-complete from 8 Nov: 165 rows × 2) |
| 134 | LIT | 521 | completed |
| 135 | LQD | 34,837 | completed (3,167 rows × 11.0) |
| **136** | **MBB** | **31,500** | **partial: 3,500 rows × 9.0, `MAX_BATCHES_PER_RUN` hit, key `offset_MBB_2026-08 = 3500`** |
| 137 | MCHI | 6,391 | completed |
| 138 | ONEQ | 7,191 | partial: 800 rows, write limit hit, key `offset_ONEQ_2026-08 = 800` |

- `items_progressed` was 4, so `cursor_after` = 133 + 4 = **137 = MCHI**, one position *past* MBB.
- On 22 Nov the run began at MCHI (w = 0, already complete) and moved on. MBB was never revisited.
- By contrast, 8 Nov's partial KRE was the *last* ETF in its batch, so the cursor landed on it correctly. The defect bites only when a later ETF in the same batch completes, which is the normal case for a large fund.

**The three named large funds, plus the other three stranded months** (D1a, D1c, N_*). All six are behind today's cursor (163/241), so none is revisited until the pass wraps.

| ETF (17-list) | Pos. now | Stranded month | Header `holdings_count` | Rows stored (all `snapshot_status` NULL) | Key | Key written | Newest complete served |
|---|---|---|---|---|---|---|---|
| **BND** | 90 | 2026-06 | 17,409 | **3,500** | `offset_BND_2026-06 = 3500` | 18 Oct | 2026-03 |
| **BNDX** | 91 | 2026-07 | 7,380 | **3,500** | `offset_BNDX_2026-07 = 3500` | 18 Oct | 2026-04 |
| **MBB** | 137 | 2026-08 | 11,211 | **3,500** | `offset_MBB_2026-08 = 3500` | 15 Nov | 2026-05 |
| AVEM | 22 | 2026-05 | 3,921 | 3,500 | `offset_AVEM_2026-05 = 3500` | 20 Sep | 2026-02 |
| IGLB | 120 | 2026-08 | 3,815 | 3,500 | `offset_IGLB_2026-08 = 3500` | 1 Nov | 2026-05 |
| ONEQ | 140 | 2026-08 | 1,030 | 800 | `offset_ONEQ_2026-08 = 800` | 15 Nov | 2026-05 |

- **Exactly six `offset_*` keys exist**, one per stranded month, and each key's value equals the NULL-row count exactly. That confirms DATA's six stranded months.
- **18,300 invisible rows** are stored and paid for: about 165k writes at 9 writes per row.
- **When the cursor will next reach them:** it wraps after roughly 6 more Sundays (78 positions at about 14 per Sunday). AVEM (pos. 22) is reached about 2 Sundays after that, and BND (90) about 7. Both will have a newer filing by then. BND already has 2026-09 on EDGAR, so the resume key is orphaned and the 3,500 rows are deleted and re-inserted.
- **ONEQ** was stopped by the write limit, not the batch cap. On 22 Nov it was revisited with w = 0, and the run reported `errors: 2`. Whether ONEQ was one of those errors cannot be told from the event; error handling counts an error as "completed" (`:167`), so the cursor advanced past it anyway. ONEQ's case is **inconclusive**; the three named funds are **confirmed**.

**Second effect found: the cursor is shifted by any change to `etf_master` order.**

- On 29 Nov the cursor was 149, but the run started at **SCHF**, not at the expected next fund (SCHM).
- The reason: on 27 Nov the UIT load inserted DIA (pos. 99), MDY (139) and QQQ (145) ahead of position 149. SPY went to 180, after it. Total funds went from 237 to 241.
- As a result SCHF, SCHG and SCHI were re-checked: two cost w = 0, and SCHI picked up its new 2026-09 filing.
- The same happens whenever a fund is downgraded to `directory` (`:286`) or its `net_assets` changes. A positional cursor over a list that changes cannot be trusted. **The fix should key the cursor on series_id (or ordered position plus series), not on an integer offset.**

**Third observation.** SPY, DIA and MDY (pseudo `C…` series) returned **0 EFTS hits** (D2). `processEtfHoldings` then returns `undefined` (`:221`), so they are never counted as complete (DATA defect 2). SPY sits at position 180 in the next batches (`next` list of 29 Nov). QQQ's `S000101292` **does** resolve: its newest filing is 2026-09, against a stored 2026-06.

## 5. Part D2 — backlog ("latest month only" lever)

**Method:**

- Stored side: `fund_snapshot_monthly` (D1c). A month is complete unless it is one of the six stranded months.
- Filing side: 244 EFTS GETs. The query was the pipeline's own (`:210`): `q="<series_id>"`, `forms=NPORT-P`, `startdt=2024-01-01`.
- EFTS ignores `startdt` and returns every NPORT-P back to 2019, at most 28 per series. Only the dates mattered here.

**The key fact:** EDGAR's **public** NPORT-P is **quarterly per fund** (one filing per fiscal quarter-end, for example AGG: 2025-11, 2026-02, 2026-05, 2026-08). Fund quarter-ends are staggered: newest filed period is 2026-09 for 101 funds, 2026-08 for 67 and 2026-07 for 70. So DATA's "age in months vs 2026-09" **overstates** staleness for two-thirds of funds. The true measure is filings behind:

| Public NPORT-P filings newer than the newest complete stored month | 0 (current) | 1 (one quarter behind) | 2 (two quarters behind) | no EFTS hits |
|---|---|---|---|---|
| All 241 | 54 | 135 | 52 | 3 (SPY, DIA, MDY; counted in the 0 column above) |
| Top-50 (pipeline order) | 3 | 31 | 16 | 0 |
| Calendar-month gap (latest filed − newest complete) | 0 → 51 funds | 3 → 135 | 6 → 52 | — |

- **Fund-filings pending: 239**, held by 187 funds. Nobody is more than 2 filings behind.
- That is partly an artefact of `REPORT_MONTH_LOOKBACK = 2` (`:3`), because the pipeline never looks further back than 2 filings.

**Write cost of clearing the backlog.** Rows per pending filing are taken as the fund's newest stored `holdings_count`.

| Policy | Funds | Rows | Writes at c = 11 | Writes at c ≈ 6.5 (6–7) |
|---|---|---|---|---|
| All pending months (= latest + previous, since max is 2) | 241 | 274,322 | 3.02M | 1.78M |
| **Latest month only** | 241 | 206,430 | **2.27M** | **1.34M** |
| Latest + previous | 241 | 274,322 | 3.02M | 1.78M |
| All pending, top-50 | 50 | 73,244 | 0.81M | 0.48M |
| Latest only, top-50 | 50 | 58,717 | 0.65M | 0.38M |

- **Latest-only saves 25% of the catch-up (67,892 rows).** Today's code already processes the newest unfinished filing first. Setting `REPORT_MONTH_LOOKBACK = 1` would stop the return trip for the previous filing.
- **Inflow:** every fund files a new public NPORT-P each quarter, so the universe adds about 237k rows per 13 weeks, which is **about 18.3k rows a week**. Any capacity below that never catches up.
- The next wave, period 2026-10, becomes public around late December for about a third of funds.

## 6. Part D3 — concentration ("cap the giant funds" lever)

**Choice of funds.** The 4 largest by rows, one month each:

- BND (17,409 rows) exceeds 15k, so the next largest was used, per the Control.
- MBB is measured on 2026-05 (11,146, complete), because 2026-08 is stranded.
- Shares are of the sum of reported `weight_pct`. Leverage and securities-lending collateral make that sum 101–105%.

| Fund (month, rows) | Top 100 | Top 250 | Top 500 | Top 1,000 | Rows saved per pass at cap 100 / 250 / 500 / 1,000 |
|---|---|---|---|---|---|
| AGG (2026-05, 13,269) | 27.7% | 48.0% | 58.8% | 67.2% | 13,169 / 13,019 / 12,769 / 12,269 |
| MBB (2026-05, 11,146) | 30.4% | 44.6% | 59.2% | 75.8% | 11,046 / 10,896 / 10,646 / 10,146 |
| VXUS (2026-04, 8,878) | 38.7% | 54.8% | 67.8% | 79.6% | 8,778 / 8,628 / 8,378 / 7,878 |
| SPAB (2026-03, 8,343) | 31.8% | 53.2% | 66.9% | 74.8% | 8,243 / 8,093 / 7,843 / 7,343 |

**Across the universe** (from `holdings_count`, no holdings rows read):

| Cap | Funds affected | Rows per pass | Rows saved per pass | Share saved |
|---|---|---|---|---|
| none | — | 237,261 | — | — |
| 1,000 | 58 | 92,720 | 144,541 | 61% |
| 500 | 80 | 60,773 | 176,488 | 74% |
| 250 | 107 | 37,494 | 199,767 | 84% |
| 100 | 151 | 19,310 | 217,951 | 92% |

**Reading.** Even at 1,000 holdings, the four giant funds lose **20–33% of their weight**. They are bond and broad-international funds with long tails. A cap is a large saving in writes but a real loss of look-through: exposure for those funds would be materially understated.

## 7. Part A — HLD-02 completed

### 7.1 `per_etf` write costs (A01)

- `ops_job_run` holds **only 4** holdings end events since 1 Oct (8, 15, 22 and 29 Nov). The heartbeat emitter has reported since 8 Nov, so the 1 Nov and 25 Oct Sundays have no rows.
- **Not 6 Sundays, as the Control asked: 4 is all that exists.**

| Sunday | Cursor | Progressed / attempted | rows_written | Errors | Largest per-ETF costs |
|---|---|---|---|---|---|
| 8 Nov | 120 → 133 | 13 / 20 | 80,361 | 1 | ITOT 27,523 · JMST 16,962 · JPST 8,711 · IJR 7,510 |
| 15 Nov | 133 → 137 | 4 / 20 | 80,770 | 0 | LQD 34,837 · MBB 31,500 (partial) · ONEQ 7,191 (partial) · MCHI 6,391 |
| 22 Nov | 137 → 149 | 12 / 20 | 81,809 | 2 | SCHI 25,847 · SCHE 24,143 · SCHF 16,256 · RYH 6,080 |
| 29 Nov | 149 → 163 | 14 / 20 | 81,149 | 0 | SCHI 26,046 · SHYG 12,774 · SJNK 12,392 · SCHX 8,249 |

**Per-row cost, refined from DATA's "8 + 3".** I matched every `per_etf` entry against the snapshot each run created:

- **Insert = 9.0 writes per row.** MBB 31,500 / 3,500 rows; ONEQ 7,191 / 800; KRE 1,485 / 165 on 8 Nov, when its mark-complete was deferred.
- **Mark-complete UPDATE = 2.0 writes per row.** KRE 330 / 165 on 15 Nov, when only the deferred UPDATE ran.
- **Total = 11.0** for every fully processed fund (35 of 35 matched at 10.3–11.0).

**Consequence for Option 1.** Removing the UPDATE saves 2 writes per row (18%), not 3. Reaching c ≈ 6–7 also needs **2–3 of the 7 secondary indexes dropped**, which needs a usage audit and a CR. Treat c ≈ 6.5 as an **estimate**.

### 7.2 Skip-unchanged (stored vs previous quarter)

Five small funds, consecutive quarterly filings, one fund-month per query:

| Fund | Months | Rows prev → cur | Identity kept (CUSIP/ISIN/name) | Same `shares` | Row fully identical |
|---|---|---|---|---|---|
| SCHG | 2026-05 → 08 | 197 → 195 | 194 (99.5%) | 0 | 0 |
| SCHM | 2026-05 → 08 | 499 → 494 | 492 (99.6%) | 0 | 0 |
| KRE | 2026-03 → 06 | 153 → 165 | 151 (91.5%) | 0 | 0 |
| TLT | 2026-02 → 05 | 46 → 47 | 45 (95.7%) | 0 | 0 |
| SCHF | 2026-05 → 08 | 1,479 → 1,478 | 1,471 (99.5%) | 40 (2.7%) | 0 |
| **Total** | | 2,374 → 2,379 | **2,353 (98.9%)** | **40 (1.7%)** | **0 (0.00%)** |

**Verdict: skip-unchanged saves no rows.** No row was fully identical quarter to quarter, and only 1.7% kept the same share count. The lever only works as **delta storage**: identity stored once and values per month. That is a schema change (DATA Option 4), and it is not supported by this evidence as a December lever.

### 7.3 Offset keys and stranded NULL ranges

Delivered in §4. There are six keys, and each one's NULL-row count equals its key value: 3,500 × 5 and 800. In total that is 18,300 rows.

`holdings_pipeline_state` today also holds:

- `etf_offset 163`;
- `last_run_status running:163/241:partial:6`;
- `etfs_processed 14`;
- `hold_all_jobs false`;
- the November `writes_today_*` counters. Sundays show about 80–82k. Mondays show 34–37k, written at about 04:00 Monday when entities-seed runs; holdings does not run on Mondays.

## 8. Part B — EXP-D1, EXP-D4, EXP-D5

### 8.1 EXP-D1 — 4-way split (5 sampled funds, live R-EXP1 logic)

**Method.**

- One query per fund. It mirrors `EXP_SQL` (`entities-api.js` ~1018–1045): the same holding key (ISIN → CUSIP → ticker), `instrument_entity_map` and three redirect hops, grouped by tier and `asset_cat`.
- **Buckets:**
  - **identified** = mapped to an entity (any tier, redirect resolved);
  - **cash-derivatives** = unmapped or no-identifier rows with `asset_cat` in DE/DFE/DIR/DCR/DCO/DO/STIV/RA;
  - **unmatched** = has an identifier, no map row, not cash or derivative;
  - **not analysed** = no identifier, or redirect unresolved, and not cash or derivative.
- Shares are of the fund's total reported weight.

| Fund (month) | Holdings | Σ weight | Identified | Unmatched | Cash-deriv. | Not analysed | Of identified: cash vehicles (STIV) |
|---|---|---|---|---|---|---|---|
| SCHG (2026-08) | 195 | 100.0 | 190 / **99.9%** | 3 / 0.1% | 2 / 0.0% | 0 | 0.1 pp |
| EWT (2026-05) | 89 | 110.4 | 82 / **97.7%** | 5 / 2.1% | 1 / 0.0% | 1 / 0.2% | 10.4 pp |
| HYG (2026-05) | 1,324 | 110.5 | 1,267 / **97.1%** | 53 / 2.8% | 0 | 4 / 0.1% | 13.0 pp |
| HYD (2026-07, muni) | 2,104 | 96.8 | 26 / **1.8%** | 2,077 / **98.2%** | 1 / 0.0% | 0 | 0 |
| SCHF (2026-08) | 1,478 | 100.1 | 1,393 / **98.7%** | 83 / 1.3% | 1 / 0.0% | 1 / 0.0% | 0.5 pp |

**Findings.**

1. **Live coverage is much higher than the stored coverage table shows.** EWT is 2.2% mapped in `fund_exposure_coverage` (DATA §4) but **97.7%** live on 2026-05. The coverage row is from an older month and an older map state. DATA's 74.9% mean is a stale floor, not the live match rate. A re-read of the coverage table to date each row was planned but not run (gate).
2. **"Unmatched" is the gap that matters, and it is concentrated in munis.** HYD's 2,077 municipal bonds have identifiers but no entity. That is an identity-coverage gap (muni issuers are not in `entity_master`), not a data error. Equity and HY corporate funds leave only 0.1–2.8% unmatched.
3. **Cash and derivatives are negligible as an unmapped bucket.** But 10–13% of EWT's and HYG's weight is securities-lending cash collateral (STIV), and it is *identified*: mapped to a money-market entity. This inflates "identified" and pushes Σ weight above 100%. Worth a UI or tier decision; no change is made here.
4. "Not analysed" (no identifier) is 0–0.2%.

### 8.2 EXP-D4 — back-fill since 26 Nov (B4a–c)

**Configuration and pauses.**

- Registry `cf.meridian-entities-enrich.expbf`: `cron`, `ingest_enabled 1`, `daily_rows_written_cap 40000`.
- One pause exists in total: #3, 21 Nov 08:24Z → 22 Nov 10:14Z (BFS ship gate). There has been **none since 26 Nov.**

**Runs.** All 06:00Z; `remaining` is the job's own count, which includes new holder-months added by Sunday holdings.

| Day | Outcome | Holder-months done | rows_written | rows_read (job) | remaining after |
|---|---|---|---|---|---|
| Thu 26 Nov | partial | 23 | 17,290 | 135,308 | 162 |
| Fri 27 Nov | partial | 14 | 32,096 | 114,357 | 148 |
| Sat 28 Nov | partial (`run_limit`, 3 batches) | 3 | 37,042 | 243,856 | 145 |
| Sun 29 Nov | skipped (`out_of_window`) | — | 0 | 0 | — |
| Mon 30 Nov | skipped (`out_of_window`) | — | 0 | 0 | — |
| Tue 1 Dec | partial (`run_limit`) | 28 | 37,696 | 233,602 | **129** |

**Projection (estimate).**

- The pace is 68 holder-months over 4 run days, about **17 per run day**. 129 left ÷ 17 ≈ **7.6 run days**.
- Tue–Sat runs finish around **Thu 10 – Fri 11 Dec**. Adding Wednesday to `SKIP_UTC_DAYS` (C1) moves that to about Sat 12 – Tue 15 Dec.
- About 11 new holder-months arrive each Sunday.
- **This is a day later than DATA's 9–10 Dec.** Large holders cost whole days: Sat 28 Nov did 3 holders for 37k writes.
- The back-fill also **reads 114k–244k rows a day**, about 3–5% of the 5M daily read allowance. That is worth knowing before adding weekday holdings runs on the same days.

Fund-month progress from `fund_exposure_coverage` was not re-read (gate). The job's own `remaining_holder_months` above is the live proxy.

### 8.3 EXP-D5 — live probes (B5a done; B5b returned before the gate; B5c/B5d not run)

**`entity_master` (B5a):** 17 of 18 ids exist.

| Id | Name (normalised) | Created | Note |
|---|---|---|---|
| **#2191** | TAIWAN SEMICONDUCTOR MANUFACTURING CO | 2026-06-10 | survivor |
| **#97144** | TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY LIMITED | 2026-07-29 | **live, not redirected** |
| **#259478** | TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY | 2026-08-30 | **live, not redirected** |
| #95111 | TAIWAN SEMICONDUCTOR CO | 2026-07-29 | live |
| #114511 | TAIWAN SEMICONDUCTOR COMPANY | 2026-07-29 | live |
| #244792 | — | — | **absent from `entity_master`** |
| S1 pairs (12 ids) | all 12 present (e.g. 230822 "REZOLVE AI" / 26150 "REZOLVE AI LIMITED") | — | none redirected |

**`entity_merge_redirect` (B5b):** 1 row. **#244792 → #114511**, merged 2026-11-06 by **MA-OCT-013**. No other probed id is a duplicate.

**Corrections to DATA's proposed first set:**

- **Item 2 is half done already, and with a different survivor.** #244792 was merged into **#114511**, not into #95111. The remaining step is **#95111 ↔ #114511**. To keep the redirect chain short, either #95111 → #114511, or #114511 → #95111 with a redirect hop for #244792. That is one redirect plus repoints, not two.
- **Item 1 (TSMC) still stands:** #97144 and #259478 → #2191 are both live and unredirected.
- **S1:** all 6 pairs are still live and unredirected. They are unchanged since the 6 Nov export.
- **Not probed (gate):** repoint counts (`instrument_entity_map`, `entity_exposure_monthly`, `fund_entity_link`). The ~35–60-write estimate for TSMC remains unverified.

## 9. Part C — dataset freshness: **not run (gate)**

The indexed newest-date probes for 13F (`idx_filing13f_report_period`, `idx_holding13f_normalized_report_period`), Filings and bonds were next in sequence and were not issued.

Two of the probes have no date index:

- `issuerfilingmaster` has only `(cik, form_type)`.
- `bond_issuance` has no date index.

The probes therefore need `ORDER BY rowid DESC LIMIT 1` (newest inserted row), or a 1.1k-row scan for bonds. Estimated about 20 rows in total, at 2 per probe. DATA §5's matrix stands unchanged.

## 10. Part D4 — lever table

**Basis.**

- V = 237,261 rows (one quarter's filing for every fund).
- Inflow ≈ 18.3k rows a week.
- Latest-only backlog 206,430 rows (top-50: 58,717); all-pending 274,322.
- Capacity in rows a week = weekly write budget ÷ c, where c is writes per row.

"Weeks to current" means clearing today's backlog. "Keeps pace" means one full sweep takes ≤ 13 weeks, so no fund falls more than one filing behind.

**Every row below is an estimate.** The figures for c ≈ 6.5 and for 190k a week are not measured.

| Lever (alone, on today's baseline, unless stated) | Writes per full refresh (V) | Weeks to current: top-50 | Weeks to current: all | Keeps pace? | What the user loses |
|---|---|---|---|---|---|
| **Baseline today** (Sun 80k, c = 11, ≈ 7.3k rows/wk) | 2.61M | not prioritised; visited once per ~33-wk sweep | never (all-pending 37.7 wk, latest 28.4 wk, while ~18k rows/wk arrive) | **No** (32.6-wk sweep) | — (status quo: median fund 1 quarter behind, 52 funds 2 behind) |
| **Cursor fix** (key on series; hold on `done=false`) | 2.61M (same) | same as baseline | same as baseline | No | Nothing. Gains: the 17 large funds (50.4% of rows by current headers; DATA said 38%) can finish a month; stops sinking ~28k writes per stranded month (18,300 rows / ~165k writes stranded now); no skips or re-checks when `etf_master` changes. **Prerequisite for every other lever.** |
| **Cost cut** c 11 → ~6.5 (UPDATE −2, drop 2–3 unused indexes) | 1.54M | 4.8 (if ordered first) / sweep 19.3 | 16.8 latest-only, 22.3 all | **No** (19.3-wk sweep) | Nothing user-visible if the dropped indexes have no reader. Visibility moves to the snapshot header (R-EXP1 month probe change). Needs a CR. |
| **More days** Sun+Wed+Fri (≈ 190k/wk after the back-fill ends ~10–15 Dec), c = 11 | 2.61M | 3.4 if first | 12.0 latest, 15.9 all | **Borderline** (13.7-wk sweep) | Nothing, but it shares Wed/Fri with the back-fill (§8.2 reads) and the 58k rule. Same trigger, still 4/5 crons. |
| **Tiering** (order by staleness and usage; top-50 first) | 2.61M | **8.1** at baseline · **4.8** with cost cut · **2.0** with cost cut + more days | unchanged | Top-50 yes (needs 61.5k rows per 13 wk ≈ 4.7k/wk; baseline gives 7.3k); rest no | Tail funds wait longer. Needs a usage ranking (155 NULL `net_assets`). |
| **Latest month only** (`REPORT_MONTH_LOOKBACK` 2 → 1) | 2.61M per sweep; catch-up 2.27M instead of 3.02M (−25%) | 8.1 vs 10.1 (top-50: 58.7k vs 73.2k rows) | 28.4 vs 37.7 | No alone | The previous quarter is never back-filled for the 52 funds 2 behind (16 of top-50): no `previous_month` comparison and no universe-change view for them until their next filing. |
| **Cap giant funds at 1,000 holdings** | 1.02M (c = 11) / 0.60M (c = 6.5) | 3.3 (23.6k rows) | 9.9 latest (baseline capacity) | **Yes even at baseline** (12.7-wk sweep) | 58 funds truncated; the 4 largest keep only 67–80% of weight (§6). Look-through and exposure for bond and international funds are materially understated, and the holdings list is incomplete. Needs a visible "top 1,000 shown" disclosure. Cap 500 saves 74% but keeps only 59–68%. |
| **Combined: cursor fix + cost cut + more days + tiering + latest-only** (no cap) | 1.54M | **≈ 2** | **≈ 7** (206k ÷ 29.2k), after the back-fill ends | **Yes** (8.1-wk sweep) | Previous-quarter back-fill for 52 funds; tail funds refresh after top-50. No truncation. |

**Reading.** Only two routes keep pace:

- capping, which costs look-through accuracy on the biggest funds;
- the combined, non-truncating route, which needs the cursor fix, a CR for the cost cut and a day-list change.

Cost cut alone or more days alone do not keep pace. Tiering is what gets the top-50 current within weeks.

## 11. Ranked findings — delta vs DATA §6

1. **Cursor defect: confirmed, and wider than DATA said** (DATA #2 → confirmed + extended).
   - 15 Nov skipped MBB directly (`cursor_after` 137 = MCHI). 6 keys and 6 NULL ranges total 18,300 invisible rows.
   - **New:** the positional cursor also skips or re-checks funds whenever `etf_master` order changes. The 27 Nov UIT load caused 3 re-checks on 29 Nov.
   - The fix must key on series_id. The comment at `:163` misdescribes the behaviour.
2. **Holdings cannot keep pace as built; staleness is measured in quarters, not months** (DATA #1 refined).
   - Public NPORT-P is quarterly per fund. 54 funds are current, 135 are one filing behind and 52 are two.
   - Inflow is about 18.3k rows a week against a capacity of 7.3k.
   - DATA's "median 4 months old" overstates it for funds whose fiscal quarter ends in July or August.
3. **Writes per row = 9 insert + 2 UPDATE** (DATA #3 corrected from 8 + 3). Removing the UPDATE saves 18%. c ≈ 6.5 also needs 2–3 indexes dropped.
4. **Skip-unchanged is dead as a row-level lever.** 0 of 2,379 rows were identical quarter to quarter; 98.9% of identities persist. Only delta storage could use this, and that is a schema change.
5. **Capping is the only single lever that keeps pace at today's budget, but it truncates.** At a 1,000 cap, AGG, MBB, VXUS and SPAB keep only 67–80% of their weight.
6. **The live exposure match rate is far above the stored coverage table** (DATA #4 revised). Equity and HY funds are 97–99.9% identified live. EWT shows 97.7% live against 2.2% stored. The real gap is **munis** (HYD 98% unmatched). STIV lending collateral (10–13% of weight) is counted as identified.
7. **The back-fill ends a day later than DATA estimated:** 129 holder-months left, about Thu 10 – Fri 11 Dec (about 12–15 Dec if Wednesday is skipped). It reads 114k–244k rows a day.
8. **EXP-D5 set changed.** #244792 is already merged into #114511 (013, 6 Nov), so the Taiwan Semiconductor Co step is now #95111 ↔ #114511 only. TSMC (#97144, #259478 → #2191) and S1 are still open and unredirected.
9. **QQQ resolves on EDGAR; SPY, DIA and MDY do not** (confirms DATA #5). The three `C…` ids stall as "not complete" each time the cursor reaches them (SPY at pos. 180).

## 12. Not delivered

| Item | Why | How to get it |
|---|---|---|
| Part C newest-date probes (13F, Filings, bonds) | Gate | About 20 rows: `ORDER BY report_period DESC LIMIT 1` on the two 13F indexes; `rowid DESC LIMIT 1` for issuerfilingmaster, financialfact_reported, bond_issuance |
| EXP-D5 repoint counts (B5c) and `fund_entity_link` (B5d) | Gate | About 2.6k rows bounded; estimate at 2 per key |
| `fund_exposure_coverage` re-read (coverage month per fund, EWT's stale month) | Gate | About 300 rows |
| `per_etf` for 6 Sundays | Only 4 holdings end events exist (heartbeat from 8 Nov) | None. Data does not exist. |
| ONEQ cursor verdict | Event detail does not name which ETF errored on 22 Nov | Worker logs for 22 Nov, if still retained |

## 13. Totals vs budget, and non-actions

- **D1 rows read: 82,612** of a 130k budget (stop 104k): 63.5% of the budget, 1.65% of the 5M daily allowance. EXPLAINs read 0. **Rows written: 0.**
- Largest single query: 13,270 rows (cap 50,000).
- **SEC: 244 GETs** to `efts.sec.gov`, at most about 3.8 per second. UA `MeridianAtlas contact@meridianatlas.com`, the pipeline's own. No `www.sec.gov` fetches were needed.
- Nothing else touched D1 or the network. No D1 write, `--file` or PRAGMA. No deploy. No secrets or `.env*` opened. No git write. No subagent. No network beyond `wrangler` → D1 and the EFTS GETs.
- **Files written: this report only.** The helper, ledger, raw D1 outputs and EFTS responses are in the session scratchpad, outside the repo.
- Status files, board, factory files, LANE_OPENER files and Main Lane records were not touched. `13F Seed/gleif-seed.js` was not opened.
