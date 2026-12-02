# MA-DEC-ASSESS.DATA2 — completion of the data assessment, cursor-defect confirmation, catch-up levers — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-01
EXECUTED BY:  ETF Product Lead (Parts A, D) + Entities Product Lead (Parts B, C) lenses — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Main Lane verification; ranked at C1b (Wed 2 Dec evening)
APPROVED BY:  Founder — DML-1130-5 (re-issue), DML-1201-1 (catch-up lever measurement added, 08:43); Start Approval in MA-DEC-ASSESS.DATA2_Status.json
PACKET:       MA-DEC-ASSESS.DATA2 · Control v1 · usage class medium · write owner ETF PL — report only
```

## Read rule (tightened after MA-DEC-ASSESS.DATA, DML-1130-5) — hard
Read-only `npx wrangler d1 execute meridian-etf --remote --json --command "<SELECT …>"` only.
1. **Before every query, estimate its rows read** and write the estimate in the ledger: from `sqlite_stat1`, or an index-range `SELECT COUNT(*) … LIMIT`-bounded probe, or exact known sizes (e.g. one fund-month ≈ its row count). `EXPLAIN QUERY PLAN` as well. **A plan with no SCAN is not enough** — covering-index range reads count.
2. **Hard cap 50,000 rows per query.** If the estimate exceeds it, do not run the query; narrow it (one fund, one month, `LIMIT`) or skip it and say so.
3. **No correlated subqueries** that join `etf_master` (or any per-fund list) to `fund_holdings_monthly`, `entity_exposure_monthly`, `instrument_master`, `instrument_entity_map` or `entity_master`. One fund per query on those tables.
4. **Packet budget 130,000 rows; stop at 104,000 (80%)**, finish the report from what you have.
5. Record actual `rows_read` from `meta` next to each estimate; if any actual exceeds its estimate by > 2× **or** 50k, stop D1 work and report (STOPPED AT GATE).
6. Not Sunday; not 04:00–05:00Z; not in the freeze windows 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z. No writes of any kind.

## Inputs
`claude/packets/MA-DEC-ASSESS.DATA_Report.md` (sha256 `f01357f7…`) — reuse every number already there; do not re-query it. §7 lists the gaps.

## Part A — finish HLD-02 (holdings)
- `per_etf` write costs from `ops_job_run` end events for the last 6 Sundays incl. 29 Nov (≈10 rows).
- Stored vs previous-month comparison for ≤ 5 **small** funds (one fund-month per query): how many rows are unchanged month to month (the skip-unchanged lever).
- Confirm the offset keys (`offset_<ticker>_<month>` in `holdings_pipeline_state`) and, per stranded fund-month, the count of `snapshot_status IS NULL` rows (one fund-month per query).

## Part B — finish EXP-D1, EXP-D4, EXP-D5
- EXP-D1 4-way tier split (identified / unmatched / cash-derivatives / not analysed) from at most 5 sampled funds' R-EXP1 inputs, one fund per query (≤ 50k total).
- EXP-D4: registry, pause and run rows for the back-fill since 26 Nov; progress by fund-month only by per-holder probes (no `GROUP BY` over `entity_exposure_monthly`).
- EXP-D5: live probes of the named ids (2191, 97144, 259478 and the proposed first cleanup set), by primary key.

## Part C — dataset freshness gaps
Indexed newest-date probes for 13F, Filings and bonds (`ORDER BY <indexed date> DESC LIMIT 1`), < 100 rows.

## Part D — cursor defect and catch-up levers (Founder addition, DML-1201-1)
- **D1 cursor defect (confirm or refute):** for 3 of the 17 large funds named in DATA §HLD-02, show from `holdings_pipeline_state` and `fund_snapshot_monthly` (small) plus one fund-month row count each, whether the month is incomplete and the cursor has moved past it. Quote the code lines responsible (`holdings-pipeline.js` ~197, ~238–240). Verdict: confirmed / refuted / inconclusive.
- **D2 backlog ("latest month only" lever):** per qualifying ETF, how many N-PORT months are newer than its newest complete stored month. Stored side from `fund_snapshot_monthly` only (small table; no `fund_holdings_monthly`). Filing side from SEC: read-only HTTPS GETs to `efts.sec.gov` / `www.sec.gov` with a descriptive `User-Agent`, ≤ 5 requests/second, **≤ 300 requests total**, the same EFTS query the pipeline uses (`holdings-pipeline.js` ~210). Deliver: distribution of months behind, total fund-months pending, and the write cost of "all pending months" vs "latest month only" vs "latest + previous" at 11 and at 6–7 writes per row.
- **D3 concentration ("cap the giant funds" lever):** for the 4 largest funds by rows, one month each (one query per fund, ≤ 15k rows each, estimate first): share of weight held by the top 100 / 250 / 500 / 1,000 holdings, and rows saved per pass at each cap. If a fund-month exceeds 15k rows, use the next largest fund.
- **D4 summary table:** for each lever (cursor fix, cost cut, more days, tiering, latest-only, cap) — writes per full refresh, weeks to current for top-50 and for all, and what the user loses, using DATA + DATA2 numbers. Label estimates as estimates.

## Allowed / prohibited
Allowed: the read rule; the SEC GETs in D2; read any repo file; write `claude/packets/MA-DEC-ASSESS.DATA2_Report.md` (helpers in the session scratchpad, outside the repo); `dispatch.mjs end`. Prohibited: any D1 write, `--file`, state-changing `PRAGMA`, deploys, secrets, `.env*`, git writes, other files, subagents, any network beyond `wrangler`→D1 and the D2 SEC GETs.

## Stop gates
Lock; HEAD ≠ origin; read-rule items 2, 4 or 5; time window. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Query ledger (query, estimate, plan, actual rows_read, time, running total); Parts A–D; D4 lever table; ranked findings delta vs DATA §6; totals vs budget; non-actions. Then `end`.
