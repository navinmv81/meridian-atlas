# MA-DEC-SEC.FIX0.REVIEW — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-28
EXECUTED BY:  Architect (REVIEW-A) + ETF PL sign-off — fresh session, fixed line LANE_OPENER_v3.md
CONTROL:      claude/packets/MA-DEC-SEC.FIX0.REVIEW_Control_v1.md
```

1. Confirm branch `December-2026`, HEAD `b3a9be8a0013272299eb9fd9c1423dc2b46d074d` = origin, no lock; this session's id differs from `6acfa650-f3b1-4925-a0f9-5c73aca6094e` and from the v2 build session in `MA-DEC-SEC.FIX0.BUILD_Status.json` `run.session_id`.
2. Read the Control v2, Task v2, build report, `git diff 833a188 b3a9be8`, and ASSESS.SEC §1–3, §6.
3. Copy `App/` (and anything the suites need) to a temp dir at `b3a9be8` (`git archive`); run the suites; run the Q2 negative experiment; search for callers (Q3).
4. Write the report (Control §Output); `node tools/factory/dispatch.mjs end MA-DEC-SEC.FIX0.REVIEW`; reply ≤ 5 lines.
