# MA-DEC-ETF.EXPOSURE3 — Task v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-04
EXECUTED BY:  Engineering Lead — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-ETF.EXPOSURE3_Control_v1.md
```

## Pins — Main Lane records to commit unedited (any mismatch → stop)
| File | sha256 |
|---|---|
| `claude/December_Decisions_Log.md` | `75c95937769505baecb2af4c361034866e791fa733e532e04a937be101df9219` |
| `claude/packets/MA-DEC-ETF.EXPOSURE2.REVIEW_Control_v1.md` | `a96ed33efbd95f15642d331b1ef98fd1577cacedc2e97a5a79a5a9863a49cc67` |
| `claude/packets/MA-DEC-ETF.EXPOSURE2.REVIEW_Report.md` | `3ce2a244d0c36fa0ad1c775d255814d6dea2ba27c31c79a9729740d324273aff` |
| `claude/packets/MA-DEC-ETF.EXPOSURE2.REVIEW_Status.json` | `fd5a4f2085bca51862189f51b2d04a836ef34d2cd2749402863354c0c3fedc20` |
| `claude/packets/MA-DEC-ETF.EXPOSURE2.REVIEW_Task_v1.md` | `4354a73be1e6b1dd9419846dfdabf30a73d5dd4e48b1a6ac36c805a57dc677e3` |
| `claude/packets/MA-DEC-ETF.EXPOSURE2_Report.md` | `22d58aeec73a29d7432302fc44f4c6f3c841a29f3c6dfd4e60eec99bd8b142da` |
| `claude/packets/MA-DEC-ETF.EXPOSURE2_Status.json` | `bd5b60f035d68ea5f2bd08b2fa0470d8956481cdf43685cb190ea01f2f71f265` |

## Steps
1. Preconditions: no `.git/*.lock`; branch `December-2026`; `git rev-parse HEAD` = `ls-remote origin refs/heads/December-2026` = `1e966fe84374…` (full sha must match); pins match; EXPLAINs not on Sunday and outside freeze windows.
2. Read EXPOSURE2.REVIEW §1, §3, §8 and the current exposure route and `ma-etf.js` exposure view.
3. Server items, then front-end items, then tests, EXPLAINs, dry run.
4. Commit and push; `ls-remote`.
5. Report `claude/packets/MA-DEC-ETF.EXPOSURE3_Report.md` (design of the claim/expiry state with writes per miss; concurrency proof; front-end behaviour; tests; release checks and manual-reset note); then `node tools/factory/dispatch.mjs end MA-DEC-ETF.EXPOSURE3`. Reply ≤ 5 lines.
