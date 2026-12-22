# MA-DEC-DIFF.MEASURE.REH — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21
EXECUTED BY:  Independent measurer — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.MEASURE.REH_Control_v1.md (sha256 7b5880c0b24c5db131b98868c4a6b9c7282233e59bca4260ac69603ba955f80d)
BASE:         f6b4ff7 (must equal ls-remote origin refs/heads/December-2026)
```

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; Control F-1…F-4. Uncommitted Main Lane records are expected; leave them.
2. Run once (F-5, F-6). Never re-run.
3. Report (Control "What" 3); then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.MEASURE.REH`. Reply ≤ 6 lines: outcome, M-4 figures, any M-6 SCAN.
