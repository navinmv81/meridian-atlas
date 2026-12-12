# MA-DEC-ETF.CHANGES — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-12
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ETF.CHANGES_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `CLAUDE.md` | `36f83006f89c6cf1b344910bf35598c6954e6c0926585c19484f1c601bba0db9` |
| `claude/December_Decisions_Log.md` | `a9307f5d3a02d680ad48bafd58a91cd397a1cdf3248ed424908371a6510397ea` |
| `claude/packets/MA-DEC-AUDIT.ML_Control_v1.md` | `d1f6749399d82fb2973e36305a385d4d2c7d75fa12fd4917a0e1841c4daa4840` |
| `claude/packets/MA-DEC-AUDIT.ML_Report.md` | `2f2965cf58afbe83714025e1c7d3672542f279a063486b5181bd935e86b63f86` |
| `claude/packets/MA-DEC-AUDIT.ML_Status.json` | `b30f87b615ac30fe40d9561f38465ca57f7a926daf69a95c6735e7863910fb1f` |
| `claude/packets/MA-DEC-AUDIT.ML_Task_v1.md` | `7e9f1a24e996aa2c72cdd61d2adf917afea0c929e1d5d177ab1f384ba1157d17` |
| `claude/packets/MA-DEC-GOLIVE_Control_v1.md` | `b3ca28d020a4c51cebbbbf25ef45b1d97f9452e32a5ed7bf07006f91b3d8f888` |
| `claude/packets/MA-DEC-GOLIVE_Report_stop1.md` | `0a1fe17253ead9095bff557cb6472ea9e697980c01c116aa80b4781a4d47dff0` |
| `claude/packets/MA-DEC-GOLIVE_Report_stop2.md` | `8c953cc2232e61d7b27411013b928313994c3867007bf669d1247fc7cb5f707f` |
| `claude/packets/MA-DEC-GOLIVE_Status.json` | `f93f7fafa87439e292c6f68da06401f845335ded1ddc36d21f8dbeacbc6d7b8e` |
| `claude/packets/MA-DEC-GOLIVE_Task_v1.md` | `0b851600e48e9986322cd16af0fff7b913a3fd6d967f09c3db8241f6ec291c87` |
| `claude/packets/MA-DEC-GOLIVE_Task_v2.md` | `995d577c178e87bdeb484b1c2e7cf9c1314e59ffd6199b542d58ad3d583c1ffc` |
| `claude/packets/MA-DEC-REHEARSAL2_Report.md` | `d24ed22b377c08e0419f037cee47bc96aa5bf2900a16a6548866ab8831ebc0bf` |
| `claude/packets/MA-DEC-REHEARSAL2_Status.json` | `bf6b1b9c1e35c186c2395cd774348504a1b08a9d7896359ed88945185c29fb02` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `1d58e8f` (full sha); pins match. Ignore untracked files outside the pins.
2. Items 1–5. **Live EXPLAINs (item 4) only on Mon 14 after 07:10Z** (D1 is locked until 00:00Z today and Sunday has no D1). If you finish before then, mark item 4 "EXPLAIN in the review" — do not wait.
3. Commit and push; `ls-remote`.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-ETF.CHANGES`. Reply ≤ 6 lines.
