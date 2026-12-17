# MA-DEC-DIFF.MEASURE — Task v4

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17
EXECUTED BY:  Independent measurer — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.MEASURE_Control_v4.md (sha256 fb18c23554d460cbe2475e34e32eef2c2f86be5a62110f8c9e7a34e39ff73f53)
BASE:         1f5e518 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
WINDOW:       Thu 17 Dec 2026, 07:10–11:30Z, 12:10–17:30Z or 18:10–23:30Z
```

## Steps
1. Control "What" item 1 (preconditions, MV-1 export, `whoami`).
2. Control item 2 — the single tool run.
3. Control item 3 — the report; then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.MEASURE`. Reply ≤ 8 lines: rows spent, verdict per statement, day-2 inputs.
