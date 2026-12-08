# MA-DEC-BND.SHOW — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-08
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-BND.SHOW_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `c53c3ec3200ff3bf0534a1a76d4b9bc3e249147b7d31b0ebfb887b666d0d7065` |
| `claude/packets/MA-DEC-BND.BUILD.REVIEW_Control_v1.md` | `f41abd666313becd10091c6d4d029714001db58c0861a7d2335b8a8890260a82` |
| `claude/packets/MA-DEC-BND.BUILD.REVIEW_Report.md` | `3e98e39610190ab31f1dc1ba9a9e40ee75c308d1d427ea6380f4f619e9ea77c5` |
| `claude/packets/MA-DEC-BND.BUILD.REVIEW_Sheet.md` | `1e74f1cf3c0fcdd9b67b25bda0f9969f64872844a244068b3bc6196a7f616487` |
| `claude/packets/MA-DEC-BND.BUILD.REVIEW_Status.json` | `a76e196b806616b761543fb4c2aa0f6da589af9596378cdfa0a782a51b771bee` |
| `claude/packets/MA-DEC-BND.BUILD.REVIEW_Task_v1.md` | `012c3258bd74b689f021135114b884375ce447d86da24fd5dac5f635ce78e54d` |
| `claude/packets/MA-DEC-BND.BUILD_Report.md` | `b086e5d4cbc53d0ff43c373c5a05fe5e092b830e071d6146e5afb255300d73f1` |
| `claude/packets/MA-DEC-BND.BUILD_Status.json` | `b7257036780c0b8790db61ca0df505f49078526e46718031ef09f78aaab4b536` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `6d8cc54` (full sha); pins match. Ignore untracked `_to_delete/`. No D1.
2. Items 1–5; suites; mutation check; dry run.
3. Commit and push; `ls-remote`.
4. Report `claude/packets/MA-DEC-BND.SHOW_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-BND.SHOW`. Reply ≤ 5 lines.
