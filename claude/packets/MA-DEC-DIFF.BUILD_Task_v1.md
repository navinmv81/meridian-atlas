# MA-DEC-DIFF.BUILD — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-15
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-DIFF.BUILD_Control_v1.md (sha256 07fb34946378e73cce011e65e0618f2e27a70e0e93f0fdf9faf46d98abb0dbf0)
BASE:         a4a9087 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited in commit 1 (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/MA-DEC-Route_Cost_Inventory.md` | `b07a282ebfecfebaa605c5c1ea0a7b270825a049427eb382a09214dfcafac158` |
| `claude/packets/MA-DEC-DIFF.EST_Control_v1.md` | `4ea0c518b66c6e9727502af666e04efd5728d7983080854c1bffe00e98f7a557` |
| `claude/packets/MA-DEC-DIFF.EST_Report.md` | `c0cb4de83cfbe9470b8d26e29592816e9b440e1e4e5cd10fd63fb12d263952a8` |
| `claude/packets/MA-DEC-DIFF.EST_Task_v1.md` | `77009c4e22cf25b6b2f30d5311fd6a817772b09a319deb93f4439c4ac50ec501` |
| `claude/packets/MA-DEC-ETF.CHANGES.REVIEW_Control_v1.md` | `68435290f94f6be683ab48e966bc520c33dff4f9284e57dce7ef09da5ed14ebd` |
| `claude/packets/MA-DEC-ETF.CHANGES.REVIEW_Report.md` | `2275fd2a01cfa20e8f01d7f2351ba41302ab711b0670bac100db94639adaa1a1` |
| `claude/packets/MA-DEC-ETF.CHANGES.REVIEW_Task_v1.md` | `108aaeaf56045959c0205d529ce27ab6781b001464d41ba796b5889c1900ea8a` |
| `claude/packets/MA-DEC-ETF.CHANGES2_Control_v1.md` | `75375bcb9469510d7860da0d1d53246d9f7b083df88d439204ea920918fbd316` |
| `claude/packets/MA-DEC-ETF.CHANGES2_Task_v1.md` | `e74f52efc33b85426315452a220e5c2cf0d4e4fcaf3ce60c9c22f5054edc0cd1` |
| `claude/packets/MA-DEC-ROUTE.COST_Control_v1.md` | `7e0878087e93b312ecaeece00f5b1cdbf973eee4d785e013eb8859adae4d4a20` |
| `claude/packets/MA-DEC-ROUTE.COST_Report.md` | `3c763804be065e2edccf352679be60a9d4fb3c7ea4ec4be58a7256bed066ccfe` |
| `claude/packets/MA-DEC-ROUTE.COST_Task_v1.md` | `4aa272a218975ecbeaea8255483eda046d1d410b7951196074c1f00e9fbd5440` |
| `claude/packets/MA-DEC-WATCH.MON14_Control_v1.md` | `64abbf4c83c6c7f8fc961099a5724943b654c4acee845e0713d979c5c1b898ee` |
| `claude/packets/MA-DEC-WATCH.MON14_Report.md` | `cd00ea24a81018031f0f6c8e4bdad2270d3ba9ebe63103d4d951cd22db00f7b5` |
| `claude/packets/MA-DEC-WATCH.MON14_Task_v1.md` | `7cbcfac9e38add4da9d3b913f3137d98e03f4baaae9afdc36e9d6b4e1644948e` |

Not pinned and **not to be committed**: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md` (Main Lane records; they change while you run).

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `a4a9087`; pins match.
2. Commit 1 (Control items 1–4), full suite green, commit.
3. Commit 2 (items 5–10), full suite green, harness with no known failures, commit. Push both; `ls-remote`. If commit 2 fails a gate, push commit 1 alone and stop.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-DIFF.BUILD`. Reply ≤ 8 lines.
