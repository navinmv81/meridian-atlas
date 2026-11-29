# MA-DEC-FACTORY.FIX1 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-29
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v3.md
CONTROL:      claude/packets/MA-DEC-FACTORY.FIX1_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `39d7c8bc4fa84d64d50e7235687855db103ad0a2f8fa994dab8204071e7928f2` |
| `claude/packets/MA-DEC-REC.DOC_Report.md` | `65d9d9936491d637acec56f1999ca7ab04688454656b1c9e13a45b7f2b7edd48` |
| `claude/packets/MA-DEC-REC.DOC_Status.json` | `8932857d292dd2c136de705b16ff10297597534cd4507db1cce0b67997748af7` |
| `claude/packets/MA-DEC-SEC.FIX0.BUILD_Report.md` | `45beb382c01e6eec2538b323be51da581d5e462ac48383ecb8bb96a092551d69` |
| `claude/packets/MA-DEC-SEC.FIX0.BUILD_Status.json` | `a370ed4a469714d29d974518ac4cfe1d18ba0d93abbf41435d9a77f4962e51cc` |
| `claude/packets/MA-DEC-SEC.FIX0.REVIEW_Control_v1.md` | `f8b4cfbc563012d20f485964c02bf9b957f4810f4d80fe8893a148fed07c99ac` |
| `claude/packets/MA-DEC-SEC.FIX0.REVIEW_Report.md` | `cb5146c0ecdcb2dad65c2d71459308bd5cd8a06eccb864319238676949f056cd` |
| `claude/packets/MA-DEC-SEC.FIX0.REVIEW_Status.json` | `09a3a8c52dc58b6fcc175be9ec8c01d8b1c032cfffdd360085adee7ce74bdf97` |
| `claude/packets/MA-DEC-SEC.FIX0.REVIEW_Task_v1.md` | `a04a9eda8431c6824db7cd6e474fc2c7adce5ddd96ff78ff9692609e6cbf8332` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; HEAD = `git ls-remote origin refs/heads/December-2026` = `b3a9be8a0013272299eb9fd9c1423dc2b46d074d`; pins match.
2. `node --test tools/factory/test` baseline (counts).
3. Control items 1–5; item 6 tests; suite green.
4. Commit (item 7): changed `tools/factory/` files + `claude/packets/MA-DEC-FACTORY.FIX1_Control_v1.md` + `_Task_v1.md` + every pinned path; `git diff --cached --name-only` = that list; push; `ls-remote`.
5. Report `claude/packets/MA-DEC-FACTORY.FIX1_Report.md`: commit, staged list, pins observed, per-item diff summary, tests before/after, the suggested LANE_OPENER wording for item 5, non-actions. Then `node tools/factory/dispatch.mjs end MA-DEC-FACTORY.FIX1`. Reply ≤ 5 lines.
