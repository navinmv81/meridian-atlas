# MA-DEC-GOLIVE.PREP.REVIEW — independent review of `8c363cd` (release prep + runbook v2) — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Independent reviewer with Ops/Tech-Ops and Entities PL view (did not build the packet) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-GOLIVE.PREP.REVIEW_Status.json
PACKET:       MA-DEC-GOLIVE.PREP.REVIEW · Control v1 · usage class medium · write owner reviewer (report only)
```

## Inputs
`claude/packets/MA-DEC-GOLIVE.PREP_Report.md` (sha prefix `4728ec460fd0e62d`); diff `bc4ab7b..8c363cd`; `MA-DEC-GOLIVE.PLAN.REVIEW_Report.md` §0, §3, §5, §6, §7; runbook v2; DML-1206-9.

## Questions (PASS / NOTE / FAIL with evidence)
1. **P1–P8.** Each item matches PLAN.REVIEW §6 exactly; stamp consistency across `App/index.html`, `docs/`, `CONSOLE_RELEASE_STAMP`, `patch-rel`; `docs/` = `App/` (11 files) + `.nojekyll`; holdings toml diff is only `[observability]`; pipeline sha unchanged.
2. **DAYS F2 SQL (P7).** Apply/post-check/rollback correct and guarded (the two P7c fixes); post-check is one statement for `--command`; rollback restores the exact pre-image; the node:sqlite test is real (mutate the apply guard and the rollback pre-image).
3. **Runbook v2.** M1 (every check and gated apply uses `--command`; `D1F` has `--yes`), M2 (S15-lite and Fri 11 checks), M3 (toml-text checks), N1–N7, all 31 date lines, Founder-first order. Sample ≥ 10 steps end to end. Fix the §1.4 Node 24 glob issue as a NOTE with the exact text for the rehearsal.
4. **`firds-ops-seed` "[writes unchanged]" — decide.** Reproduce (≥ 10 isolated runs on `8c363cd`). Find why the run-log differs (`firds_ref_refreshed:5` vs `:0`) at a ≈ 2 s boundary: is the FIRDS seed's refresh decision time-dependent (a real behaviour risk for the Sunday job), or is it a test defect? Give file:line evidence and either (a) the test fix, or (b) the code defect, its production impact, and whether it blocks the Thu 10 go-live.
5. **Readiness for the rehearsal.** List anything that would make the offline rehearsal (R1–R13) fail on `8c363cd`.

## Rules
Read only. No D1, no deploys, no Cloudflare calls, no edits except the report; scratch trees outside the repo. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
