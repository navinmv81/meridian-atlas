# MA-DEC-D1TOOL.DAY2B — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-17
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL.DAY2B_Control_v1.md (sha256 d259f402b7b96cd94c3bf7715dcbdb515a2f5fe6198c56e76e86254938f5e284)
BASE:         afa1cd1 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-D1TOOL.DAY2.REVIEW_Control_v1.md` | `011a14e545b0ffd2916dbfc6c3192ffe4aca56b1baeac3716f51c561c2fece3b` |
| `claude/packets/MA-DEC-D1TOOL.DAY2.REVIEW_Report.md` | `bb2b46d0f2c5976d09cb9ece4981534bbbc890c333a2b0a792d959835410cd4e` |
| `claude/packets/MA-DEC-D1TOOL.DAY2.REVIEW_Task_v1.md` | `b16b897de5a4e003ffdb40e74e13355afdd6dd3e4a588359793bc1dbeedf6cfa` |
| `claude/packets/MA-DEC-D1TOOL.DAY2_Report.md` | `9ecf53150b60efe9db6a34c9498f18820b65f4a5a7e2822fb936231e761642b6` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Control_v5.md` | `61e3df132e53c12c6a1e671abe89965bea78c93ea03b7233854f9cc8c1418d92` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Control_v6.md` | `377931febdcac445677ea2a23d6457d40f9671d1f59889ce044ad6abd64e41d6` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Report_v4stop.md` | `edc35bd5a720a6073dd501ea34dca9b5cb082d35abe3ff3fd37e7a51f131f708` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Report_v6stop.md` | `a768cea900d83a67f2dd41d2a9363799c3549e208001cbe86b677f1731392c02` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Task_v5.md` | `a261ad4c7d8cbe66c3f6505e65e9ac51ab272f1e7d803008963ec3d6b6440170` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Task_v6.md` | `8d78cee8315b29f57211987de4c8aef632df37fabd3f2dbf39a49bb6c31188b7` |

Tracked paths removed by the Main Lane's renames, which you must also stage by name so the removal is recorded: `claude/packets/MA-DEC-DIFF.MEASURE_Report.md`

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `afa1cd1…`; pins match.
2. Control items 1–3; suites green; `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js` empty; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL.DAY2B`. Reply ≤ 6 lines.
