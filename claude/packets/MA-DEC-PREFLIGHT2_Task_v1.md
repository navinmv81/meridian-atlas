# MA-DEC-PREFLIGHT2 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-PREFLIGHT2_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `d601d949b68ffeceb43af739c9d2e870612f692fcc6a93b75b86cb9d65534c7d` |
| `claude/packets/MA-DEC-PREFLIGHT.REVIEW_Control_v1.md` | `30819c024454902677e5c396505115f92082c8384ae778c62c295dfe071de5b0` |
| `claude/packets/MA-DEC-PREFLIGHT.REVIEW_Report.md` | `35ae2d39bbb0d3ec26cd1b9b4c40029bd2c23a07d4cf1805c3afb15417495a40` |
| `claude/packets/MA-DEC-PREFLIGHT.REVIEW_Status.json` | `45d7287459db359795c40568b4d36587c0c698eb7d6ae6523db9d412e10c9144` |
| `claude/packets/MA-DEC-PREFLIGHT.REVIEW_Task_v1.md` | `2eefbd9908dc60eeebad0d91212a9d168ca01a715e3c25463dbe4e7c676ad47c` |
| `claude/packets/MA-DEC-PREFLIGHT_Report.md` | `ee175c87cab581e435bf4472c4e0a8db208a5e4deb340872586f632c9b4cc5ed` |
| `claude/packets/MA-DEC-PREFLIGHT_Status.json` | `fd892e8f6ab6c00a748c027ff8d387d2cba8edd55beb55d9e0030fe6717e4afe` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `ce2a544` (full sha); pins match. Ignore untracked `_to_delete/`. No D1.
2. Items 1–5 with tests; mutation checks; full suites; UIT re-pin; dry runs.
3. Commit and push; `ls-remote`.
4. Report `claude/packets/MA-DEC-PREFLIGHT2_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-PREFLIGHT2`. Reply ≤ 5 lines.
