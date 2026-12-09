# MA-DEC-EXP.DUP.APPLY — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-09
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md; Founder reachable
CONTROL:      claude/packets/MA-DEC-EXP.DUP.APPLY_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `e3dd2364cb2c3a8c8bce69c53149c28cd2fc0cc6b5db1ec1eb120bf6d04aab8c` |
| `claude/packets/MA-DEC-EXP.DUP.REVIEW_Control_v1.md` | `8046d9808de9ad4f985fac0417b6421db539b45e1899e709b9d8d9a1b0d5c812` |
| `claude/packets/MA-DEC-EXP.DUP.REVIEW_Report.md` | `704606adb6e641c9c11a5e5a9c842dfb891ccb96a62f31a3bafcc36970ca6146` |
| `claude/packets/MA-DEC-EXP.DUP.REVIEW_Status.json` | `3d9a16e58d2731f188fb265dac3227080243a8a09601a1c7cfb78ad09f7d7f8e` |
| `claude/packets/MA-DEC-EXP.DUP.REVIEW_Task_v1.md` | `013891276fb660d783b062eb29af57c71847e2617fe36880226123697790e12c` |
| `claude/packets/MA-DEC-EXP.DUP_Report.md` | `473c595b282daf266c998df2acaee82658829d83cc7dca59e6ffc48aa562a107` |
| `claude/packets/MA-DEC-EXP.DUP_Signoff.md` | `8859469f3fbee5820160f91157201b5b41cc65cfa5002c58302eaf99913e7bfb` |
| `claude/packets/MA-DEC-EXP.DUP_Status.json` | `3163da3a80747916dd185830990469417609cb31b18dac59cc9e61d07db16d82` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `100b6ea` (full sha); pins match; inside the window; not Sunday. Ignore untracked `_to_delete/`.
2. Items 1–7 in order; estimate before every read; budget gate before the first write.
3. Commit and push; `ls-remote`.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-EXP.DUP.APPLY`. Reply ≤ 5 lines.
