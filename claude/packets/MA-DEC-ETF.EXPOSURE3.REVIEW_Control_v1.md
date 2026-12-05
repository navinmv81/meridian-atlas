# MA-DEC-ETF.EXPOSURE3.REVIEW — independent review of reserve-before-compute and the ETF-tab handling; closes EXPOSURE2 R1 — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Architect (REVIEW-A) with an ETF Product Lead sign-off section — fresh interactive Claude Code session via LANE_OPENER_v4.md; not session 68598bd5… (build) nor fbcaa2bf… (EXPOSURE2 review)
REVIEWED BY:  — (this is the review); Main Lane copies the verdict into EXPOSURE3 and closes EXPOSURE2 / EXPOSURE2.REVIEW
APPROVED BY:  Founder — Start Approval in MA-DEC-ETF.EXPOSURE3.REVIEW_Status.json. A PASS is not deploy permission
PACKET:       MA-DEC-ETF.EXPOSURE3.REVIEW · Control v1 · usage class light · write owner Architect (report only)
```

## Scope
`git diff 1e966fe e7a120e` against `MA-DEC-ETF.EXPOSURE3_Control_v1.md`, its report (`654e5c0d…`), `MA-DEC-ETF.EXPOSURE2.REVIEW_Report.md` R1 and DML-1204-8.

## Questions
1. **Atomicity and bound:** repeat the 10-parallel case and your own (mixed broad/normal terms, claims arriving during reconcile, two days at once); total ≤ budget + one reserve (+ any actual over the reserve)? Is the claim one statement on one row, serialised by D1 — or can two isolates both be admitted past the budget?
2. **Classification:** `busy` only when committed usage < budget and in-flight claims block; `exhausted` only when committed ≥ budget. Edge cases at the boundary; 0 rows written on refusals.
3. **Stale claims:** 120 s expiry; pruning; a crashed isolate cannot block beyond expiry; reconcile of an expired claim (late finisher) does not double-count or go negative wrongly.
4. **Budgets:** 2.5M Mon–Sat, 1.0M Sunday by UTC weekday; reserve 750k vs the broad-term worst case; fail-closed preserved; hits untouched; writes per admitted miss.
5. **ETF tab:** busy auto-retry (≤ 2, honours `retryAfterSec`), exhausted message + countdown + today's terms (storage try/catch, UTC day reset, no PII beyond search terms in the user's own browser); nothing else in the UI changed; vanilla JS, no module imports.
6. **Same answers / tests:** golden 22/22; mutation check; the expected `ops-a` docs-mirror failure — confirm it is only the `docs/` copy of `ma-etf.js` and is cleared by regenerating `docs/` in the release.
7. **ETF PL sign-off**; go-live checks for this packet (never force a 503 in production); does R1 from EXPOSURE2.REVIEW close?

## Allowed / prohibited
Read-only git and file reads; suites and experiments in temp copies; EXPLAIN/system tables via `npx wrangler d1 execute meridian-etf --remote` only if needed (≤ 200 rows, not Sunday, not in freeze windows); write `claude/packets/MA-DEC-ETF.EXPOSURE3.REVIEW_Report.md`; `dispatch.mjs end`. No D1 table reads/writes, live HTTP calls, deploys, commits, secrets, `.env*`, installs, subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings; R1 closed yes/no; ETF PL sign-off; go-live checks. Then `end`.
