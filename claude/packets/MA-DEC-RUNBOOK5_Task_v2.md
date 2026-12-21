# MA-DEC-RUNBOOK5 — Task v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-21
EXECUTED BY:  Drafter — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-RUNBOOK5_Control_v2.md (sha256 31c93c6c2e1c5d266ebaad346c119edb2929534c310715f13bb790508f04e71f)
BASE:         02ab548 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-D1TOOL.CTRY2.REVIEW_Control_v1.md` | `1cfd647b2682bc4725a06f5b1ba8356d7e1794e4658e7d4f965e6daa3f5e6d54` |
| `claude/packets/MA-DEC-D1TOOL.CTRY2.REVIEW_Report.md` | `47fcd3aff689c89827405a62e633f9598df15181857e480d646707bdd6cfb348` |
| `claude/packets/MA-DEC-D1TOOL.CTRY2.REVIEW_Task_v1.md` | `6978d6149cea7168a73271d2bce3c368c3771411bc4aacff5f0a0d0de94150c2` |
| `claude/packets/MA-DEC-D1TOOL.CTRY2_Report.md` | `65cd233ac2561c1d5e796880f7f6bb423a013a7eaf298217812a5577fcb0f10e` |
| `claude/packets/MA-DEC-DIFF.MEASURE.CTRY_Control_v1.md` | `5bc884c1dde6b6879b87a435f1d2e330cedca8479f044665e586ba5f4f95a469` |
| `claude/packets/MA-DEC-DIFF.MEASURE.CTRY_Report.md` | `2183b488cbdb565269694f7e61c39fcd8e57266f77ac2c8822ad4596c9f8e390` |
| `claude/packets/MA-DEC-DIFF.MEASURE.CTRY_Task_v1.md` | `cf6f0cdcde58eed95fe9f7f7eb8d9cd3601d7e13f63fba79a6a63a92d5539f39` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `02ab548…`; runbook v4 sha prefix `39daa64c580d7279`; pins match.
2. Control items 1–2; commit (files by name); push; `ls-remote`.
3. `node tools/factory/dispatch.mjs end MA-DEC-RUNBOOK5`. Reply ≤ 6 lines: day totals, open items.
