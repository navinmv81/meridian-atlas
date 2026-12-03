# MA-DEC-HLD.COST.CR — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-03
EXECUTED BY:  ETF Product Lead (+ Entities PL section) — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-HLD.COST.CR_Control_v1.md
```

1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin (`f099080` or later); UTC time allowed (if before 23:50Z, finish D1 work before it; otherwise wait until 00:10Z).
2. Read DATA2 §10–11, CURSOR.REVIEW §1 and §5 C3, `holdings-pipeline.js` (`storeHoldings`, the UPDATE at ~:496), `entities-api.js` R-EXP1.
3. Steps 1–7 of the Control, keeping a query ledger.
4. Write `claude/packets/MA-DEC-HLD.COST_Change_Request.md` and `claude/packets/MA-DEC-HLD.COST.CR_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-HLD.COST.CR`. Reply ≤ 5 lines: CR path, recommended option, writes-per-holding before → after, irreversible drops (if any), END line.
