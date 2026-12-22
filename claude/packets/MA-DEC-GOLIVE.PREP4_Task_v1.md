# MA-DEC-GOLIVE.PREP4 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22
EXECUTED BY:  Builder lane — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-GOLIVE.PREP4_Control_v1.md (sha256 dc28ec773d86ac669435f6bda814ed8114c30e58a5f2ed1f55c6c8c5bffc8e3f)
BASE:         ec7996a (must equal ls-remote origin refs/heads/December-2026)
```

## Pinned records (commit them unchanged with your work; verify each sha first)
- `claude/packets/MA-DEC-GOLIVE.C11_Control_v1.md` sha256 c75896c6257ed45da5df104606ab056c4020e1d862760b98400a34d5255a8525
- `claude/packets/MA-DEC-GOLIVE.C11_Report.md` sha256 443f827b8015a6b13d39fb4a28bbafb9c7d1bc8a56bb259b881a2e160dc59ae4
- `claude/packets/MA-DEC-GOLIVE.C11_Task_v1.md` sha256 747a1da1c798b7c5aeed3151e90a48640793dc401b5b9587673fc0b04a7a36ec
- `claude/packets/MA-DEC-GOLIVE_Control_v2.md` sha256 53ebbf5cb75fe8699b9e7bdde4dc89d3012fd2f3256a224fe6b96b4836a8a0b3
- `claude/packets/MA-DEC-GOLIVE_Task_v3.md` sha256 9d10efb1b5a70b5e8919dccb3e55f448a8e9ea6c2eadbac337ebc1cf9b46f895

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `ec7996a…`; pinned shas match. Uncommitted Main Lane records (Decisions Log, board, Tower, transitions, Status) are expected: leave them, do not stage them.
2. Control "What" 1–4.
3. Report `claude/packets/MA-DEC-GOLIVE.PREP4_Report.md`: finding → line table; every changed number with its command; the v4 commands written out; runbook, change-request and CLAUDE.md sha256.
4. `git add` the named paths; commit `MA-DEC-GOLIVE.PREP4: runbook v5.4 (C-11 fixes), change request, CLAUDE.md`; push; HEAD = origin. Then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE.PREP4`. Reply ≤ 6 lines.
