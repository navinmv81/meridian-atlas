# MA-DEC-ASSESS.DATA — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-30
EXECUTED BY:  ETF Product Lead (Part A) + Entities Product Lead (Parts B, C) lenses — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ASSESS.DATA_Control_v1.md
```

1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin; note UTC time — not Sunday, not 04:00–05:00Z, not inside a freeze window; **finish D1 work before 23:50Z** (if you cannot, stop at a clean point, write what you have with first line `STOPPED AT GATE: time window — resume needed`, and `end`).
2. Build the query ledger as you go (query, plan, rows_read, UTC time, running total). EXPLAIN every query first; skip any query whose plan scans a protected table.
3. Part A (HLD-01, HLD-02, HLD-03 options, HLD-04/05 input), then Part B (EXP-D1, EXP-D2 input, EXP-D4, EXP-D5), then Part C (AUD-04 / §8 matrix input). Prefer the 29 Nov evidence already in `MA-DEC-SEC.FIX0.GO_Report.md` / `GO2_Report.md` over re-querying it.
4. Stop at 500k rows read: finish the report with what you have and say what is missing.
5. Report `claude/packets/MA-DEC-ASSESS.DATA_Report.md` (sections per Control §Output). Then `node tools/factory/dispatch.mjs end MA-DEC-ASSESS.DATA`. Reply ≤ 5 lines: report path + SHA-256, rows read, top 3 findings, END line.
