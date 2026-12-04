# MA-DEC-ETF.EXPOSURE2 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ETF.EXPOSURE2_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `b585f8a5ab078f98ab71848102c3b1221c8a418ed37e34d4654adeef82e71962` |
| `claude/packets/MA-DEC-ETF.EXPOSURE.REVIEW_Control_v1.md` | `15185ea55124cc5a343f5d02fadf4ece2eed0b569eb72a418d0bf90a9b07e684` |
| `claude/packets/MA-DEC-ETF.EXPOSURE.REVIEW_Report.md` | `0a90cd06e6ed2410c5a1863507c11e5ab9468971cfd17212307d6e412b919c9d` |
| `claude/packets/MA-DEC-ETF.EXPOSURE.REVIEW_Status.json` | `a2bb6e333e5870efbe7daa45e084b740924ee467565b49cf793b0411161d1599` |
| `claude/packets/MA-DEC-ETF.EXPOSURE.REVIEW_Task_v1.md` | `0ebc2f19c1a49e54c81d0eef03b296cff1dcaa5a43e5cd424bcf97bd844aa072` |
| `claude/packets/MA-DEC-ETF.EXPOSURE_Report.md` | `2da0c1d04edb4e135a32b6d3e1d2fbc28b80b98244a0377adddb66851172b4e4` |
| `claude/packets/MA-DEC-ETF.EXPOSURE_Status.json` | `d89ad5b35d7499d78c701ccc2d3ddd59b9a6a6f018b5a5d755a61c940fd3377c` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `git ls-remote origin refs/heads/December-2026` = `0d0ff326dfd2…` (full sha from `git rev-parse HEAD` must equal origin); pins match; for EXPLAINs: not Sunday, outside freeze windows (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z).
2. Read the EXPOSURE.REVIEW report §5, §8 and the current exposure handler.
3. Items 1–4; tests; EXPLAINs; dry run.
4. Commit and push; `ls-remote`.
5. Report `claude/packets/MA-DEC-ETF.EXPOSURE2_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-ETF.EXPOSURE2`. Reply ≤ 5 lines.
