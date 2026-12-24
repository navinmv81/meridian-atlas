# MA-DEC-GOLIVE — Task v5

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22
EXECUTED BY:  Go-live lane — fresh session on Thu 24 Dec, fixed line LANE_OPENER_v4.md; the Founder present
CONTROL:      claude/packets/MA-DEC-GOLIVE_Control_v4.md (sha256 d1406ed3ee51a25568473bace8ad30335fbd31fbac2901138dfbac4792be2369)
RUNBOOK:      claude/packets/MA-DEC-GOLIVE_Runbook.md v5.5 (sha256 bb85fb58217c654841df14117077b0a2dbc30402d95b9c897458813ba49dcc93)
```

## Steps
1. Verify the Control, Task and runbook sha256 against `_Status.json`; `date -u` is Thu 24 Dec 2026, ≥ 07:10Z.
2. Runbook §1 (preconditions D-1…D-12 as recorded), then S0 … S18 in the runbook's order, with every check and stop rule.
3. On any STOP: stop, tell the Founder, follow runbook §6 only if it applies.
4. S18 records; commit the named paths; push; HEAD = origin. Then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE` (a lease-expiry message is expected). Remind the Founder: approve RP25 only now, after this session has ended.
