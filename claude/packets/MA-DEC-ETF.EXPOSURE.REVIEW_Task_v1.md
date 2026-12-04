# MA-DEC-ETF.EXPOSURE.REVIEW — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Architect (REVIEW-A) + ETF PL — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ETF.EXPOSURE.REVIEW_Control_v1.md
```

1. Confirm branch `December-2026`, HEAD = origin and contains `0d0ff32`, no lock; this session id ≠ `632f007a…`; UTC time outside freeze windows for EXPLAINs.
2. Read the EXPOSURE Control/Task/Report, COST.REVIEW §8 R1 / §10, `git diff daae367 0d0ff32`.
3. `git archive 0d0ff32 App` to a temp dir; run suites; golden re-check from `daae367` sources; mutation check; Q1–Q3 experiments.
4. EXPLAIN ledger; Q4 recommendation; Q5 Part B.
5. Write the report; `node tools/factory/dispatch.mjs end MA-DEC-ETF.EXPOSURE.REVIEW`; reply ≤ 5 lines.
