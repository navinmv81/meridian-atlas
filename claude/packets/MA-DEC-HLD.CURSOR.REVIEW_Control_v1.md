# MA-DEC-HLD.CURSOR.REVIEW — independent review of the holdings cursor fix, with ETF Product Lead sign-off — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-03
EXECUTED BY:  Architect (REVIEW-A) with an ETF Product Lead sign-off section — fresh interactive Claude Code session via LANE_OPENER_v4.md; not session 2bd31205… (the build)
REVIEWED BY:  — (this is the review); Main Lane copies the verdict into HLD.CURSOR
APPROVED BY:  Founder — Start Approval in MA-DEC-HLD.CURSOR.REVIEW_Status.json. A PASS is not deploy permission (the holdings release packet needs its own release approval)
PACKET:       MA-DEC-HLD.CURSOR.REVIEW · Control v1 · usage class light · write owner Architect (report only)
```

## Scope
`git diff b3fb4ad 4ef2203 -- "App/ETF Refresh/"` against `MA-DEC-HLD.CURSOR_Control_v1.md` items 1–7 and its report (`89dc8e42…36cd`), with the evidence in `MA-DEC-ASSESS.DATA2_Report.md` §4–5.

## Questions
1. **Correctness (Architect):** does each item 1–5 do what the Control says and nothing more? Can any `etf_master` order change, removal, or a fund appearing ahead of the cursor still skip or re-check a fund? Can the stall breaker fire on a fund that is making progress, or fail to fire on a true stall? Does a full pass still wrap and record `complete`? Is every SQL write statement, the write guard and the budget constants unchanged?
2. **Subrequests — must be settled with evidence, not reading.** Cloudflare's Workers limits page lists Free as **50 subrequests per invocation** and **1,000 "subrequests to internal services"**, and defines a subrequest as any request to D1 too; the D1 limits page lists "Queries per Worker invocation … 50 (Free)". The build measured **138 → 122** D1+fetch calls for a big-fund run (pre-existing `storeHoldings` counter pattern). Establish from **production evidence already on disk** (October/November reports, `MA-NOV-DIAG.HEALTH_Report.md`, `ops_job_run` details quoted in DATA/DATA2/GO reports, Worker logs quoted anywhere) whether past Sunday runs already exceeded 50 D1 calls and succeeded. Verdict: (a) D1 binding calls are evidently under the 1,000 internal limit — no action; (b) inconclusive — the holdings release must include a measured guard; or (c) evidence of 50-limit failures — must-fix. Count fetches (EFTS + XML) separately; those are bound by 50.
3. **Tests:** does `holdings-cursor.test.mjs` prove items 1–5 (the build reports 8 of 9 fail on the old file — confirm in a temp copy)? Is the UIT guard still strict (repeat the negative experiment)? Any existing assertion weakened?
4. **ETF PL sign-off:** domain safety (no write-path, budget, `holdingsEvent` contract or UIT-path change); is hold-on-partial plus lookback 1 acceptable for throughput and correctness (orphaned older resume key when a newer filing arrives — D1a semantics)? The Ops `etf-cycle.js` `frozen` signal will fire on held-with-progress runs — is a small Ops change required **before** the holdings release so it does not raise false cases (C1b D3 is clearing false alarms), and what exactly? Verdict: SIGNED / SIGNED WITH CONDITIONS / NOT SIGNED.
5. **D1 daily limits are now enforced** (Cloudflare changelog, 1 Sep 2026: Free-plan D1 queries fail once the account exceeds the daily row-read or row-write limit, until midnight UTC). Does anything in this change, or in the planned Sun/Wed/Fri schedule, need a stronger guard than the current 80k `DAILY_WRITE_LIMIT` given that other jobs write on the same day? State the risk; do not design the days packet.
6. Anything required before the holdings release (order of changes, live checks, rollback, the first observed Sunday 13 Dec)?

## Allowed / prohibited
Read-only git and file reads; suites and experiments in temp copies only; reading Cloudflare documentation pages (WebFetch) for Q2/Q5; write `claude/packets/MA-DEC-HLD.CURSOR.REVIEW_Report.md`; `dispatch.mjs end`. No D1, wrangler, deploys, commits, secrets, `.env*`, installs, subagents, `project.mjs`. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings (must-fix / note, blocks?); Q2 verdict (a/b/c) with the evidence quoted; ETF PL sign-off; the pre-release checklist. Then `end`.
