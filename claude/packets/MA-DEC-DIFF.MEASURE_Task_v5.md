# MA-DEC-DIFF.MEASURE — Task v5

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17
EXECUTED BY:  Independent measurer — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.MEASURE_Control_v5.md (sha256 61e3df132e53c12c6a1e671abe89965bea78c93ea03b7233854f9cc8c1418d92)
BASE:         afa1cd1 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
WINDOW:       Fri 18 Dec 2026, 07:10–11:30Z, 12:10–17:30Z or 18:10–23:30Z
```

## Steps
1. Control "What" item 1 (preconditions, MV-1 export, `whoami`).
2. Control item 2 — the single tool run.
3. Control item 3 — the report; then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.MEASURE`. Reply ≤ 8 lines: rows spent, size distribution, ONEQ verdict, proposed limit.
