# MA-DEC-OPS.ALARM — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-02
EXECUTED BY:  Operations Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-OPS.ALARM_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `0aa80ac9223e2cb5f6ecf981b937732d15543c89be9e538d7dcd771a4f08ac8d` |
| `claude/Release_Ledger_December_2026.md` | `d7cf96c65060174cf317c9888263c51e54198b95721ef3e820f83472670de3fa` |
| `claude/factory/config.json` | `c4988afc9b97b1cfd600ce0ad9fe501634f426c7b6b37362dd2a55488ebf70a5` |
| `claude/packets/LANE_OPENER_v4.md` | `fc17f98b40e697398b8f416ed7eed64db497d47845960a9a1d7c0478b6adb707` |
| `claude/packets/MA-DEC-ASSESS.DATA2_Control_v1.md` | `95fedb39c561b4f3daeef03a38b12ade7b71c2a1955a67d76299bf939b52ba89` |
| `claude/packets/MA-DEC-ASSESS.DATA2_Report.md` | `49329d0fb8b43b7a04968b5b00d9bcde0fb5256b0af776339e74832b48acaa31` |
| `claude/packets/MA-DEC-ASSESS.DATA2_Status.json` | `5e564bd3fc87ad41f572b427967fdf72889497dfa7f798d8fd71d8febc0e22a5` |
| `claude/packets/MA-DEC-ASSESS.DATA2_Task_v1.md` | `6c8fb367dc099ab3a18da1ef74d08be7c6d92a46fb409f028fc36eb055b90956` |
| `claude/packets/MA-DEC-ASSESS.DATA_Control_v1.md` | `4660e7693204dd4be7b0d710b91f2ce96c0a82c01a1a58e9ec3aef483cfa31bd` |
| `claude/packets/MA-DEC-ASSESS.DATA_Report.md` | `f01357f767fc5f52f1f9b4c40d5629cf51760f80904e2033b7fd29f619b4435d` |
| `claude/packets/MA-DEC-ASSESS.DATA_Status.json` | `ef40dbecdb03fd60e1d6bdc3bc997028fc510b7377ca0735f44f9e8015f4feea` |
| `claude/packets/MA-DEC-ASSESS.DATA_Task_v1.md` | `781e0016f5401b65ad766d8245ed292b5789edd8a005b43c5004a3737c272233` |
| `claude/packets/MA-DEC-ASSESS.OPS_Control_v1.md` | `098e1f5c3572a00305441ae48d50006afe1b16ab107a50e04b7738b8dfe594a8` |
| `claude/packets/MA-DEC-ASSESS.OPS_Control_v2.md` | `b85ce3dcd67ec506443c2b9e04e34350bd5da7b1a48b0870d0ec4651424e47dd` |
| `claude/packets/MA-DEC-ASSESS.OPS_Report.md` | `0631a40685f057aeaa2832fad081a464baec4db012890b98bd02a9647d08d4fd` |
| `claude/packets/MA-DEC-ASSESS.OPS_Status.json` | `7f2993009c0a4d72b3517456d70a6d05326ca033459fc3c73e9898fdca173c15` |
| `claude/packets/MA-DEC-ASSESS.OPS_Task_v1.md` | `b7c703e4bfe91d644e58d4aa4d2d5c8dc3a532641c8b7b7911e4719d5f026ee5` |
| `claude/packets/MA-DEC-ASSESS.OPS_Task_v2.md` | `07991d59e2e5a390c26020e3dc9916133757bd9cb06ce78db54254e118ce1eac` |
| `claude/packets/MA-DEC-FACTORY.FIX1_Report.md` | `f502c1719dbfa831116422acb70b0198fb3d6a89551eab9fa3cc124a64561f0c` |
| `claude/packets/MA-DEC-FACTORY.FIX1_Status.json` | `1975a7efdf981ba940ab81fc81c82955e796d1de50a3be62b8a7dcbd996d58f3` |
| `claude/packets/MA-DEC-FACTORY.REVIEW2_Control_v1.md` | `a15626ec1b04b1a658339180d8241694d96a9cbe63dc913af1d8cc0ac0a8f62d` |
| `claude/packets/MA-DEC-FACTORY.REVIEW2_Report.md` | `ddf954c9fad75b07828220d5964c686f26951b3d9da8624c2e3debcf0326d144` |
| `claude/packets/MA-DEC-FACTORY.REVIEW2_Status.json` | `639b87e92c944df1fcdc5f05b067fdba7e8949cc44e7b82331570744367dae9a` |
| `claude/packets/MA-DEC-FACTORY.REVIEW2_Task_v1.md` | `a8ee88ab8ba4f7ead0eb264cc3c4eaf63da74ea855acb69412b8febcbbf46d75` |
| `claude/packets/MA-DEC-SEC.FIX0.GO2_Control_v1.md` | `03d07782d3e3ce90c177642c4725bed889321811c97728b13c8a7937b0a1f366` |
| `claude/packets/MA-DEC-SEC.FIX0.GO2_Report.md` | `7170e5ae4bd3f6e2b480813a768a28d296353853acd2b946017d7f5bce0cabbf` |
| `claude/packets/MA-DEC-SEC.FIX0.GO2_Status.json` | `0db0d01956cfabed87657f35e8fabee49da033edbc14ae4b885e0b88bf25347a` |
| `claude/packets/MA-DEC-SEC.FIX0.GO2_Task_v1.md` | `1abf42312718efbe0e5846e7b81dfa7e87d4be7d99358928c16d7f62742386af` |
| `claude/packets/MA-DEC-SEC.FIX0.GO_Control_v1.md` | `8898fb544440693ea425aff9dad1ff12426e7f942006a7a17eac119c6de60e77` |
| `claude/packets/MA-DEC-SEC.FIX0.GO_Report.md` | `3f93596c0b922cbb3ffa905d3ba459b09dd847fd099329bb53e7b7d83eb5baa5` |
| `claude/packets/MA-DEC-SEC.FIX0.GO_Status.json` | `80686907188fc13a7aa09b3ae112ae6bc4f58dde18ba28c1404ba1f50c3befc9` |
| `claude/packets/MA-DEC-SEC.FIX0.GO_Task_v1.md` | `94fa365466853682a628598c87b86b07b3263fe1af7037edd8b1226cbd5bb4d1` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `git ls-remote origin refs/heads/December-2026` = `0681d2fef2b2b42898b2b339e902bb0decba20a3`; pins match; UTC time not in a freeze window (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z) and **before 11:40Z** if possible (the boost fires 11:50Z).
2. Part A (steps 1–4), Part B (5–6), Part C (7).
3. Report `claude/packets/MA-DEC-OPS.ALARM_Report.md` (diffs, tests before/after, plist evidence, flag path, the pause row as read back, rows read/written, rollback, commit). Then `node tools/factory/dispatch.mjs end MA-DEC-OPS.ALARM`. Reply ≤ 5 lines.
