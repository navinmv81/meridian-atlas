# MA-DEC-RUNBOOK5.FIX — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21
EXECUTED BY:  Builder lane — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-RUNBOOK5.FIX_Control_v1.md (sha256 7710d63f8d94eb381b6bbe2863f518e0c5f0e57200964b772b4ad8592e6d414d)
BASE:         74b64eb (must equal ls-remote origin refs/heads/December-2026)
```

## Pinned records (commit them unchanged with your work; verify each sha first)
- `claude/packets/MA-DEC-RUNBOOK5.REVIEW_Control_v1.md` sha256 9baffce2e850bc3bf5eb08436542da9e76d9fcbd930c29f9d948946c023bedd8
- `claude/packets/MA-DEC-RUNBOOK5.REVIEW_Task_v1.md` sha256 7f0c8aa2140448b2d709efd5d248b7169e685b71b903f7e0dd70615cf3755888
- `claude/packets/MA-DEC-RUNBOOK5.REVIEW_Report.md` sha256 e26c482f1fdb975ebb92ce39eaeba653cf2cf7e2160bec7b6be4cd641d09188d

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `74b64eb…`; the pinned shas match. Uncommitted Main Lane records (CLAUDE.md, Decisions Log, board, Tower, transitions, Status) are expected: leave them, do not stage them.
2. Control items 1–9. No D1; no HTTP except git.
3. Report `claude/packets/MA-DEC-RUNBOOK5.FIX_Report.md`: item → runbook line table; every changed number with its command; new runbook sha.
4. `git add` the runbook, this Control, Task, report and the three pinned records by name; commit `MA-DEC-RUNBOOK5.FIX: runbook v5.1`; push `December-2026`; confirm HEAD = origin.
5. `node tools/factory/dispatch.mjs end MA-DEC-RUNBOOK5.FIX`. Reply ≤ 6 lines: commit, runbook sha, new R0 gate.
