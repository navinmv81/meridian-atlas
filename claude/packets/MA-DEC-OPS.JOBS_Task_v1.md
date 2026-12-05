# MA-DEC-OPS.JOBS — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Operations Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-OPS.JOBS_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `57909b4364ff5bcbbff05623153babf32ffe3e376236a10db4c28a18616075bd` |
| `claude/packets/MA-DEC-HLD.UIT.REVIEW_Control_v1.md` | `ac3e66dec4deae34769fecb83b26743b2d8905087aed9651a4019bb9dcf73f4d` |
| `claude/packets/MA-DEC-HLD.UIT.REVIEW_Report.md` | `832161d4e890180e26573e73e6012bc336e5933943269752ba83145488b667e0` |
| `claude/packets/MA-DEC-HLD.UIT.REVIEW_Status.json` | `06b68ef5cc2a5cd46f6a6499c66d091ddfaa3c6ab0254f0873d5515420f4813c` |
| `claude/packets/MA-DEC-HLD.UIT.REVIEW_Task_v1.md` | `f206b5e6a5792abbc153c9fa278ba5dfe04962018d1a5a46494717647b968193` |
| `claude/packets/MA-DEC-HLD.UIT_Report.md` | `4d1e57368038cae84144e28ae4416c00b469c981430b555418e934c7ab6e9aa6` |
| `claude/packets/MA-DEC-HLD.UIT_Status.json` | `f2ba97c3aca8167c505528a6df8a2669532b5f1c835ebfc4e5a4a82a3806c0ba` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; `git rev-parse HEAD` = `ls-remote origin refs/heads/December-2026` = `e7195015ed2b…` (full sha must match); pins match. Ignore the untracked `_to_delete/` folder.
2. Read ASSESS.OPS §2, §3, §5, §6, §8, §11; `firds-local-seed.mjs`; `entities-enrich-boost-run.mjs`; `lib/ops-outbox.mjs`; `App/Ops/tools/registry-sync.mjs`; the ingest contract.
3. Decide and evidence the Sunday-6-Dec safety approach (Control §Constraints) **first**.
4. Items 1–6; tests.
5. Commit and push; `ls-remote`.
6. Report `claude/packets/MA-DEC-OPS.JOBS_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-OPS.JOBS`. Reply ≤ 5 lines.
