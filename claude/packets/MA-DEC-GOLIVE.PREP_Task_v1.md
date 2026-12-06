# MA-DEC-GOLIVE.PREP — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-GOLIVE.PREP_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `5b48b492f9ec8fb1884025ed88f111eb6388035a1451f659782cc8e031ba7e32` |
| `claude/packets/MA-DEC-GOLIVE.PLAN.REVIEW_Control_v1.md` | `b1f5b24b84bf8ea5c572025b69cc58cc06a9c94df1c5140d02688eece2fc33e3` |
| `claude/packets/MA-DEC-GOLIVE.PLAN.REVIEW_Report.md` | `eaefa8385137bc9f7609d21f290a2b3484f064b931a734e065ab5232728ca422` |
| `claude/packets/MA-DEC-GOLIVE.PLAN.REVIEW_Status.json` | `ba228f96c65893004d77e87f11d3da44f03447d019fd0ce3b774a9d56df64924` |
| `claude/packets/MA-DEC-GOLIVE.PLAN.REVIEW_Task_v1.md` | `c03cca79f647e56d580c3d403803f79a678e8776be29f0be0a8f809be0e90206` |
| `claude/packets/MA-DEC-GOLIVE.PLAN_Status.json` | `e73c7e4de15ff27c5f0377a256131da2779a758ed9f85215142a511a7973ed9d` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `bc4ab7b` (full sha); pins match. Ignore untracked `_to_delete/`. No D1.
2. Read review §0, §3, §5, §6, §7 and runbook v1.
3. P1–P8; suites; P7d; dry run of meridian-holdings.
4. Commit and push; `ls-remote`.
5. Report `claude/packets/MA-DEC-GOLIVE.PREP_Report.md` (P-item → file → proof table; runbook v2 change list mapped to M/N/§5.1 IDs); then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE.PREP`. Reply ≤ 5 lines.
