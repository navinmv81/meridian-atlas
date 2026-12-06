# MA-DEC-GOLIVE.PREP.REVIEW — Task v1

```text
CONTROL: claude/packets/MA-DEC-GOLIVE.PREP.REVIEW_Control_v1.md
```

## Pins (informational; review commits nothing)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `c7bd98e89333ce61a431bd2496b05e4f79733ee87c63974a1305a16b6231923f` |
| `claude/packets/MA-DEC-GOLIVE.PREP_Report.md` | `4728ec460fd0e62d62046c268e46a996fa51a625da98359ab150cbf7be89833c` |
| `claude/packets/MA-DEC-GOLIVE.PREP_Status.json` | `b6d4a9a4856285c72b69849308586c6149bd92d51037dcad812e1b81950dcdbd` |

## Steps
1. No `.git/*.lock`; branch `December-2026`; HEAD = origin = `8c363cd`; report sha prefix matches.
2. Answer Questions 1–5 with evidence (Q4 first: it may decide the date).
3. Verdict PASS / PASS_WITH_NOTES / FAIL with go-live conditions.
4. Write `claude/packets/MA-DEC-GOLIVE.PREP.REVIEW_Report.md`; then `node tools/factory/dispatch.mjs end MA-DEC-GOLIVE.PREP.REVIEW`. Reply ≤ 5 lines.
