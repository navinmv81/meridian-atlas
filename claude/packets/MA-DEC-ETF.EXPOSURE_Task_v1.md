# MA-DEC-ETF.EXPOSURE — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ETF.EXPOSURE_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `a97846d8a07e664ace243c0c894e815fa14b383df613c8eb7261afeba625fd46` |
| `claude/packets/MA-DEC-HLD.COST.BUILD_Report.md` | `98008d51f0ca1670e76e7300fb69e43394d836ee7e1b3a121e41156c46c29e28` |
| `claude/packets/MA-DEC-HLD.COST.BUILD_Status.json` | `c210f6cb24e4fcdd4ba1677ef50e9851d7faa82020fa9d4d3fc146ff6c300626` |
| `claude/packets/MA-DEC-HLD.COST.REVIEW_Control_v1.md` | `25de1d2720c9344c7fc0a671a19a2bdc995b875634eee87b919417f13c32f103` |
| `claude/packets/MA-DEC-HLD.COST.REVIEW_Report.md` | `2cc0379c36bab448764422fc585908064178b0bca9afc1e9822bc6ae36bade72` |
| `claude/packets/MA-DEC-HLD.COST.REVIEW_Status.json` | `3ea1251141c88aeabf617e5a9f88c9211b0da4561ae540d6b00eab721d642943` |
| `claude/packets/MA-DEC-HLD.COST.REVIEW_Task_v1.md` | `3932ce7ff02ea03ed75be1c652b38bfdb0933a38fbf7002fb20c9575114299e1` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `git ls-remote origin refs/heads/December-2026` = `daae367e42833f8f610af3c89de1ee0704d18ed5`; pins match; UTC time outside freeze windows (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z) for EXPLAINs.
2. Baseline suites (counts). Read COST.CR §9 X1, COST.BUILD report EXPLAIN ledger (P15–P19), COST.REVIEW §8 R1 and §10.
3. Part A: estimate table for every `/api/etf-exposure` variant (before), changes, tests, EXPLAINs, estimate table (after).
4. Part B: R0b + union in the rollback SQL; runbook release steps; migration test case; EXPLAIN R0b.
5. Dry run meridian-proxy; record its live version as rollback target.
6. Commit (Part A + Part B files, Control, Task, pinned records); push; `ls-remote`.
7. Report `claude/packets/MA-DEC-ETF.EXPOSURE_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-ETF.EXPOSURE`. Reply ≤ 5 lines.
