# MA-DEC-EXP.DUP — Report (v2 run)

```text
PACKET:   MA-DEC-EXP.DUP · Control v2 (b625386b…7a20) · Task v2 (8bcce0f1…9ab7) · DML-1208-5
RUN:      r-20261208T203948Z-b9da · Engineering Lead (Entities / Data-Identity), interactive Claude Code via LANE_OPENER_v4
DATE:     Tue 2026-12-08, 20:39–20:55Z (inside the window; not Sunday; no freeze band)
OUTCOME:  Done. 107 merges in 4 sets, with merge SQL, rollback SQL, a rehearsal (45/45, rollback byte-identical) and a sign-off sheet.
          D1: reads only, 15,898 rows in total (v1's 2,365 included); 0 rows written. Commit 100b6ea pushed (= origin).
```

## 1. Preconditions (all passed)

- No `.git/*.lock`. Branch `December-2026`. HEAD = `ls-remote` = `b21aaa014d9f…` at the start; checked again before the commit.
- All 7 pins match, checked at the start and again before the commit. Control and Task v2 sha256 match the Status file.
- `dispatch.mjs check`: eligible = [MA-DEC-EXP.DUP], running = []. `begin` printed `BEGIN MA-DEC-EXP.DUP run r-20261208T203948Z-b9da`.
- The v1 report (`_Report_v1.md`, a9451072b20cabc1…) is reused. Its findings F1–F5 are taken as given, and its 3 reads are counted in the total below. v1's Q02 is today's live `entity_master` pre-image (20:33Z), so it was not read again.

## 2. Query ledger (D1 reads only; every v2 probe had an EXPLAIN QUERY PLAN first)

| # | Time (Z) | Est. | Query | rows_read | Running |
|---|---|---|---|---|---|
| Q01–Q03 | 20:33 | — | v1: schema, `entity_master` PK, redirect probe | 2,365 | 2,365 |
| Q04 | 20:42:01 | 400 | `sqlite_master` (filings, DQ and holdings indexes). **No EXPLAIN** (schema table, 167 rows). That was my slip. | 167 | 2,532 |
| Q05 | 20:42:32 | 200 | `entity_merge_redirect WHERE duplicate_id IN (168)`. PK only (EXPLAIN: `INTEGER PRIMARY KEY`) | 336 | 2,868 |
| Q06 | 20:42:33 | 500 | `instrument_entity_map` by `entity_id` (idx_iem_entity_key) | 345 | 3,213 |
| Q07 | 20:42:33 | 200 | `entity_enrichment_queue` PK | 336 | 3,549 |
| Q08 | 20:42:44 | 1,000 | Per-id EXISTS on 9 indexed child tables (relationships ×2, isin_map, exposure ×2, bil, mqp, ies, ips) | 133 | 3,682 |
| Q09a/b | 20:42:55 | 800 / 600 | Exposure rows of the 5 duplicates that have any (idx_exposure_entity) | 9 + 24 | 3,715 |
| Q10 | 20:43:12 | 100 | Survivor PK collisions for those 24 rows (autoindex) | 1 | 3,716 |
| Q11 | 20:43:16 | 60 | Per duplicate CIK: facts (idx_financialfact_cik_tag), events (idx_issuereventstream_cik), managermaster PK, bil PK | 4 | 3,720 |
| Q13 | 20:43:27 | 300 | `fund_entity_link` **SCAN** (no entity index; stated estimate) | 264 | 3,984 |
| Q12 | 20:43:27 | 12,000 | `managermaster WHERE entity_id IN (dups)` **SCAN** (unindexed; stated estimate ≈ 11k managers) | 11,135 | 15,119 |
| Q14/Q15 | 20:43:36 | 50 / 200 | DQ tickets (`entity_merge`) and members for the 168 ids (indexed) | 5 + 172 | 15,296 |
| Q16 | 20:43:56 | 500 | `entity_master` by `normalized_name` for every stored and seed key (169 keys) | 502 | 15,798 |
| Q17 | 20:44:07 | 300 | Per-name EXISTS in `fund_holdings_monthly` (idx_holdings_security_name), 149 names | 100 | 15,898 |

The largest read was 11,135, against an estimate of 12,000. No read went over 2× its estimate. 15,898 rows ≤ 30,000. `rows_written` = 0 on every query. The EXPLAIN calls read 0 rows.
**Not read live, and why:** the API search (`LIKE '%…%'`) scans `entity_master` (≈ 45k rows) on every call. So the search effect is shown on the replica with the same SQL (§5). `financialfact_reported.entity_id` and `openfigicache.matched_entity_id` are unindexed. Facts were checked by CIK, as 013 did. `openfigicache` is a cache that 013 never repointed.

## 3. Findings and decisions (live)

1. **TSMC (item 1): all four records merge into #413.**
   - #2191 has **no** Filings/13F-owned links:
     - no `financialfact_reported` or `issuereventstream` row for CIK 0001046179;
     - no `managermaster` row by that CIK or by `entity_id`;
     - no `managerissuerpositionquarterly`, `issuereventstream` or `issuerperiodsummary` row by `entity_id`;
     - the 13F holding tables have no `entity_id` column.
   - So #97144, #259478 and #2191 → #413. #413 keeps its LEI, gains CIK 0001046179 (fill-only; the 6 Nov export holds that CIK only on #2191) and is re-keyed to `TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY`, so a search on the full name finds it. R-EXP1/UAT #2191 resolves to #413 in one hop.
   - #2191 carries 8 exposure rows (2026-04/05; for example holder 61 at 19.33) and the ordinary-share link TW0002330008. #413 holds the ADR US8740391003.
2. **Taiwan Semiconductor Co (item 2): #95111 → #114511.** #114511 is already the survivor of #244792 (013, 6 Nov), so this keeps every redirect single-hop; making #95111 the survivor would create a chain. It moves 1 iem link (TW0005425003) and 4 exposure rows. The TSMC / Taiwan Semiconductor Co boundary is asserted in the renderer and checked in the rehearsal.
3. **S2 (item 3): 48 three-way cases plus OTP, 97 merges.** All are unchanged since 6 Nov (F3). **Old Republic is dropped:** twin #3464's CIK 0000074260 has facts and events, so it is S3-type (January). OTP #2019 → #467290 is DQ-000033 (`fix_pending`); it carries 7 exposure rows. ORIX twin #2885 has one exposure row that collides with #25556's PK (2026-06, holder 143), so it is folded by merge-sum. 6 twins carry CIKs, filled onto holders whose CIK is NULL. MTN #25654 already holds the same CIK, so no fill there.
4. **S1 (item 4): 6 pairs**, all unchanged. **Taiwan Speciality Chemicals is reversed:** #107305 → #92126, because #92126 is the older row (by 8 s) and holds the only link and the 4 exposure rows. 013 had listed it the other way. Reversing it moves nothing. Charter Hall Group is a stapled group, not one legal entity: the recommendation is **HOLD** (§4).
5. **Every duplicate in the set** has no LEI and no relationship, ISIN-map, bond-issuer, 13F-position, events or periods row. None is a holder in exposure. None is in `fund_entity_link` (0 rows) or `managermaster` (0 rows). None is already redirected. No other row holds any stored or seed key of the set (Q16). No `do_not_merge` ticket touches the set.
6. **Seed re-creation (013 Arch M-5) — the main condition.** The live seed upserts `ON CONFLICT(normalized_name, type='operating')`. 100 of the 149 names are in holdings. The apply re-keys 53 survivors to the seed's key, which ends re-creation in **52 of the 57 cases**. The next Monday seed would still re-create **6 empty no-LEI rows**:
   - `TSMC` and `…MANUFACTURING CO` (A);
   - `TAIWAN SEMICONDUCTOR CO` (B);
   - `CHEESECAKE FACTORY INC/THE`, `OTP BANK NYRT` and `GLADSTONE INVESTMENT` (C). OTP and Gladstone survivors are FIRDS/LEI `holding` rows, which must not be re-keyed.

   The rehearsal reproduces exactly these 6 (R-3). Whether a later `gate2` refresh moves instruments onto them was **not verified**. These cases need either acceptance plus a ticket, or a seed alias fix first.

## 4. Deliverables (commit 100b6ea)

| File | sha256 (prefix) | What |
|---|---|---|
| `App/Corporate Atlas/migrations/ma-dec-exp-dup-1-precheck.sql` | 2ea360e72d21f80c | One read statement: 107 rows, each `ok = 1` |
| `…/ma-dec-exp-dup-2-apply-A.sql` | 8a90a9028bc5f100 | TSMC: 3 merges, 20 statements, ≈ 69 writes |
| `…/ma-dec-exp-dup-2-apply-B.sql` | 0a1014a8d09b6e4f | Taiwan Semiconductor Co: 1 merge, 8 statements, ≈ 27 writes |
| `…/ma-dec-exp-dup-2-apply-C.sql` | eb492227659a4b4e | S2: 97 merges, 356 statements, ≈ 1,440 writes |
| `…/ma-dec-exp-dup-2-apply-D.sql` | 0463bc3306155d8b | S1: 6 merges, 23 statements, ≈ 93 writes |
| `…/ma-dec-exp-dup-3-postcheck.sql` | 5083633fbc016a7e | Q1 per merge (107), Q2 per survivor (57) |
| `…/ma-dec-exp-dup-rollback-{A,B,C,D}.sql` | 51391ff41666832d / 864c4bfe741bd616 / 3d14e31f20774980 / 4450813289b4a4af | Reverse; run D, C, B, A; ≈ 1,629 writes |
| `App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs` | 7888fedc4ce60ba9 | Renderer and plan asserts: disjointness, the TSMC boundary, the ≤ 2,000 cap |
| `App/Corporate Atlas/tests/ma-dec-exp-dup.test.mjs` | 3d9867a621faf860 | Rehearsal, 45 checks |
| `App/Corporate Atlas/tests/fixtures/ma-dec-exp-dup-preimage.json` | 33d03d2676370ff3 | Live pre-image rows and live DDL |
| `claude/packets/MA-DEC-EXP.DUP_Signoff.md` | e8169e49bc00cce1 | 002b format: 107 rows, recommended action, blank signature columns |

**The method** follows MA-OCT-013 §6.2, extended as the Control asks:
- **Step 1** inserts the redirect row (`packet = 'MA-DEC-EXP.DUP'`) only if the full pre-image holds: the duplicate and survivor rows (including `updated_at` and `cik`), the iem count, the queue status, every exposure row of the duplicate with its weight, the survivor's collision rows (or their absence), the 8 NOT EXISTS reference probes, and the redirect probed **by `duplicate_id` only**.
- **Every later write** carries T (this merge's redirect row) plus its own CAS. That covers:
  - the iem repoints;
  - the exposure moves (`NOT EXISTS` survivor PK);
  - the **merge-sum** on a collision (update the survivor's value, then delete the duplicate's row, never a plain UPDATE);
  - the queue delete;
  - the duplicate delete, with dangling guards;
  - the survivor re-key (needs every redirect of the case plus the key free);
  - the fill-only CIK.
- **Re-runs and races.** A re-run changes 0. A raced merge changes 0, and a partial run leaves only whole merges. There is no "redirect with a live duplicate" state (R-5).
- **Write estimate (006 basis, as 013 §8):** 1,629 for the apply and 1,629 for the rollback. Both are ≤ 2,000.

## 5. Rehearsal (node:sqlite replica: the live DDL, the 167 live rows, plus decoys)

`node "App/Corporate Atlas/tests/ma-dec-exp-dup.test.mjs"` → **45 passed, 0 failed**. The dump sha before is `1a3143258d837ffe`, and after rollback it is `1a3143258d837ffe` (deterministic across runs). It also re-ran `merge-013.test.mjs`: 106/106.

**What it checked:**
- The committed SQL equals the renderer's output.
- Pre-check: all 107 `ok = 1`.
- Apply A→D: every changes vector exactly as expected.
- Post-check: Q1 all `merged = 1` (107), Q2 all `ok = 1` (57).
- Re-run: 0 changes.
- Rollback D→A: vectors as expected, and the database is **byte-identical** to the start (`quote()` dump of entity_master, iem, queue, exposure, redirect, sqlite_sequence).
- A repeat rollback changes 0.
- Races (a duplicate touched by the seed, an unplanned ISIN reference, a recomputed survivor exposure row): that merge misses and the case is not re-keyed. Rollback of the partial apply is byte-identical.

**Effect on search** (the `handleSearch` SQL, one query per set or more):

| Query | Before | After |
|---|---|---|
| A "Taiwan Semiconductor Manufacturing" | #2191, #97144, #259478 | **#413** (the TSMC LEI holder) |
| A "TSMC" | #413 | #413 |
| B "Taiwan Semiconductor Co" | #95111, #114511 | #114511 (no TSMC row either side) |
| C "Toyota Motor" | #2848, #245531 (holder #25501 not found: native-script key) | **#25501** |
| C "OTP Bank" | #2019, #467290 | #467290 |
| D "Ferrovial" / "Taiwan Speciality" | #27067, #227046 / #92126, #107305 | #27067 / #92126 |

**Effect on exposure:** 24 `entity_exposure_monthly` rows move; the total weight is unchanged.

| From | To | Rows | Weight sum | Note |
|---|---|---|---|---|
| #2191 | #413 | 8 | 83.02 | |
| #2019 | #467290 | 7 | 1.364 | |
| #95111 | #114511 | 4 | 0.022 | |
| #2885 | #25556 | 1 | 0.1006 → 0.1230 | merge-sum into the survivor's existing row (2026-06, holder 143) |

`fund_exposure_coverage` is untouched; the totals per holder are the same.

## 6. Non-actions

- **D1 writes:** none (`rows_written` = 0 on all 17 data reads and 14 EXPLAINs).
- **Not done:** no deploys, crons, secrets, `.env*`, Worker or front-end source, or `13F Seed/gleif-seed.js`.
- **Packet records not edited:** no Status, board, Tower, LANE_OPENER or config was edited.
- **Commit:** one commit `100b6ea` on `b21aaa0`, by explicit paths only. It holds:
  - the deliverables;
  - Control/Task v1 and v2;
  - the v1 report;
  - the 7 pinned records, unedited.
- **Not committed:** `MA-DEC-EXP.DUP_Status.json` (not mine to commit).
- **Git:** no amend, reset, rebase, pull, force or delete. Pushed, and `ls-remote` = `100b6ea5cf32…`.
- **Outside the repo:** the read helper and raw outputs are in the session scratchpad.

## 7. For the reviewer and the Main Lane

1. **Seed condition** (§3.6): accept 6 weekly re-created rows plus a ticket, or apply A/B and the 3 C cases (OTP, Gladstone, Cheesecake) only after a seed alias fix. The other 52 cases are not affected.
2. **S1:** JDE Peet's and Ferrovial need a GLEIF legal-name/form check. Charter Hall Group is recommended **HOLD** (stapled group).
3. **Two survivor choices differ from the earlier lists:** Taiwan Semiconductor Co (#114511, no chain) and Taiwan Speciality Chemicals (#92126, the older row that holds the links).
4. **Apply packet:** re-run the pre-check and the scans in the window. If anything changed, re-render from a fresh pre-image. Not Sunday. 1,629 writes for the apply, and the same again for a full rollback.
