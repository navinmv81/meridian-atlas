# MA-DEC-GOLIVE.PLAN — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-GOLIVE.PLAN_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `9dbd1a6eed9b698f27fc1ae876af000bf9535e57da1a338281c988968b31bf5f` |
| `claude/packets/MA-DEC-PREFLIGHT2.REVIEW_Control_v1.md` | `a353fa6d3af3320bae20e5e27a30afe813b26e6f4a3ad41e5c444cc3a1eaede1` |
| `claude/packets/MA-DEC-PREFLIGHT2.REVIEW_Report.md` | `9e342983e49b69ce4731444494a8e75e0836e92ec72882bf2bb5eb62dc96a0cb` |
| `claude/packets/MA-DEC-PREFLIGHT2.REVIEW_Status.json` | `9469af17088c484f4d0fa15f6043ca5a0c7d34e3aad7004675399aadd7c315c7` |
| `claude/packets/MA-DEC-PREFLIGHT2.REVIEW_Task_v1.md` | `f481272d9fd2bbc5f2230982b88eec970bc5231671c774498faaa3570c257809` |
| `claude/packets/MA-DEC-PREFLIGHT2_Report.md` | `b1c44dddf6decb301ba5ee8b2b303c576979d15b1eb2ad18ad576feb7ca45e37` |
| `claude/packets/MA-DEC-PREFLIGHT2_Status.json` | `910d90270a7cef109c6bcb3a7e7b8287ae26b7db9746175b18448698475b1706` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `9006cbe` (full sha); pins match. Ignore untracked `_to_delete/`. No D1.
2. Read every Source; build the condition list first.
3. Write `claude/packets/MA-DEC-GOLIVE_Runbook.md` (items 1–7).
4. Report with the condition → step coverage table.
5. Commit and push; `ls-remote`; then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE.PLAN`. Reply ≤ 5 lines.
