# MA-DEC-HLD.UIT.REVIEW — independent review of the CIK path and the UIT entity-link migration — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Architect (REVIEW-A) with ETF PL and Entities PL sign-off sections — fresh interactive Claude Code session via LANE_OPENER_v4.md; not session 587468f3… (the build)
REVIEWED BY:  — (this is the review); Main Lane copies the verdict into HLD.UIT
APPROVED BY:  Founder — Start Approval in MA-DEC-HLD.UIT.REVIEW_Status.json. A PASS is not deploy or migration permission
PACKET:       MA-DEC-HLD.UIT.REVIEW · Control v1 · usage class medium · write owner Architect (report only)
```

## Scope
`git diff e7a120e e719501` against `MA-DEC-HLD.UIT_Control_v1.md` items 1–6 and its report (`4d1e5736…`).

## Questions
1. **CIK path correctness:** the surrogate marker is read from what the 27 Nov load wrote (not invented); only surrogate keys take the feed; QQQ stays on EFTS; newest NPORT-P chosen from `filings.recent`; the XML identity check (`surrogateXmlMatches`) cannot accept another fund's filing (multi-series trusts, amended filings `NPORT-P/A`, a CIK filing for several funds); latest-filing-only and cursor/hold/stall rules unchanged.
2. **Write path:** `storeHoldings` byte-identical; header-gated invariant unaffected; no new write statement; budget guard unchanged.
3. **Subrequests and egress:** per-fund fetches ≤ the series-fund count; `data.sec.gov` reachable from Workers is an assumption — specify the go-live check; SEC fair-use (UA, rate).
4. **Migration (Entities PL):** pre-check exactly 4 NULL links; one guarded UPDATE; post-check; rollback to NULL; no constraint/index on `series_id`; effect on every reader of `fund_entity_link` (exp-backfill candidates, R-EXP1, entities-seed, any route) — anything that now includes the 4 funds in a way that changes existing outputs or costs?
5. **Tests:** the rewritten `holdings-cursor.test.mjs` (e) — did it only replace the asserted old behaviour, or weaken coverage? Mutation check against `e7a120e`; UIT guard negative experiment.
6. **Sign-offs:** ETF PL (holdings path) and Entities PL (links, back-fill inclusion) — SIGNED / WITH CONDITIONS / NOT; go-live steps for this packet (migration placement in the runbook order, holdings paused, first observed run expectations for SPY/DIA/MDY).

## Allowed / prohibited
Read-only git and file reads; suites and experiments in temp copies (stub all fetches); EXPLAIN/system tables via `npx wrangler d1 execute meridian-etf --remote` (≤ 200 rows, no table rows; not Sunday, not freeze windows 11:40–12:10, 17:40–18:10, 23:50–00:10Z); write `claude/packets/MA-DEC-HLD.UIT.REVIEW_Report.md`; `dispatch.mjs end`. No live SEC/Worker calls, D1 table reads/writes, deploys, commits, secrets, `.env*`, installs, subagents. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings; both sign-offs; go-live steps. Then `end`.
