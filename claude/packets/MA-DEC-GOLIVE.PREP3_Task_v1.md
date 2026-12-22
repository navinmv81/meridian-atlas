# MA-DEC-GOLIVE.PREP3 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22
EXECUTED BY:  Builder lane — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-GOLIVE.PREP3_Control_v1.md (sha256 c251dbb6a59e58e3a3231fb47652566eb8e4099d62741c8fae6ade60b5a169d2)
BASE:         f6b4ff7 (must equal ls-remote origin refs/heads/December-2026)
```

## Pinned records (commit them unchanged with your work; verify each sha first)
- `claude/packets/MA-DEC-D1TOOL.REH.REVIEW_Control_v1.md` sha256 14cdf5df59509b63bc2003920d30a59ca42e32beb86729f19547a6a2a52f049c
- `claude/packets/MA-DEC-D1TOOL.REH.REVIEW_Task_v1.md` sha256 dbfad4215025b32d49eea44ef9fcef74ae67cb18b954bf505dea1ab263091509
- `claude/packets/MA-DEC-D1TOOL.REH.REVIEW_Report.md` sha256 9654b0b7543e39354c195c29193270bdb7963e2748311ebcbdf20842a7d7ba56
- `claude/packets/MA-DEC-DIFF.MEASURE.REH_Control_v1.md` sha256 7b5880c0b24c5db131b98868c4a6b9c7282233e59bca4260ac69603ba955f80d
- `claude/packets/MA-DEC-DIFF.MEASURE.REH_Task_v1.md` sha256 cd4e7bde542240b3d6eb076769c2ca057c37350776ef3dac5280754786963d98
- `claude/packets/MA-DEC-DIFF.MEASURE.REH_Report.md` sha256 1a452b0c0e0c7a3788ea8d5f001b81630f601dc966e04b7aebe4fbe6e5226412

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `f6b4ff7…`; pinned shas match. `CLAUDE.md` carries an uncommitted Main Lane edit (the go-live date line): keep it and commit it with yours. Other uncommitted Main Lane records (Decisions Log, board, Tower, transitions, Status) are expected: leave them, do not stage them.
2. Control items 1–12.
3. Report `claude/packets/MA-DEC-GOLIVE.PREP3_Report.md`: item → line table; every changed number with its command; the C-A table; the Fri 25 act-line formula; runbook, change-request and CLAUDE.md sha256.
4. `git add` the named paths; commit `MA-DEC-GOLIVE.PREP3: runbook v5.3, change request, CLAUDE.md`; push; HEAD = origin. Then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE.PREP3`. Reply ≤ 6 lines.
