# MA-DEC-REHEARSAL2 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-11
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-REHEARSAL2_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `60658512f2ad01bb1ec08737d9fdc2b3de6da1ddfe3a10542cca37c468eda59b` |
| `claude/packets/MA-DEC-GOLIVE.PREP2.REVIEW_Control_v1.md` | `f91162ef989066eeed495edfd41377ca5ff913376db544b49d1cdc9645a503b1` |
| `claude/packets/MA-DEC-GOLIVE.PREP2.REVIEW_Control_v2.md` | `4b685123c4f27a4935764415c9b00d86f4e687019183520a71772598a3c292af` |
| `claude/packets/MA-DEC-GOLIVE.PREP2.REVIEW_Report.md` | `c3d95491df48265bd8c53eb510bad3f77cc263db7e4fda73ef07bdd4397e9b1a` |
| `claude/packets/MA-DEC-GOLIVE.PREP2.REVIEW_Status.json` | `3a50c8807c1543457fdaef67263665bc51d83895e80b14c3979075197b6af91f` |
| `claude/packets/MA-DEC-GOLIVE.PREP2.REVIEW_Task_v1.md` | `8680255591ea9cf0792a1c71305f721683d25df771ded429cf518e0c0474a711` |
| `claude/packets/MA-DEC-GOLIVE.PREP2.REVIEW_Task_v2.md` | `b5409f6ef170b409d393a8bc0cb3e872c9b6a31dbc04fbcef78a51cc5c47b03e` |
| `claude/packets/MA-DEC-GOLIVE.PREP2_Status.json` | `016e103558fae37a4cc46b201dc09ca580cab44ef55d595d50b1a5f6477a26c5` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `397ff07` (full sha); pins match. Ignore other untracked files.
2. Step A; commit and push; `ls-remote`.
3. Step B (D1 reads only after 18:10Z).
4. Report (first line GO-READY / NOT-READY); then `node tools/factory/dispatch.mjs end MA-DEC-REHEARSAL2`. Reply ≤ 5 lines.
