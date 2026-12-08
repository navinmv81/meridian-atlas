# MA-DEC-BND.BUILD — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-07
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-BND.BUILD_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `4075e8a86ac4a606818aecf3ffd9e60e2e2fe247042e5d76572e9a5cc2302d7d` |
| `claude/packets/MA-DEC-BND.CHECK_Control_v1.md` | `86af9a38ce82a197f4e83734fee68647db70a2d9d76fbfa1d1e34ff479feee4d` |
| `claude/packets/MA-DEC-BND.CHECK_Report.md` | `c402ec2aa3367e53915f31ee0102f093ef0e5d22a259694c8a797331c6b925c0` |
| `claude/packets/MA-DEC-BND.CHECK_Sheet.md` | `8fbaf306ebf3db50214609aecebfbbe6434c7b13e15c2b993accb48fa8d72c06` |
| `claude/packets/MA-DEC-BND.CHECK_Status.json` | `1809e6d43e3a575dc92081ea5bdddb5797b1775ab138795a20afdc19ea763b88` |
| `claude/packets/MA-DEC-BND.CHECK_Task_v1.md` | `14bba8bb0072fd57e5b1e9ce11dadd1190a5cbcf7a0eef4d1ea5c5ae79c95d82` |
| `claude/packets/MA-DEC-REHEARSAL.ONLINE_Control_v1.md` | `35ed5f08b7d4dfdff826d999cedd596117bcd8897d7bc3ec43dba9a79569abd3` |
| `claude/packets/MA-DEC-REHEARSAL.ONLINE_Report.md` | `79c8dd0f67d9a6edd536dbe8273a06acb31e6fcc35e570ec6051f5b563d90086` |
| `claude/packets/MA-DEC-REHEARSAL.ONLINE_Status.json` | `3f12f6e298e07ba231b352aff410937f27052a92570f31d8ab165ce3d2edeeda` |
| `claude/packets/MA-DEC-REHEARSAL.ONLINE_Task_v1.md` | `d9877d48faac5f4134b8e209a7ebdfd49cca6187a41e1433d0fef4a431faff26` |
| `claude/packets/MA-DEC-REHEARSAL_Report.md` | `de36b34459502ff5723557b20ff02229068e2b94baec9d2e2a8b35d5e7f78434` |
| `claude/packets/MA-DEC-REHEARSAL_Status.json` | `4e18ae543390965d2f93ec198d0bfbc044e225989b5b0f64adf0b358bf1fd095` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `39b2c73` (full sha); pins match. Ignore untracked `_to_delete/`. Not Sunday for any D1 read; not in freeze windows.
2. Items 1–5; tests; mutation check; dry run.
3. Commit and push; `ls-remote`.
4. Report `claude/packets/MA-DEC-BND.BUILD_Report.md` (changed-row list for `proceeds_total`; write estimate for the apply); then `node tools/factory/dispatch.mjs end MA-DEC-BND.BUILD`. Reply ≤ 5 lines.
