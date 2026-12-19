# MA-DEC-D1TOOL.CTRY — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL.CTRY_Control_v1.md (sha256 3545f793718de89f19331174fac582723643773666aca0c17776b153e7ab3af9)
BASE:         9bc023d (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-D1TOOL.E1D.REVIEW_Control_v1.md` | `da3a56e415f2ba0f7b66b65226d97cf70436e16646de0aeb68b2825590fc9811` |
| `claude/packets/MA-DEC-D1TOOL.E1D.REVIEW_Report.md` | `d1f49e0b95677b0cffb335747a5c2a47eb2d9277a56c84e06c7de0ecc4878fe7` |
| `claude/packets/MA-DEC-D1TOOL.E1D.REVIEW_Task_v1.md` | `548a7663b39f5ac159e86a49f393bd60372f839d1babd3ce1b43b0a657d546f4` |
| `claude/packets/MA-DEC-D1TOOL.E1D_Report.md` | `527e29b08d589748acc59536b19ae835fadcf8e67697860458d66cc91501d1ea` |
| `claude/packets/MA-DEC-DIFF.MEASURE.E1D_Control_v1.md` | `1fe19acdfe0a1963d4a0b6aadf849ca321dde6c0cf43a81804fb3e630a6029ea` |
| `claude/packets/MA-DEC-DIFF.MEASURE.E1D_Report.md` | `69ede8a4d87e90e80e74c5e008c488184bd497b249c4a2ea0c4eba5612940406` |
| `claude/packets/MA-DEC-DIFF.MEASURE.E1D_Task_v1.md` | `fa699fa53c7f1153ffa4639fd2af441f557d5f681e6c3b97bf23e8ec3e84024d` |
| `claude/packets/MA-DEC-EXP.SWITCHON_Control_v1.md` | `0556422f98e42dc7cdc39a9d4870dbdf3209d4c5bfeb79ce9d89946cc13d8a02` |
| `claude/packets/MA-DEC-EXP.SWITCHON_Task_v1.md` | `2db38191f5fe0682c85da08c3b092b01fdaf15e36bb8c54ba35733cc8dbc9fa8` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `9bc023d…`; pins match.
2. Control items 1–2; suites green; `git diff 9bc023d -- "App/ETF Refresh/src" App/ma-etf.js tools/d1-measure/*.mjs` empty; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL.CTRY`. Reply ≤ 6 lines.
