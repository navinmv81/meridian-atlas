# MA-DEC-SEC.FIX0.GO — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-29
EXECUTED BY:  Operations Lead — fresh session, fixed line LANE_OPENER_v3.md, Founder present
CONTROL:      claude/packets/MA-DEC-SEC.FIX0.GO_Control_v1.md
```

1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin; HEAD contains `b3a9be8` and the source diff is empty; UTC time inside the allowed window; ask "Founder present?" and wait for yes.
2. Part 1 (steps 1–4).
3. Part 2 (steps 5–9), condition 1 first.
4. Report `claude/packets/MA-DEC-SEC.FIX0.GO_Report.md` (release note, each check with status codes, D1 reads, rollback commands). If you stopped at a gate, first line `STOPPED AT GATE: <reason>`. Then `node tools/factory/dispatch.mjs end MA-DEC-SEC.FIX0.GO`. Reply ≤ 5 lines.
