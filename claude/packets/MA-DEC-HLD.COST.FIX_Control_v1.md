# MA-DEC-HLD.COST.FIX — COST migration: the stranded-month count comes from the day's pre-check, not a fixed 6 — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-11
EXECUTED BY:  Engineering Lead under ETF PL domain rules — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-HLD.COST.FIX.REVIEW (independent, ETF PL + Ops view)
APPROVED BY:  Founder — Start Approval in MA-DEC-HLD.COST.FIX_Status.json
PACKET:       MA-DEC-HLD.COST.FIX · Control v1 · usage class medium · write owner Engineering Lead
```

## Sources
`claude/packets/MA-DEC-GOLIVE.PREP2_Report.md` (sha prefix `8fce8ccf46d16a18`) §2 (the gate and the builder inputs); DML-1211-1; `MA-DEC-HLD.COST.CR.REVIEW_Report.md` (M6, §1, §116–118 stranded-month analysis); `MA-DEC-HLD.COST.REVIEW_Report.md`; `MA-DEC-HLD.COST_Runbook.md`; `MA-DEC-REHEARSAL.ONLINE_Report.md` §4–5 (eight `offset_*` keys incl. SPAB/SPDW 2026-09); `claude/MA-DEC-Coverage_Freshness_Matrix.md` §2.1 (8 stranded months); `App/ETF Refresh/migrations/ma-dec-hld-cost-{1-precheck,2-delete,3-postcheck,rollback}.sql`; `App/ETF Refresh/tests/hld-cost-migration.test.mjs`. HEAD `b92fdce` = origin. **The working tree holds PREP2 v1's uncommitted stamp/docs changes (DML-1211-1): leave them untouched and do not commit them.**

## What
1. **Pre-check (`-1-precheck.sql`):** 1a/1c stay read-only; the stop rule changes from "exactly the six named months" to: **every** stranded header month in 1a has a matching `offset_<TICKER>_<YYYY-MM>` key in 1c and vice versa, every such month has NULL-status rows, and the set's size **N** is written down. Any month in one list but not the other → stop (it is a strand the CR did not analyse).
2. **Delete (`-2-delete.sql`):** replace the literal `= 6` with a reviewed template parameter `{N}` (from step 1) **and** a self-check that every header in the set has its matching `offset_*` key — so a change between step 1 and step 2, or a header without a key, makes the statement delete nothing. One statement, run with `--command`; expected `changes` = N; writes ≈ 3 × N.
3. **Post-check (`-3-postcheck.sql`) and rollback (`-rollback.sql`):** generalise the six-pair lists to the day's set (template or data-driven), keeping single statements for `--command` and an exact restore of the deleted headers (the rollback's pre-image comes from step 1's output).
4. **Tests (`hld-cost-migration.test.mjs`):** pass at N = 6 (the original set), N = 8 (+ SPAB, SPDW 2026-09), and N = 9 (one more from a Sun 13 run); **delete nothing** when a header lacks its key, when a key lacks its header, or when `{N}` differs from the actual count; rollback restores exactly in each case. Mutation check against `b92fdce`.
5. **CR addendum** in the report: why the new months (SPAB, SPDW 2026-09, and any from Sun 13) are the same strand class the CR analysed (header written first by the old writer, NULL rows, resume key), and the updated write/read figures (≈ 3 × N writes; reads as measured in the CR). Update `MA-DEC-HLD.COST_Runbook.md` only where it states 6.

## Rules
One commit on `b92fdce` with **only**: the four migration files, the test, `MA-DEC-HLD.COST_Runbook.md`, this Control and Task, the report, and the pinned Main Lane records; push. **Prohibited:** D1, deploys, Cloudflare calls, the holdings Worker source, the PREP2 working-tree files (stamp, `docs/`, `ops-secure`), secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `b92fdce` or ≠ origin; pins differ; the fix needs a holdings Worker change; any unexpected suite failure. Report `claude/packets/MA-DEC-HLD.COST.FIX_Report.md`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
