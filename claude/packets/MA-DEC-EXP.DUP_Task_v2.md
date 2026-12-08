# MA-DEC-EXP.DUP — Task v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-08 (after v1 BLOCKED, DML-1208-5)
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-EXP.DUP_Control_v2.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `22cdfd51fe73b9f73560fba3371f3f93b6ec436c5dac4575834ff64987d39f54` |
| `claude/packets/MA-DEC-BND.SHOW.REVIEW_Control_v1.md` | `496754b6f8f6f2f2103e2fd2f48aa81f0918678495b4c6d18920264ccc907991` |
| `claude/packets/MA-DEC-BND.SHOW.REVIEW_Report.md` | `7c30feacc74a1883a1ed107fcb2ab44e9d24064fdacfc572c1bdc2bcf412af42` |
| `claude/packets/MA-DEC-BND.SHOW.REVIEW_Status.json` | `447acb6847e9ec00252ad98a9f838c12851ef1b4d13db0953a35e4f380df0d47` |
| `claude/packets/MA-DEC-BND.SHOW.REVIEW_Task_v1.md` | `a29b01d76c49d7b21789221978f6dfcc4a754eb63c118d07cbf7451d6255145d` |
| `claude/packets/MA-DEC-BND.SHOW_Report.md` | `e0139ef939e9014cd9101f1fe62661039e03895174917c6c35bbcf63d8254f0a` |
| `claude/packets/MA-DEC-BND.SHOW_Status.json` | `5955abdff56ba15ae38d6ff6f3fbf2817a1253b5368a7ad91c48e5a850a53000` |

The v1 Control/Task and the v1 report (`MA-DEC-EXP.DUP_Report_v1.md`, sha prefix `a9451072b20cabc1`) are committed with this run.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `b21aaa0` (full sha); pins match; inside the window; not Sunday. Ignore untracked `_to_delete/`.
2. EXPLAIN before every probe; redirect table by `duplicate_id` only. All D1 reads first (before 23:50Z if run tonight), then the offline SQL, rehearsal and sign-off sheet.
3. Items 1–5; commit and push; `ls-remote`.
4. Write the v2 report `claude/packets/MA-DEC-EXP.DUP_Report.md` (it cites v1's findings); then `node tools/factory/dispatch.mjs end MA-DEC-EXP.DUP`. Reply ≤ 5 lines.
