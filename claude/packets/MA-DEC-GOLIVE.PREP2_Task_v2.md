# MA-DEC-GOLIVE.PREP2 — Task v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-11 (after v1 stopped at the COST gate)
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-GOLIVE.PREP2_Control_v2.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `eebc11f443094cf854e1225bce2835b6ddc6461a4538109b23fb411a4675a0e4` |
| `claude/packets/MA-DEC-GOLIVE.PREP2_Report_v1.md` | `8fce8ccf46d16a18bfaaed761592110be34b9440e7f728144b8b14ad5ae68f7f` |
| `claude/packets/MA-DEC-HLD.COST.FIX.REVIEW_Control_v1.md` | `bf695b2e7eefbdc0a69a1e623dfa3439e82d96e275285bf3fcd0fc5059b572be` |
| `claude/packets/MA-DEC-HLD.COST.FIX.REVIEW_Report.md` | `b6a20cf3153aa5859a518375eb34e7551d946186e6e0ed77fd00ef2a9fcfaa8d` |
| `claude/packets/MA-DEC-HLD.COST.FIX.REVIEW_Status.json` | `261e3396e29c968ab46af9c9bf8442233503a67aef8e411c3187bf2dd334ee71` |
| `claude/packets/MA-DEC-HLD.COST.FIX.REVIEW_Task_v1.md` | `2be7be4e2b9c057a9dfab1f50646c032c952943378beb9f46bfc529fb9b6a15d` |
| `claude/packets/MA-DEC-HLD.COST.FIX_Status.json` | `f32b8e6ceb4cbdaab9d7fce4d31b8291c7d15653e9d61f941c1249f8719967f1` |

## Starting point — v1's uncommitted working-tree changes (verify; commit them in this packet's commit)
| File | sha256 |
|---|---|
| `App/index.html` | `654221d9f5b9a7808e41489c7fdbd83699e11b223487c39ec6951fb966021e5e` |
| `App/Ops/src/console-page.js` | `ef60d11ed8c852e461d4b5a02868ac31119a4d13b13f9eff0dad0fe5f5d601d8` |
| `App/Ops/tests/patch-rel.test.mjs` | `682275f86c6a4d46660be3522799d6d929acdc5930e3168ba520a3947e2b1a9a` |
| `App/Ops/tests/ops-secure.test.mjs` | `7676ea3a893d10a5f374ab6978405e8fd041e1a4ddb2b8de37f98495a69e902c` |
| `docs/index.html` | `654221d9f5b9a7808e41489c7fdbd83699e11b223487c39ec6951fb966021e5e` |
| `docs/ma-entities.js` | `0a0c85788dcd25d52eeb25387fed60b9b3599c336f86867e43f0b1c89c94337c` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `af9b951` (full sha); pins and starting-point shas match. Ignore other untracked files.
2. Item 1 verify; item 2 runbook v3; item 3 report; suites; dry runs.
3. Commit (by path, incl. the starting-point files and `docs/` by name) and push; `ls-remote`.
4. Report `claude/packets/MA-DEC-GOLIVE.PREP2_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE.PREP2`. Reply ≤ 5 lines.
