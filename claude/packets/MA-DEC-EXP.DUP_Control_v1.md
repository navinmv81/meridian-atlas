# MA-DEC-EXP.DUP — near-duplicate entities: first set, live probes, merge SQL + rollback, rehearsal — no production writes — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-08
EXECUTED BY:  Engineering Lead under Entities PL / Data-Identity rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-EXP.DUP.REVIEW (independent, incl. ETF PL view of exposure effects); then a Founder-approved apply packet (not Sunday)
APPROVED BY:  Founder — Start Approval in MA-DEC-EXP.DUP_Status.json
PACKET:       MA-DEC-EXP.DUP · Control v1 · usage class heavy · write owner Engineering Lead
```

## Sources
Run spec §5 C (EXP-D5, EXP-D6); `claude/packets/MA-DEC-ASSESS.DATA_Report.md` §EXP-D5 (held sets S1–S5, TSMC, "do not merge" note, proposed first set ≈ 1,500 writes); `MA-DEC-ASSESS.DATA2_Report.md` §8.3 (live B5a/B5b: #244792 already merged into #114511 by 013); October 013 records (`claude/MA-OCT-013_Spec.md`, Architect/ETF/Operations reviews, Delta Check, Ops R4 sign-off) and the 013 tooling and artifacts (`~/MeridianAtlas-work/merge-013/`); `claude/MA-OCT-002b_Data-Identity_Signoff.md` (sign-off format). HEAD `b21aaa0` = origin.

## Window
Mon–Thu or Sat; not 04:00–05:00Z; not freeze windows (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z). Not Sunday.

## What
1. **First set, re-derived live.** (1) TSMC: #97144, #259478 → #2191. (2) Taiwan Semiconductor Co (a different company): its live duplicates → one survivor (DATA2 §8.3: #244792 is already redirected to #114511; decide the survivor from live data, e.g. #95111 ↔ #114511). (3) S2: the 101 three-way/OTP rows. (4) S1: the 6 `i1_unsigned` pairs. Re-probe every id live (PK on `entity_master`, `entity_merge_redirect(duplicate_id)`, `instrument_entity_map(entity_id)`, `fund_entity_link`, `entity_exposure_monthly`, and any other child table 013 repointed), estimate first. Drop any pair whose state changed since 6 Nov and say why. **Never merge across the TSMC / Taiwan Semiconductor Co boundary.**
2. **Evidence per pair** for Data-Identity sign-off: names, LEI/CIK/FIGI/ISIN where present, country, creation source, why they are the same legal entity. S1 needs explicit evidence (it was unsigned in October).
3. **Merge SQL + rollback** using the 013 method (redirect row + child repoints; `INSERT OR IGNORE`/guarded; batched; per-statement expected `changes` vectors; pre/post-checks as single statements for `--command` — runbook M1 lesson). Exact write estimate per set; total must stay ≤ 2,000 writes and well under the day's budget.
4. **Rehearsal** on a local copy (node:sqlite or `wrangler d1 execute --local --persist-to` in scratch) of the affected rows: apply → post-checks → rollback → byte-identical restore. Show the effect on search (one live-equivalent search per set) and on exposure (`entity_exposure_monthly` rows that move).
5. **Sign-off sheet** `claude/packets/MA-DEC-EXP.DUP_Signoff.md` in the 002b format: one row per pair, recommended action, for the Data-Identity reviewer and the Founder.

## Budget
D1 **reads only**: estimate before each; ≤ 30,000 rows total; stop at > 2× estimate **and** > 1,000 rows. **No D1 writes.**

## Commit / prohibited / stop gates
One commit on `b21aaa0`: the SQL files (under `App/Corporate Atlas/migrations/`), any rehearsal script/test (under `App/Corporate Atlas/tests/`), the sign-off sheet, this Control and Task, pinned Main Lane records; push. **Prohibited:** D1 writes, deploys, crons, secrets, `.env*`, source code of Workers or front end, `13F Seed/gleif-seed.js`, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `b21aaa0` or ≠ origin; pins differ; outside the window; a read over the stop rule; a pair crosses the TSMC boundary; the write total would exceed 2,000; a rehearsal rollback is not byte-identical. Report `claude/packets/MA-DEC-EXP.DUP_Report.md`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
