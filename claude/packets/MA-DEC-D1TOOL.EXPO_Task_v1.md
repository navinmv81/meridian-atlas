# MA-DEC-D1TOOL.EXPO — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL.EXPO_Control_v1.md (sha256 073bf29fd8e5f6247cff6e989b4b1039860adfbcb93e8abe4615b552bb3b914a)
BASE:         f8471a7 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-DIFF.SWITCHON.REVIEW_Control_v1.md` | `bbb0dd8ba5c8fac9c1942c6000a143854f26e80d0e4a10d5e9a766a721b64f61` |
| `claude/packets/MA-DEC-DIFF.SWITCHON.REVIEW_Report.md` | `f827028596dabd7b448f196bf5658c97a1654df18175498994ce47bb99ac5d82` |
| `claude/packets/MA-DEC-DIFF.SWITCHON.REVIEW_Task_v1.md` | `ab3df002ba501ee01c63dffc0e521693e1496cd58e9f79cb1d7bf9b350cfa32d` |
| `claude/packets/MA-DEC-DIFF.SWITCHON_Report.md` | `fb74e76e6cc73c9364a0bba115cb156eb69a235fd627c7b1822b8d8626aaf908` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `f8471a7…`; pins match.
2. Control items 1–3; suites green; `git diff f8471a7 -- "App/ETF Refresh/src" App/ma-etf.js` empty; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL.EXPO`. Reply ≤ 6 lines.
