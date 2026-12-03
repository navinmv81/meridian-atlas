# MA-DEC-HLD.COST.CR.REVIEW — independent review of the cost-cut change request, option 2 (header-gated completion) — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-03
EXECUTED BY:  Architect (REVIEW-A) with ETF PL and Entities PL sign-off sections — fresh interactive Claude Code session via LANE_OPENER_v4.md; not session 9cbafa9c… (the CR author)
REVIEWED BY:  — (this is the review)
APPROVED BY:  Founder — option 2 (DML-1203-8); Start Approval in MA-DEC-HLD.COST.CR.REVIEW_Status.json. A PASS authorises writing the build packet, not a build or deploy
PACKET:       MA-DEC-HLD.COST.CR.REVIEW · Control v1 · usage class light · write owner Architect (report only)
```

## Scope
`claude/packets/MA-DEC-HLD.COST_Change_Request.md` and `MA-DEC-HLD.COST.CR_Report.md` (`e20381a8…`), **option 2 only**: header-gated completion and its reader changes. The index drops are deferred (DML-1203-8) — review only that the design does not depend on them.

## Questions
1. **Invariant.** "A fund-month is served iff its `fund_snapshot_monthly` header exists; the header is written last; deleted first on a re-fetch." Prove or break it against the code paths in `holdings-pipeline.js` after the cursor fix (`4ef2203`): crash between last row and header, write-guard stop mid-fund, held funds, resume keys, D1a orphaned months, UIT loader, the legacy sweep of NULL rows. Any window where a reader can see a partial month, or a complete month disappears?
2. **Reader coverage.** Is the CR's reader table complete (every live reader of `fund_holdings_monthly` and of `fund_snapshot_monthly`, incl. front end routes, Ops metrics, expbf, entities-seed, enrich, scripts in use)? For each changed reader: the new SQL's plan (`EXPLAIN` only, no rows) and estimated rows read vs today. Any reader made more expensive?
3. **R-EXP1 (Entities PL):** is moving `latest`/`asked`/`previous_month`/`ns` to `fund_snapshot_monthly` correct and the `EXP_CACHE_GEN` bump sufficient? Deploy order readers → writer: what happens in the window where readers are new and the writer is old (and vice versa)? Rollback of each half alone.
4. **Migration.** Deleting the 6 `offset_*` month headers (≈ 18 writes): correct? Any other existing data that breaks the invariant on day one (headers for months whose rows are partly NULL beyond the 6)? How is that checked within a small read budget?
5. **Budget and limits.** Writes/reads of the migration and steady state vs the 58k rule and the **hard** 100k/5M limits. Is c ≈ 9 right?
6. **Build outline.** Is the CR §10 outline (files, tests, pins, deploy order) sufficient for a build packet to be written? List what the build packet must add.
7. **Sign-offs:** ETF PL and Entities PL — SIGNED / SIGNED WITH CONDITIONS / NOT SIGNED.

## Allowed / prohibited
Read-only git and file reads; `EXPLAIN QUERY PLAN` via `npx wrangler d1 execute meridian-etf --remote` (0 rows) and `sqlite_master`/`sqlite_stat1` reads — budget 1,000 rows, no table rows; experiments in temp copies with a fake D1; write `claude/packets/MA-DEC-HLD.COST.CR.REVIEW_Report.md`; `dispatch.mjs end`. No D1 writes, deploys, commits, secrets, `.env*`, installs, subagents. Not in freeze windows (23:50–00:10Z etc.). Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Verdict `PASS` / `PASS_WITH_NOTES` / `FAIL` / `NEEDS_FOUNDER_DECISION`; numbered findings (must-fix / note, blocks?); both sign-offs; the list of what the build packet must contain. Then `end`.
