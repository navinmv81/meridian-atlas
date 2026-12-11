# MA-DEC-REHEARSAL2 — runbook v4 (Saturday 12, text only) and the final rehearsal on the release commit — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-11
EXECUTED BY:  Engineering Lead with Ops/Tech-Ops view — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Main Lane verification; feeds tonight's go/no-go (DML-1211-6) and the go-live packet
APPROVED BY:  Founder — Start Approval in MA-DEC-REHEARSAL2_Status.json
PACKET:       MA-DEC-REHEARSAL2 · Control v1 · usage class medium · write owner Engineering Lead
```

## Sources
`claude/packets/MA-DEC-GOLIVE.PREP2.REVIEW_Report.md` (sha prefix `c3d95491df48265b`) §4.1 (single-sitting order), §4.2–4.3 (S14 keep, S12 → Mon 14), §4.5 (Sat 12 date lines), §9 (MF-1, MF-2, MF-3), §1 (two lost citations); runbook v3 at `397ff07`; `MA-DEC-REHEARSAL_Report.md` (R-items); DML-1211-6, DML-1211-7, DML-1211-8. HEAD `397ff07` = origin.

## Window
Now Friday: **D1 reads only after 18:10Z** and before 23:50Z. Text work may start at once.

## Step A — runbook v4 (text only; one commit, pushed, before Step B)
Apply MF-1, MF-2 and MF-3 as the review states, **with MF-3's order laid on the Founder's Saturday schedule in DML-1211-8** (Block 1 ≈ 08:45–09:40 = S0 only, no production change; Block 2 from ≈ 11:00 = S0 refresh → S1 → 11:40–12:10 break → the rest in the review's order, the 17:40–18:10 freeze as a second pause; clock times written as indicative, the order and the hard limits as fixed), S14 kept on Saturday (gated, after S15-lite), S12 moved to Mon 14 after the Sun 13 case read; re-add the two lost citations; header "v4 — Saturday 12 Dec, one sitting (DML-1211-6/-7)". No other edits.

## Step B — final rehearsal on the Step A commit
1. Offline: all suites (§1.4 globs), `generate-docs --dry-run` = `docs/` (stamp `rel-20261217` ×9), five Worker `deploy --dry-run` (no metrics), toml-text checks (holdings `sun,wed,fri` + observability; enrich crons unchanged + `OPS` binding), LaunchAgent installers `bash -n`, every rollback target named in v4 exists in the repo or is a recorded version id.
2. **Read-only D1 (after 18:10Z; EXPLAIN first; estimate first; ≤ 15,000 rows):** `deployments list` for the six Workers vs S0.4 (drift → record); EXPLAIN of the COST delete rendered at N = 8 and of rendered 3b; COST pre-check 1d (N and ok); EXPLAIN of the BND-02 F3 statement and of one `ptotal-apply.sql` statement; `d1-today` once. If the classifier blocks, the Founder may run these read-only statements in his Terminal and paste the output.
3. **Timed table** of the Saturday sequence from v4 §0 on the DML-1211-8 schedule, step by step, with the Founder's steps and the two pauses marked — expected clock times (indicative) and which steps must not straddle 17:40.

## Rules
Step A commit: the runbook, this Control and Task, the pinned Main Lane records; push. Step B writes only the report. **Prohibited:** D1 writes, deploys (dry runs only), Cloudflare writes, secrets, `.env*`, code edits, Pages settings, LaunchAgent install/uninstall, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `397ff07` or ≠ origin; pins differ; any MF needs code; any suite failure; any read over the stop rule (> 2× estimate and > 1,000); a deployment drift that changes a rollback target; 1d `ok` ≠ 1. Report `claude/packets/MA-DEC-REHEARSAL2_Report.md` — **first line states GO-READY or NOT-READY**. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
