# MA-DEC-D1TOOL.E1C — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-18
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-D1TOOL.E1C_Control_v1.md (sha256 3883b3e90aab4838cff6a5b64cb2893285043d061f2709ae10ad068ad4076b1f)
BASE:         7f649e7 (full sha via git rev-parse; must equal ls-remote origin refs/heads/December-2026)
```

## Pins — packet records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/packets/MA-DEC-D1TOOL.E1B_Control_v1.md` | `04c1a68325c8573e66912383e9f7577e9ea67e09fe66b37c8236c41b53f9da5c` |
| `claude/packets/MA-DEC-D1TOOL.E1B_Report.md` | `41394a62e989420e1698ee830be7d016c281921b33357a6435bebf1706473f92` |
| `claude/packets/MA-DEC-D1TOOL.E1B_Task_v1.md` | `912332a166764efac4a9a1aa54ad8b0f2f438416406d1b21804d34f3a73daf09` |
| `claude/packets/MA-DEC-D1TOOL.E1_Control_v1.md` | `64184e8f96b2d7d6092d609fe12cf49d5de7229643e3cc08f645a7fa0bf94464` |
| `claude/packets/MA-DEC-D1TOOL.E1_Report.md` | `d193e5cf284191f3942415812756fab6e122c3683b8c6ad37d12099ad5e7027a` |
| `claude/packets/MA-DEC-D1TOOL.E1_Task_v1.md` | `ee0925f7d5f38b498f08452c83887fa9ce0613b2463fc28e09d4c4eae64b5439` |
| `claude/packets/MA-DEC-D1TOOL.EXPO.REVIEW_Control_v1.md` | `5a26a25e00ccfd65a9fe1183be38360c64aad33a1be1d8c4c769dbbc0155cab3` |
| `claude/packets/MA-DEC-D1TOOL.EXPO.REVIEW_Report.md` | `edb68f3497f4f4c7ea831735f1c0223f5ee7816b24ca9fd712c30c13cb65e135` |
| `claude/packets/MA-DEC-D1TOOL.EXPO.REVIEW_Task_v1.md` | `bf9db49aeea4d93cbb988402ce5d1d250fcd2f598d48c85f0230b8e18410ccc4` |
| `claude/packets/MA-DEC-D1TOOL.EXPO_Report.md` | `d1c93354d17cefe2257f9a3cfd83b7f0fd366d8ce55ed9b6d61e849a8abb2d1c` |
| `claude/packets/MA-DEC-DIFF.MEASURE.EXPO_Control_v1.md` | `f2083966c23bd8ce5c991b7dfde9f40f31464a4e2983d3eddac4589fb76ca64f` |
| `claude/packets/MA-DEC-DIFF.MEASURE.EXPO_Report.md` | `a38775522120903395b6e44a44ddc12c3932ffe3768f3648df6bdd24de0f709e` |
| `claude/packets/MA-DEC-DIFF.MEASURE.EXPO_Task_v1.md` | `f431b259c88601cf2a7d5a0d5d29cfe9ce7562ca63686509329fb0069b693749` |
| `claude/packets/MA-DEC-DIFF.MEASURE_Report_v8.md` | `f5f824378ccc4e04d3c3a54ecf95ce27bbfbd6751f3ef4ccb890ec8c9dd91f35` |

Tracked paths removed by Main Lane renames (stage each by name): `claude/packets/MA-DEC-DIFF.MEASURE_Report.md`

Not pinned and not to be committed: `CLAUDE.md`, `claude/December_Decisions_Log.md`, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`, `_to_delete/`.

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = origin = `7f649e7…`; pins match.
2. Control items 1–4; suites green; `git diff 7f649e7 -- "App/ETF Refresh/src" App/ma-etf.js` empty; commit (files by name); push; `ls-remote`.
3. Report; then `node tools/factory/dispatch.mjs end MA-DEC-D1TOOL.E1C`. Reply ≤ 6 lines.
