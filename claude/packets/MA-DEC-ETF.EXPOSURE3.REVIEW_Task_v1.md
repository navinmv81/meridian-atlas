# MA-DEC-ETF.EXPOSURE3.REVIEW — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Architect (REVIEW-A) + ETF PL — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ETF.EXPOSURE3.REVIEW_Control_v1.md
```

1. Confirm branch `December-2026`, HEAD = origin and contains `e7a120e`, no lock; this session id ≠ `68598bd5…` and ≠ `fbcaa2bf…`.
2. Read the EXPOSURE3 Control/Report, EXPOSURE2.REVIEW R1, DML-1204-8, `git diff 1e966fe e7a120e`.
3. `git archive e7a120e App` to a temp dir; suites; golden; mutation check; Q1–Q3 concurrency and expiry experiments; Q5 front-end checks.
4. Write the report; `node tools/factory/dispatch.mjs end MA-DEC-ETF.EXPOSURE3.REVIEW`; reply ≤ 5 lines.
