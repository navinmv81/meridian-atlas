# MA-DEC-D1TOOL.FIX — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-16
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL.FIX_Control_v1.md (sha256 7a4e749d50a5fb8fd7886ee468325f23d472d44e792af5833ebc66dfacaced47)
BASE:         69014a0 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-D1TOOL.REVIEW_Control_v1.md` | `b9f616d4b95f1ea965d2c8ee05a4dd0f26e6d554d86c02b70df7aef4b9663157` |
| `claude/packets/MA-DEC-D1TOOL.REVIEW_Report.md` | `2ea926bc699fd5b7ad520b4d5881fa3f10277febe6a63dbaadec5034276984b1` |
| `claude/packets/MA-DEC-D1TOOL.REVIEW_Task_v1.md` | `b9eb4e40a014e2249843c16b19e263c1bdddbd22c2fd940a141d65f9d5679908` |
| `claude/packets/MA-DEC-D1TOOL_Report.md` | `c801f626a3afe1d45657565fc3afe40009fcec524105630fead9cbb6f86dceb4` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `69014a0…`; pins match.
2. Control items 1–10; suites green; `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js` empty; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL.FIX`. Reply ≤ 6 lines.
