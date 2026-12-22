# MA-DEC-GOLIVE — Task v4

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22
EXECUTED BY:  Go-live lane — fresh session on Thu 24 Dec, fixed line LANE_OPENER_v4.md; the Founder present
CONTROL:      claude/packets/MA-DEC-GOLIVE_Control_v3.md (sha256 851dd295d3336c34271c4cde93d710ec0753aefe87dc5fa721d63810f5a9b505)
RUNBOOK:      claude/packets/MA-DEC-GOLIVE_Runbook.md v5.4 (sha256 fd13658fb914b0939fee35043d102dbb0ceeaab3e827adbaa8db34fbd51fb14d)
```

## Steps
1. Verify the Control, Task and runbook sha256 against `_Status.json`; `date -u` is Thu 24 Dec 2026, ≥ 07:10Z.
2. Runbook §1 (preconditions D-1…D-12 as recorded), then S0 … S18 in the runbook's order, with every check and stop rule.
3. On any STOP: stop, tell the Founder, follow runbook §6 only if it applies.
4. S18 records; commit the named paths; push; HEAD = origin. Then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE` (a lease-expiry message is expected).
