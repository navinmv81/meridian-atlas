# MA-DEC-HLD.COST.FIX — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-11
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-HLD.COST.FIX_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `f783f58090a1f5d88170bf9543bc3b5a8487d94097f6d9a904b7df6917870eea` |
| `claude/MA-DEC-Coverage_Freshness_Matrix.md` | `a851bfdcf10925fe8d1cc60cf32995cbabd65460f362fa9e1e3230d1878f647f` |
| `claude/MA-DEC-Factory_Friction_Report.md` | `cfb782630cf813b417f2e16b94b1b3467b497f268df961e0c10a582f0c008262` |
| `claude/packets/MA-DEC-EXP.CAP.REVIEW_Control_v1.md` | `58cec26b38d81a8c97d6c12fb3a1d26e062c0812900b1603cd0f33d01ab825de` |
| `claude/packets/MA-DEC-EXP.CAP.REVIEW_Report.md` | `1de93449f66add7074e06178a903472d75ecfeeb293c17ff4d3c9308d1d23e92` |
| `claude/packets/MA-DEC-EXP.CAP.REVIEW_Status.json` | `68beb6c0ce1f640aa2cba34158869a69c02397bc4bd302be0e7096f86f55c8e0` |
| `claude/packets/MA-DEC-EXP.CAP.REVIEW_Task_v1.md` | `8af539a175a1c08fb2deddff884f4206e2613e60b9773cecc40d1d7f35e689df` |
| `claude/packets/MA-DEC-EXP.CAP_Report.md` | `91ae439d2140720dedccaf520c3bedff19dfad212c0fb16ca31548e60ece3d3a` |
| `claude/packets/MA-DEC-EXP.CAP_Status.json` | `31e93a769b90bec13705bf436fda75b48353f59530f13ec0d3fd40755fa718a1` |
| `claude/packets/MA-DEC-FAC_Control_v1.md` | `d5ddf2613b4d8085c9fe4bf0c975861f6b833bfe8c9d33aef5f2076c91ea9236` |
| `claude/packets/MA-DEC-FAC_Report.md` | `f17aebc73de758f4bc1bb276c6cdf404844dd00028395c14dd661bf396343059` |
| `claude/packets/MA-DEC-FAC_Status.json` | `323a612d8c848be8888a247c082a41897c63541edb1c96c0bb597e9ddf775251` |
| `claude/packets/MA-DEC-FAC_Task_v1.md` | `96dc81ad5e951d4a5392b187aa5b15cf59cfda0519ea3487cc7649e47f07196c` |
| `claude/packets/MA-DEC-GOLIVE.PREP2_Control_v1.md` | `b0688c3daface1a33544995e553bfa20e33cdfc10c2bb11ce8edd809bb2730c9` |
| `claude/packets/MA-DEC-GOLIVE.PREP2_Report.md` | `8fce8ccf46d16a18bfaaed761592110be34b9440e7f728144b8b14ad5ae68f7f` |
| `claude/packets/MA-DEC-GOLIVE.PREP2_Status.json` | `06451b8026cc532142ff435b882b550c93884613bb611fd5da130688eb50e153` |
| `claude/packets/MA-DEC-GOLIVE.PREP2_Task_v1.md` | `2f76879ad8ba230dd6f28a959d5ecc24a8e0a4fcf7463aab826d240c99481e0a` |
| `claude/packets/MA-DEC-MATRIX_Control_v1.md` | `caadc806705dc9e6c90f752d2cd1247866a9aa5c5afed04a27cdc2bd5957fb29` |
| `claude/packets/MA-DEC-MATRIX_Report.md` | `c1eec2ae0a1eb4a75ebaff3a2fbcc0bb9671b81691dfc240bbed8fc603f493c8` |
| `claude/packets/MA-DEC-MATRIX_Status.json` | `514953b91fe8caf49e09c954ef535976570719a2ecd193e255eca8caa984002a` |
| `claude/packets/MA-DEC-MATRIX_Task_v1.md` | `e5d13e400e9dfca6ee5a8c401aa9f09b1789af9f3d69cc8cab3a1c7007628355` |
| `claude/packets/MA-DEC-RESTORE_Status.json` | `a87dbccbeec3de95e9422c16ba561d691d34254c30f1fb14c8a9f96694660ff3` |

PREP2 v1's report and Status are among the pins; its stamp/`docs/`/`ops-secure` working-tree changes are **not** — leave them unstaged.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `b92fdce` (full sha); pins match. Expected dirty files outside this packet: `App/index.html`, `App/Ops/src/console-page.js`, `App/Ops/tests/patch-rel.test.mjs`, `App/Ops/tests/ops-secure.test.mjs`, `docs/index.html`, `docs/ma-entities.js` — do not touch or stage them.
2. Items 1–5; suites; mutation check.
3. Commit (by path) and push; `ls-remote`.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-HLD.COST.FIX`. Reply ≤ 5 lines.
