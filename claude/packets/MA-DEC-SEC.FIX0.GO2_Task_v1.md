# MA-DEC-SEC.FIX0.GO2 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-30
EXECUTED BY:  Operations Lead — fresh session, fixed line LANE_OPENER_v4.md, Founder present
CONTROL:      claude/packets/MA-DEC-SEC.FIX0.GO2_Control_v1.md
```

1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin; HEAD contains `b3a9be8`; source diff empty; UTC time allowed; ask "Founder present?" and wait for yes.
2. Control steps 1–5.
3. Report `claude/packets/MA-DEC-SEC.FIX0.GO2_Report.md` (release note; each check with status codes; D1 reads; rollback command). Then `node tools/factory/dispatch.mjs end MA-DEC-SEC.FIX0.GO2`. Reply ≤ 5 lines.
