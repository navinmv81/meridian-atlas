STOPPED AT GATE: pre-check differs from the pre-image — #2191→#413 and #2019→#467290 read ok = 0 (today's 06:00 back-fill added 2026-08 exposure rows to both duplicates); re-render needed, not in this packet. 0 D1 writes.

# MA-DEC-EXP.DUP.APPLY — Report

```text
PACKET:   MA-DEC-EXP.DUP.APPLY · Control v1 (aed66ca3…831a8f) · Task v1 (864e2371…9817) · DML-1209-1
RUN:      r-20261209T065021Z-ce85 · Engineering Lead (Entities / Data-Identity rules) · interactive Claude Code via LANE_OPENER_v4 (fc17f98b…b707)
DATE:     Wed 2026-12-09, 06:50–07:13Z (not Sunday; D1 only from 07:11Z, inside 07:10–11:40Z)
OUTCOME:  STOPPED at Control item 3 (pre-check). Items 1 and 2 passed. Items 4–7 not run.
D1:       reads only: 4 data reads, 43,733 rows; 4 EXPLAINs, 0 rows. 0 rows written. Nothing deployed. Nothing committed or pushed.
```

## 0. Preconditions (Task step 1): all passed

- No `.git/*.lock`. Branch `December-2026`. HEAD = `ls-remote origin refs/heads/December-2026` = `100b6ea5cf32eec770db4037543049b6f8bd8a4e`.
- All 8 pins match the Task's sha256 values. Control and Task sha256 match the Status file.
- `dispatch.mjs check`: eligible = [MA-DEC-EXP.DUP.APPLY], running = []. `begin` printed `BEGIN MA-DEC-EXP.DUP.APPLY run r-20261209T065021Z-ce85`.
- Wednesday. The local work started at 06:50Z. The first D1 call was at 07:11:06Z.

## 1. Item 1: Charter Hall re-render — done (local; not committed, see §5)

- `tests/ma-dec-exp-dup-plan.mjs`:
  - `[27580, 223774]` was removed from `S1` and kept as `HELD`;
  - `buildPlan` now refuses a held id in the apply set;
  - set D is retitled.
- `--write` re-rendered the files. Only `apply-D`, `rollback-D`, `1-precheck` and `3-postcheck` changed. A, B and C are byte-identical to `100b6ea`.
- Result: **A 3/20/69, B 1/8/27, C 97/356/1,440, D 5/19/77** (merges/statements/writes). That is **1,613 apply writes and 1,613 rollback writes**, matching the review §3.
- Rehearsal `node tests/ma-dec-exp-dup.test.mjs`: **56 passed, 0 failed**. The database is byte-identical after the rollback (`1a3143258d837ffe` before and after). Counts are now 106 merges (pre-check and Q1) and 56 survivors (Q2). A new check confirms Charter Hall #223774 and #27580 are untouched and have no redirect row.

### S-4 rollback pre-step: written and rehearsed (item 6, done early because it is local)

- `App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-0-seed-prestep.sql` is rendered by the plan script (`prestepSQL`).
- It has two statements, S4a (queue rows) and S4b (`entity_master` rows). Run them before `rollback-D`.
- They delete a re-created row only while it keeps the empty shape:
  - it was created after the pre-image (id > 711387), and its type is `operating`;
  - no LEI, `lei_status`, CIK or legal name, and `isin_match_count` is 0;
  - no instrument link, no exposure (as entity or as holder), no redirect and no fund link;
  - none of the 8 relationship, ISIN-map, bond, 13F or filings references;
  - its queue row is `pending` with `isin_hint` NULL.
- Rehearsal R-6:
  - Before a seed: 0 / 0 changes.
  - After the simulated Monday seed (Step 3 and Step 4, verbatim), 6 rows are re-created.
  - **Without** the pre-step, 17 rollback statements miss. This reproduces N3.
  - **With** it, the pre-step deletes 6 / 6 rows and every D→A rollback vector is as expected. Iem, queue, exposure and redirect are identical to the pre-image. `entity_master` is identical except the seed's own `updated_at` churn (N4).
  - Guard case: a re-created row with an instrument link, and one with an `isin_hint`, are both kept along with their queue rows (4 / 4 deleted).

## 2. Budget gate: PASS

- At 07:11:06Z, `d1-today` (one anonymous GET, 0 D1) read `rowsWritten 38,812`, `rowsRead 225,857`, date 2026-12-09.
- **The 06:00 back-fill has already finished, and it is inside that figure.** `ops_job_run` (D-R0, below) shows `cf.meridian-entities-enrich.expbf` success: started 06:00:51.326Z, ended 06:00:51.837Z, `rows_written 38,780`. Phase 1 (06:00) and phase 2/3 (06:50) end events report no write counts. The account figure is 32 rows above the back-fill alone.
- Gate: 38,812 (back-fill included; no further back-fill today) + 1,613 = **40,425 ≤ 58,000**.
- How I read the Control's "06:00 back-fill bound": I took it as the back-fill's real, already counted writes. Adding its bound again (up to 40,000) on top of a reading that already contains it would count it twice, giving about 80.4k and a FAIL. **Main Lane: please confirm this reading for the re-run.**

## 3. Item 2: N1 CIK uniqueness (live): PASS

- One unindexed scan (EXPLAIN: `SCAN entity_master`). Estimate ≈ 45,000 rows (the builder's size of about 45k). Actual 43,227.
- `SELECT entity_id, cik, type, lei IS NOT NULL FROM entity_master WHERE cik IN (<the 7 fill CIKs>)` returned exactly 7 rows. Each CIK is held only by its own duplicate:

| CIK | holder | case survivor |
|---|---|---|
| 0001046179 | #2191 | #413 TSMC |
| 0000353991 | #2808 | #25449 |
| 0001158838 | #2810 | #25452 |
| 0000313838 | #2842 | #25492 |
| 0000801645 | #2852 | #25505 |
| 0001567526 | #2868 | #25528 |
| 0001070304 | #2885 | #25556 ORIX |

- No CIK is held by an entity outside its case, and none by a survivor.

## 4. Item 3: pre-check (live): **DIFFERS — STOP**

- `ma-dec-exp-dup-1-precheck.sql` was run as one `--command`. EXPLAIN showed every probe on a PK or covering index. It returned 106 rows and read 458.
- **104 rows read ok = 1. Two read ok = 0: `d 2191 → s 413` (TSMC) and `d 2019 → s 467290` (OTP).**

**Diagnostic read (D-R3, indexed, 43 rows) against the committed pre-image:**

| Duplicate | Pre-image (8 Dec) | Live (9 Dec 07:12Z) | Difference |
|---|---|---|---|
| #2191 TSMC | 8 exposure rows (2026-04 ×4, 2026-05 ×4); iem TW0002330008; CIK 0001046179; `updated_at` 2026-09-06 04:01:47 | **10 exposure rows**; iem, CIK and `updated_at` the same | **+2026-08 holder 95 (13.17125569806) and holder 167 (16.98240536471)**, `computed_at g3v2s-20261209-01` |
| #2019 OTP | 7 exposure rows; iem HU0000061726 | **9 exposure rows**; iem and `updated_at` the same | **+2026-08 holder 95 (0.224883771836) and holder 167 (0.302406189245)**, `computed_at g3v2s-20261209-01` |

- All existing rows are unchanged, with the same weights and `computed_at`. Neither duplicate is a holder, and no redirect row exists for #2191, #2019, #413 or #467290.
- **Cause:** this morning's 06:00 exposure back-fill (run `g3v2s-20261209-01`, 38,780 writes) computed the 2026-08 month. It wrote exposure for these two duplicates because their instrument links (TW0002330008, HU0000061726) still point at them.
- **Effect if applied as rendered:** the M1 redirect guard asserts the exposure count (8 and 7), so it would change 0. The first statement of set A would mismatch, triggering a stop and a rollback. The SQL cannot pass as it stands. This is the Control's "pre-check differs → stop (re-render needed; not in this packet)".

**For the re-render (Main Lane / next packet):**
1. Take a fresh pre-image of the affected rows: exposure by `entity_id` for the duplicates, and the survivor collision rows for 2026-08 holders 95 and 167 on #413 and #467290. Do this **after the back-fill has finished**: it is still adding months daily, and was projected to end around 10–11 Dec. Otherwise the same drift recurs at the next 06:00.
2. Re-run `--write` and the rehearsal, then run the pre-check again within minutes of the apply. Any merge whose duplicate holds an iem link can drift the same way with each new back-fill month. In this set: A #2191, B #95111, C #2019, and D #107305, whose 4 rows already sit on its survivor #92126. Only #2191 and #2019 drifted today.
3. Run the next apply only after the day's 06:00 back-fill. Alternatively, accept that duplicates with links will gain rows and re-take their part of the pre-image the same morning.

## 5. Items 4–7 and the commit: not run

- **Item 4 (apply):** not started, **0 statements sent**. No rollback was needed.
- **Item 5 (post-checks):** not run.
- **Item 6:**
  - S-1: ticket KI-DEC-DUP-SEED was logged under DML-1209-1. Nothing new was opened.
  - S-2: the watch statement is ready (below).
  - S-3: rule restated below.
  - S-4: written and rehearsed (§1).
- **Item 7 (ledger):** §6.
- **Not committed or pushed.** The Control's single commit belongs to a completed apply, and the stop came before item 4. Working-tree changes left for the next run:

| File (App/Corporate Atlas/) | Change | sha256 |
|---|---|---|
| `tests/ma-dec-exp-dup-plan.mjs` | Charter Hall HOLD; `prestepSQL`; `PRE_IMAGE_SEQ` | `d288ba3a84c28d42…` |
| `tests/ma-dec-exp-dup.test.mjs` | 106 / 56; HOLD check; R-6 (S-4) | `c6658604f2441114…` |
| `migrations/ma-dec-exp-dup-2-apply-D.sql` | re-rendered without D105 | `6ab27221ac3c2f48…` |
| `migrations/ma-dec-exp-dup-rollback-D.sql` | re-rendered without D105 | `8dfa6fe78a2fc032…` |
| `migrations/ma-dec-exp-dup-1-precheck.sql` | 106 rows | `47fd6a250f448312…` |
| `migrations/ma-dec-exp-dup-3-postcheck.sql` | 106 / 56 rows | `528aeb61f7bb9f75…` |
| `migrations/ma-dec-exp-dup-rollback-0-seed-prestep.sql` | new (S-4) | `50826d09fa87c5c7…` |

- A, B and C apply and rollback files are unchanged from `100b6ea`. They will need re-rendering anyway after the fresh pre-image (§4).
- The pinned Main Lane records were left unedited and uncommitted.

### S-2: the read-only watch statement (Mon 14 Dec after 05:00Z; only if an apply has happened by then)

- Run it with one `--command`. It reads by the `UNIQUE(normalized_name, type)` autoindex plus PK/index probes, about 50 rows.
- Expect 0 rows before the first seed after the apply, then exactly 6 rows, every one ok = 1.
- Any ok = 0, or more than 6 rows, is a stop: raise it to the Main Lane.
- Tested on the replica: 0 rows before the seed, 6 ok after it, and a tampered `isin_hint` gives ok = 0.

```sql
SELECT em.entity_id, em.normalized_name, em.lei, em.cik,
  (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = em.entity_id) AS iem,
  (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = em.entity_id) AS exposure,
  (SELECT status FROM entity_enrichment_queue WHERE entity_id = em.entity_id) AS q_status,
  (SELECT isin_hint FROM entity_enrichment_queue WHERE entity_id = em.entity_id) AS q_isin_hint,
  (em.lei IS NULL AND em.cik IS NULL
   AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = em.entity_id)
   AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = em.entity_id)
   AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = em.entity_id AND isin_hint IS NOT NULL)) AS ok
FROM entity_master em
WHERE em.type = 'operating' AND em.entity_id > 711387
  AND em.normalized_name IN ('CHEESECAKE FACTORY INC/THE', 'GLADSTONE INVESTMENT', 'OTP BANK NYRT', 'TAIWAN SEMICONDUCTOR CO', 'TAIWAN SEMICONDUCTOR MANUFACTURING CO', 'TSMC')
ORDER BY em.normalized_name;
```

### S-3: no manual mapper runs

Until KI-DEC-DUP-SEED is fixed, do not run `gate2-refresh`, `gate2-instrument-entity-map` or `entities-figi /run`, unless the re-created ids are excluded.

## 6. Query ledger (D1; reads only)

| # | Time (Z) | Query | Est. | Plan | rows_read | rows_written | Running |
|---|---|---|---|---|---|---|---|
| — | 07:11:06 | `d1-today` (HTTP GET, Ops Worker) | 0 | — | 0 | 0 | 0 |
| E0 | 07:11:2x | EXPLAIN `ops_job_run` today's end events | 0 | SEARCH `idx_ops_job_run_received` | 0 | 0 | 0 |
| D-R0 | 07:11:25 | the same, run | ≤ 300 | — | 5 | 0 | 5 |
| E1 | 07:11:3x | EXPLAIN N1 | 0 | **SCAN entity_master** + temp b-tree | 0 | 0 | 5 |
| N1 | 07:11:40 | `entity_master WHERE cik IN (7)` | ≈ 45,000 | — | 43,227 | 0 | 43,232 |
| E2 | 07:11:4x | EXPLAIN pre-check | 0 | all PK / covering index | 0 | 0 | 43,232 |
| P1 | 07:11:46 | pre-check (106 rows) | ≤ 3,400 | — | 458 | 0 | 43,690 |
| E3 | 07:12 | EXPLAIN diagnostic | 0 | all index / PK | 0 | 0 | 43,690 |
| D-R3 | 07:12 | exposure, iem, em and redirect for #2191 / #2019 (and redirect for #413, #467290) | ≤ 100 | — | 43 | 0 | **43,733** |

- **Total: 43,733 rows read (≤ 60,000), 0 rows written.**
- Rollback commands for the Release Ledger: none needed, because nothing was applied.
- Runner (not committed): `/private/tmp/claude-501/s/961536788867/scratchpad/d1run.mjs`. It sends one statement per `wrangler d1 execute meridian-etf --remote --json --command` and stops on the first `meta.changes` mismatch. That covers N2: the changes vector is observed per statement. The raw outputs `r0.json`–`r3.json` are in the same folder.

## 7. Non-actions

- No D1 writes, deploys, crons, manual mapper runs, secrets or `.env*`.
- No Status, board, Tower, LANE_OPENER or Main Lane record was edited.
- No `git add`, commit, push, amend, reset, rebase, pull, force or delete.
- No subagents.
- Charter Hall, Old Republic and every id outside the 106 were never touched.
