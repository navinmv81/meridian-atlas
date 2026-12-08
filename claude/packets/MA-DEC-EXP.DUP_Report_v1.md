STOPPED AT GATE: read over the stop rule — Q03 entity_merge_redirect probe read 1,862 rows vs estimate 400 (> 2x and > 1,000); survivor_id is unindexed, so the OR clause scanned the table

# MA-DEC-EXP.DUP — Report (stopped at gate)

```text
PACKET:   MA-DEC-EXP.DUP · Control v1 (423e6eb2…a17a0f) · Task v1 (47d16564…efee3a)
RUN:      r-20261208T203134Z-d516 · Engineering Lead (Entities / Data-Identity), interactive Claude Code via LANE_OPENER_v4
DATE:     Tue 2026-12-08, 20:31–20:40Z (inside the window; not Sunday; no freeze)
OUTCOME:  STOPPED at the read stop rule after 3 read-only D1 queries. 0 D1 writes. No SQL, rehearsal, sign-off sheet or commit produced.
```

## 1. Preconditions (all passed)

- No `.git/*.lock`. Branch `December-2026`. HEAD = `ls-remote origin refs/heads/December-2026` = `b21aaa014d9ff525cb7e0055caf6f5392fdf01ac`.
- All 7 pinned Main Lane records match the Task's sha256 values.
- `dispatch.mjs check`: eligible = [MA-DEC-EXP.DUP], running = []. `begin` printed `BEGIN MA-DEC-EXP.DUP run r-20261208T203134Z-d516`.

## 2. Query ledger (D1 reads only)

| # | Time (Z) | Est. | Query | rows_read | Running | rows_written |
|---|---|---|---|---|---|---|
| Q01 | 20:33:08 | 400 | `sqlite_master`: tables/indexes whose SQL names `entity_id` | 167 | 167 | 0 |
| Q02 | 20:33:24 | 400 | `entity_master` by PK, 168 ids | 336 | 503 | 0 |
| **Q03** | 20:33:24 | 400 | `entity_merge_redirect WHERE duplicate_id IN (168) OR survivor_id IN (168)` | **1,862** | **2,365** | 0 |

**Why Q03 tripped the rule.** `duplicate_id` is the rowid PK, but `survivor_id` has no index (013 §6.1: "rowid alias, no separate index"). The `OR survivor_id IN (…)` clause therefore scanned all 1,862 redirect rows. I estimated it as a PK probe and did not run `EXPLAIN QUERY PLAN` first. That was my error, not a data anomaly. The total read stayed far inside the packet's 30,000-row budget (2,365). The Control still lists this as a stop gate, so the run stopped and made no further D1 reads.

**Fix for the re-issue:** probe `entity_merge_redirect` by `duplicate_id` only (PK). If survivor-side links are needed, either budget a single full scan (≈ 1.9k rows) up front or answer them from the PK probe. Run `EXPLAIN QUERY PLAN` before every probe.

## 3. Findings from the reads already taken (useful for the re-issue)

**F1 — TSMC: the Control's survivor (#2191) conflicts with S2. This needs a Data-Identity / Founder decision before any SQL is written.**

The October 013 three-way list (`~/MeridianAtlas-work/ma-oct-013/spec1/core.json`, sha256 `c7ff6ac2…23f3`) already holds the TSMC twins **#97144 and #259478 as a three-way case, with holder #413** (LEI `549300KB6NK5SBD14S87`). So item 1 (→ #2191) and item 3 (S2, → LEI holder) would merge the same two duplicates into different survivors. Live state (Q02):

| Id | Name | Normalised key | LEI | CIK | Created |
|---|---|---|---|---|---|
| **#413** | TSMC | `TSMC` | **549300KB6NK5SBD14S87** | — | 2026-06-10 19:45:26 |
| **#2191** | Taiwan Semiconductor Manufacturing Co Ltd | `TAIWAN SEMICONDUCTOR MANUFACTURING CO` | — | **0001046179** | 2026-06-10 19:45:29 |
| #97144 | Taiwan Semiconductor Manufacturing Company Limited | `… COMPANY LIMITED` | — | — | 2026-07-29 |
| #259478 | Taiwan Semiconductor Manufacturing Company Limited | `… COMPANY` | — | — | 2026-08-30 |

All four are TW operating rows with no redirect. **TSMC has four records, not three.** The 013 method only deletes LEI-less duplicates (step 4 `lei IS NULL`), so #413 cannot be merged away under it.

The options for the re-issue are:
- (a) Use #413 as the survivor for all three (the 013 Q2 rule: the LEI holder survives), with #2191's CIK filled onto #413. R-EXP1/UAT would then follow #2191 → #413 through the redirect.
- (b) Keep the Control's #2191 as the survivor for #97144/#259478, and take the TSMC case out of S2. That leaves #413 and #2191 as two records for one company.

(a) is the one that actually ends the duplication. It needs an explicit Control change.

**F2 — Taiwan Semiconductor Co (the different company).** #244792 is absent from `entity_master`. Its only redirect row is #244792 → #114511, merged `2026-11-06T16:33:01.464Z` by MA-OCT-013 (as DATA2 §8.3 found). #95111 "Taiwan Semiconductor Co Ltd" and #114511 "Taiwan Semiconductor Company Limited" are both live, TW, no LEI, no CIK, created 2026-07-29. The remaining step is one merge between those two. If #95111 → #114511, no redirect chain is created. That survivor choice is still to be confirmed against the child-table probes, which were not run.

**F3 — S2 (50 three-way cases + OTP) are unchanged since 6 Nov.** All 150 three-way ids plus #2019 and #467290 are present. Every holder still carries the LEI recorded in `core.json`. None of these ids is a redirect duplicate.

**F4 — S1 (6 `i1_unsigned` pairs).** All 12 ids are present, and none is a redirect duplicate:
- 26150 REZOLVE AI LIMITED ← 230822 Rezolve AI plc
- 27008 JDE Peet's B.V. ← 226582 JDE Peet's NV
- 27067 Ferrovial N.V. ← 227046 Ferrovial SE
- 27580 CHARTER HALL LIMITED ← 223774 Charter Hall Group
- 29350 AXIA ENERGIA S.A. ← 229248 Axia Energia
- 107305 Taiwan Speciality Chemicals Corporation ← 92126 Taiwan Speciality Chemicals Co

**F5 — child tables that carry an entity id (Q01), for the merge SQL.** Two groups:

Indexed:
- `instrument_entity_map(entity_id)`
- `entity_exposure_monthly(entity_id, …)` and `(holder_entity_id, …)` — PK (report_month, entity_id, holder_entity_id), so a repoint can collide with the survivor's rows and needs a merge-sum, not a plain UPDATE
- `entity_isin_map(entity_id)`
- `entity_relationships` (child and parent)
- `bond_issuer_link(entity_id)`
- `managerissuerpositionquarterly`, `issuereventstream`, `issuerperiodsummary` (entity_id)
- `entity_enrichment_queue` (PK)

Not indexed on the entity column:
- `fund_entity_link.entity_id`
- `managermaster.entity_id`
- `financialfact_reported.entity_id` (013 used `cik`)
- `openfigicache.matched_entity_id`

**Not reached:** the per-id child counts (the repoint and exposure estimates), the merge/rollback SQL, the rehearsal, the search/exposure effect and the sign-off sheet.

## 4. Non-actions

- **D1 writes:** none (`rows_written` = 0 on all 3 queries).
- **Not done:** no deploys, crons, secrets, `.env*`, Worker or front-end source, or `13F Seed/gleif-seed.js`.
- **Packet records not edited:** no Status, board, Tower, LANE_OPENER or Main Lane record was edited.
- **No commit or push**, because the run stopped at the gate. The pinned records and this Control/Task stay uncommitted on `b21aaa0`.
- **Files written:** only this report in the repo. The helper `q.mjs`, its ledger and the raw outputs are in the session scratchpad, outside the repo.

## 5. For the Main Lane (re-issue inputs)

1. **TSMC survivor:** decide F1 (a) or (b), and align item 1 with S2 in the Control.
2. **Redirect probe:** add a "PK-only" rule (`duplicate_id IN (…)`), plus a mandatory `EXPLAIN QUERY PLAN` before each read.
3. **Read budget:** about 2.4k of today's reads are already spent. A re-issue still fits easily under the 30k packet cap.
