# MA-DEC-EXP.DUP.APPLY — Report (v2)

```text
PACKET:   MA-DEC-EXP.DUP.APPLY · Control v2 (eb3d205c…600d21b) · Task v2 (d3384858…a22cdf8) · DML-1209-1, DML-1209-2
RUN:      r-20261209T193315Z-6e82 · Engineering Lead (Entities / Data-Identity rules) · interactive Claude Code via LANE_OPENER_v4 (fc17f98b…b707)
DATE:     Wed 2026-12-09, 19:33–19:41Z (not Sunday; D1 work 19:34–19:41Z, inside the 18:10–23:50Z window; back-fill ended 06:00:51Z)
OUTCOME:  APPLIED. 106 merges (A 3, B 1, C 97, D 5) in production D1. Every statement matched its expected changes (407/407). Post-checks all pass. No rollback needed.
D1:       rows read 4,498 measured + ≈ 43,000 estimated (one search scan via the live API, §6) ≈ 47,500 ≤ 60,000; rows written 562 (statement metadata). Nothing deployed.
```

## 0. Preconditions (Task step 1): all passed

- No `.git/*.lock`. Branch `December-2026`. HEAD = `ls-remote origin refs/heads/December-2026` = `100b6ea5cf32eec770db4037543049b6f8bd8a4e`.
- All 7 Main Lane pins and all 8 starting-point files match the Task's sha256 values. Control and Task sha256 match the Status file.
- `dispatch.mjs check`: eligible = [MA-DEC-EXP.DUP.APPLY], running = []. `begin` printed `BEGIN MA-DEC-EXP.DUP.APPLY run r-20261209T193315Z-6e82`.
- Wednesday, 19:33Z (after 07:10Z, inside 18:10–23:50Z, not 04:00–05:00Z).
- Back-fill end event present (`ops_job_run`, EXPLAIN: SEARCH `idx_ops_job_run_received`; 11 rows read): `cf.meridian-entities-enrich.expbf` success, started 06:00:51.326Z, ended 06:00:51.837Z, `rows_written 38,780`. Phase 2/3 ended 06:50:18Z. Today is not an expbf skip day.

## 1. Item 1: starting point verified

- v1's working-tree files matched the Task's shas (Charter Hall HOLD, `prestepSQL`, S-4 pre-step file).
- Rehearsal before any change: **56 passed, 0 failed**, rollback byte-identical (`1a3143258d837ffe`).

## 2. Item 2: fresh pre-image, re-render, rehearsal

Six read-only reads at 19:35Z, each EXPLAINed first (all PK or index probes; the collision join was forced duplicate-first with `CROSS JOIN` so the survivor side is a PK probe):

| Read | Rows | rows_read | Result vs committed fixture |
|---|---|---|---|
| `entity_master` (167 ids) | 167 | 334 | identical (every column, incl. `updated_at`, `cik`) |
| `entity_enrichment_queue` (167 ids) | 114 | 334 | identical |
| `instrument_entity_map` (167 ids, `idx_iem_entity_key`) | 117 | 461 | identical |
| `entity_merge_redirect` (168 ids, PK) | 1 | 336 | identical (only #244792 → #114511, MA-OCT-013) |
| exposure by `entity_id` (106 duplicates + #92126, `idx_exposure_entity`) | 29 | 170 | **+5 rows** (below) |
| survivor collision rows (PK autoindex) | 1 | 30 | identical (#25556 2026-06/143) |

The 5 new rows, all 2026-08, `computed_at g3v2s-20261209-01` (this morning's back-fill):

| Entity | Role | Holder | weight_sum |
|---|---|---|---|
| #2019 OTP | duplicate (set C) | 95 | 0.224883771836 |
| #2019 OTP | duplicate (set C) | 167 | 0.302406189245 |
| #2191 TSMC | duplicate (set A) | 95 | 13.17125569806 |
| #2191 TSMC | duplicate (set A) | 167 | 16.98240536471 |
| #92126 Taiwan Speciality Chemicals | survivor (set D) | 95 | 0.004554201886 |

- Same drift as v1 §4. No survivor collision row exists for the four new duplicate rows (#413 and #467290 have no 2026-08 / 95 or 167 row), so they render as plain moves. #92126's row is a survivor row and no guard reads it (#107305 has no exposure).
- Fixture updated: `entity_exposure_monthly` replaced by the fresh 30 rows; `_about` records the refresh. Other tables unchanged (verified equal before writing). Serialization round-trips byte-exactly.
- `--write` re-rendered all files. **Merge set, survivors, re-keys, CIK fills and seed-recreated keys are identical** to the signed 106 (structural compare of the plan before/after: equal).
- New totals: **A 3/22/75, B 1/8/27, C 97/358/1,446, D 5/19/77** (merges/statements/writes, 006 basis) = **1,625** apply writes (was 1,613: +4 exposure moves × 3). B and D changed only in the header line.
- `ma-dec-exp-dup-plan.mjs` header text now says the pre-image was refreshed 2026-12-09 19:35Z.
- Rehearsal: one check (R-5) had #2191's exposure count hard-coded as 8; it now reads the count from the fixture (10). Result: **56 passed, 0 failed**, rollback byte-identical (`dccb116ccf0bb251` before and after).

## 3. Item 3: N1 CIK uniqueness — v1 result reused

The 7 CIK holders' `entity_master` rows are identical in the fresh pre-image (§2), so v1's live N1 result stands (7 CIKs, each held only by its own duplicate; none by a survivor or an outside entity). No scan was run.

## 4. Budget gate and live pre-check

- 19:36:20Z `d1-today`: `rowsWritten 38,913`, `rowsRead 271,821`, date 2026-12-09. The back-fill's 38,780 writes are already inside that figure (DML-1209-2; not added again).
- **Gate: 38,913 + 1,625 = 40,538 ≤ 58,000 → GO.**
- 19:36:26Z pre-check (`ma-dec-exp-dup-1-precheck.sql`, one `--command`; EXPLAIN all PK / covering index): **106 rows, all ok = 1**, 462 rows read. The apply started 10 s later.

## 5. Item 5: apply A → B → C → D

Runner: one statement per `wrangler d1 execute meridian-etf --remote --json --command`, comparing each `meta.changes` with the file's expected vector and stopping on the first mismatch (v1 design, copied to this session's scratchpad unchanged).

| Set | Window (Z) | Statements | changes = expected | rows_read | rows_written (meta) | Est. writes (006) |
|---|---|---|---|---|---|---|
| A | 19:36:36–19:36:49 | 22 | 22/22 | 96 | 45 | 75 |
| B | 19:36:49–19:36:53 | 8 | 8/8 | 36 | 17 | 27 |
| C | 19:36:54–19:40:12 | 358 | 358/358 | 1,667 | 473 | 1,446 |
| D | 19:40:12–19:40:22 | 19 | 19/19 | 83 | 27 | 77 |
| **Total** | | **407** | **407/407** | **1,882** | **562** | 1,625 |

No mismatch, so no rollback was run. The 006-basis estimate counts index writes and is an upper bound; D1 metadata reports 562.

## 6. Item 6: post-checks (19:40Z)

- **Q1** (106 merges; EXPLAIN all PK / covering index): **106/106 merged = 1** (redirect present, duplicate gone, no iem / queue / exposure left on it). 318 rows read.
- **Q2** (56 survivors): **56/56 ok = 1** (planned key and CIK; no redirect of their own). 112 rows read.
- **Moved exposure weights:** all 24 moved or merge-summed rows (A 10, B 4, C 10) read by PK on their survivor: **24/24 hold the expected weight** (moves unchanged; #25556 2026-06/143 = pre-image survivor + duplicate weight). #2191's 10 rows are on #413 with their pre-image weights, incl. 2026-08/95 13.17125569806 and 2026-08/167 16.98240536471. 48 rows read.
- **Search (live API, `GET /api/entities/search?q=Taiwan Semiconductor Manufacturing`):** returns **one entity, #413 TSMC** (operating, LEI 549300KB6NK5SBD14S87). This is the production unindexed `LIKE` scan, ≈ 43k rows (not measured per call; estimated from the 43,227-row `entity_master` scan in v1).
- **Redirect (live API, `GET /api/entities/2191`):** `redirect {requested_id 2191, resolved_id 413, chain [2191, 413], merged_at 2026-12-09T19:36:40.751Z, packet MA-DEC-EXP.DUP}`, entity #413 TSMC.
- After: `d1-today` 19:40:53Z `rowsWritten 39,299`, `rowsRead 275,277` (analytics may lag the statement metadata).

## 7. Item 7: record

### Query ledger (D1)

| Step | Time (Z) | rows_read | rows_written |
|---|---|---|---|
| ops_job_run end events (+ EXPLAIN) | 19:34 | 11 | 0 |
| Fresh pre-image, 6 reads (+ 7 EXPLAINs, 0 rows) | 19:35 | 1,665 | 0 |
| `d1-today` (HTTP, 0 D1) | 19:36:20 | 0 | 0 |
| Pre-check (+ EXPLAIN) | 19:36:26 | 462 | 0 |
| Apply A–D, 407 statements | 19:36:36–19:40:22 | 1,882 | **562** |
| Q1, Q2, weights (+ 3 EXPLAINs) | 19:40:39 | 478 | 0 |
| Live API search + `/2191` | 19:40:45 | ≈ 43,000 (est.) + ≤ 7 | 0 |
| **Total** | | **≈ 47,500 (≤ 60,000)** | **562** |

### Rollback commands (Release Ledger)

Only on a Founder-approved rollback. Order: S-4 pre-step (only after the first Monday seed, see below), then D, C, B, A. One statement per `--command`, comparing each `changes` with the file's expected vector; stop on the first miss and raise — never force.

```
App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-0-seed-prestep.sql   (S4a then S4b; 0/0 before Mon 14 Dec seed, n/n after)
App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-D.sql   19 statements
App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-C.sql   358 statements
App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-B.sql   8 statements
App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-A.sql   22 statements
each: npx wrangler d1 execute meridian-etf --remote --json -c "App/Corporate Atlas/wrangler-entities-enrich.toml" --command "<statement>"
then: Q1 must read all 0 and the pre-check all 1.
```

Caveat: rollback CAS guards hold the 19:35Z pre-image. Exposure the back-fill or monthly compute writes to the survivors after the apply (e.g. a new month for #413) is not touched by the rollback, and a row it changes makes that case's rollback miss (stop and raise).

### S-2 — watch, Mon 14 Dec after 05:00Z (read only, one `--command`)

Expect exactly 6 rows, every one ok = 1 (0 rows before the first seed after the apply). Any ok = 0, or more than 6 rows → stop and raise to the Main Lane. The statement is v1 report §5 (`MA-DEC-EXP.DUP.APPLY_Report_v1.md`), unchanged.

### S-3

Until KI-DEC-DUP-SEED is fixed: no manual `gate2-refresh`, `gate2-instrument-entity-map` or `entities-figi /run`, unless the re-created ids are excluded.

### S-4

`App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-0-seed-prestep.sql` (rehearsed in R-6; re-rendered, unchanged by the refresh).

### Note for the Main Lane

The back-fill keeps adding months on the **survivors** now (iem links point at them). That is intended; it only means the rollback CAS values above age from tomorrow's 06:00 run.

## 8. Commit and non-actions

- One commit on `December-2026` (files listed in the commit; explicit paths, no `git add -A`), pushed; `ls-remote` checked.
- No D1 write other than the 407 signed apply statements. No rollback, deploy, cron, manual mapper run, secret or `.env*`.
- Charter Hall (#27580, #223774), Old Republic (#3464) and every id outside the 106 untouched.
- No Status, board, Tower, LANE_OPENER or Main Lane record edited (pinned records committed unedited). No subagents.
