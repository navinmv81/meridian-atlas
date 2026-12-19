# MA-DEC-D1TOOL.E1D — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-19
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL.E1D_Control_v1.md (sha256 340e9030eecc14bf3aafba5a17d21c3334bd19fed1c85c50c042075c5b9eb924)
BASE:         ff3c3dd (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-D1TOOL.E1C.REVIEW_Control_v1.md` | `5e5471744237a12c32d244c2909d6d75c519c07eca7d861efe26dbd340152057` |
| `claude/packets/MA-DEC-D1TOOL.E1C.REVIEW_Report.md` | `100ac391dc23e1712896bd40664a5838da3005953cbe2bf39a552527db46f542` |
| `claude/packets/MA-DEC-D1TOOL.E1C.REVIEW_Task_v1.md` | `289bacf12714cde86c6fac4c7740868d309d99abb707b621b3dbffe7cc29ff2e` |
| `claude/packets/MA-DEC-D1TOOL.E1C_Report.md` | `08129ec386509bfc8d8f6dfc90b154b5777e013a0b6c28687762514d9b5b794c` |
| `claude/packets/MA-DEC-DIFF.MEASURE.E1_Control_v1.md` | `d7e35086ab1dcaf66baff92528fcf565ce96a8eeb5776964e7b9847f5af3201b` |
| `claude/packets/MA-DEC-DIFF.MEASURE.E1_Report.md` | `8a24b8362a2a578e9b01c6c125873ae4b657a3b3f69c25ecda50d571e5524ab0` |
| `claude/packets/MA-DEC-DIFF.MEASURE.E1_Task_v1.md` | `653051b1b25f6233945326258dc17112a2791f59c5bd15e0f1bcf8397023d978` |

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `ff3c3dd…`; pins match.
2. Control items 1–2; suites green; `git diff ff3c3dd -- "App/ETF Refresh/src" App/ma-etf.js tools/d1-measure/*.mjs` empty; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL.E1D`. Reply ≤ 6 lines.
