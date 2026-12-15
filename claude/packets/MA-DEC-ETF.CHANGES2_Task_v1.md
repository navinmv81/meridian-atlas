# MA-DEC-ETF.CHANGES2 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-14
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ETF.CHANGES2_Control_v1.md
BASE:         a4a9087 (ROUTE.COST, which runs first, commits nothing)
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `846091d0686883ac62175019f406979b630117eb9098f089a73e00b4e76a3e10` |
| `claude/packets/MA-DEC-ETF.CHANGES.REVIEW_Control_v1.md` | `68435290f94f6be683ab48e966bc520c33dff4f9284e57dce7ef09da5ed14ebd` |
| `claude/packets/MA-DEC-ETF.CHANGES.REVIEW_Report.md` | `2275fd2a01cfa20e8f01d7f2351ba41302ab711b0670bac100db94639adaa1a1` |
| `claude/packets/MA-DEC-ETF.CHANGES.REVIEW_Status.json` | `ab64b897fc5f58eb1a46c2836a94e740dd7dacd7bba1beb4dbd237c98a02f5f8` |
| `claude/packets/MA-DEC-ETF.CHANGES.REVIEW_Task_v1.md` | `108aaeaf56045959c0205d529ce27ab6781b001464d41ba796b5889c1900ea8a` |
| `claude/packets/MA-DEC-ETF.CHANGES_Status.json` | `964437c942c7c4b610b9aa17499885a36e3d32368ba3fde19601e697467fd582` |
| `claude/packets/MA-DEC-WATCH.MON14_Control_v1.md` | `64abbf4c83c6c7f8fc961099a5724943b654c4acee845e0713d979c5c1b898ee` |
| `claude/packets/MA-DEC-WATCH.MON14_Report.md` | `cd00ea24a81018031f0f6c8e4bdad2270d3ba9ebe63103d4d951cd22db00f7b5` |
| `claude/packets/MA-DEC-WATCH.MON14_Status.json` | `f95d872420ed89b51dbf84a2a9127e92f50bc75deeb404cd148ea28509f73372` |
| `claude/packets/MA-DEC-WATCH.MON14_Task_v1.md` | `7cbcfac9e38add4da9d3b913f3137d98e03f4baaae9afdc36e9d6b4e1644948e` |

ROUTE.COST's own files (its Control/Task/Status and any report or inventory it writes) are **not** pinned here; commit them unedited if present, without editing.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `a4a9087` (full sha); pins match. Ignore untracked files outside the pins and ROUTE.COST's files.
2. Item 1 (harness) first, then 2–7.
3. Commit and push; `ls-remote`.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-ETF.CHANGES2`. Reply ≤ 6 lines.
