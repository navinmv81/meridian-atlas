# MA-DEC-EXP.DUP.REVIEW — Report

```text
PACKET:   MA-DEC-EXP.DUP.REVIEW · Control v1 (8046d980…c812) · Task v1 (01389127…e12c) · DML-1208-6
RUN:      r-20261208T213141Z-5a9c · Independent Data-Identity reviewer (with Entities PL, ETF PL and Ops view; did not build EXP.DUP)
          interactive Claude Code via LANE_OPENER_v4 (fc17f98b…b707)
DATE:     Tue 2026-12-08, 21:31–21:45Z (not Sunday; outside the 21:58–22:02Z band; before 23:50Z)
VERDICT:  PASS_WITH_NOTES. Apply set for the Founder's co-signature: 106 merges (A 3, B 1, C 97, D 5). HOLD: D105 Charter Hall.
          Seed condition: option (a), accept + ticket, with conditions S-1 to S-4 (Q4).
D1:       reads only, 2 data reads, 71 rows; 4 EXPLAINs, 0 rows; 0 rows written. No deploy, code edit or commit.
```

## 0. Preconditions (Task step 1, all passed)

- No `.git/*.lock`. Branch `December-2026`. HEAD = `origin/December-2026` = `100b6ea` (after `git fetch`).
- Input hashes:
  - `MA-DEC-EXP.DUP_Report.md` = `473c595b282daf26…`. It matches. The file is untracked, because the builder did not commit it.
  - `MA-DEC-EXP.DUP_Signoff.md` = `e8169e49bc00cce1…`. It matches. That hash was taken before this review filled the reviewer column.
- Control and Task sha256 match the Status file. `dispatch.mjs check`: eligible = [MA-DEC-EXP.DUP.REVIEW], running = []. `begin` printed `BEGIN MA-DEC-EXP.DUP.REVIEW run r-20261208T213141Z-5a9c`.
- Rehearsal re-run: `node tests/ma-dec-exp-dup.test.mjs` gave **45 passed, 0 failed**. The dump was `1a3143258d837ffe` before and after the rollback. The per-set summary matches the builder (A 69, B 27, C 1,440, D 93; total 1,629). The committed SQL equals the renderer's output (check [F]).

## 1. Identity, per merge (Q1): PASS

**Coverage: all 107 merges, not a sample.** Each duplicate name was compared, through the live seed key, with the survivor's GLEIF `name`, `legal_name` and `other_names` from the committed live pre-image. GLEIF data was last updated 19 Oct. A further 20 merges were reviewed by hand.

| Group | Merges | Evidence | Result |
|---|---|---|---|
| Exact match to a GLEIF name or other name of the survivor's LEI | 87 | 2-way normalisation equality; same country on both sides; survivor holds the LEI | same entity |
| Native-script or alias survivors, no exact match: Toyota Tsusho (豊田通商), Panasonic Holdings (other name パナソニック株式会社), Absa Group (other name AGL), National Bank of Greece (ΕΘΝΙΚΗ ΤΡΑΠΕΖΑ ΤΗΣ ΕΛΛΑΔΟΣ), Motor Oil (ΜΟΤΟΡ ΟΙΛ), ElvalHalcor, Bangkok Bank (Thai) | 14 | Direct translations or transliterations of the GLEIF legal name, same country; 013 §5.2 pinned-GC transliteration check (0 mismatches) | same entity |
| **TOYO Corporation → #28924 株式会社東陽** | 2 | This was the weakest pair. "Toyo" is a common Japanese name, and #28924 has no GLEIF detail. **Live probe R2** (below): every `fund_holdings_monthly` row named "TOYO Corporation" carries ISIN **JP3616600007**. That is the survivor's `isin_tier1` link (via `entity_isin_map` → LEI 353800VC4G4HEJ7M0D90). Same security, so same issuer. | same entity |
| TSMC (A) | 3 | Q2 | same entity |
| Taiwan Semiconductor Co (B) | 1 | **Live probe R3:** both "TAIWAN SEMICONDUCTOR CO LTD" (14 rows) and "TAIWAN SEMICONDUCTOR COMPANY LIMITED" (1 row) carry **TW0005425003** (TWSE 5425). That is not TSMC's TW0002330008. | same entity; TSMC boundary holds |

**Survivor choice.**
- Every C survivor holds the LEI (`lei IS NOT NULL`; every duplicate's `lei IS NULL` is asserted by the plan and guarded in SQL).
- No chains: the plan asserts that no survivor is a redirect `duplicate_id`, and that survivors and duplicates are disjoint. #114511 is already the survivor of #244792, which is a survivor role, so it is not a chain. That makes the builder's B choice correct: the reverse would have created a 2-hop chain.
- D107 reversed to #92126 is correct. #92126 is the older row (8 s) and holds the only link. **R3** shows both holdings names carry TW0004772009.
- OTP and Gladstone survivors are `holding` rows holding the LEI. The type rule (`operating` duplicate into `holding` survivor) is allowed by the plan.

**Fill-only CIK (7 fills: TSMC, Nitto Denko, Advantest, Sony, Marubeni, IHI, ORIX; MTN already holds its CIK).**
- The SQL is fill-only (`cik IS NULL` on the survivor, and T), so it never overwrites.
- The plan refuses a survivor holding a different CIK, or two CIKs on one case.
- Each CIK is the known SEC registrant for its issuer. No duplicate CIK has facts, events, managermaster or bond-link rows (`dup_cik_links`, apart from Old Republic's 0000074260, which is correctly dropped).
- **NOTE N1:** the 6 Nov export (`em.jsonl`) that the builder used for CIK uniqueness is not in the repo, so it could not be re-read here. `entity_master.cik` has no index and no UNIQUE constraint, so nothing in D1 stops a second holder. The sheet's "Before any apply" item 2 (CIK uniqueness from a fresh export) is therefore **mandatory**, not optional.

## 2. TSMC, set A (Q2): PASS

- **#2191 has no Filings/13F-owned links.** Re-read from the committed pre-image:
  - `dup_cik_links` for 0001046179: `ff = 0`, `ies_c = 0`, `mm_ent = null`, `bil_ent = null`;
  - the plan's guard row for #2191 has rc/rp/im/xh/bil/mqp/ies/ips all 0 (`buildPlan` throws otherwise);
  - the M1 redirect insert re-asserts the 8 NOT EXISTS probes live at apply time.
- **Instrument links.** Before: #413 holds the ADR **US8740391003** (`isin_tier1`, 100); #2191 holds the ordinary share **TW0002330008** (`heuristic`, 75). After the apply, M2 repoints TW0002330008 to #413, so both resolve to #413. Post-check Q1 asserts that no iem row is left on #2191.
- **R-EXP1/UAT.** `entities-api.js` follows `entity_merge_redirect` on a PK miss (R3, line 186) and on the instrument path up to two hops (line 955 and 1078–1080). #2191 → #413 is a single hop, and #413 is not a redirect duplicate.
- **Key.** #413 is re-keyed from `TSMC` to `TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY` and gains CIK 0001046179. The LEI 549300KB6NK5SBD14S87 and its legal name 台灣積體電路製造股份有限公司 are unchanged.

## 3. S1, set D (Q3): PASS for 5 rows; agree HOLD on Charter Hall

GLEIF evidence is available offline, in the survivor rows of the live pre-image:

| Pair | Survivor LEI | GLEIF `legal_name` / form (ELF) | GLEIF `other_names` | Verdict |
|---|---|---|---|---|
| D103 JDE Peet's NV → #27008 | 724500EHG519SE5ZRT89 | JDE Peet's B.V. / 54M6 (NL B.V.), jurisdiction NL | **JDE Peet's N.V.** | SIGN. The LEI record names the N.V. as the same entity's other name, so this is a legal-form conversion and not a different entity. The conversion date is not needed for identity. |
| D104 Ferrovial SE → #27067 | 72450022R2ZFL41Y6I04 | Ferrovial N.V. / B5PM (NL N.V.), jurisdiction NL | **Ferrovial SE** | SIGN. The duplicate's `ES` country is the pre-redomicile label. |
| D105 Charter Hall Group → #27580 | 254900PJ75X7THUAD153 | CHARTER HALL LIMITED / R4KK | none | **HOLD, agreed.** The stapled security (Limited plus Property Trust) is not one legal entity. The 006 classification only reached this LEI by a GC fuzzy match on the group name. |
| D102 Rezolve AI plc → #26150 | 2138007EPO6C1AEMWX44 | REZOLVE AI LIMITED | REZOLVE AI | SIGN |
| D106 Axia Energia (US) → #29350 | 254900I8KYDELP4B4Z08 | AXIA ENERGIA S.A. | — | SIGN. The ADR line; its CUSIP is already on the survivor. |
| D107 Taiwan Speciality Chemicals | none on either side | — | — | SIGN. R3: both names carry TW0004772009. |

**Effect of the HOLD:** set D must be **re-rendered without [27580, 223774]**: remove it from `S1` in `ma-dec-exp-dup-plan.mjs`, run `--write`, then re-run the rehearsal. The apply packet does this; the review cannot edit code. Charter Hall's merge is 4 statements and 16 writes (redirect, queue, delete, re-key). After the re-render: **D = 5 merges, 19 statements, 77 writes; total 1,613 apply and 1,613 rollback.** The pre-check row count is 106, and post-check Q2 has 56 survivors.

## 4. Seed re-creation, the main condition (Q4): recommend **(a) accept + ticket**, with conditions

**What happens.** The next Monday seed (Mon 14 Dec, 04:00Z) re-creates 6 empty no-LEI `operating` rows: `TSMC`, `TAIWAN SEMICONDUCTOR MANUFACTURING CO`, `TAIWAN SEMICONDUCTOR CO`, `CHEESECAKE FACTORY INC/THE`, `OTP BANK NYRT` and `GLADSTONE INVESTMENT`. A replica simulation (§5) reproduced exactly these 6.
- **Correction to the sheet:** they are created **once**, not weekly. Later seeds upsert onto them, because `ON CONFLICT(normalized_name, type)` matches.
- Step 4 of the seed also queues them in `entity_enrichment_queue` with `isin_hint` NULL.

**Evidence that the empty rows cannot attract instruments, LEIs or exposure before January (code read):**
1. **Instrument links.** Only three writers map instruments by name:
   - `gate2-refresh.js` and `gate2-instrument-entity-map.js` are manual scripts with no schedule (Job Manifest: "none found");
   - `entities-figi` is on-request only, with no `[triggers]`.

   All three are INSERT OR IGNORE for unmapped instruments only, so existing links on the survivors are never moved. With no scheduled writer, no link appears unless someone runs one by hand.
2. **Exposure.** `exp-backfill` derives rows through `instrument_entity_map`. No link means no exposure row.
3. **LEI.** `entities-enrich` Phase 2 needs `isin_hint`. Phase 1 fills it by exact holdings name, choosing `LIMIT 100` with no ORDER BY, in rowid order.
   - The pre-image shows **109 of this set's own 114 queue rows (queued June–August, all in holdings) are still `pending` with `isin_hint` NULL** after up to 4 months.
   - #2191's Phase 2 ISIN lookup failed on 16 Jun and has not been retried, because Phase 2 selects `pending` only.
   - So Phase 1 is not reaching rows queued after June, and the re-created rows would be queued last (ids > 711,387).
   - This is an inference from data, not a guarantee. If it failed, Phase 2 could copy a survivor's LEI onto an empty row, because `lei` has no UNIQUE constraint. Condition S-2 is there to catch that.

**Why not (b).** It defers the 9 merges in the 6 affected cases: TSMC (the Founder's DML-1208-5 decision and the R-EXP1/UAT driver), OTP (DQ-000033), Taiwan Semiconductor Co, Gladstone and Cheesecake. Today those duplicates carry real data: 20 exposure rows and 3 links. After the apply, all that remains is 6 empty shells. That is a net improvement now.

**Why not (c).** It is a seed alias fix in December. Size:
- `src/entities-seed.js` Step 3: about 15–25 lines, either loading `entity_merge_redirect` and a key → survivor alias, or skipping an insert whose key was ever a merged duplicate's key;
- a new seed test plus a replica seed dry run;
- a `meridian-entities-seed` Worker deploy with its own rollback version;
- no cron change (it stays `0 4 * * mon`, 4/5 crons).

It would ship a Worker code change in the 17 Dec release for 6 empty rows. That is not proportionate. Take it in January as the ticket.

**Conditions for option (a). The apply packet must carry these. The sheet rows marked "SIGNED WITH CONDITION" depend on them.**
- **S-1 Ticket.** Open a DQ/KI ticket before the apply: "seed re-creates the 6 keys". It covers the January seed alias fix and a follow-up merge of the 6 re-created rows into their survivors under the same method.
- **S-2 Watch.** On Mon 14 Dec after 04:00Z, and each Monday until the fix, run one read-only statement. It must find the 6 rows with `lei IS NULL`, no `instrument_entity_map` row, no `entity_exposure_monthly` row, and a queue `isin_hint` that is NULL. Anything else is a stop: raise it to the Main Lane.
- **S-3 No manual mapper runs.** Do not run `gate2-refresh`, `gate2-instrument-entity-map` or `entities-figi /run` until the fix, unless the 6 ids are excluded.
- **S-4 Rollback window.** See N3: a full rollback is only byte-identical before the first Monday seed after the apply. The apply packet must say so, or add the guarded "remove re-created empty rows" pre-step to the rollback.

## 5. SQL and rehearsal (Q5): PASS with notes

**Reviewed in `ma-dec-exp-dup-plan.mjs` and the committed SQL:**
- **Guards.** The M1 redirect insert asserts the full pre-image:
  - the duplicate's and survivor's name, key, LEI, CIK and `updated_at`;
  - iem and exposure counts, and each exposure weight;
  - collision rows or their absence;
  - 8 NOT EXISTS reference probes;
  - the redirect probed by `duplicate_id` only;
  - the duplicate's key not held by another row.

  Every later write carries T plus its own CAS. The duplicate delete has dangling guards. The re-key needs every T of the case and a free key. The CIK fill needs `cik IS NULL`.
- **Per-statement vectors** are in each file header. The rehearsal checks them in order.
- **Merge-sum (ORIX 2026-06, holder 143).**
  - The survivor value goes 0.100551578448 + 0.022461506713 = 0.123013085161. The duplicate row is deleted only after the sum is observed.
  - `aum_weighted` is NULL on both, so it stays NULL.
  - Rollback re-inserts the duplicate row (including its `computed_at`), then restores the survivor's literal.
  - Equality on REAL sums uses the same literals on both sides. The rehearsal shows the rollback byte-identical.
- **Rollback order** is D→C→B→A, with cases and merges in reverse. The duplicate is re-inserted with its explicit id and every column; the redirect row is deleted last, and only once the duplicate is back. Byte-identical restore is reproduced (§0).
- **Races** (R-5): a raced duplicate, an unplanned reference or a recomputed survivor exposure row makes that merge miss whole. No state has a redirect row with a live duplicate.
- **Writes.** 1,629 by the 006 basis, or 1,613 after the Charter Hall HOLD. Both are ≤ 2,000. Against the account's 100k/day hard limit, budget the apply as: today's writes + the run + the 06:00 back-fill ≤ 58k (run spec).
- **Single statements.** The pre-check file is one statement. The post-check file holds two statements (Q1, Q2), each to be run with its own `--command`; its header says so.

**Notes:**
- **N2 Execution mode.** The apply files are multi-statement. `wrangler d1 execute --file` does not return the per-statement changes vector. The apply packet must name how the vector is observed: one statement per `--command`, as the 013 runner did, or the 013 runner itself. Otherwise it relies on post-checks only.
- **N3 Rollback after the Monday seed (not rehearsed; simulated here).** The rehearsal's R-3 rolls the seed back before testing the rollback. A scratch replica run (apply A→D → seed simulation → rollback D→A) gave:
  - 6 rows re-created;
  - **17 rollback statements missed**, in set A (#413), set B (#114511) and the C cases #467290, #939 and #210877;
  - **6 redirect rows left** (consistent: those duplicates stay merged).

  The cause is that the re-created rows occupy the keys that R5 or R6 need. A rollback after Mon 14 Dec therefore needs a guarded pre-step that deletes the 6 empty rows and their queue rows. That is condition S-4.
- **N4 Weekly `updated_at` churn.** The same simulation shows the seed bumps `updated_at` on **55 existing rows** each Monday. These are the re-keyed survivors whose display name differs from the holdings name: `DO UPDATE … WHERE name IS NOT excluded.name`. That is about 55 writes per week, and the names are not changed. It is harmless, and the rollback's R6 does not CAS `updated_at`. It does end byte-identity, as in N3.
- **N5 Timing.** Do not overlap the holdings cron (04:00Z Sun/Wed/Fri), enrich (06:00 and 06:50Z) or the 06:00 back-fill. Not Sunday. Re-run the pre-check minutes before the apply.

## 6. Exposure effect (Q6): PASS, with a count correction

**Correction (N6).** "24 rows move" (builder report §5) is not right as worded. From the pre-image: **20 duplicate exposure rows leave**. 19 are repointed and 1 is folded by merge-sum.

| From | To | Rows | Weight sum |
|---|---|---|---|
| #2191 | #413 | 8 | 83.019611 |
| #2019 | #467290 | 7 | 1.363819 |
| #95111 | #114511 | 4 | 0.022116 |
| #2885 | #25556 | 1 (merge-sum) | +0.022462 |

The 4 Taiwan Speciality rows already sit on survivor #92126 and do not move. Rows across the affected entities go from 25 to 24. Total weight is conserved.

**Unchanged.** Weights per row are unchanged except the ORIX sum. No duplicate is a holder (the `xh` guard), so holder totals and `fund_exposure_coverage` do not change.

**User-visible changes:**
- **Exposure:**
  - TSMC #413 now shows the 2026-04/05 exposure that sat on #2191, about 83.02 across 8 holders;
  - R-EXP1 for #413 now includes the ordinary share TW0002330008;
  - OTP #467290 gains 7 rows; Taiwan Semiconductor Co #114511 gains 4 rows;
  - ORIX #25556 2026-06, holder 143: 0.1006 → 0.1230.
- **Search** (`LIKE` on name or key):
  - one row per issuer after the apply;
  - holders found by their English name after the re-key (for example "Toyota Motor" → #25501);
  - **from Mon 14 Dec, a second, empty row** appears beside #413 for "TSMC" and for "Taiwan Semiconductor Manufacturing Co", and beside #114511, #467290, #210877 and #939 for their names. This lasts until the January fix (S-1).
- **Old ids** resolve to the survivor through the R3 redirect, in one hop.

## 7. Sign-off sheet and the final apply set (Q7)

**Sheet.** The Data-Identity column of `claude/packets/MA-DEC-EXP.DUP_Signoff.md` is filled for all 107 rows. Only that column was changed (107 lines). The Founder column is left blank.
- **SIGNED: 97** (D103 and D104 with the GLEIF note);
- **SIGNED WITH CONDITION (S-1 to S-4): 9**, rows A1–A3, B4, C69, C70, C77, C78 and C101;
- **HOLD: 1**, row D105 Charter Hall.

**Final apply set for the Founder's co-signature: 106 merges.**
- **A (3):** 97144, 259478, 2191 → 413
- **B (1):** 95111 → 114511
- **C (97):** the 48 three-way cases plus OTP, exactly as listed in rows C5–C101 (duplicates 2791, 253109, 2795, 251306, 2803, 251811, 2804, 250915, 2808, 255499, 2810, 252480, 2813, 257557, 2814, 251021, 2815, 253856, 2816, 252616, 2818, 258022, 2829, 258381, 2833, 255736, 2842, 252877, 2843, 255865, 2848, 245531, 2852, 257901, 2855, 257577, 2856, 258393, 2866, 257768, 2868, 251734, 2874, 257553, 2877, 252733, 2885, 245688, 2889, 256506, 2891, 252839, 2892, 258167, 16087, 255272, 16748, 258754, 17102, 255129, 17254, 255330, 17425, 252760, 100356, 232376, 104001, 265686, 106802, 238602, 107142, 238776, 110097, 241342, 110215, 241417, 110247, 241443, 110471, 241592, 110589, 241675, 110844, 241857, 110852, 241864, 110904, 241900, 111181, 242088, 111358, 242201, 112749, 243292, 113907, 244254, 2019)
- **D (5):** 230822 → 26150, 226582 → 27008, 227046 → 27067, 229248 → 29350, 107305 → 92126
- **Held:** 223774 → 27580 (Charter Hall). Old Republic stays out (S3, January).

**Before the apply packet runs:**
1. Re-render D without Charter Hall and re-run the rehearsal.
2. Conditions S-1 to S-4.
3. N1: CIK uniqueness from a fresh export.
4. N2: name the execution mode.
5. Re-run the pre-check (106 rows) and the scans in the window.

## 8. Query ledger (D1, read only)

| # | Time (Z) | Query | Plan | rows_read | rows_written |
|---|---|---|---|---|---|
| E1 | 21:34 | EXPLAIN: holdings by `security_name IN (…)` (raw column) | **SCAN**, so **not run** | 0 | 0 |
| E2 | 21:35 | EXPLAIN: holdings by `UPPER(TRIM(security_name)) = 'TOYO CORPORATION'` | SEARCH `idx_holdings_security_name` | 0 | 0 |
| R2 | 21:35:28 | the same: `security_name, isin, COUNT(*)` grouped (estimate ≤ 200) | — | 7 | 0 |
| E3 | 21:36 | EXPLAIN: 4 names (Taiwan Semiconductor Co ×2, Taiwan Speciality Chemicals ×2) | SEARCH `idx_holdings_security_name` | 0 | 0 |
| R3 | 21:37:06 | the same, run (estimate ≤ 500) | — | 64 | 0 |

**Total: 71 rows read, 0 written.** Both reads are well under the 2,000 cap and their estimates.
- No redirect probes were needed, so there was no `duplicate_id` read.
- The scratch simulation (N3) ran on a local node:sqlite replica from the committed fixture. It never touched D1. Its script is at `/private/tmp/claude-501/s/388735583675/scratchpad/rb-after-seed.mjs` (session scratchpad).

## 9. Non-actions

- No D1 writes, deploys, crons, secrets, `.env*`, Worker or front-end source edits.
- No commits or pushes.
- No subagents.
- Files written: only this report and the Data-Identity column of `MA-DEC-EXP.DUP_Signoff.md`.
- No Status, board, Tower, LANE_OPENER or Main Lane record was edited.
