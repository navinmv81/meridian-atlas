# MA-DEC-ASSESS.DATA2 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-01
EXECUTED BY:  ETF PL + Entities PL lenses — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ASSESS.DATA2_Control_v1.md
```

1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin; UTC time allowed (finish D1 work before 23:50Z).
2. Read `MA-DEC-ASSESS.DATA_Report.md` in full first; list which numbers you will reuse.
3. Part D1 first (cursor defect), then D2, D3, then A, B, C, then D4. Keep the ledger with estimate-before-run for every query.
4. Stop at 104k rows read or on any read-rule breach; finish the report from what you have.
5. Report `claude/packets/MA-DEC-ASSESS.DATA2_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-ASSESS.DATA2`. Reply ≤ 5 lines: report path + SHA-256, rows read, cursor verdict, top 3 findings, END line.
