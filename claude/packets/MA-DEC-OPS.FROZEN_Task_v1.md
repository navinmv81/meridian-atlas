# MA-DEC-OPS.FROZEN — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-03
EXECUTED BY:  Operations Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-OPS.FROZEN_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `f869583b70522c2df5962d5a64f8ddbd12d4c1645cdc2e365cec9e08624d1926` |
| `claude/packets/MA-DEC-HLD.CURSOR.REVIEW_Control_v1.md` | `1aaa9d65a3494a1416d43dbb4fd3f79c6bb8c33aa5c616fa331aebaefb285f31` |
| `claude/packets/MA-DEC-HLD.CURSOR.REVIEW_Control_v2.md` | `d5d7527caabd5ef3d3bd88dcdc92ec10f437fb0166df3f79a188c218f7128823` |
| `claude/packets/MA-DEC-HLD.CURSOR.REVIEW_Report.md` | `857f277eda3286848a5735fddae3953e294ec9a18d2664937f50d02ac842c842` |
| `claude/packets/MA-DEC-HLD.CURSOR.REVIEW_Status.json` | `8b96a01a782a1f6fd3361800c6a1e1ec1b110854d77426ff3540e5e69a9b5fdf` |
| `claude/packets/MA-DEC-HLD.CURSOR.REVIEW_Task_v1.md` | `562848a0aedfcf13b99d6f226019b89e4afc0055c6fe793cb3749110ca8f665e` |
| `claude/packets/MA-DEC-HLD.CURSOR.REVIEW_Task_v2.md` | `c0d8be41980570921dd7064490cbdad030119e9b67a8ea240356fda163eec4ce` |
| `claude/packets/MA-DEC-HLD.CURSOR_Report.md` | `89dc8e42b53b2d6d21824a4c2e3f77a8223876df2effb44f74ea987189d436cd` |
| `claude/packets/MA-DEC-HLD.CURSOR_Status.json` | `4aa3ff22be702986b55ffbdfdb8a56eb976029da2df8944aea27d1da9533b1b0` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `git ls-remote origin refs/heads/December-2026` = `4ef22036591b740783a1740ccee14a896dd622b0`; pins match.
2. Baseline suites; read CURSOR.REVIEW §1 F1 and §5 C1.
3. Parts A, B, C, D in order.
4. Commit and push; `ls-remote`.
5. Report `claude/packets/MA-DEC-OPS.FROZEN_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-OPS.FROZEN`. Reply ≤ 5 lines.
