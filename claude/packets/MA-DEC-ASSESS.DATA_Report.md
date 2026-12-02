STOPPED AT GATE: read budget exceeded — query A05 read 703,818 rows (run total 705,644, over the 500k stop and the 600k cap); D1 work halted at once, report finished from data already read plus repo files

# MA-DEC-ASSESS.DATA — Report (read-only data assessment)

```text
PACKET:     MA-DEC-ASSESS.DATA · Control v1 (4660e769…1bd) · Task v1 (781e0016…272233) — both verified
RUN:        r-20261130T205043Z-5872 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   ETF Product Lead (Part A) + Entities Product Lead (Parts B, C) lenses
WINDOW:     Mon 30 Nov 2026, D1 work 20:51:47Z → 20:53:15Z (not Sunday, not 04–05Z, no freeze window)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD 0681d2f = origin/December-2026 (local tracking ref; no fetch, network limited to wrangler→D1)
D1 READS:   705,644 rows (budget 600k, stop 500k) — OVER BUDGET, see §1
D1 WRITES:  0
OUTCOME:    STOPPED AT GATE (read budget). Parts A–C are delivered where the data already read allows; gaps are listed in §7.
```

## 1. The gate, plainly

Query **A05** was meant to give each ETF's newest stored month with three per-fund lookups on `fund_holdings_monthly`. Its plan was index-only, with **no SCAN of a protected table**:

`SCAN etf_master` (264 rows, allowed) → per fund `SEARCH fund_holdings_monthly USING COVERING INDEX idx_holdings_series_month (series_id=?)` (×2) and `… idx_holdings_status_series_month (snapshot_status=? AND series_id=?)`.

It still read **703,818 rows**. The third subquery, `COUNT(DISTINCT report_month) … WHERE series_id = ?`, reads every index entry for each fund. That is the whole table, about 704k live rows. The two correlated `MAX(report_month)` subqueries may have added to it too. `entities-api.js` already records that a correlated MAX on this table is not O(1) ("never a correlated MAX (Q6: 104,559 rows)"). I checked the plan for scans but did not estimate the size of the index ranges before running. **That is my error. "Index-backed" did not mean "bounded" here.**

- Effect: about 14% of the 5M/day free-tier read allowance. This is a soft cap, with no data loss and no writes.
- On reaching the gate I stopped all D1 work. No further query was issued (Task step 4). Everything after A05 is computed from the 9 ledger entries below, plus repo and on-disk files.
- Lesson for any re-issue: estimate `rows ≈ Σ holdings_count` from `fund_snapshot_monthly` (735 rows, cheap) before any per-fund range on `fund_holdings_monthly`. Use `ORDER BY report_month DESC LIMIT 1` probes, not MAX or COUNT(DISTINCT).

## 2. Query ledger

EXPLAIN calls read 0 rows each. Times are UTC, 30 Nov.

| # | Time | Query (abridged) | Plan | rows_read | Running |
|---|---|---|---|---|---|
| Q01 | 20:51:47 | `SELECT type,name,tbl_name,sql FROM sqlite_master WHERE type IN ('table','index')` | SCAN sqlite_master | 331 | 331 |
| Q02a | 20:52:13 | MAX(rowid) bounds, attempt 1 | — (SQL error from shell word-splitting, not executed) | 0 | 331 |
| Q02b | 20:52:20 | MAX(rowid) bounds, attempt 2 | — (error: `bond_offering_fact` is WITHOUT ROWID) | 0 | 331 |
| Q02 | 20:52:29 | `SELECT (SELECT MAX(rowid) FROM t) …` for 28 tables (size bounds; `sqlite_stat1` does not exist on D1) | SEARCH t (rowid) ×28 | 28 | 359 |
| A01 | 20:52:40 | `SELECT ticker,…,series_id,has_nport,net_assets,coverage_status,coverage_depth FROM etf_master` | SCAN etf_master (max rowid 264) | 264 | 623 |
| A02 | 20:52:41 | `SELECT series_id,report_month,ticker,holdings_count,net_assets,filing_date,period_end,created_at FROM fund_snapshot_monthly` | SCAN fund_snapshot_monthly (806) | 735 | 1,358 |
| A03 | 20:52:44 | `SELECT * FROM fund_entity_link` | SCAN fund_entity_link (264) | 264 | 1,622 |
| A04 | 20:52:46 | `SELECT * FROM fund_exposure_coverage` | SCAN fund_exposure_coverage (204) | 204 | 1,826 |
| **A05** | 20:53:15 | per-ETF `MAX(report_month)`, `MAX(… status='complete')`, `COUNT(DISTINCT report_month)` on `fund_holdings_monthly` | SCAN etf_master + 3× correlated SEARCH … COVERING INDEX | **703,818** | **705,644** |

A small-table scan was allowed only after Q02 showed max rowid < 50k. The size bounds from Q02 were:

| Table | Max rowid |
|---|---|
| fund_holdings_monthly | 2,037,779 |
| entity_master | 711,387 |
| holding13f_normalized | 378,739 |
| entity_merge_redirect | 268,571 |
| financialfact_reported | 213,789 |
| managerissuerpositionquarterly | 182,060 |
| issuerfilingmaster | 74,996 |
| instrument_master | 73,354 |
| entity_exposure_monthly | 66,753 |
| filing13f | 43,358 |
| entity_isin_map | 37,551 |
| firds_instrument_reference | 18,959 |
| ops_job_run | 995 |
| bond_issuance | 1,137 |

Helper and raw outputs: session scratchpad `…/scratchpad/q/` (outside the repo). The helper refused non-SELECTs and any SCAN of a non-allowlisted table.

## 3. Part A — holdings (ETF Product Lead)

### HLD-01 — freshness distribution (241 qualifying ETFs: `has_nport=1`, `series_id` set, `deep`)

**Reference period: 2026-09.** This is the newest stored month anywhere (7 funds), and it matches SPY's NPORT-P for period 2026-09-30, filed 2026-11-25 (DIAG.HEALTH). "Age" is the number of months between a fund's newest **complete** month and 2026-09.

| Age (months) | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| Newest complete month | 2026-09 | 2026-08 | 2026-07 | 2026-06 | 2026-05 | 2026-04 | 2026-03 | 2026-02 |
| ETFs | 7 | 17 | 30 | 52 | 42 | 41 | 44 | 8 |

- **Mean 3.84, median 4, p25 3, p75 5, p90 6, max 7.** Every qualifying fund has at least one complete month.
- Months stored per fund: 1 month 4 funds · 2 months 41 · 3 months 142 · 4 months 54.
- **AUM view** covers only 86 funds, because 155 of the 241 have NULL `net_assets` in `etf_master`. Of known AUM, 49.6% is 6 months old and 7.6% is 7 months old. IVV ($720bn) is at 2026-03.
- **Pipeline order is not fresh-first.** Funds at pipeline positions 0–39 (the largest by AUM) have mean age **5.05**. Positions 120–159, visited most recently, have mean age 1.90. The order is `net_assets DESC NULLS LAST`, and 155 NULLs make most of it arbitrary.
- **Six funds have a newer month stored but not complete** (`snapshot_status` NULL), so the API serves an older month for them:

| Fund | Stored but incomplete | Newest complete |
|---|---|---|
| AVEM | 2026-05 | 2026-02 |
| BND | 2026-06 | 2026-03 |
| BNDX | 2026-07 | 2026-04 |
| IGLB | 2026-08 | 2026-05 |
| MBB | 2026-08 | 2026-05 |
| ONEQ | 2026-08 | 2026-05 |

**Stalest 25** (newest complete month, age, AUM in $bn where known):

| # | ETF | Series | Month | Age | AUM |
|---|---|---|---|---|---|
| 1 | QQQM | S000069448 | 2026-02 | 7 | 70.9 |
| 2 | EEM | S000004266 | 2026-02 | 7 | 30.1 |
| 3 | AVUV | S000066459 | 2026-02 | 7 | 23.5 |
| 4 | AVEM | S000066454 | 2026-02 | 7 | 21.9 |
| 5 | PAVE | S000056509 | 2026-02 | 7 | 12.4 |
| 6 | MGV | S000019699 | 2026-02 | 7 | 12.0 |
| 7 | ESGD | S000054185 | 2026-02 | 7 | n/a |
| 8 | EWU | S000046586 | 2026-02 | 7 | n/a |
| 9 | IVV | S000004310 | 2026-03 | 6 | 720.5 |
| 10 | IWM | S000004344 | 2026-03 | 6 | 71.9 |
| 11 | BSV | S000002563 | 2026-03 | 6 | 69.7 |
| 12 | IVW | S000004311 | 2026-03 | 6 | 60.9 |
| 13 | IWR | S000004338 | 2026-03 | 6 | 48.2 |
| 14 | JEPI | S000068402 | 2026-03 | 6 | 44.0 |
| 15 | JEPQ | S000076132 | 2026-03 | 6 | 34.3 |
| 16 | MGK | S000019700 | 2026-03 | 6 | 27.9 |
| 17 | IWO | S000004343 | 2026-03 | 6 | 12.2 |
| 18 | IGM | S000004352 | 2026-03 | 6 | 7.8 |
| 19 | GNR | S000030037 | 2026-03 | 6 | 4.9 |
| 20 | IYR | S000004328 | 2026-03 | 6 | 4.0 |
| 21 | IHI | S000009419 | 2026-03 | 6 | 3.2 |
| 22 | REMX | S000030045 | 2026-03 | 6 | 2.6 |
| 23 | BND | S000002564 | 2026-03 | 6 | n/a |
| 24 | FDN | S000012479 | 2026-03 | 6 | n/a |
| 25 | GDX | S000009191 | 2026-03 | 6 | n/a |

The remaining 19 age-6 funds are in `hld01.json` (scratchpad).

### HLD-02 — why the Sunday run stops after 8–13 ETFs, and how long a pass takes

**Guards** (`App/ETF Refresh/src/holdings-pipeline.js`):

| Constant | Line | Value |
|---|---|---|
| `PIPELINE_BATCH_SIZE` | :4 | 20 |
| `MAX_BATCHES_PER_RUN` | :17 | 35 D1 batches of 100 rows per ETF per run, so at most 3,500 holdings rows per ETF per run |
| `DAILY_WRITE_LIMIT` | :19 | 80,000 real `rows_written`, checked before the batch, before each ETF, after every 100-row insert, and before the mark-complete UPDATE |

**Per-row write cost, measured from data already read.** I matched the snapshots each Sunday created (`fund_snapshot_monthly.created_at`) against the run's `rows_written` from repo records (GO/GO2 and DIAG.HEALTH):

| Sunday | Snapshots written | Holdings rows | rows_written | Writes per row |
|---|---|---|---|---|
| 29 Nov | 12 | 7,379 | 81,149 | **11.0** |
| 22 Nov | 10 | 7,442 | 81,809 | **11.0** |
| 8 Nov | 11 | 7,173 | 80,361 | **11.2** |
| 15 Nov | 5 | 16,037 | 80,770 | 5.0* |

\* On 15 Nov the MBB 2026-08 snapshot header (11,211) was written, but its rows were only partly inserted.

Each stored holding costs about **11 rows_written**:

- the row itself, plus 7 indexes on `fund_holdings_monthly` (series_month, status_series_month, cusip, month, security, security_name, isin partial), about 8;
- the `snapshot_status` NULL→'complete' UPDATE, about 3 (row plus status-index delete and insert).

So **80k per Sunday ≈ 7,300 holdings rows**, which is 8–13 typical funds and only 1–4 if a large fund is in the batch.

**Full pass at current behaviour.**

- The latest month across the 241 funds totals **237,261 holdings rows**. At about 11 writes each, that is about 2.61M writes, or **about 33 Sundays (7.5 months) per pass**.
- N-PORT publishes monthly, so the pipeline falls behind by construction. That matches the 3–7 month ages above.
- Cursor evidence: 31 → 149 (DIAG.HEALTH) → 163/241 (29 Nov). Repo records say it has never completed a cycle since the 80k guard took effect.

**Two code defects make it worse.** Both come from reading the code and fit the data. Neither was confirmed against `holdings_pipeline_state` offset keys, because that read was not run after the gate.

1. **Large funds are skipped by the cursor.** An ETF needing more than 3,500 rows returns `done=false` at `MAX_BATCHES_PER_RUN`. The loop does not break on that (`:162`), so later ETFs in the batch run and complete. Then `etf_offset = offset + completedCount` (`:176`) is positional. The cursor therefore lands *past* the partial fund, and the run re-checks an already-done fund instead.
   - The partial fund gets 3,500 more rows only when the next pass reaches it, about 33 weeks later.
   - By then a newer month exists, which has no resume key, so the insert starts again from zero.
   - **17 funds exceed 3,500 rows:** AGG 13,269, AVEM 3,921, BND 17,409, BNDX 7,380, DFAE 6,350, DFAI 3,842, IGLB 3,815, IGSB 4,608, MBB 11,211, MUB 6,654, SPAB 8,343, SPIB 5,154, VEA 3,945, VSS 4,862, VTI 3,524, VWO 6,411, VXUS 8,878. Together they hold 38% of all holdings rows.
   - On this logic they cannot finish a month except through the write-limit break path. That fits 5 of the 6 stranded months above (ONEQ, 1,030 rows, is the exception and was probably stopped by the write limit).
   - Their partly inserted rows stay invisible (status NULL) but cost writes and storage.
2. **No EFTS hits returns `undefined`** (`:220`), which is not counted as complete. This causes the same positional skew in a milder form.

**Rewrites of unchanged rows.** The code never rewrites a month that is already complete; it `continue`s (`:260`). Rewrites happen in two cases:

- (a) an incomplete snapshot is re-fetched: `DELETE` of the month plus a full re-insert (`:389`);
- (b) every new month is a full copy of the fund's list. There is no delta.

The planned stored-vs-incoming comparison for ≤ 5 funds was **not run** (gate). It would also have needed SEC fetches, which the Control's network rule does not allow. So the share of positions unchanged month-on-month is **unmeasured**. Because `position_value`, `weight_pct` and `shares` move every month, very few rows are fully identical; only the security identity is stable. Skip-unchanged mainly saves the identity columns, not the rows.

### HLD-03 — options (Founder chooses at C1b)

**Constraints**

- Daily cap 100k.
- 58k rule: a production run starts only if today's writes plus the run stay ≤ 58k, including the 06:00 back-fill.
- The back-fill takes 17–34k on Tue–Sat; Sun and Mon are skipped.
- Sunday is holdings' own day.
- Cron triggers: 4 of 5 used. **A day list in one expression (`0 4 * * sun,wed`) is still one trigger, so options 2–4 need no new slot.**

**Assumptions:** V = 237k rows per pass and c = writes per row (11 today). Cost cuts are estimates until measured.

**Option 1 — Fix the cursor and cut per-row cost; keep Sunday only.**

- Changes: break, or hold the cursor, on `done=false`; count no-hit funds as complete. Insert directly as 'complete' and gate visibility on the snapshot header, which removes the UPDATE (about −3 writes per row; needs the R-EXP1 month probe changed). Drop indexes with no reader (each about −1 per row; needs a usage audit and a CR).
- Writes/day: Sun ≤ 80k; others 0.
- Pass length: c≈7 gives about 21 weeks; c≈6 about 18 weeks.
- 58k / Sunday / 06:00 back-fill: fits; fits; no conflict.
- Cron: no change.
- Notes: smallest change. Fixes the 17 large funds. Still too slow for monthly freshness.

**Option 2 — Option 1 plus split across days.**

- Changes: a Sun+Wed+Fri trigger in one expression, with a weekday budget = 58k − that day's back-fill.
- Writes/day: Sun 80k; Wed and Fri ≤ 24–41k while the back-fill runs, ≤ 55k after it ends (about 10 Dec, §4 EXP-D4).
- Pass length: after the back-fill, about 190k writes/week, so c=11 about 14 weeks and c≈7 about **9 weeks**.
- 58k / Sunday / back-fill: fits by design (the weekday guard reads the day counter); Sunday unchanged; must run after 06:00 and check the counter.
- Cron: still 4/5 (same trigger, new day list).
- Notes: needs a per-day `DAILY_WRITE_LIMIT`, not a constant. Back-fill days are shared.

**Option 3 — Option 2 plus tiering by staleness and usage.**

- Changes: order the queue by **age DESC**, not NULL-heavy AUM. Tier 1 (top 50 by AUM or R-EXP1 use, 61.5k rows, 26%) refreshed monthly; the rest (176k rows) quarterly.
- Writes/week: about 67k (Tier 1 monthly) plus about 150k (rest per quarter, spread out), together about 190–200k at c≈7.
- Pass length: Tier 1 ≤ 4–5 weeks; full universe ≤ 13 weeks.
- 58k / Sunday / back-fill: as Option 2.
- Cron: 4/5.
- Notes: freshest where users look. Needs `net_assets` back-filled (155 NULLs) or R-EXP1 usage logs to rank.

**Option 4 — Delta storage (skip unchanged).**

- Changes: store per-month changes against a base month.
- Writes/day: unknown (§HLD-02, unmeasured).
- Pass length: unknown.
- 58k / Sunday / back-fill: fits.
- Cron: 4/5.
- Notes: schema plus API rewrite (R-EXP1 and every reader of `fund_holdings_monthly`). Largest effort, value unproven. Not recommended for December.

### HLD-04/05 input — SPY, DIA, MDY, QQQ

**`etf_master`:** all four are `has_nport 1`, `deep`, `coverage_depth 1`, `net_assets` NULL.

| Fund | `series_id` | CIK | Newest stored month | Holdings |
|---|---|---|---|---|
| SPY | `C0000884394` (pseudo, CIK-based) | 0000884394 | 2026-09 | 504 |
| DIA | `C0001041130` | 0001041130 | 2026-07 | 30 |
| MDY | `C0000936958` | 0000936958 | 2026-09 | 400 |
| QQQ | `S000101292` (a real S-number) | 0001067839 | 2026-06 | 105 |

- Each has exactly one month stored, all written 2026-11-27 (MA-NOV-UIT one-off load).
- **`fund_entity_link`:** all four are linked (SPY→200, DIA→38, MDY→140, QQQ→156, source `auto`), but **`series_id` is NULL** in the link (16 links in all have NULL). The back-fill selects `DISTINCT series_id, entity_id FROM fund_entity_link` (`exp-backfill.js:69`), so a NULL series excludes them. That is the KI 22.52 / EXP-D3 blocker. The HLD-05 fix is to set the link's `series_id` to the `etf_master` value.
- **Risk to flag:** because the three pseudo-ids now satisfy the Sunday query (`series_id IS NOT NULL`), the Sunday pipeline will reach these funds. Its EFTS search on `"C0000884394"` finds no filings, so it returns `undefined`, which is defect 2 above. QQQ's `S000101292` may resolve normally; this is unverified.
- **Permanent CIK path (no build):** DIAG.HEALTH proposal 1 still applies. For `series_id LIKE 'C%'`:
  1. list NPORT-P filings from `data.sec.gov/submissions/CIK##########.json`;
  2. accept a filing where `regCik` matches and `seriesId` is absent;
  3. skip the `xml.includes(series_id)` check (`:277`).
- The `uit/` loader (`uit-nport-load.mjs`, `uit/lib`) already parses these filings and can be the reference parser. The fund-level writes are unchanged, at about 1,040 rows × 11 per quarter for all four.

## 4. Part B — exposure and identity (Entities Product Lead)

### EXP-D1 — match rate (from `fund_exposure_coverage`, 204 rows, 149 funds)

Per fund, latest coverage month: mapped weight ÷ total weight.

| Statistic | Value |
|---|---|
| Mean | 75.0% |
| Weight-sum share | 74.9% |
| p10 | 6.2% |
| p25 | 65.3% |
| p50 | 90.5% |
| p75 | 98.7% |
| p90 | 100% |

| Mapped share | 95–100% | 90–95% | 75–90% | 50–75% | < 50% |
|---|---|---|---|---|---|
| Funds | 56 | 20 | 25 | 21 | 27 |

- **0% mapped:** BOXX, EWC, EWY, MSOS, MUB, SGOV, SHV, SOXS, SPXS, SVXY, TZA. These are treasury and cash funds, inverse and leveraged funds (swaps and futures), a muni fund, and two country funds.
- **Near 0%:** HYD 1.7, EWT 2.2, BKLN 2.5, EEMV 6.2.
- **Coverage gap: 92 of 241 qualifying funds (38%) have no coverage row yet.** Most coverage rows are 2026-04 (70) or older; only 1 is 2026-05. The match rate is measured for an older, partial set.
- **Not delivered (gate):** the split of unmapped weight into *unmatched* / *cash-derivatives* / *not analysed*. `fund_exposure_coverage` stores only total and mapped. The four-way split comes from the live R-EXP1 tiers (`entities-api.js:997`, the `tiers` JSON), which needs one look-through per fund at about 4.3–4.7 rows per holding. A sampled run (≤ 20 funds, ≤ 50k rows) fits a re-issued budget.

### EXP-D2 input — funds over the route caps

Holdings counts are from `fund_snapshot_monthly`, so no holdings rows were read.

- **Row cap (10,000 holdings), refused:** BND 17,409 (2026-03 complete), AGG 13,269 (2026-05), MBB 11,146 (2026-05 complete; 2026-08 has 11,211 but is stranded).
- **Size cap (128 KiB), refused:** VXUS 8,878 holdings (369 KB body).
- **Nearest under the caps:** SPAB 8,343 (74.6 KB served), BNDX 7,380, MUB 6,654, VWO 6,411, DFAE 6,350.

Cost and value sketch:

| Path | Read cost | Write cost | Value / dependencies |
|---|---|---|---|
| (a) Precomputed: serve these 4 from `entity_exposure_monthly` + `fund_exposure_coverage` | About 1 row per company, not per holding | None new: the back-fill already writes these holders (H_MAX 12k / SOLO_MAX 18k, so BND fits solo) | Needs a small route branch and the tiers stored alongside. Exposure months lag holdings, and AGG/BND/MBB inherit HLD-02's large-fund defect. |
| (b) Plain-reason message | None | None | The 422 `too_large` body already carries `limit`, `holdings_count` and the caps. Copy-only UI change. |

Recommendation input: (b) now; (a) only after Option 1 lets the large funds complete.

### EXP-D4 — back-fill progress

**Inputs:**

- Rows by run: 2026-06-14 seed 133 rows; back-fill run ids `g3v2s-20261124`…`28` give 15, 16, 23, 14 and 3 holder-months.
- Those 71 runs covered 80,656 holdings, about **16.1k holdings per run day**.

**Backlog (computed):**

- Holder-months eligible under the job's own rule: month ≥ 2026-04 (`MONTH_FLOOR`), a complete snapshot, a non-NULL link series. That gives **228 eligible, 71 done, 157 left**, holding 112,355 rows. None is over `SOLO_MAX` 18k.
- Left by month: 2026-05 54 · 06 52 · 07 29 · 08 17 · 09 5. This matches DIAG.HEALTH's trend: 201 → 185 → 162 by 26 Nov.

**Projection:**

- 112k ÷ 16.1k ≈ **7 run days**. Tue–Sat runs from Tue 1 Dec give about **Wed 9 Dec**, or about Thu 10 Dec if Wednesday is added to `SKIP_UTC_DAYS` (C1).
- About 11 new holder-months a week arrive from holdings, adding roughly half a run day each week.
- The 6 stranded months and the 4 UIT funds (NULL link series) are outside this projection.
- The 40k cap is not binding: runs wrote 17–34k each.

**Not read (gate):** `ops_job_registry` / `ops_job_pause` rows and `ops_job_run` outcomes since 26 Nov. The last known state is from DIAG.HEALTH: pause #3 ended 22 Nov, runs `partial` by design.

### EXP-D5 — near-duplicate entities

**Sources:** the October 013 artifacts on disk, read only:

- `~/MeridianAtlas-work/merge-013/plan-fri6/plan.json`, sha256 `7345e95f…59ba`, matching RUN_Report;
- `new-pairs.json`, sha256 `fc864793…9c08`;
- `export/em.jsonl`, the 6 Nov export of 44,517 rows.

**No live probe was run (gate)**, so every id below needs a live re-probe before any set is signed.

**Held sets:**

| Set | Content | Size | Est. writes |
|---|---|---|---|
| S1 | 6 `i1_unsigned` pairs, dup→surv: 230822→26150, 226582→27008, 227046→27067, 223774→27580, 229248→29350, 92126→107305 | 6 merges | ≈ 100 (16.3/merge, plan average 30,395/1,862) |
| S2 | 101 three-way/OTP rows (50 three-way cases + the OTP pair). **All 101 twin names appear in complete holdings snapshots** (013 Spec §5.3), so they are visible in exposure. | 101 redirects | ≈ 1,319 (013 Spec: 1,212 + 101 redirects + 6 repoints) |
| S3 | 7 Filings/13F-linked pairs (+ Old Republic three-way) | 8 | ≈ 1,109 repoint by owning lanes (R-F) + ≈ 130 merge |
| S4 | 154 new pairs: 153 `holding` type (mostly UCITS/fund vehicles; 47 keys have ≥ 3 ids, up to 10), 1 `operating` (Country Garden 28170/587203) | 154 keys | not sized |
| S5 | +145 FIRDS entities (8 Nov, CR-11 note) | — | candidates not generated |

**Taiwan Semiconductor:** confirmed from the 6 Nov export, not live. The same company has **three records**:

| Entity | Normalised name | Created |
|---|---|---|
| #2191 (used by R-EXP1 / UAT) | `TAIWAN SEMICONDUCTOR MANUFACTURING CO` | 2026-06-10 |
| #97144 | `… MANUFACTURING COMPANY LIMITED` | 2026-07-29 |
| #259478 | `… MANUFACTURING COMPANY` | 2026-08-30 |

- Their normalised names differ, so the key-equal two-way rule in 013 never paired them, and they are not in `new-pairs.json`.
- **Do not merge** #95111 / #114511 / #244792 into TSMC. They are "Taiwan Semiconductor Co Ltd / Company Limited", a different real company (a discrete-semiconductor maker). They are, however, three records for that one company.

**Proposed bounded first set (no merge, no write in this packet):**

1. **TSMC:** #97144 and #259478 → #2191. 2 redirects + child repoints, about 35–60 writes (repoint count unprobed). Visible in search (UI N-3) and in exposure.
2. **Taiwan Semiconductor Co:** #114511 and #244792 → #95111. About 35 writes, same visibility class.
3. **S2:** the 101 three-way/OTP rows, all exposure-visible. About 1,319 writes.
4. **S1:** the 6 unsigned pairs, once Data-Identity signs. About 100 writes.

The total is **about 1,500 writes**, one batch day well under 58k, and it follows the EXP-D6 sign-off, batch, rollback and cap rules. S3 waits for the R-F repoints; S4 and S5 wait for a candidate pass. Before signing, each id needs indexed probes by `entity_id` PK, `instrument_entity_map(entity_id)`, `entity_merge_redirect(duplicate_id)` and `fund_entity_link`, about 20 probes and under 1k rows.

## 5. Part C — dataset freshness (AUD-04) and §8 matrix input

No D1 reads were made for Part C (gate). The values come from data already read and from repo records.

| Dataset | Newest / lag | Covered | Refresh mechanism | Known gaps |
|---|---|---|---|---|
| **ETF holdings (N-PORT)** | Newest 2026-09 (7 funds). Median fund 2026-05 (4 months behind); worst 2026-02 (7 months) | 241 deep funds (+23 directory); 735 fund-months; about 704k live rows | `meridian-holdings`, Sun 04:00, 80k guard; partial every Sunday; pass about 33 weeks | 17 large funds stranded (HLD-02); 155 NULL `net_assets`; UITs one-off (HLD-04); 12 commodity/crypto trusts have no N-PORT by structure |
| **Exposure (look-through)** | Coverage newest 2026-05 (1 fund); bulk 2026-04 | 149 of 241 funds have coverage; mapped 74.9% by weight | expbf 06:00 Tue–Sat; about 157 holder-months left; projected about 9–10 Dec | No 4-way split stored; caps refuse BND/AGG/MBB/VXUS; UITs excluded (NULL link series) |
| **Entities / LEI** | FIRDS weekly seed: last success 22 Nov (+38 instruments, +20 entities); GLEIF reconcile 21 Oct (one-off) | `entity_master` max id 711,387; `entity_isin_map` about 37.5k; FIRDS reference about 19k | `local.firds-weekly-seed` Sun 11:00 London (no ledger emitter); entities-seed Mon 04:00; enrich idle | FIRDS failed 5 Sundays with no alert (10-04 → 11-01); near-duplicates (EXP-D5); no scheduled GLEIF refresh |
| **Bonds** | Last ingest 16 Oct (521 attempted); offering writes Nov (BOND.APPLY) | `bond_issuance` about 1.1k rows | `local.bonds-ingest` manual only | No schedule; coverage is the curated issuer set |
| **13F** | Not measured this run. Seeded manually (`seed-filing13f`, `seed-holdings`) | `filing13f` about 43k; `holding13f_normalized` about 379k; managers about 11k | No recurring job (`meridian-13f` on request only) | Newest quarter unmeasured (an indexed `MAX(report_period)` is cheap; next run) |
| **Filings / financial facts** | `financialfact-backfill` has produced nothing since 2026-08-23 (exit 78, offset 2605 since 6 Aug) | `issuerfilingmaster` about 75k; `financialfact_reported` about 214k; `issuereventstream` about 50k | Manual seeds; LaunchAgent held and failing daily | Stale since August; newest filing date unmeasured |
| **News / markets** | Live, client-side at page load (`ma-market.js`); not stored in D1 | n/a | Third-party feeds at request time | Freshness is the feed's; nothing to measure in D1 |

## 6. Findings, ranked for C1b

1. **Holdings can never catch up as built.** A full pass costs about 2.6M writes (237k rows × about 11), which is about 33 Sundays. N-PORT is monthly. Median staleness is 4 months, and half of known AUM is 6 months old.
2. **Cursor defect: funds over 3,500 rows can never finish a month.** 17 funds hold 38% of rows; 6 stranded months are visible now. Fix before any sizing change (Option 1).
3. **Each holding costs about 11 writes.** Seven indexes plus the status UPDATE make index and UPDATE trimming the cheapest lever, about 35–45%.
4. **Exposure measured for 149 of 241 funds, at 74.9% mapped by weight.** 27 funds are under 50%, and the 0% cases are cash/derivative/inverse funds. The back-fill finishes about 9–10 Dec.
5. **UIT funds:** the NULL link series blocks the back-fill. The pseudo `C…` series ids will now enter the Sunday queue and return no EFTS hits.
6. **TSMC duplicate is three records (2191/97144/259478)**, outside every 013 pair list. The proposed first cleanup set is about 1,500 writes.

## 7. Not delivered (because of the gate) — for a re-issue, about 60k rows

| Item | What is missing | How to get it |
|---|---|---|
| HLD-02 | `per_etf` costs from `ops_job_run` end events for the last 6 Sundays incl. 29 Nov | about 10 rows |
| HLD-02 | Stored-vs-previous-month comparison for ≤ 5 small funds | about 3k rows |
| HLD-02 | Confirm offset keys (`offset_*`) and `snapshot_status` NULL ranges | about 3.4k rows plus the NULL-range count |
| EXP-D1 | 4-way tier split | sampled R-EXP1 look-throughs, ≤ 50k rows |
| EXP-D4 | Registry, pause and run rows since 26 Nov; `entity_exposure_monthly` by fund-month | about 3 small reads; group on the PK leading `report_month`, about 67k rows, or per-holder probes |
| EXP-D5 | Live probes of the named ids | about 1k rows |
| Part C | Indexed newest-date probes for 13F, Filings and bonds | under 100 rows |

## 8. Totals vs budget, and non-actions

- **Rows read: 705,644** of a 600k budget, **over by 105,644**. A05 alone is 703,818; everything else is 1,826. EXPLAINs read 0. **Rows written: 0.**
- No D1 write, no `--file`, no PRAGMA, no deploy, no secret or `.env*` read, no git write, no subagent, no network beyond `wrangler` → D1.
- Files written: this report only. The query helper and raw outputs are in the session scratchpad, outside the repo.
- On-disk 013 artifacts were read only; `013.env` was not opened.
- Status files, board, factory files, LANE_OPENER and Main Lane records were not touched. `13F Seed/gleif-seed.js` was not opened.
