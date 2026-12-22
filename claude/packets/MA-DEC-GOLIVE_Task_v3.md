# MA-DEC-GOLIVE — Task v3

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-22
EXECUTED BY:  Go-live lane — fresh session on Thu 24 Dec, fixed line LANE_OPENER_v4.md; the Founder present
CONTROL:      claude/packets/MA-DEC-GOLIVE_Control_v2.md (sha256 53ebbf5cb75fe8699b9e7bdde4dc89d3012fd2f3256a224fe6b96b4836a8a0b3)
RUNBOOK:      claude/packets/MA-DEC-GOLIVE_Runbook.md v5.3 (sha256 a2acba67cd3e3d96523e12e64353fb22e7433d73b5e641191408e9e942736d61)
```

## Steps
1. Verify the Control, Task and runbook sha256 against `_Status.json`; `date -u` is Thu 24 Dec 2026, ≥ 07:10Z.
2. Runbook §1 (preconditions D-1…D-12 as recorded), then S0 … S18 in the runbook's order, with every check and stop rule.
3. On any STOP: stop, tell the Founder, follow runbook §6 only if it applies.
4. S18 records; commit the named paths; push; HEAD = origin. Then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE`.
