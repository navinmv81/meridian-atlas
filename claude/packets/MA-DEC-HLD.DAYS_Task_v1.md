# MA-DEC-HLD.DAYS — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-HLD.DAYS_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `4246f57de5be0cf88da26f150fe391eca651807561ea138f3ad8caea3ff8fdac` |
| `claude/packets/MA-DEC-OPS.SECURE.REVIEW_Control_v1.md` | `4180f1992656ad1532fb94edff72e2b5678faca9f4e0db5e6faad70e8e8b79c3` |
| `claude/packets/MA-DEC-OPS.SECURE.REVIEW_Report.md` | `84dcb2400e795b034e438524c8ddf68b3741b853172c6efcdb474dfbb3a1b57d` |
| `claude/packets/MA-DEC-OPS.SECURE.REVIEW_Status.json` | `847f36a5721b5ac2bad01e9cc4e5bf36ff7c4a77c176e29af3f50013df9eca93` |
| `claude/packets/MA-DEC-OPS.SECURE.REVIEW_Task_v1.md` | `79fbb1c49d4d48f780b4aa22f01d199d6280d5f69665ed613bee45dbb821ec3e` |
| `claude/packets/MA-DEC-OPS.SECURE_Report.md` | `5f80c5828a514dec0d5b80b3ae37e912a72c52eeb60c2b5a6c5f86be59b6940a` |
| `claude/packets/MA-DEC-OPS.SECURE_Status.json` | `434861797c8c1ea758517ccbc3a39f812f594c2bff965d9abb8cf84f6f9e41e9` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; `git rev-parse HEAD` = `ls-remote origin refs/heads/December-2026` = `f9cb3ddd9725…` (full sha must match); pins match. Ignore the untracked `_to_delete/` folder. EXPLAINs not on Sunday and not in freeze windows (23:50–00:10Z tonight).
2. Read the sources in the Control; `holdings-pipeline.js` at HEAD (cursor, guard, ordering), `exp-backfill.js`, the tomls.
3. Item 3 (budget proof) **first** — if it fails, stop.
4. Items 1, 2, 4, 5, 6; tests; EXPLAINs; dry runs; item 7.
5. Commit and push; `ls-remote`.
6. Report `claude/packets/MA-DEC-HLD.DAYS_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-HLD.DAYS`. Reply ≤ 5 lines.
