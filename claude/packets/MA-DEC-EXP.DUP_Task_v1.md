# MA-DEC-EXP.DUP — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-08
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-EXP.DUP_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `cd28ff0613a413bf03c3b715460af783bc7c36f8eba781e7e31f165575ef8404` |
| `claude/packets/MA-DEC-BND.SHOW.REVIEW_Control_v1.md` | `496754b6f8f6f2f2103e2fd2f48aa81f0918678495b4c6d18920264ccc907991` |
| `claude/packets/MA-DEC-BND.SHOW.REVIEW_Report.md` | `7c30feacc74a1883a1ed107fcb2ab44e9d24064fdacfc572c1bdc2bcf412af42` |
| `claude/packets/MA-DEC-BND.SHOW.REVIEW_Status.json` | `447acb6847e9ec00252ad98a9f838c12851ef1b4d13db0953a35e4f380df0d47` |
| `claude/packets/MA-DEC-BND.SHOW.REVIEW_Task_v1.md` | `a29b01d76c49d7b21789221978f6dfcc4a754eb63c118d07cbf7451d6255145d` |
| `claude/packets/MA-DEC-BND.SHOW_Report.md` | `e0139ef939e9014cd9101f1fe62661039e03895174917c6c35bbcf63d8254f0a` |
| `claude/packets/MA-DEC-BND.SHOW_Status.json` | `5955abdff56ba15ae38d6ff6f3fbf2817a1253b5368a7ad91c48e5a850a53000` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `b21aaa0` (full sha); pins match; inside the window; not Sunday. Ignore untracked `_to_delete/`.
2. Items 1–5; estimate before every D1 read.
3. Commit and push; `ls-remote`.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-EXP.DUP`. Reply ≤ 5 lines.
