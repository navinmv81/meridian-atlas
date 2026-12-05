# MA-DEC-ETF.EXPOSURE2.REVIEW — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Architect (REVIEW-A) + ETF PL — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ETF.EXPOSURE2.REVIEW_Control_v1.md
```

1. Confirm branch `December-2026`, HEAD = origin and contains `1e966fe`, no lock; this session id ≠ `88bc6aa3…`.
2. Read the EXPOSURE2 Control/Report, EXPOSURE.REVIEW §5 and §8, `git diff 0d0ff32 1e966fe`.
3. `git archive 1e966fe App` to a temp dir; suites; golden re-run; mutation check; Q1 fail-closed and concurrency experiments; Q2 bound experiments.
4. EXPLAIN only if needed (not Sunday, not in a freeze window).
5. Write the report; `node tools/factory/dispatch.mjs end MA-DEC-ETF.EXPOSURE2.REVIEW`; reply ≤ 5 lines.
