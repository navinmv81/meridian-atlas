# MA-DEC-HLD.UIT — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-HLD.UIT_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `2783342b72564805dc09d6bfb28e823a41df66b011ed3427c488c21a89c6951b` |
| `claude/packets/MA-DEC-ETF.EXPOSURE2.REVIEW_Status.json` | `e03c698f5e9c57ea839286dd3d46a9b5db99549373bb08e637538150c82221c4` |
| `claude/packets/MA-DEC-ETF.EXPOSURE2_Status.json` | `8bde1d6990122a29b373882237caf855be83e293834668173213cd88ba82b16d` |
| `claude/packets/MA-DEC-ETF.EXPOSURE3.REVIEW_Control_v1.md` | `b6c7b925b815ebcd9873fd8c345816cc5b686a0f6bd00e9ecebf1e15310a9047` |
| `claude/packets/MA-DEC-ETF.EXPOSURE3.REVIEW_Report.md` | `e8d698620734e751577f0f3e19f1e2f73b7911255100707f433b75e00c27ec96` |
| `claude/packets/MA-DEC-ETF.EXPOSURE3.REVIEW_Status.json` | `356a725fda0d5007a70e2a9ca244d377dbdb9da07745aeaafecb477ab3b7d2db` |
| `claude/packets/MA-DEC-ETF.EXPOSURE3.REVIEW_Task_v1.md` | `3bb3abf80a2163fd041a8a7f4ed25c283eb99031a94ac163025b0407d8d3f93b` |
| `claude/packets/MA-DEC-ETF.EXPOSURE3_Report.md` | `654e5c0d7cb0dd952761869dd1bffd973feab9ec46d806534b9bf34bfa0c976c` |
| `claude/packets/MA-DEC-ETF.EXPOSURE3_Status.json` | `391e72333585cf0c2ec4b247c8651edcbd5449feda585a4e270dc122bf2685cb` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; `git rev-parse HEAD` = `ls-remote origin refs/heads/December-2026` = `e7a120ee3eb0…` (full sha must match); pins match; EXPLAINs not Sunday, outside freeze windows. Ignore the untracked `_to_delete/` folder (Main Lane, DML-1205-2).
2. Read `uit/uit-nport-load.mjs` (keys, markers), MA-NOV-UIT reports on disk, DATA2 §8/§11, `holdings-pipeline.js` `processEtfHoldings`, `exp-backfill.js`, the `fund_entity_link` schema.
3. Items 1–6; tests; EXPLAINs; dry run.
4. Commit and push; `ls-remote`.
5. Report `claude/packets/MA-DEC-HLD.UIT_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-HLD.UIT`. Reply ≤ 5 lines.
