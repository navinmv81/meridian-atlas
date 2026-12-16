# MA-DEC-D1TOOL — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-16
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL_Control_v1.md (sha256 1da8dc31c3273655a06df6054ba542b6e640340ef21e15b469596a17ff9d5ffc)
BASE:         d7cf151 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-DIFF.HARDEN.REVIEW_Control_v1.md` | `f8ca4dafcff4eacf37e06d13afa54d94ed173561efffc6987244c3228ff05744` |
| `claude/packets/MA-DEC-DIFF.HARDEN.REVIEW_Report.md` | `594b4eeb9f4ed6ffc77e31ef8c42fdc2afd09956fbce0caabefdb6d57c2ab25a` |
| `claude/packets/MA-DEC-DIFF.HARDEN.REVIEW_Task_v1.md` | `513a46959622aa3ce7f35522e49ae028ac96fd9cebb46b34f1baacd9c5f7fb22` |
| `claude/packets/MA-DEC-DIFF.HARDEN_Report.md` | `dd680c455c641df1fd679082b400a8d7ad103e0e73f31b3699d88f6a550b2fdb` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Control_v1.md` | `35689e0fd6568f721a0c6f5aaebc84d9bcb5bafbdf8900fd0a7f38cbc23bc8bf` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Control_v2.md` | `897610f35af723a9523c0fb0175b4f9e0322d2b09048f0cba43dda085cf8296c` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Control_v3.md` | `da2325a2e1a653af644038bde8db5f54f85c4b16b24f7ec1dba1beae842d3eb2` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Report.md` | `64eb167fd0008d1617d552f8d5a189925a19c35cb9f7fd03cfc5051b7a66c403` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Report_v2stop.md` | `0b7fc8b2c163ea8310ca54b8d59072672efbfee75e772b6d99a5b0105df754a1` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Task_v1.md` | `3eca3b98b7a1d50ad821ccd5cf03061ed65dc6f6d8d32c38e39a60037c283e63` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Task_v2.md` | `c050e74802d8074766745c9a6a235c96786a59a812a635537432aa222f40e185` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Task_v3.md` | `ad844a75d8f10c417c0d569a9ebf117e7ba78468e9473ad07a7001a3e13c396f` |
| `claude/packets/MA-DEC-RUNBOOK5_Control_v1.md` | `c38e76f57169b846aea64b1641fe0d12a316b4eb8e1444f4f724d955006a5101` |
| `claude/packets/MA-DEC-RUNBOOK5_Task_v1.md` | `99685a127bd5529f176935615a8814301d9d781a5ca4d6e82c41134d9abdef41` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `d7cf151…`; pins match.
2. Control items 1–4; full suites green; `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js` empty; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL`. Reply ≤ 6 lines.
