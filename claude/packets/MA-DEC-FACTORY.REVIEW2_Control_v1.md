# MA-DEC-FACTORY.REVIEW2 — independent delta review of MA-DEC-FACTORY.FIX1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-29
EXECUTED BY:  Architect (REVIEW-A) — fresh interactive Claude Code session via LANE_OPENER_v3.md; not session ae629d65… (FIX1)
REVIEWED BY:  — (this is the review)
APPROVED BY:  Founder — Start Approval in MA-DEC-FACTORY.REVIEW2_Status.json
PACKET:       MA-DEC-FACTORY.REVIEW2 · Control v1 · usage class light · write owner Architect (report only)
```

## Scope
`git diff b3a9be8 0681d2f -- tools/factory/` against `MA-DEC-FACTORY.FIX1_Control_v1.md` items 1–6 and its report (`f502c171…`). The Main Lane records in the same commit are out of scope.

## Questions
1. Does each item do what the Control says and nothing more? Is the transition table, lease, global lock, scope check or ownership guard changed beyond item 4?
2. Item 4: can any id form (path, `..`, lowercase, empty, unicode look-alikes) still reach a file outside `claude/packets/` or skip the ownership guard? Is the effect on the six legacy lowercase `MA-OCT-002*` ids acceptable (report §Observations)?
3. Item 5: can a normal report be misread as `STOPPED AT GATE` (leading whitespace, BOM, a later line) or a stop report be recorded as REVIEW_NEEDED? Is `report_sha256` still recorded? Headless path consistent?
4. Item 1: does the "Other months" row ever hide or misstate a live, stale or eligible packet? Item 2: is "fail closed" really closed (no partial board/Tower written)?
5. Tests: do the new tests prove the items; is any existing assertion weakened (fixture `FAKE_REPORT_TEXT`; `month-label.test.mjs` "Other months" changes)?
6. Is the proposed LANE_OPENER step 7/8 wording (report §Suggested) correct against the new `end` behaviour?

## Allowed / prohibited
Read-only git and file reads; suite and experiments in temp copies only; write `claude/packets/MA-DEC-FACTORY.REVIEW2_Report.md`; `dispatch.mjs end`. If you stop early, keep the report in the repo with first line `STOPPED AT GATE: <reason>`. Nothing else: no commits, wrangler, D1, network, secrets, installs, subagents, `project.mjs`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings with severity and whether each blocks; test counts; answer to Q6. Then `end`.
