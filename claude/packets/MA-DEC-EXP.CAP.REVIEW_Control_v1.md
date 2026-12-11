# MA-DEC-EXP.CAP.REVIEW — independent light review of `35bd82d` — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-09
EXECUTED BY:  Independent reviewer, ETF PL + Entities PL view (did not build EXP.CAP) — interactive Claude Code via LANE_OPENER_v4.md
APPROVED BY:  Founder — Start Approval in MA-DEC-EXP.CAP.REVIEW_Status.json
PACKET:       MA-DEC-EXP.CAP.REVIEW · Control v1 · usage class light · write owner reviewer (report only)
```

## Inputs
`claude/packets/MA-DEC-EXP.CAP_Report.md` (sha prefix `91ae439d2140720d`); diff `db868c7..35bd82d`; `MA-DEC-EXP.CAP_Control_v1.md`; DML-1209-4, DML-1209-5.

## Questions (PASS / NOTE / FAIL with evidence)
1. Every place that showed a `too_large` reason now uses the helper (search the file for any other wording left); sentences are plain, correct for each cap, no date promised; `_esc` on the ticker.
2. `_expOutcome`, the `unsupported` state, fields, Worker, route and requests unchanged.
3. The `exp-ui.test.mjs` edits only replace old-wording assertions — no other assertion weakened or removed.
4. Tests real (mutation); suites green except the known `ops-a` docs-mirror item.
5. VXUS: should the route's size-cap body carry the numbers too? (NOTE only; a Worker change is out of scope for December.)

## Rules
Read only. No D1, no deploys, no Cloudflare calls, no edits except the report. No subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
