# MA-DEC-HLD.UIT.REVIEW — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Architect (REVIEW-A) + ETF PL + Entities PL — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-HLD.UIT.REVIEW_Control_v1.md
```

1. Confirm branch `December-2026`, HEAD = origin and contains `e719501`, no lock; this session id ≠ `587468f3…`. Ignore the untracked `_to_delete/` folder.
2. Read the UIT Control/Report, `git diff e7a120e e719501`, `uit/uit-nport-load.mjs`, the `fund_entity_link` readers.
3. `git archive e719501 App` to a temp dir; suites; mutation check; guard negative experiment; Q1 adversarial fixtures (multi-series CIK, NPORT-P/A, wrong regCik).
4. EXPLAINs only if needed and only outside freeze windows.
5. Write the report; `node tools/factory/dispatch.mjs end MA-DEC-HLD.UIT.REVIEW`; reply ≤ 5 lines.
