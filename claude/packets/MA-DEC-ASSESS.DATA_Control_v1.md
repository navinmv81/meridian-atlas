# MA-DEC-ASSESS.DATA — read-only data assessment: holdings freshness, exposure quality, dataset freshness — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-29 (for Mon 30 Nov – Tue 1 Dec)
EXECUTED BY:  ETF Product Lead (Part A) and Entities Product Lead (Part B) lenses, one session — interactive Claude Code via LANE_OPENER_v3.md
REVIEWED BY:  Main Lane verification; findings and options ranked at C1b (Wed 2 Dec)
APPROVED BY:  Founder — run spec Workstreams B, C, F (DML-1128-2); Start Approval in MA-DEC-ASSESS.DATA_Status.json
PACKET:       MA-DEC-ASSESS.DATA · Control v1 · usage class heavy (candidate for the reset credit) · write owner ETF PL — report only
```

## Read rules (hard)
Read-only `npx wrangler d1 execute meridian-etf --remote --json --command "<SELECT …>"` only. For every query: `EXPLAIN QUERY PLAN` first; **no scan of `fund_holdings_monthly`, `entity_exposure_monthly`, `instrument_master`, `instrument_entity_map`, `entity_master`** — only index-backed equality/range access on those; a full scan is allowed only on a table whose `COUNT(*)` (via its index or `sqlite_stat1`) is < 50k rows. Record `rows_read` from each result's `meta`. **Budget: ≤ 600k rows read in total**, stop at 500k and report. Not on Sunday; not 04:00–05:00Z; not in the freeze windows (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z). No writes of any kind.

## Part A — holdings (ETF PL)
- **HLD-01:** for every ETF in `etf_master`: newest stored month in `fund_snapshot_monthly` / `fund_holdings_monthly` (per-fund indexed lookups, batched), age in months vs the newest N-PORT period, rank. Deliver the **distribution** (histogram of ages, percentiles, count per bucket, list of the stalest 25), not just the mean.
- **HLD-02:** why the Sunday run stops at its write guard after 8–13 ETFs: per-ETF write cost from `ops_job_run` end-event details for the last 6 Sundays incl. **29 Nov** (`per_etf` entries), the guard values in `holdings-pipeline.js` (`DAILY_WRITE_LIMIT`, `MAX_BATCHES_PER_RUN`, `PIPELINE_BATCH_SIZE`), and how much of each run rewrites unchanged rows (compare stored vs incoming for a sample of ≤ 5 funds, indexed). Project the length of a full pass at current behaviour.
- **HLD-03:** 2–4 options to complete a pass within a target (sizing, splitting across days, prioritising by staleness/usage, skipping unchanged data), each with writes/day, pass length, compatibility with the 58k headroom rule, Sunday freeze, the 06:00 back-fill and the cron limit (4 of 5 used). Founder chooses at C1b.
- **HLD-04/05 input:** for SPY, DIA, MDY, QQQ: current keys in `fund_holdings_monthly`/`etf_master`/`fund_entity_link` (series_id NULL?), newest month, and what the permanent CIK path would need (source reading of `uit/` and the pipeline; no build).

## Part B — exposure and identity (Entities PL)
- **EXP-D1:** match-rate report across the supported ETFs from `fund_exposure_coverage` (and route logic in `entities-api.js`): identified / unmatched / cash-derivatives / not analysed, by weight and by count; distribution across funds.
- **EXP-D2 input:** which funds exceed the route caps (10,000 holdings / 128 KiB) — counts per fund via indexed lookups; cost/value sketch of a precomputed path vs a plain-reason message.
- **EXP-D4:** back-fill progress (`entity_exposure_monthly` coverage by fund-month via indexed counts, back-fill registry/pause rows in `ops_job_registry`/`ops_job_pause`, recent `ops_job_run` outcomes); projected completion date at the 40k cap.
- **EXP-D5:** near-duplicate entities: reuse the October 013 artifacts on disk (6 unsigned pairs, 101 three-way/OTP rows, 7 Filings-linked, 154 candidate pairs) and the +145 new FIRDS entities (8 Nov); probe **only** named candidates by indexed id/LEI/name lookups; confirm the Taiwan Semiconductor case. Propose a bounded first cleanup set (visible search/exposure duplicates first) with expected write count. **No merge, no write.**

## Part C — dataset freshness (AUD-04) and the coverage matrix input (spec §8)
For 13F, Filings, ETF holdings, entities/LEI, bonds, news: newest date and lag (indexed MAX/ORDER BY … LIMIT 1 or small-table scans), what is covered, known gaps. Table form, ready for the §8 matrix.

## Allowed / prohibited
Allowed: the read rules above; read any repo file; write `claude/packets/MA-DEC-ASSESS.DATA_Report.md` (and helper outputs under the session scratchpad, outside the repo); `dispatch.mjs end`. Prohibited: any D1 write, `wrangler d1 execute --file`, `PRAGMA` that changes state, deploys, secrets, `.env*`, git writes, other files, subagents, network beyond `wrangler` to D1.

## Stop gates
Lock; HEAD ≠ origin; a query plan shows a scan on a protected table (do not run it); 500k reads reached; any write would be needed. If you stop, the report stays in the repo with first line `STOPPED AT GATE: <reason>`.

## Output
Report: query ledger (each query, plan, rows_read, time); Part A, B, C findings; HLD-03 options table; EXP-D5 proposed set; totals vs budget; non-actions. Then `end`.
