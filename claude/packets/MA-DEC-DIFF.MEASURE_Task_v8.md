# MA-DEC-DIFF.MEASURE — Task v8

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18
EXECUTED BY:  Independent measurer — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.MEASURE_Control_v8.md (sha256 3e45be2f603dd08d9023bc2279bbddc1bc414e78a843a76ea9eaab3ee6d8755c)
BASE:         13d8ff5 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
WINDOW:       Fri 18 Dec 2026, now until 11:30Z
```

## Steps
1. Control "What" item 1 (preconditions, MV-1 ledger hash and export, `whoami`).
2. Control item 2 — the single tool run.
3. Control item 3 — the report; then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.MEASURE`. Reply ≤ 8 lines: rows spent, IVV/VOO sizes, per-tab cost, proposed limit and coverage.
