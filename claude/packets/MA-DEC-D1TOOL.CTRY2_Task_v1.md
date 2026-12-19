# MA-DEC-D1TOOL.CTRY2 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL.CTRY2_Control_v1.md (sha256 bff7c56f389f49ec238620463a7662576977f5b99b2dd394b758347f5211ea72)
BASE:         b6bec0a (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-EXP.SWITCHON.REVIEW_Control_v1.md` | `4a30b95cec78a36d294ff4d7539bfbf9b3eebaa314a654d009f6dbb6b1256e68` |
| `claude/packets/MA-DEC-EXP.SWITCHON.REVIEW_Control_v2.md` | `abaa1e80959f96cfa8138e8a32f0edf38d40e1fe95c41139a62e61d3bea30ffc` |
| `claude/packets/MA-DEC-EXP.SWITCHON.REVIEW_Report.md` | `cc1ff38e038cc83ea29612572fe92782cbfd4e326796d050a6993777f0c4a4cc` |
| `claude/packets/MA-DEC-EXP.SWITCHON.REVIEW_Task_v1.md` | `f261a680cdc30f3bbfcf648e2d6001b295f00d8a2da35b54f6ff2e6bd1651670` |
| `claude/packets/MA-DEC-EXP.SWITCHON.REVIEW_Task_v2.md` | `c75692377669c2b8a3ca7b33824b46abaa9e19bd2bfdfe31d6468d796926ffba` |
| `claude/packets/MA-DEC-EXP.SWITCHON_Report.md` | `2ec77c273e9530194e644a8236517cf46262585c5ceca161d40dfbfcfdf26a93` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `b6bec0a…`; pins match.
2. Control items 1–2; suites green; `git diff b6bec0a -- "App/ETF Refresh/src" App/ma-etf.js tools/d1-measure/*.mjs` empty; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL.CTRY2`. Reply ≤ 6 lines.
