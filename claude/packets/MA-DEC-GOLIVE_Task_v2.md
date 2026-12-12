# MA-DEC-GOLIVE — Task v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-12 (v2: pins re-taken after run 1 stopped on a Main Lane pin error, DML-1212-1)
EXECUTED BY:  Go-live lane — fresh session, fixed line LANE_OPENER_v4.md, Saturday 12 Dec; Founder present
CONTROL:      claude/packets/MA-DEC-GOLIVE_Control_v1.md
RUNBOOK:      claude/packets/MA-DEC-GOLIVE_Runbook.md v4 @ 1d58e8f (sha256 39daa64c580d72796d00b293719f0480628eb596d8035c9ce98784c43535b864)
```

## Pins — Main Lane records to commit unedited with S18 (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `0b17edf21f41df960ca74b7a709095a140a9abeac076d693912d995ea9b491cf` |
| `claude/packets/MA-DEC-GOLIVE_Report_stop1.md` | `0a1fe17253ead9095bff557cb6472ea9e697980c01c116aa80b4781a4d47dff0` |
| `claude/packets/MA-DEC-REHEARSAL2_Report.md` | `d24ed22b377c08e0419f037cee47bc96aa5bf2900a16a6548866ab8831ebc0bf` |
| `claude/packets/MA-DEC-REHEARSAL2_Status.json` | `bf6b1b9c1e35c186c2395cd774348504a1b08a9d7896359ed88945185c29fb02` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `1d58e8f` (full sha); runbook sha matches; pins match; it is Saturday 12 Dec; Founder present.
2. Block 1: S0 and the Founder's sign-in checks only. Then pause for the Founder's break.
3. Block 2: S0 refresh, then the runbook in v4 §0 order with the two fixed pauses.
4. S18 records; commit and push; report `claude/packets/MA-DEC-GOLIVE_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE`. Reply ≤ 8 lines.
5. A stop at any gate: follow v4's rollback for that step, write the report with first line `STOPPED AT GATE: <reason>`, and end.
