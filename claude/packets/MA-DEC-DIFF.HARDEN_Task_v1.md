# MA-DEC-DIFF.HARDEN — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-15
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.HARDEN_Control_v1.md (sha256 b3e1d49d02da5859237f5a743e0e31f424d19f0cbc1694cd47d0220948976777)
BASE:         126d9e6 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-DIFF.BUILD.REVIEW_Control_v1.md` | `92f73805f0023496c57eb75cbbfa6b58b4af2d8892eb45c64500eb0f4a302a9c` |
| `claude/packets/MA-DEC-DIFF.BUILD.REVIEW_Report.md` | `0e5764ee8144238b95764cd71d47c286eed4071630158d9ba4dd58f6af006fb5` |
| `claude/packets/MA-DEC-DIFF.BUILD.REVIEW_Task_v1.md` | `c0f3d0483462813541014fbac381ff54150a4c2cc027a9c2e1f9f07ba4b94951` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `126d9e6…`; pins match.
2. Control items 1–9; full suites green; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.HARDEN`. Reply ≤ 8 lines.
