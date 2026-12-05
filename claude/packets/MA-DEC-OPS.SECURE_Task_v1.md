# MA-DEC-OPS.SECURE — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Operations Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-OPS.SECURE_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `626b74edb18129fd25ea40fead80794096442b07d8089b39e0988f277b6c7860` |
| `claude/packets/MA-DEC-OPS.JOBS.REVIEW_Control_v1.md` | `5bd97fb89d81a59595ff94de8e4c9fe5d447952a722342854402732b3b604fab` |
| `claude/packets/MA-DEC-OPS.JOBS.REVIEW_Report.md` | `2a0d95b9272efae1b7576338a6c7f7352db7eca5447f776e190c35a84c0ab28d` |
| `claude/packets/MA-DEC-OPS.JOBS.REVIEW_Status.json` | `13384aa957eb9684763a99986d201392dd5440a291561b2d9c0733e8447a6842` |
| `claude/packets/MA-DEC-OPS.JOBS.REVIEW_Task_v1.md` | `4f791a2e9801a287dda8e397016c75c9eeb778c123a63ecd792c34815823d847` |
| `claude/packets/MA-DEC-OPS.JOBS_Report.md` | `0c3f0091cf5e6ae6665b8aa6ebb04d85e9cfe9ebd7a990e7acb1585d24df42c2` |
| `claude/packets/MA-DEC-OPS.JOBS_Status.json` | `6851728800ae23e6a8365998e8700d640e1ba422280d8628a4b55a6bff7e1269` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; `git rev-parse HEAD` = `ls-remote origin refs/heads/December-2026` = `9281c504544d…` (full sha must match); pins match. Ignore the untracked `_to_delete/` folder.
2. Read the sources listed in the Control; `ops-api.js` routes and the 15-route ceiling; `console-page.js`; `App/ma-ops.js` Health and Drift tabs; the ingest auth model.
3. Items 1–6; tests.
4. Commit and push; `ls-remote`.
5. Report `claude/packets/MA-DEC-OPS.SECURE_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-OPS.SECURE`. Reply ≤ 5 lines.
