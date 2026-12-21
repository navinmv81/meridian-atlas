# MA-DEC-RELEASE.BUILD — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21
EXECUTED BY:  Builder lane — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-RELEASE.BUILD_Control_v1.md (sha256 a664fd7c39a7134eabe1050b95822896e279e7ecb557505c128083b4e7de78a3)
BASE:         79bf174 (must equal ls-remote origin refs/heads/December-2026)
```

## Pinned records (commit them unchanged with your work; verify each sha first)
- `claude/packets/MA-DEC-RUNBOOK5.FIX.REVIEW_Control_v1.md` sha256 2a8be9d74484f2dadfa84d3c64c3f5b9137610fc9509c481b484288c7b75284d
- `claude/packets/MA-DEC-RUNBOOK5.FIX.REVIEW_Task_v1.md` sha256 2ec5c71935646b7c145319a204b250cb79d5a34b387fd85705e0e66f1bbb4093
- `claude/packets/MA-DEC-RUNBOOK5.FIX.REVIEW_Report.md` sha256 d8ddae6fb570b4c033e31702b1d1a6275d9336ab5bc7dd5cf7a93c315e9d8ba7

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `79bf174…`; pinned shas match; `git merge-base --is-ancestor 02ab548 HEAD`. Uncommitted Main Lane records (CLAUDE.md, Decisions Log, board, Tower, transitions, Status) are expected: leave them, do not stage them.
2. Control items 1–7 in order. No D1, no deploy; wrangler only `deploy --dry-run --outdir` outside the repo.
3. Report `claude/packets/MA-DEC-RELEASE.BUILD_Report.md`: diff stat vs D-3; suite totals; E-1 negative checks; per-patch table (patch sha, suites, bundle sha); R2/R4/R5 results; release commit sha.
4. `node tools/factory/dispatch.mjs end MA-DEC-RELEASE.BUILD`. Reply ≤ 6 lines: release commit, suites, patches, anything for the rehearsal.
