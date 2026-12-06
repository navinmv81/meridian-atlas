# MA-DEC-REHEARSAL — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-06
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-REHEARSAL_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `36927d944aa1fe9d450372d60858e21d01f6001d3acc226ea37ce06db427f8bc` |
| `claude/packets/MA-DEC-GOLIVE.PREP.REVIEW_Control_v1.md` | `c212a42fdb74b51264319dec8a6b07a48fa5ae73b4f11e217b41168eb62f7010` |
| `claude/packets/MA-DEC-GOLIVE.PREP.REVIEW_Report.md` | `c81950361fecd836e1b7f0ebaff6ca650be29e5600baf0d93a9c5f897375c641` |
| `claude/packets/MA-DEC-GOLIVE.PREP.REVIEW_Status.json` | `4388c6288413bcdb0004228e8eccdabbeed89ee9e3ac5e93a1ec9713dbe2f415` |
| `claude/packets/MA-DEC-GOLIVE.PREP.REVIEW_Task_v1.md` | `4e27c33c31734f45c0cda3e485ac81d24e81bb2920fa627f9a309ce6afd6d70e` |
| `claude/packets/MA-DEC-GOLIVE.PREP_Report.md` | `4728ec460fd0e62d62046c268e46a996fa51a625da98359ab150cbf7be89833c` |
| `claude/packets/MA-DEC-GOLIVE.PREP_Status.json` | `062d63e8871bec0083515a91bdba35e16462d7f0530ea426c7537bd778fb17dd` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote origin refs/heads/December-2026` = `8c363cd` (full sha); pins match. Ignore untracked `_to_delete/`. No D1, no Cloudflare calls.
2. Step A; suites; commit and push; `ls-remote`.
3. Step B on the new HEAD; record each item.
4. Report; then `node tools/factory/dispatch.mjs end MA-DEC-REHEARSAL`. Reply ≤ 5 lines. If the session is near a usage limit, finish Step A's push and the report first.
