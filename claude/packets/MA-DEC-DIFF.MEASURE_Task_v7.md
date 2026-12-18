# MA-DEC-DIFF.MEASURE — Task v7

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18
EXECUTED BY:  Independent measurer — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.MEASURE_Control_v7.md (sha256 9bf6a3cc106b0eca9a077101db21b0eb37f90e7ffa0f30b2596316b06b94df96)
BASE:         c5e2f62 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
WINDOW:       Fri 18 Dec 2026, 07:10–11:30Z, 12:10–17:30Z or 18:10–23:30Z
```

## Steps
1. Control "What" item 1 (preconditions, MV-1 ledger hashes and export, `whoami`).
2. Control item 2 — the single tool run.
3. Control item 3 — the report; then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.MEASURE`. Reply ≤ 8 lines: rows spent, ONEQ verdict, C3 ratios, proposed limit.
