# MA-DEC-D1TOOL.REH — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21
EXECUTED BY:  Builder lane — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL.REH_Control_v1.md (sha256 1b58e9975709d8a47a4475f76a7aa70c86de4578efc0cf5ecba17de34b6e0356)
BASE:         91a36af (must equal ls-remote origin refs/heads/December-2026)
```

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `91a36af…`; runbook and release-build report sha prefixes match the Control. Uncommitted Main Lane records are expected: leave them, do not stage them.
2. Control items 1–8. No D1; dry-run only.
3. Report `claude/packets/MA-DEC-D1TOOL.REH_Report.md`: statement → source table; budgets vs §7.1 limits (arithmetic); worst case (command); dry-run output summary; tests; anything left unmeasured.
4. `git add` the named paths; commit `MA-DEC-D1TOOL.REH: rehearsal plan reh.json`; push; HEAD = origin. Then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL.REH`. Reply ≤ 6 lines.
