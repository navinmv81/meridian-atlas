# MA-DEC-ASSESS.OPS — Task v2 (supersedes v1: Control v2 only)

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-01
EXECUTED BY:  Operations Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ASSESS.OPS_Control_v2.md
```

1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin; UTC time allowed — **not before 18:10Z** (17:40–18:10Z freeze), finish D1 work before 23:50Z.
2. Reuse evidence already in `MA-DEC-ASSESS.SEC_Report.md`, `MA-DEC-ASSESS.DATA_Report.md`, `MA-DEC-ASSESS.DATA2_Report.md` (if present), `MA-NOV-DIAG.HEALTH_Report.md`; do not re-query what they hold.
3. Work items in Control order; query ledger with estimate-before-run.
4. Report `claude/packets/MA-DEC-ASSESS.OPS_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-ASSESS.OPS`. Reply ≤ 5 lines: report path + SHA-256, rows read, count of silent-failure jobs, top 3 findings, END line.
