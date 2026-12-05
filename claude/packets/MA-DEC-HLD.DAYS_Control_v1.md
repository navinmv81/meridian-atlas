# MA-DEC-HLD.DAYS — holdings on Sun/Wed/Fri with per-day budgets, top funds first, batch cap — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Engineering Lead under ETF PL domain rules (Entities PL view for the expbf skip day) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-HLD.DAYS.REVIEW — independent Architect review with ETF PL and Ops/Tech-Ops view (three-point check)
APPROVED BY:  Founder — C1b D1 (more days in the same cron slot, tiering), D1b target (DML-1202-1, DML-1203-8); Start Approval in MA-DEC-HLD.DAYS_Status.json. The cron change deploys only in the go-live
PACKET:       MA-DEC-HLD.DAYS · Control v1 · usage class heavy · write owner Engineering Lead
```

## Sources
DATA/DATA2 lever tables (DATA2 §10); `MA-DEC-HLD.CURSOR.REVIEW_Report.md` §4 Q5 (budget proof requirement) and F5 (`MAX_BATCHES_PER_RUN` sized on a disproved model); `MA-DEC-HLD.COST.CR.REVIEW_Report.md` N6 (expbf Friday); `MA-DEC-ASSESS.OPS_Report.md` §8 (writers per day); DML-1203-1 (D1 limits are hard). Branch `December-2026`, HEAD `f9cb3dd` = origin.

## What
1. **Same cron slot, three days.** `App/ETF Refresh/wrangler-holdings.toml`: `crons = ["0 4 * * sun,wed,fri"]` (named days; still one trigger; account stays 4/5). Comment cites DML-1202-1.
2. **Per-day write budget.** Replace the single `DAILY_WRITE_LIMIT` with a per-UTC-weekday limit: Sunday as today (80k); Wednesday and Friday lower, derived in the report from the proof below (target: holdings ≤ 55k on shared days). The guard must count the **account's** writes already made that day where it can do so cheaply (e.g. the same `d1-today` signal other jobs use, or the Ops counter), or else use a lower fixed limit with the margin shown. Overshoot (last batch + mark-complete) included.
3. **Budget proof (in the report, per weekday):** holdings limit + overshoot + every other same-day writer (entities-seed Mon, expbf Tue–Sat until it ends ≈10–11 Dec and its steady state after, enrich phases at 06:00/06:50 with the boost paused, FIRDS Sun, Ops ingest/sweep, exposure meter, site writes) **< 100k** with an explicit margin; reads likewise against 5M (incl. the exposure sub-budget 2.5M/1.0M and its +1 reserve ceiling). Show the numbers' sources.
4. **expbf skip days (COST N6):** decide whether expbf skips Fri (and Wed) so it never shares a day with holdings, or keep the 04:00/06:00 separation; implement the choice in `App/Corporate Atlas/src/exp-backfill.js` `SKIP_UTC_DAYS` only, with the Entities PL view in the report.
5. **Top funds first (tiering).** Order the queue so the most-used/largest funds whose newest filing is not yet stored are visited first each pass, then the rest — without breaking the series cursor (`etf_cursor_series`), hold-on-partial, stall breaker, latest-only, or the header invariant. Define "most used" from data the pipeline can read cheaply (e.g. `net_assets`, with a defined fallback for the ≈155 NULLs); state the tier size (≈ 50). Show how a pass still visits every fund.
6. **Batch cap (CURSOR.REVIEW F5).** Re-derive `MAX_BATCHES_PER_RUN` from the settled subrequest model (Q2 = internal-services limit) and the per-day write guard; correct the header comment `:9–15`. Raise only if the proof allows.
7. **Projection:** with 1–6, weeks until the top 50 are current and until all funds are, from the go-live (17 Dec), using DATA2's backlog and c ≈ 9 (COST). Compare with D1b as adjusted (top 50 in 2–3 weeks; all ≈ early March).

## Tests
Per-day limits by weekday; account-level guard (or fixed-limit fallback) stops new funds at the limit; tiering order and full-pass coverage; cursor/hold/stall/latest-only unchanged (existing suites); cron string parses as named days; expbf skip days. UIT guard re-pin (accepted set + new sha; negative experiment). Mutation check against `f9cb3dd`. All suites green except the known `ops-a` docs-mirror item.

## Checks
Three-point check in the report: (1) index audit for any new or changed query (EXPLAIN on the live schema, 0 rows, ≤ 30 statements, not Sunday, not freeze windows); (2) single-execution read estimate < 50k rows per new query; (3) read/write budget per invocation and per day (item 3). Dry run of meridian-holdings: bindings/vars unchanged; the cron line is the only toml change. Dry run of meridian-entities-enrich only if item 4 changes it.

## Commit / prohibited / stop gates
One commit on `f9cb3dd`: changed sources, toml, tests, re-pins, this Control and Task, pinned Main Lane records; push; no deploy. **Prohibited:** deploys, cron changes on Cloudflare, D1 table reads or writes, any other Worker or route, the exposure route, R-EXP1, front end, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned), `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete, subagents. **Stop gates:** lock; HEAD ≠ `f9cb3dd` or ≠ origin; pins differ; the budget proof cannot show < 100k on every run day; tiering breaks a cursor/hold/header guarantee; a second cron trigger would be needed; any unexpected suite failure. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
