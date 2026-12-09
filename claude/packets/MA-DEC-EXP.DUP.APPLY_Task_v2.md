# MA-DEC-EXP.DUP.APPLY — Task v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-09 (after v1 stopped at the pre-check, DML-1209-2)
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md; Founder reachable
CONTROL:      claude/packets/MA-DEC-EXP.DUP.APPLY_Control_v2.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `09fcdb8352f7cd249db7f0a9d89dbfb96cb411320f83ed5765373fba22253a32` |
| `claude/packets/MA-DEC-EXP.DUP.REVIEW_Control_v1.md` | `8046d9808de9ad4f985fac0417b6421db539b45e1899e709b9d8d9a1b0d5c812` |
| `claude/packets/MA-DEC-EXP.DUP.REVIEW_Report.md` | `704606adb6e641c9c11a5e5a9c842dfb891ccb96a62f31a3bafcc36970ca6146` |
| `claude/packets/MA-DEC-EXP.DUP.REVIEW_Status.json` | `3d9a16e58d2731f188fb265dac3227080243a8a09601a1c7cfb78ad09f7d7f8e` |
| `claude/packets/MA-DEC-EXP.DUP.REVIEW_Task_v1.md` | `013891276fb660d783b062eb29af57c71847e2617fe36880226123697790e12c` |
| `claude/packets/MA-DEC-EXP.DUP_Report.md` | `473c595b282daf266c998df2acaee82658829d83cc7dca59e6ffc48aa562a107` |
| `claude/packets/MA-DEC-EXP.DUP_Status.json` | `3163da3a80747916dd185830990469417609cb31b18dac59cc9e61d07db16d82` |

## Starting point — v1's working-tree changes (verify; they may be updated by the re-render in item 2)
| File | sha256 before v2 |
|---|---|
| `App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs` | `d288ba3a84c28d42282ca359b629f09fca6f0a3f4c7cf02058696317c4e0aaa5` |
| `App/Corporate Atlas/tests/ma-dec-exp-dup.test.mjs` | `c6658604f24411140f0218a189ec23a2df4ef64037e712016a1af60678f2e53f` |
| `App/Corporate Atlas/migrations/ma-dec-exp-dup-2-apply-D.sql` | `6ab27221ac3c2f48f6ba43e959eafcececd408d6cd9246566bebad694681acb1` |
| `App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-D.sql` | `8dfa6fe78a2fc0327243942b8179e7583c5d99edfd61e26c59ccac87de206a18` |
| `App/Corporate Atlas/migrations/ma-dec-exp-dup-1-precheck.sql` | `47fd6a250f4483125000228cbe95755108982ad3dfc2b368ad6d1074db3bc63d` |
| `App/Corporate Atlas/migrations/ma-dec-exp-dup-3-postcheck.sql` | `528aeb61f7bb9f75cc1f1ce6b24467be6105cd368bb6e011c508c8651cfe3aeb` |
| `App/Corporate Atlas/migrations/ma-dec-exp-dup-rollback-0-seed-prestep.sql` | `50826d09fa87c5c7629cfc5a26cff2d2510f18de54b5e6a7c73e0d26a39b1fc8` |
| `claude/packets/MA-DEC-EXP.DUP_Signoff.md` | `8859469f3fbee5820160f91157201b5b41cc65cfa5002c58302eaf99913e7bfb` |

v1 Control/Task and `MA-DEC-EXP.DUP.APPLY_Report_v1.md` are committed with this run; the new report is `claude/packets/MA-DEC-EXP.DUP.APPLY_Report.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `100b6ea` (full sha); pins and starting-point shas match; not Sunday; after 07:10Z; the day's `cf.meridian-entities-enrich.expbf` end event exists in `ops_job_run` (or the day is an expbf skip day — say which).
2. Items 1–7 in order; estimate before every read; budget gate before the first write.
3. Commit and push; `ls-remote`.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-EXP.DUP.APPLY`. Reply ≤ 5 lines.
