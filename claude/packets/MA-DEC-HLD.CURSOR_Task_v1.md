# MA-DEC-HLD.CURSOR — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-02
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-HLD.CURSOR_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `e78735ca08c1014a3199d73135d2d2dace12a69553c0d8598e85b422c9af85ae` |
| `claude/Release_Ledger_December_2026.md` | `76073a0fe5d453cc4819011f8088c0ade1d14aa8770278f88e83fbea94721b6b` |
| `claude/packets/MA-DEC-OPS.ALARM_Report.md` | `bc2128d0bb82c233b5d81d8f2cbf2aa96261cd2ff7ae108e80466a42865339a3` |
| `claude/packets/MA-DEC-OPS.ALARM_Status.json` | `e1704f3539cbed0894623951b1463776289154f7dc34f4d9d62201b6e7dfc139` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `git ls-remote origin refs/heads/December-2026` = `b3fb4ad093b57bf32b5644354c894092ab45758b`; pins match.
2. Baseline: run all suites listed in the Control; record counts.
3. Read `holdings-pipeline.js` in full (run loop ~:95–200, `processEtfHoldings` ~:205–300, state helpers) and the DATA2 §4 evidence before editing.
4. Items 1–5 (code), then tests, then the guard update and its negative experiment, then the dry run.
5. Commit and push (Control §Commit); `ls-remote`.
6. Report `claude/packets/MA-DEC-HLD.CURSOR_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-HLD.CURSOR`. Reply ≤ 5 lines.
