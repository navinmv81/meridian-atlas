# MA-DEC-DIFF.SWITCHON — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.SWITCHON_Control_v1.md (sha256 6d249897ecfe06981a10f397eb7e7334a66aaaa2c3926c915a7ed55ef002f6fe)
BASE:         13d8ff5 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-D1TOOL.DAY2C.REVIEW_Control_v1.md` | `4e130f9e386793dee99754672ad8b744761cd7465386c3e0c965e9f9c619fb4c` |
| `claude/packets/MA-DEC-D1TOOL.DAY2C.REVIEW_Report.md` | `bbb3d0c488097f458ae7a898fc4774f04af596608aa5cfeb2b747bf47c29feb0` |
| `claude/packets/MA-DEC-D1TOOL.DAY2C.REVIEW_Task_v1.md` | `d874f9ee82aa21001309949e8d86d1c937294adec2dff0da97a71f43ad1b16b5` |
| `claude/packets/MA-DEC-D1TOOL.DAY2C_Report.md` | `38ef26507e31d08ac45c34576102a7c2838e68e19fd28e57e703a4dd472723c0` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Control_v8.md` | `3e45be2f603dd08d9023bc2279bbddc1bc414e78a843a76ea9eaab3ee6d8755c` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Report.md` | `f5f824378ccc4e04d3c3a54ecf95ce27bbfbd6751f3ef4ccb890ec8c9dd91f35` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Task_v8.md` | `d340473079812a873714d67bbf2f96cf896e2d8feb4ed10fbe6f85356eeeca02` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `13d8ff5…`; pins match.
2. Control items 1–5; suites green; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.SWITCHON`. Reply ≤ 6 lines.
