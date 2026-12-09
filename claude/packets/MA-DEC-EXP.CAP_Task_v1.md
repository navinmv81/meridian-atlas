# MA-DEC-EXP.CAP — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-09
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-EXP.CAP_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `5483e966f3aed259b0de1485dd0acd04fa1a7b34c5b1f1a1a84a0ec8d164f3a4` |
| `claude/Release_Ledger_December_2026.md` | `f99baf78909387a464ac72557079e23c6bc842dac2a12618213ccd601347a65a` |
| `claude/packets/MA-DEC-EXP.DUP.APPLY_Status.json` | `b084af7b91b3a7a795f2efbf77b7cf02e277fdb38021b245c9efe0ac6829511b` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `db868c7` (full sha); pins match. Ignore untracked `_to_delete/`.
2. Items 1–3; suites; mutation check.
3. Commit and push; `ls-remote`.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-EXP.CAP`. Reply ≤ 5 lines.
