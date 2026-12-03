# MA-DEC-HLD.COST.BUILD — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-03
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-HLD.COST.BUILD_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `e617db4cec29e8b9be5287473c2dce63e377d4e369a9073984097100d38408a6` |
| `claude/packets/MA-DEC-HLD.COST.CR.REVIEW_Control_v1.md` | `f5b09101cba6db729987e29cc1dd2e1c0145101eeefbda1b7d1c0d041b4ddcc0` |
| `claude/packets/MA-DEC-HLD.COST.CR.REVIEW_Report.md` | `f0bcecd5132e56a386325b3608597759fa40b1e9903f098d30ca1e499872efd1` |
| `claude/packets/MA-DEC-HLD.COST.CR.REVIEW_Status.json` | `75809b48a28755fd4de99bc7cca8c5fcdbf2aafb0faf2bc8b43b726f721fc080` |
| `claude/packets/MA-DEC-HLD.COST.CR.REVIEW_Task_v1.md` | `5d769ea63a3da72757cb3f2c8dc38b3ddb7a49c7203a16b5d4207d4773c2b08f` |
| `claude/packets/MA-DEC-HLD.COST.CR_Control_v1.md` | `4c9f5e3c55fd4549aee7e0b59f36663d14e4260be878a2947eae14c13e325a70` |
| `claude/packets/MA-DEC-HLD.COST.CR_Report.md` | `e20381a8715a2986b869f8179a004c6f49b5b538f5de48e0070c5f96c62e9e6b` |
| `claude/packets/MA-DEC-HLD.COST.CR_Status.json` | `49cb719bbed59af27f021ede01d3831df38b10309053719297f2691023a8fe6c` |
| `claude/packets/MA-DEC-HLD.COST.CR_Task_v1.md` | `987500512cb7362f54df9dd09efc1465b6d52a8b47bd62a07b865068b916e5b8` |
| `claude/packets/MA-DEC-HLD.COST_Change_Request.md` | `9989dbab197b378298bc43ac90021aad071f0b3c0fbe78e6ac4395553bad85d8` |
| `claude/packets/MA-DEC-OPS.FROZEN.REVIEW_Control_v1.md` | `3743e3c43ba462e1eaa5ca0ade6a8f8e8563b55623e93be4f832c85e28ab3c41` |
| `claude/packets/MA-DEC-OPS.FROZEN.REVIEW_Report.md` | `2fc7f86dadcd2a3bb38e8670e661d1363e0fb25547f331141dd545f2a642e6f6` |
| `claude/packets/MA-DEC-OPS.FROZEN.REVIEW_Status.json` | `9811fd9f679ebce4b98b3931188f764d5e6810efddcf68c030c7d440cbad7fe9` |
| `claude/packets/MA-DEC-OPS.FROZEN.REVIEW_Task_v1.md` | `c54fa4d607730f57e7d0578362ff9c25281c4438f13e3a89602d71bbcfcbcd2a` |
| `claude/packets/MA-DEC-OPS.FROZEN_Report.md` | `78e89b58be0348c5ae963a34627be6c5e1fb1ae88a6b59b94c5d1aa14a9b6809` |
| `claude/packets/MA-DEC-OPS.FROZEN_Status.json` | `0e851f365ff41be589ed0fb66fd39ff7fab986ccf11b31cdefda8d092a68d930` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `git ls-remote origin refs/heads/December-2026` = `f099080240a216dbd4453e656f1f0ead20d82d47`; pins and the two spec files match; UTC time not in a freeze window when running EXPLAINs.
2. Read the review report in full (esp. §3, §4, §8, §9, §10) and the CR §6–§8, §10.
3. Baseline suites (counts).
4. Writer (items 1–4) → its tests (item 12) → re-pins (item 16, negative experiment).
5. Readers (items 5–8) → proxy and exp-route tests (items 13–15) → EXPLAIN ledger.
6. Migration/rollback files and the runbook (items 9–11, 18, M4).
7. Writes-per-holding measurement; dry runs; rollback targets.
8. Commit and push; `ls-remote`.
9. Report `claude/packets/MA-DEC-HLD.COST.BUILD_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-HLD.COST.BUILD`. Reply ≤ 5 lines.
