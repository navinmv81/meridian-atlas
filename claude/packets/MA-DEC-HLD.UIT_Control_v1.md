# MA-DEC-HLD.UIT — permanent N-PORT path for series-less trusts (SPY, DIA, MDY) + QQQ, and the 4 UITs' entity links (HLD-04, HLD-05, EXP-D3) — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Engineering Lead under ETF PL (holdings path) and Entities PL (fund_entity_link data) domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-HLD.UIT.REVIEW — independent Architect review with ETF PL and Entities PL sign-offs
APPROVED BY:  Founder — run spec HLD-04, HLD-05, EXP-D3; C1b D5 (DML-1202-1); Start Approval in MA-DEC-HLD.UIT_Status.json. Production data writes and deploys happen only in the go-live
PACKET:       MA-DEC-HLD.UIT · Control v1 · usage class heavy · write owner Engineering Lead
```

## Facts (evidence)
- 27 Nov one-off load (MA-NOV-UIT, `uit-nport-load.mjs`): SPY, DIA, MDY stored under **surrogate keys** `C<CIK>` (no series id in their NPORT-P header); QQQ under its real series id `S000101292`. DATA2 §11 item 9: QQQ resolves on EFTS; SPY, DIA, MDY do not. The cursor fix (`4ef2203`) marks them `no_filings` and moves on, so they never refresh.
- `fund_entity_link.series_id` is NULL for all four (MA-NOV-UIT.REVIEW note; DATA2 §8), so exposure back-fill (`exp-backfill.js` :69–93, `series_id IS NOT NULL`) never includes them.
- HEAD `e7a120e` = origin. Holdings writer is the header-gated writer (`daae367`), reviewed; the runbook order applies at go-live.

## What
1. **CIK path in the holdings pipeline (`App/ETF Refresh/src/holdings-pipeline.js`).** For an ETF whose stored key is a surrogate `C<CIK>` (or whose `etf_master` row marks it as a series-less trust — use whatever marker the 27 Nov load wrote; read it, do not invent one), find its NPORT-P filings through the CIK instead of EFTS: the EDGAR submissions feed for that CIK (`data.sec.gov/submissions/CIK##########.json`, same `SEC_UA`, the same rate limits), newest NPORT-P first; fetch `primary_doc.xml` as today. Store under the same surrogate key, through the **same** header-gated `storeHoldings` path (no new write statements). QQQ keeps the EFTS path (it resolves) — confirm by reading the code path, not by a live call. Latest-filing-only (D1a) and the cursor/hold/stall rules apply unchanged. Subrequests: state per-fund fetch count before/after (fetches are bound by the 50 limit).
2. **`no_filings` semantics:** a surrogate-key fund that resolves via the CIK path is no longer `no_filings`; one whose CIK feed has no NPORT-P is still `no_filings`. Heartbeat detail stays ≤ 2 KB.
3. **Entity links (HLD-05) — data migration files only**, under `App/Corporate Atlas/migrations/` (Entities domain): pre-check (the 4 `fund_entity_link` rows by fund/ticker with `series_id` NULL — exactly 4, else stop), update to the stored holdings key (`C<CIK>` for SPY/DIA/MDY, `S000101292` for QQQ) with `INSERT OR IGNORE`/guarded `UPDATE … WHERE series_id IS NULL`, post-check, rollback (back to NULL). Expected writes ≈ 4–8. Confirm the link's other columns are untouched and no unique constraint is violated. **Not run here.**
4. **Back-fill inclusion (EXP-D3):** no code change expected — once the links carry the key, `exp-backfill.js` picks them up. Prove with the existing exp-backfill fixture harness (a fixture with the 4 links set → candidates include them; header + EXISTS rule respected). If a code change is needed, stop and report.
5. **R-EXP1 / proxy:** confirm (tests) that surrogate-key funds are served by R-EXP1 and the proxy routes exactly as other funds once headers exist (they already are since 27 Nov — no change expected).
6. **UIT guard / pins:** `uit/tests/uit-build.test.mjs` accepted pipeline shas gain the new sha with a comment; provenance check unchanged; negative experiment. `uit-nport-load.mjs` untouched.

## Tests
New/extended under `App/ETF Refresh/tests/`: surrogate-key fund uses the CIK feed (stubbed fetch), stores via `storeHoldings`, header written last; CIK feed with no NPORT-P → `no_filings`; QQQ still EFTS; cursor/hold behaviour unchanged for a held surrogate fund; subrequest count. Migration test for item 3 (fake D1). exp-backfill fixture for item 4. Mutation check against `e7a120e`. All suites green (`ops-a` docs-mirror expected failure from EXPOSURE3 remains until go-live; nothing else may fail).

## Checks
EXPLAIN (0 rows) of the migration statements and any changed SQL; **no live SEC or Worker calls** (stub all fetches); dry run of meridian-holdings — bindings/vars/cron unchanged; the CIK-feed host must be reachable from Workers under the existing egress (note it for the go-live check, do not call it).

## Commit / prohibited / stop gates
One commit on `e7a120e`: changed source, migration files, tests, re-pins, this Control and Task, the pinned Main Lane records; push; no deploy, no D1 writes (EXPLAIN/system tables only, ≤ 500 rows, not Sunday, not freeze windows). Prohibited: running migrations, live HTTP, other Workers/routes, front end, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. Stop gates: lock; HEAD ≠ `e7a120e` or ≠ origin; pins differ; the surrogate marker cannot be read reliably; item 3 pre-check shape differs; a new write statement would be needed in `storeHoldings`; any unexpected suite failure. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
