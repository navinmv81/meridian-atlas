# MA-DEC-DIFF.MEASURE — Task v6

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17
EXECUTED BY:  Independent measurer — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.MEASURE_Control_v6.md (sha256 377931febdcac445677ea2a23d6457d40f9671d1f59889ce044ad6abd64e41d6)
BASE:         afa1cd1 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
WINDOW:       Thu 17 Dec 21:30–23:30Z, or Fri 18 Dec 2026 07:10–11:30Z, 12:10–17:30Z or 18:10–23:30Z
```

## Steps
1. Control "What" item 1 (preconditions, MV-1 export, `whoami`).
2. Control item 2 — the single tool run.
3. Control item 3 — the report; then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.MEASURE`. Reply ≤ 8 lines: rows spent, size distribution, ONEQ verdict, proposed limit.
