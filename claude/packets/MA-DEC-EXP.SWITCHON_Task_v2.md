# MA-DEC-EXP.SWITCHON — Task v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-EXP.SWITCHON_Control_v2.md (sha256 a517cc96af8d1038d789550175b3a2bb7c2cfbdbc0abd853039a6dda27242001)
BASE:         2776da8 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-D1TOOL.CTRY_Report.md` | `6de62b498bad5e792824c484c406fa01093cacba674e58d692bf2540aafe0b25` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `2776da8…`; pins match.
2. Control items 1–3; suites green; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-EXP.SWITCHON`. Reply ≤ 6 lines.
