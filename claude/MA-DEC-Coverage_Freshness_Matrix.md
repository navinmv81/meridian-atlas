# Meridian Atlas — data coverage and freshness matrix (December 2026)

```text
PACKET:    MA-DEC-MATRIX · run spec §8 · AUD-04 · read-only
MEASURED:  Thu 10 Dec 2026, D1 reads 19:32–19:36Z (HEAD 35bd82d = origin/December-2026)
BASIS:     live D1 probes in this run (ledger in claude/packets/MA-DEC-MATRIX_Report.md §3) + the source reports named per cell
D1:        10,454 rows read, 0 written
STANCE:    no recommendation on direction (run spec §8). §5 says what each extension would cost; it does not rank them.
```

## 0. How to read this

- **"Newest"** is the newest date stored in D1 when measured on 10 Dec. **"Lag"** is how far that is behind what the public source already has.
- **"Live"** means measured in this run. **"Record"** means taken from a named report and not re-measured here.
- Row counts marked **≈** come from `MAX(rowid)`. That is an upper bound on rows and is close to the count for tables that never delete. `entity_master` is the exception: its ids have large gaps (§2.2).
- "After the 17 Dec release" describes the schedule that ships in the single go-live (DML-1204-5, DML-1206-12). It is not live yet.
- Free-plan limits apply throughout: **100k row writes and 5M row reads a day, hard** (the account fails every query for the rest of the UTC day once over). **Cron slots: 4 of 5** are used.

## 1. The matrix

| Dataset | What is covered | How fresh (newest · lag, measured 10 Dec) | Refresh: mechanism and schedule | Known gaps | Cost to extend | User questions it limits |
|---|---|---|---|---|---|---|
| **ETF holdings (N-PORT)** | 241 deep funds (+23 directory-only) · 742 fund-months · ≈ 732k holdings rows in headers (`holdings_count` sum) · 237,145 rows in each fund's newest complete month | Newest month 2026-09 (11 headers). **Median fund 7 months behind December, 4 behind 2026-09.** 182 of 241 funds (40 of the top 50) are due a newer public filing today. Last run: Sun 6 Dec, partial | **Today:** `meridian-holdings` cron Sun 04:00Z, 80k-write guard, ≈ 4–14 funds progressed a Sunday, ≈ 33-week pass. **After 17 Dec:** `0 4 * * sun,wed,fri` (same single trigger), Sun 80k / Wed and Fri 55k, header-gated writes (≈ 9 writes a row), top-50 tier first, series-keyed cursor, latest filing only | 8 stranded months (≈ 23.4k invisible rows); NPORT-P is public only quarterly per fund; 155 funds have no `net_assets` in `etf_master`; 4 over-cap funds; UITs refreshed once by hand (27 Nov) until the release | ≈ 9 writes per holding after the release. Full refresh ≈ 237k rows ≈ 2.1M writes. Each extra run day ≈ 6k rows (55k guard). More is bounded by the 100k/day cap, not by crons. Dropping 4 unused indexes is effectively irreversible (≈ 0.7M writes each to rebuild) | "What does this fund hold **now**?" The answer is a quarter or more old for most funds. Same for "what changed since last quarter?" and "who holds X today?" |
| **Exposure / look-through** (instruments → entities) | 211 holder entities with a coverage row · `entity_exposure_monthly` ≈ 120.6k rows, months 2026-02 → 2026-09 · `instrument_entity_map` ≈ 32.8k · `instrument_master` ≈ 73.4k | Months follow holdings (newest 2026-09, 7 funds). **Back-fill finished Wed 9 Dec** (`remaining_holder_months 0`). Today's run found nothing to do (`empty_input`). Newest instrument-to-entity mapping was inserted **5 Aug** | `expbf` in `meridian-entities-enrich`, 06:00Z. Today Tue–Sat. After 17 Dec: `SKIP_UTC_DAYS [0,1,3,5]`, so it runs on Tue/Thu/Sat after holdings days. It computes new holder-months as holdings land. The mapper (`gate2-*`, `entities-figi /run`) is manual only, and held until KI-DEC-DUP-SEED (S-3) | Weight mapped: **85.4% pooled, median fund 96.4%**; 19 funds under 50% (munis: HYD 98% unmatched, DATA2). BND, AGG, MBB (row cap) and VXUS (size cap) show a plain reason, not a breakdown (EXP-D2, ships 17 Dec). Securities-lending cash (STIV) counts as identified. 211 holder entities against 241 deep funds (the gap is not reconciled fund by fund here). Instruments first held after 5 Aug get no mapping until a mapper run | ≈ 1.6k writes and ≈ 7.6k reads per new holder-month (9 Dec run: 38,780 writes, 181k reads, 24 holders). Over-cap funds served from `entity_exposure_monthly`: January backlog (reads only; not sized here). Munis need an issuer-identity source that is not in `entity_master`; not costed | "Which funds give me exposure to company X?" This misses muni issuers, any security first held after 5 Aug, and the 4 largest bond and international funds (no breakdown) |
| **Entities and LEI** (GLEIF / FIRDS / OpenFIGI) | `entity_master` ≈ 43.2k rows (full scan 9 Dec; ids reach 745,455) · `entity_isin_map` ≈ 37.6k · `firds_instrument_reference` ≈ 19.0k · `openfigicache` ≈ 28.6k · 106 near-duplicate merges applied 9 Dec | **FIRDS:** newest file `FULINS_C_20261205`, loaded **Sun 6 Dec 11:00Z** (+39 instruments, +28 entities). That is ≤ 1 week, which is current for a weekly feed. **GLEIF:** last reconcile 21 Oct (one-off), ≈ 7 weeks. **OpenFIGI:** newest cache use via mapper 5 Aug | `local.firds-weekly-seed` LaunchAgent Sun 11:00 London (no ledger emitter today; new code with emitter and cheap counts first runs Sun 20 Dec). `meridian-entities-seed` cron Mon 04:00Z (last 7 Dec, ok). Enrich Phase 1 daily 06:00Z (attempts 100, populates 0: stuck queue head). Phase 2/3 06:50Z (idle since 9 Nov). Boost paused 2 Dec → 15 Jan (pause_id 4). GLEIF delta Worker: never run, no cron | **6 empty seed shells** are re-created once on Mon 14 Dec (accepted; KI-DEC-DUP-SEED fixes them in January). Near-duplicates held for January: Charter Hall, Old Republic, S3–S5. No scheduled GLEIF refresh. **Entity search is an unindexed `LIKE` scan, ≈ 43k rows per uncached call.** The enrich queue does not move | Search index (e.g. FTS): one-off build of roughly one write per entity row (≈ 43k+, estimate, inside one day's cap) plus an API change. A scheduled GLEIF delta needs the **5th and last cron slot** or a LaunchAgent with full controls. The FIRDS count fix is already built (≈ 401k → ≈ 212 reads a Sunday, ships 17 Dec) | "Who is this company, what is its LEI and parent?" Parent and status can be up to 7 weeks old. Search is expensive: ≈ 100 uncached searches ≈ 4.3M reads ≈ most of a day's allowance |
| **Bonds (offerings)** | 943 tranche rows · 632 filings · **34 issuers (CIKs)** · 327 final filings (638 tranches), 146 preliminary, 159 skipped · links: 24 by CIK, 3 by LEI, 7 unmatched (3 active, 4 paused) · 12,069 facts in the November corpus run | Filing dates 2024-01-02 → **2026-10-16**. Newest ingest **22 Nov** (offer facts). Lag ≈ 8 weeks for these issuers. Serving gate open since 30 Oct | `local.bonds-ingest`, **manual only**. No schedule, no emitter | `use_of_proceeds` and the place list stay withheld (80% / 70% accuracy, BND.CHECK). `proceeds_total` is shown from 17 Dec. Coverage is a curated 34-issuer set. No prices, yields or credit analytics (BND-03 rule). 7 issuers unlinked | Directory (F3) ≈ 1.5k reads per uncached load after the release. The table grows only by manual runs; move F3 to a summary past ≈ 20k rows. Each new issuer or field: Founder run plus an accuracy check on a fresh sample (a packet each) | "What has company X issued recently, and on what terms?" Only for 34 issuers, only to mid-October, and with no "what the money is for" |
| **13F** (managers' holdings) | `managermaster` ≈ 11.1k managers · `filing13f` ≈ 43.4k filings · `holding13f_normalized` ≈ 379k rows · `managerissuerpositionquarterly` ≈ 182k | **Newest report period 2025-12-31** (4 periods stored: 2025-03-31 → 2025-12-31; the newest has ≥ 5,001 rows, so it is a broad load). Newest inserted filing was filed 2025-12-01. **About 3 quarters behind:** 2026 Q1, Q2 and Q3 13F-HRs are public (Q3 due by 14 Nov) | **None recurring.** Manual seed scripts (`seed-filing13f`, `seed-holdings`, …) from the Mac. `meridian-13f` Worker is a shell | No `report_period` index on `filing13f` (DATA2 assumed one), so newest filing period is not measurable cheaply. The positions table's newest inserted rows are 2025-06-30 | Estimate: ≈ 95k holdings rows a quarter (379k ÷ 4) × ≈ 3 writes per row (table + 2 indexes) ≈ **285k writes per quarter ≈ 3 full days of the 100k cap**, on days with no holdings or back-fill run. Three quarters ≈ 9 such days, plus positions rebuilds. A recurring job needs the 5th cron slot or a LaunchAgent with controls | "Which managers hold X, and did they buy or sell last quarter?" The answer stops at end-2025 |
| **Filings** (financial facts, issuer events) | `issuerfilingmaster` ≈ 75.0k · `financialfact_reported` ≈ 213.8k · `issuereventstream` ≈ 49.6k · `issuerperiodsummary` ≈ 7.0k | Newest dates in the most recently inserted rows: filings filed **2026-06-18**, facts **2026-08-06**, events **2026-07-06**, summaries period 2026-03-31. True `MAX(filed_date)` not measured (no date index; a full scan is 75k–214k rows). **≥ 4 months** behind | **None.** `financialfact-backfill` LaunchAgent retired 27 Nov (stalled at offset 2605 since 6 Aug). Other loaders are manual seeds | No date index. Q3 10-Qs (Nov) are absent from the newest rows. No owner named (Ops Lead stands in) | Not measured. The old back-fill had made ≈ 105k real writes before it stalled (job manifest). A recurring loader needs the 5th cron slot or a LaunchAgent with controls | "What were company X's latest results, and what did it announce?" Answers stop around mid-2026 |
| **News and market prices** | **Not stored in D1.** No news, price or quote table exists (schema read, S01) | Live at page load from third-party feeds (`ma-market.js`); freshness is the feed's | Client-side, at request time | Nothing is kept: no history, no D1 audit trail | 0 D1 today. Storing would need a new table and a job (5th cron slot or a LaunchAgent) | "What was the price or the news on date D?" There is no history |
| **Ops ledger** (`ops_*`) | `ops_job_run` ≈ 1,135 events (75 end events since 1 Dec) · `ops_exception` ≈ 198 cases · 52 registry rows (ASSESS.OPS) | **Newest event 18:00:02Z today** (health-check). Holdings last reported Sun 6 Dec; entities-seed Mon 7 Dec; enrich phases and `expbf` daily to 10 Dec; boost last 2 Dec (paused) | 7 jobs reported end events since 1 Dec. Health-check sweep LaunchAgent 08/12/18/22 London (checkpoint moved to 30 Jun 2027). After 17 Dec: dead-man ping from enrich's 06:00Z run, FIRDS emitter (Sun 20 Dec) | FIRDS has no emitter until 20 Dec. Holdings and entities-seed send null `rows_read`. Alerts reach only the Founder's Mac banner and the Access-gated console. 180-day prune | ≈ 2.6k reads a day for the sweep. Each new emitter is small. An off-machine alert channel is not costed | "Did last night's jobs run, and is today's data current?" Answered only while the Mac is awake |

## 2. Detail and sources per dataset

### 2.1 ETF holdings

- **Live:** `etf_master` (264 rows: 241 deep, 23 directory), `fund_snapshot_monthly` (742 headers), resume keys in `holdings_pipeline_state`, the Sun 6 Dec end event (`ops_job_run`).
- **Last run:** Sun 6 Dec 04:00Z, `partial` at the write guard: 80,737 writes, cursor 163 → **169** of 241, 6 funds progressed. It stored SLQD, SOXL and SOXS (2026-07) and SMH and SOXX (2026-09) complete, and **stranded SPAB and SPDW (2026-09)**. The next old-code run is Sun 13 Dec. The first new-code run is the manual go-live run on Thu 17 Dec.
- **Stranded months (8 resume keys; rows stored but not served):**

| Fund | Stored but not served | Rows | Served instead | Key written |
|---|---|---|---|---|
| AVEM | 2026-05 | 3,500 | 2026-02 | 20 Sep |
| BND | 2026-06 | 3,500 | 2026-03 | 18 Oct |
| BNDX | 2026-07 | 3,500 | 2026-04 | 18 Oct |
| IGLB | 2026-08 | 3,500 | 2026-05 | 1 Nov |
| MBB | 2026-08 | 3,500 | 2026-05 | 15 Nov |
| ONEQ | 2026-08 | 800 | 2026-05 | 15 Nov |
| **SPAB** | 2026-09 | 3,500 | 2026-03 | **6 Dec (new)** |
| **SPDW** | 2026-09 | 1,600 | 2026-03 | **6 Dec (new)** |

  That is 23,400 rows in total (DATA2 counted 18,300 on 1 Dec). The new writer deletes and re-inserts these on first visit (PREFLIGHT R1).
- **UITs (live):** SPY 2026-09 and MDY 2026-09 (surrogate `C…` keys, from the 27 Nov one-off load), DIA 2026-07, QQQ 2026-06. The permanent refresh ships 17 Dec (HLD.UIT).
- **Over-cap funds** (EXP-D2): BND 17,368 · AGG 13,269 · MBB 11,146 rows over the 10,000-row cap; VXUS 8,878 over the 128 KiB size cap.
- **Structure** (record, DATA2 §5): public NPORT-P is quarterly per fund. "Months behind" therefore overstates staleness for funds whose quarter ends in July or August. The fairer measure is "due a newer filing" (§3).

### 2.2 Entities and LEI

- **Live:** `entity_master` newest rows: id **745,455** created 7 Dec 06:50Z, the one before it id 715,038 (6 Dec 11:01Z). Ids jump by ≈ 30k with a single row, so **max id is not a count**. The row count is ≈ 43.2k, from the 9 Dec full scan (DUP.APPLY v1 N1: 43,227 rows read by `SCAN entity_master`). FIRDS rows newest `publication_date` 2026-12-05. `entity_isin_map` newest mapping 6 Dec (`firds_direct`). `instrument_entity_map` newest insert 5 Aug (`openfigi_tier1`).
- **Record:** FIRDS log (`App/Corporate Atlas/logs/firds-seed.log`): successes 8 Nov → 6 Dec every Sunday, after 5 silent failures (4 Oct → 1 Nov). ASSESS.OPS §4: Phase 1 stuck. DML-1209-1/-3: merges, 6 seed shells, the S-1–S-4 conditions, entity search ≈ 43k rows per call.

### 2.3 Bonds

- **Live:** `bond_issuance`, `bond_issuer_link`, `fi_serving_gate`.
- **Record:** BND.CHECK, BND.BUILD.REVIEW and DML-1208-3/-4. `proceeds_total` ships 17 Dec. `use_of_proceeds` (80%) and the place list (70%) stay withheld. BND-04: the remarketing rule is already in the parser.
- **Filing-status split (live):** final 638 tranches · preliminary 146 · skipped_other 56 · skipped_non_debt 54 · skipped_structured 49.

### 2.4 13F and Filings

- **Live:** 13F periods by index seek on `idx_holding13f_report_period` (2025-12-31, 2025-09-30, 2025-06-30, 2025-03-31; nothing older). Newest-inserted rows of `filing13f`, `managerissuerpositionquarterly`, `issuerfilingmaster`, `financialfact_reported`, `issuereventstream` and `issuerperiodsummary`.
- **Limit of the measure:** these tables have no global date index. "Newest inserted" is a floor on freshness, not a proven maximum. A full date scan (43k–214k rows per table) was outside this packet's 20k-row budget.

### 2.5 Ops ledger

- **Live:** `ops_job_run` end events since 1 Dec, grouped by job:

| Job | End events | Last |
|---|---|---|
| health-check | 39 | 10 Dec 18:00Z, success |
| enrich phase1 | 10 | 10 Dec, success (attempted 100, progressed 0) |
| enrich `expbf` | 10 | 10 Dec skipped `empty_input`; 9 Dec success, `remaining_holder_months 0` |
| enrich phase23 | 10 | 10 Dec, success |
| boost | 4 | 2 Dec |
| holdings | 1 | 6 Dec, partial |
| entities-seed | 1 | 7 Dec, success |

- **Record:** ASSESS.OPS §2 and §8 (silent-failure paths, costs). OPS.ALARM: the sweep checkpoint moved to 2027-06-30.

## 3. Holdings distribution (HLD-01 style) and projection

**Newest complete month per fund, 241 deep funds (live, 10 Dec).** "Age" is counted against 2026-09, the newest stored month, as in HLD-01. A stranded month does not count as complete.

| Newest complete month | 2026-09 | 2026-08 | 2026-07 | 2026-06 | 2026-05 | 2026-04 | 2026-03 | 2026-02 |
|---|---|---|---|---|---|---|---|---|
| Age vs 2026-09 | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| All 241 funds (10 Dec) | **9** | **17** | **33** | **52** | **42** | **38** | **42** | **8** |
| All 241 funds (30 Nov, DATA HLD-01) | 7 | 17 | 30 | 52 | 42 | 41 | 44 | 8 |
| Top 50 (tier ranking, HLD.DAYS §4.1) | 3 | 6 | 1 | 13 | 4 | 9 | 13 | 1 |

- **Against December (2026-12):** median 7 months, p25 6, p75 8, p90 9, max 10, mean 6.76.
- **Movement since 30 Nov:** +2 at 2026-09 and +3 at 2026-07, from the 6 Dec run; −3 at 2026-04 and −2 at 2026-03. SPAB and SPDW stayed at 2026-03 because their 2026-09 months are stranded.
- **Due a newer public filing** (HLD.DAYS rule: end of month M+3, plus 60 days):

| Date | All funds due | Top 50 due | Top-50 rows (at stored size) |
|---|---|---|---|
| 10 Dec | 182 | 40 | 91,143 |
| 17 Dec | 182 | 40 | 91,143 |
| 30 Dec | 215 | 41 | 91,173 |
| 31 Jan | 232 | 47 | 96,658 |

  Rows due across all funds today: 203,144 (DATA2, 1 Dec: 206,430).

### 3.1 Projection re-stated (estimates)

**Finding on the top-50 date.** HLD.DAYS §8 projected "top 50 current ≈ Sun 3 Jan" from DATA2's top-50 backlog of 58,717 rows. That figure used DATA2's list order: `etf_master.net_assets` only, with NULLs last. I reproduced it: 47 funds due, 58,739 rows. The tier as built ranks by `etf_master.net_assets`, falling back to the header's `net_assets` (HLD.DAYS §4.1). Under that rule, **40 of the 50 funds are different**: VTI, VOO, VXUS, BND, BNDX, VWO, VEA, VXF and others, whose `etf_master.net_assets` is NULL. Their due filings total **≈ 91.1k rows**, not 58.7k. BND alone is 17.4k rows, which takes 2–3 runs at 8.8k a run.

| Milestone | HLD.DAYS §8 (1 Dec basis) | Re-stated (10 Dec basis) | Why |
|---|---|---|---|
| Top 50 current (latest filing) | ≈ Sun 3 Jan | **≈ Fri 15 Jan** | 91.1k rows at the planned capacity: 17 Dec manual ≈ 6.0k, Fri 18 ≈ 6.0k, then ≈ 20.8k a week (Sun 8.8k + Wed 6.0k + Fri 6.0k) reaches ≈ 89–95k on 13–15 Jan |
| Top 50 incl. the 2026-10 wave | ≈ Sun 10 Jan | **≈ Sun 17 – Wed 20 Jan** | 47 due by 31 Jan, ≈ 96.7k rows |
| All funds (each newest filing stored once) | ≈ Wed 17 Feb | **≈ 17–20 Feb** (unchanged within the estimate) | 203k due today. 6 Dec cleared ≈ 3.2k rows, not the ≈ 7.3k assumed (5.1k stranded). The tier changes order, not total |
| Full sweep length | 11.4 weeks, keeps pace | unchanged | capacity unchanged |

- **Assumptions:** c = 9.0 writes a row; each due filing is about the size of the fund's stored month; every due fund has actually filed (late filers lower the rows); EDGAR available; Sun 13 Dec (old code) works the cursor tail, not the top 50.
- This is a measured re-statement for the Main Lane and the go-live record. **It is not a recommendation** to change the tier.

## 4. Freshness probes — what was measured and how

| Probe (DATA2 Part C plan) | How it was done | Result |
|---|---|---|
| 13F `idx_filing13f_report_period` | **This index does not exist** (live schema). Used `idx_holding13f_report_period` seeks, plus `filing13f` by `rowid DESC LIMIT 20` | Periods 2025-03-31 → 2025-12-31; newest-inserted filing filed 2025-12-01 |
| 13F `idx_holding13f_normalized_report_period` | Live name is `idx_holding13f_report_period`. `ORDER BY report_period DESC LIMIT 1`, then `< ?` seeks | 1 row read per seek |
| Filings by `rowid DESC LIMIT 1` | `LIMIT 20` / `LIMIT 5` on 4 tables | §1 row "Filings" |
| Bonds | One 943-row scan with aggregates, plus one GROUP BY | §2.3 |
| Holdings via `fund_snapshot_monthly` | Full header read (742), twice: the second time for `net_assets`, for the tier ranking | §3 |
| Exposure months | `entity_exposure_monthly` PK seeks, plus the `fund_exposure_coverage` read (366) | 2026-02 → 2026-09 |
| News | Schema: no table | not stored |

## 5. What each extension would cost (no ranking)

All figures are estimates unless marked measured. "Day cap" = 100k writes / 5M reads, hard.

- **Holdings, beyond the 17 Dec plan.**
  - Another weekday run: ≈ 6k rows and ≈ 55k writes a day. It must not share a day with `expbf`'s ≈ 40k writes (measured).
  - Dropping the 4 zero-reader indexes: ≈ 9 → 6–7 writes a row. It is effectively irreversible on Free (≈ 0.7M writes to rebuild each), so it is deferred to January (DML-1203-8).
  - Capping giant funds at 1,000 holdings: −61% rows, but the 4 largest keep only 67–80% of weight (DATA2 §6).
  - Founder effort: a change request and a release per change.
- **Exposure:**
  - Steady state ≈ 1.6k writes and 7.6k reads per new holder-month (measured, 9 Dec).
  - Over-cap funds via `entity_exposure_monthly`: reads only, size not measured (January).
  - Munis: needs a new issuer-identity source. Cost unknown.
  - Mapper catch-up for instruments since 5 Aug: blocked until KI-DEC-DUP-SEED; size not measured.
- **Entities:**
  - Search index: ≈ 43k+ one-off writes (estimate) and an `entities-api` change; then searches drop from ≈ 43k reads to an index seek.
  - Scheduled GLEIF delta: the last cron slot (5/5) or a LaunchAgent with install/pause/resume/kill/status (CLAUDE.md rule). Writes depend on GLEIF churn (not measured).
  - Unsticking Phase 1: a code change; ≈ 0 extra cost.
- **Bonds:**
  - A scheduled ingest: the last cron slot or a LaunchAgent.
  - Each new field or issuer group: one accuracy-check packet (20-filing sample) plus Founder sign-off.
  - Reads ≈ +1.5k per uncached directory load; this grows linearly with rows.
- **13F:**
  - Catching up 3 quarters: ≈ 285k writes a quarter, ≈ 9 cap-days in total on days free of holdings and back-fill (estimate from row counts, not measured).
  - Recurring: the last cron slot or a LaunchAgent; a manual Founder run each quarter otherwise.
- **Filings:** the catch-up size is not measured. A loader needs an owner, a job (cron slot or LaunchAgent) and a date index if freshness is to be measured cheaply (one index build ≈ one write per row: 75k–214k).
- **News and prices:** storing them means a new table and a job; D1 writes scale with symbols × frequency. 0 today.
- **Ops ledger:** an off-machine alert channel is not costed. More emitters are small (a few writes a run).
- **Cron budget:** every new *scheduled* Cloudflare job above competes for **one remaining slot** (Free plan, permanent premise). The alternative is a Mac LaunchAgent with the required control surface, which runs only while the Mac is on.
