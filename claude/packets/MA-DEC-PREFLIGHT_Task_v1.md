# MA-DEC-PREFLIGHT — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-PREFLIGHT_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `6eeadd78850bba5e9b1a0c9d275b38551b09e1867e4164a7501571d68dd82a19` |
| `claude/packets/MA-DEC-HLD.DAYS.REVIEW_Control_v1.md` | `a60145d7f83d090ba9384a151f6bc03a302e07bb091409584c4a24f0470cb0ba` |
| `claude/packets/MA-DEC-HLD.DAYS.REVIEW_Report.md` | `817c8047f1d3c781a3880575a27218b58f2b36688f6fd13992fc7ba0ac49415f` |
| `claude/packets/MA-DEC-HLD.DAYS.REVIEW_Status.json` | `69a5d6241b9dfb99445ada3288ac0b67e2314f9ebf494357208f94cd5f92f2ce` |
| `claude/packets/MA-DEC-HLD.DAYS.REVIEW_Task_v1.md` | `faf34e730fadb45188bc2bd6b2b8826c7a24ea1909e8b5a728c38c12bb0869df` |
| `claude/packets/MA-DEC-HLD.DAYS_Report.md` | `ebb37c8476260dec3d20a1fcd346515cf6ebf7be25274d07a8f5eff8920d46d5` |
| `claude/packets/MA-DEC-HLD.DAYS_Status.json` | `a59d7e19a72d0546bfd080fbb27bd3afb15ac4f652175301d609ab7527d41a65` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `a3473f1` (full sha); pins match. Ignore untracked `_to_delete/`. No D1 today.
2. Read the Sources; the files named in the Control at HEAD.
3. Fixes 1–5 with tests; mutation check against `a3473f1`; full suites; UIT re-pin if needed; dry runs.
4. Commit and push; `ls-remote`.
5. Report `claude/packets/MA-DEC-PREFLIGHT_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-PREFLIGHT`. Reply ≤ 5 lines.
