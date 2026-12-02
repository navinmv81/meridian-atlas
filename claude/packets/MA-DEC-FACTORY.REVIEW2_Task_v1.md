# MA-DEC-FACTORY.REVIEW2 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-29
EXECUTED BY:  Architect (REVIEW-A), fresh session, fixed line LANE_OPENER_v3.md
CONTROL:      claude/packets/MA-DEC-FACTORY.REVIEW2_Control_v1.md
```

1. Confirm branch `December-2026`, HEAD `0681d2fef2b2b42898b2b339e902bb0decba20a3` = origin, no lock; this session id ≠ `ae629d65…` (FIX1 `run.session_id`).
2. Read the FIX1 Control/Task/Report and `git diff b3a9be8 0681d2f -- tools/factory/`.
3. Copy `tools/factory`, `claude/packets`, `claude/factory/config.json` at `0681d2f` to a temp dir (`git archive`); run the suite; experiments for Q2–Q4 there.
4. Write the report; `node tools/factory/dispatch.mjs end MA-DEC-FACTORY.REVIEW2`; reply ≤ 5 lines.
