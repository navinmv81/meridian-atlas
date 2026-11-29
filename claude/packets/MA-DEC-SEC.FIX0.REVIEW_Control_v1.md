# MA-DEC-SEC.FIX0.REVIEW — independent review of SEC.FIX0.BUILD, with ETF Product Lead sign-off — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-28
EXECUTED BY:  Architect (REVIEW-A), with an ETF Product Lead sign-off section — fresh interactive Claude Code session via LANE_OPENER_v3.md; must not be session 6acfa650… (v1) or the v2 build session
REVIEWED BY:  — (this is the review); Main Lane copies the verdict into FIX0.BUILD
APPROVED BY:  Founder — Start Approval in MA-DEC-SEC.FIX0.REVIEW_Status.json. A PASS is not deploy permission (MA-DEC-SEC.FIX0.GO needs its own release approval)
PACKET:       MA-DEC-SEC.FIX0.REVIEW · Control v1 · usage class light · write owner Architect (report only)
```

## Scope
Commit `b3a9be8` (`git diff 833a188 b3a9be8`) against `MA-DEC-SEC.FIX0.BUILD_Control_v2.md` and its report `MA-DEC-SEC.FIX0.BUILD_Report.md` (`45beb382…`), with evidence from `MA-DEC-ASSESS.SEC_Report.md` §1–3, §6 F2/F3.

## Questions
1. **Architect:** does the change do exactly what Control v2 §What A–C says and nothing more? Are `/api/ops/admin/*`, the legacy-POST 401 and the Access/JWT path byte-for-byte unchanged in behaviour? Is anything still reachable anonymously on meridian-control that returns D1 data?
2. **Architect:** do the tests prove the new behaviour (410, no ACAO, 0 D1 calls; `/status` no longer reaches D1)? Are any guards weakened — in particular, does the new `uit-build.test.mjs` still fail for **any** edit to `holdings-pipeline.js` other than the FIX0 one? Prove by experiment in a temp copy (e.g. a one-character change elsewhere in the file must fail).
3. **Architect:** are the recorded rollback targets (holdings `888af088…`, control `c442209c…`) the current live versions and sufficient to undo the deploy? Is there any caller of the removed routes the assessment missed (repo-wide search, incl. scripts, LaunchAgents, tests, tools, `docs/`)?
4. **ETF Product Lead sign-off:** is the `meridian-holdings` change safe for the ETF domain — no change to the Sunday cron path, `/run`, `checkHold`, write paths, `holdingsEvent`, budgets or the UIT load path; HLD-06 honoured? Is deploying it Mon 30 Nov after the Sunday cycle acceptable, and is there anything about the 29 Nov Sunday run that should be checked before the deploy? Verdict: SIGNED / SIGNED WITH CONDITIONS / NOT SIGNED.
5. Anything required before FIX0.GO (order of the two deploys, live checks to run after each, timing)?

## Allowed
Read-only git and file reads; run suites and experiments **in temp copies only**; write `claude/packets/MA-DEC-SEC.FIX0.REVIEW_Report.md`; `dispatch.mjs end`. If you stop early, keep the report in the repo with first line `STOPPED AT GATE: <reason>`.

## Prohibited
Any edit outside the report; commits; wrangler (any), D1, network/live requests, secrets, `.env*`, installs, subagents; running `project.mjs`, or `dispatch.mjs` other than `begin`/`end` per the opener.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings (must-fix / note, blocks?); ETF PL sign-off verdict; a short FIX0.GO checklist (order, live checks, rollback commands). Then `end`.
