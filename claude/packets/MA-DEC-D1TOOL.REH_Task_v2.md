# MA-DEC-D1TOOL.REH — Task v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21
EXECUTED BY:  Builder lane — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL.REH_Control_v2.md (sha256 fd19c272e1ca4446e497dc9ae1df067c6314a8ea02f4587a770eb097d5a5b99e)
BASE:         4926acb (must equal ls-remote origin refs/heads/December-2026)
```

## Pinned records (commit with your work; verify the sha first)
- `claude/packets/MA-DEC-D1TOOL.REH_Report_v1stop.md` sha256 dec0537182a5d9c0de44806ad91b4c30abfa45febe15277bde61af3404ad8288 — the v1 report, renamed by the Main Lane from `claude/packets/MA-DEC-D1TOOL.REH_Report.md` (commit the rename: `git add` both paths).

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `4926acb…`; pinned sha matches. Uncommitted Main Lane records are expected: leave them, do not stage them.
2. Control "What" 1–6. No D1; dry-run only.
3. Report `claude/packets/MA-DEC-D1TOOL.REH_Report.md`; commit `MA-DEC-D1TOOL.REH v2: plan + M-6 explains + runbook v5.2`; push; HEAD = origin. Then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL.REH`. Reply ≤ 6 lines.
