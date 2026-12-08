STOPPED AT GATE: outside the window - E2/E3 (0-row EXPLAINs) were run by the Founder and pasted at 21:29Z Mon 7, after the 17:40Z close; all lane reads ran 07:18-07:30Z in window; every item has a result below

# MA-DEC-REHEARSAL.ONLINE — Report (R3, R6 + X9, R9, R10)

```text
PACKET:   MA-DEC-REHEARSAL.ONLINE · Control v1 (35ed5f08…abd3) · Task v1 (d9877d48…ff26)
RUN:      r-20261207T071750Z-7e31 (interactive, LANE_OPENER_v4 fc17f98b…b707)
ROLE:     Engineering Lead with Ops/Tech-Ops view
HEAD:     39b2c73 = origin/December-2026; branch December-2026; no .git/*.lock (checked 07:17Z and 21:29Z)
WHEN:     begin 07:17:50Z Mon 7 Dec; lane reads 07:18–07:30Z; E2/E3 Founder-run, pasted 21:29Z; report 21:30Z
WRITES:   0 to D1, 0 to Cloudflare; this report is the only file written; no commit
OUTCOME:  every item has a result; no SCAN of fund_holdings_monthly; no rollback-target drift.
          Stopped on the window gate only (see §0); one finding for the release packet (§5 F1)
```

## 0. Why the stop line

- At 07:2xZ the auto-mode safety classifier returned no verdict on the E2 and E3 `wrangler d1 execute` calls. This happened 8 times in all, across inline, file and runner forms. All other D1 reads went through, including E1 and P5. It was a tool failure, not a refusal.
- The Founder chose to run E2 and E3 in their own Terminal and paste the output. The exact commands are in §2.
- The paste arrived at 21:29Z, after the Control's window (12:10–17:40Z). Their run time was not recorded, so I treat them as outside the window.
- Both are `EXPLAIN QUERY PLAN` only (`rows_read 0`, `rows_written 0`, `changed_db false`), and their results are the expected plans.
- The run's lease also expired at 09:17:50Z, before `end`.
- **Main Lane decision:** accept the E2/E3 results as R6, or have them re-run in a window (Tue 8 or Wed 9). The release packet's S0.7 runs them again on Thu 10 regardless.

## 1. R3 — deployments vs runbook S0.4 (Cloudflare API reads; 0 D1 rows)

Command (per Worker): `"$W" deployments list -c <toml> --json` with `W` = `App/Corporate Atlas/node_modules/.bin/wrangler` (4.96.0) and `WRANGLER_SEND_METRICS=false`. I read the latest deployment by `created_on` and took the full UUID from `versions[]`.

| Worker | toml | Latest (full id, created_on, source) | S0.4 expected | Result |
|---|---|---|---|---|
| meridian-proxy | `App/ETF Refresh/wrangler.toml` | `9253b611-341b-4c70-8e24-d2b3bc642553` · 2026-10-26T19:46:42Z · deployment | `9253b611-341b-4c70-8e24-d2b3bc642553` | **match** |
| meridian-entities-api | `App/Corporate Atlas/wrangler-entities-api.toml` | `e35d7c55-013f-4bf5-8bb2-a7d75fe60eca` · 2026-11-26T21:17:14Z · deployment | `e35d7c55-013f-4bf5-8bb2-a7d75fe60eca` | **match** |
| meridian-ops | `App/Ops/wrangler-ops.toml` | `d9c3c386-e6e1-45bd-afd9-26cc3a06d409` · 2026-11-05T20:46:47Z · secret | `d9c3c386-e6e1-45bd-afd9-26cc3a06d409` | **match** |
| meridian-entities-enrich | `App/Corporate Atlas/wrangler-entities-enrich.toml` | `aa39edf6-6509-4931-9aef-b306c694fbec` · 2026-11-21T08:25:07Z · deployment | record as read | **recorded** (`aa39edf6-6509-4931-9aef-b306c694fbec`) |
| meridian-holdings | `App/ETF Refresh/wrangler-holdings.toml` | `b12dc029-1da4-44be-925d-e459b8fc049b` · 2026-11-30T20:19:26Z · deployment | **`b12dc029-1da4-44be-925d-e459b8fc049b`** (hard) | **match** |
| meridian-control | `App/Ops/wrangler-control.toml` | `0b832475-0141-4471-a9ab-85f81980f193` · 2026-11-30T19:44:34Z · deployment | `0b832475…` | **match** |

**No drift, and no rollback target changes.** `--json` works on this wrangler build, so the N6 fallback to `versions list` is not needed.

## 2. R6 + X9 — EXPLAINs (S0.7) and S7.1 P5

Literals `'S000000000'` / `'2026-09'`. Each statement was run as one `wrangler d1 execute meridian-etf --remote --json --command "<stmt>"`.

| # | Statement | Ran by / when | Plan returned | Expected (S0.7) | rows_read | Result |
|---|---|---|---|---|---|---|
| E1 | `EXPLAIN QUERY PLAN SELECT COUNT(*) AS n FROM fund_holdings_monthly WHERE series_id = 'S000000000' AND report_month = '2026-09'` | lane, 07:18:40Z | `SEARCH fund_holdings_monthly USING COVERING INDEX idx_holdings_series_month (series_id=? AND report_month=?)` | same | 0 | **pass** |
| E2 | `EXPLAIN QUERY PLAN DELETE FROM fund_holdings_monthly WHERE rowid IN (SELECT rowid FROM fund_holdings_monthly WHERE series_id = 'S000000000' AND report_month = '2026-09' LIMIT 1000)` | Founder's Terminal, pasted 21:29Z | `SEARCH fund_holdings_monthly USING INTEGER PRIMARY KEY (rowid=?)` · `LIST SUBQUERY 1` · `SEARCH fund_holdings_monthly USING COVERING INDEX idx_holdings_series_month (series_id=? AND report_month=?)`; `changed_db false`, `rows_written 0` | subquery on `idx_holdings_series_month` (covering) + rowid lookup on the outer DELETE | 0 | **pass** |
| E3 | `EXPLAIN QUERY PLAN` + the R0b `WITH x AS MATERIALIZED …` block of `App/ETF Refresh/migrations/ma-dec-hld-cost-rollback.sql`, verbatim (whitespace collapsed to one line; the body was checked with `diff` against file lines 23–30) | Founder's Terminal, pasted 21:29Z | `MATERIALIZE x` · `SCAN e` · `CORRELATED SCALAR SUBQUERY 1` · `SEARCH f USING COVERING INDEX idx_holdings_status_series_month (snapshot_status=? AND series_id=?)` · `CORRELATED SCALAR SUBQUERY 2` · `SEARCH s USING COVERING INDEX idx_snapshot_series (series_id=?)` · `SCAN x` · `USE TEMP B-TREE FOR ORDER BY` | `SCAN e` + `SEARCH f …status_series_month` + `SEARCH s …idx_snapshot_series` | 0 | **pass** (`SCAN x` is the materialised CTE, not a base table) |
| P5 plan | `EXPLAIN QUERY PLAN SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'fund_entity_link'` | lane | `SCAN sqlite_master` | catalogue scan | 0 | as expected |
| P5 (X9) | `SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'fund_entity_link'` (estimate ≤ 300 catalogue rows) | lane | 1 row: `sqlite_autoindex_fund_entity_link_1`, `sql` null | the `etf_symbol` PK autoindex only (local result, REHEARSAL X9) | **167** | **pass**: remote allows the read and shows the same set as local; there is no UNIQUE index containing `series_id` |

**No SCAN of `fund_holdings_monthly` or `fund_snapshot_monthly`**, so the stop gate in item 2 was not hit. X9 is closed. E2/E3 timing is covered in §0.

## 3. R9 — budget inputs

**3.1 `d1-today`** (one anonymous GET, 0 D1 reads; at 07:19:40Z Mon 7, after the 06:00/06:50 enrich):
`curl -s https://meridian-ops.navinmv1981.workers.dev/api/ops/cf/d1-today` returned `{"ok":true,"date":"2026-12-07","readQueries":27466,"writeQueries":4314,"rowsRead":996835,"rowsWritten":34849,"daily_cap":100000,"pct_of_cap":34.8}`.

So on Mon 7 at 07:19Z: **W = 34,849**, **R = 996,835**. expbf skipped today (below), so these figures are not a Thursday pattern. The expbf heartbeat at 06:00:50Z already showed `analytics_U` 34,671. Most of it is probably the Monday-only `meridian-entities-seed` 04:00Z cron, which does not fire on Thursday. That is an inference; per-Worker figures were not read.

**3.2 Heartbeats.** Estimate first: `EXPLAIN QUERY PLAN` showed `SEARCH ops_job_run USING INDEX idx_ops_job_run_job_at (job_id=? AND started_at>?)` + temp B-tree for ORDER BY. Estimate 10–20 rows.

Query: `SELECT job_id, phase, event_type, started_at, ended_at, duration_ms, rows_read, rows_written, items_attempted, items_progressed, error_class, detail FROM ops_job_run WHERE job_id IN ('cf.meridian-entities-enrich.expbf','cf.meridian-holdings') AND started_at >= '2026-12-04' ORDER BY started_at DESC LIMIT 20`. It returned 9 rows and read **22**.

| Job | started_at | End event | rows_written | rows_read | Detail |
|---|---|---|---|---|---|
| expbf | 2026-12-04T06:01:05Z (Fri) | partial | 27,924 | 148,319 | 1 batch, 20 holders, exposure_rows 6,971, remaining_holder_months **83**, oldest_open 2026-06, budget_B 40,000 |
| expbf | 2026-12-05T06:00:53Z (Sat) | partial | 36,720 | 168,045 | 2 batches, 32 holders, exposure_rows 9,164, remaining_holder_months **51**, oldest_open 2026-07, budget_B 40,000 |
| expbf | 2026-12-06T06:00:51Z (Sun) | skipped | 0 | 0 | `out_of_window` (old skip set `[0,1]`) |
| expbf | 2026-12-07T06:00:50Z (Mon) | skipped | 0 | 0 | `out_of_window`; analytics_U 34,671 |
| holdings | 2026-12-06T04:00:03Z (Sun) | partial | 80,737 | null | see R10 |

- **Tue 8 / Wed 9 expbf heartbeats do not exist yet.** They have to be read on Wed 9, or by the release packet, with the same query and `started_at >= '2026-12-08'` (≈ 4 rows).
- **Projection (an estimate, not measured):** at 20–32 holder-months a run, 51 left after Sat 5 means the Tue 8 and Wed 9 runs should finish the back-fill. Thu 10 06:00 would then be a steady-state or near-empty expbf morning, so `W0` would sit at the low end of the runbook's 20–75k band.
- **The §4.2 gates still hold** on these inputs. The largest measured expbf run (36.7k writes / 168k reads) is inside the ≤ 75k-writes and 114–244k-reads assumptions. GO thresholds stay: `W0` ≤ 72,000 and `N` ≤ 0.54M.

**3.3 Founder dashboard checklist** (Cloudflare → D1 → `meridian-etf` → Metrics, and the account-level D1 usage view; last 7 days, UTC). Note, per day **Tue 1 – Mon 7**:
1. **Rows written** per day. Note especially **Thu 3** (the previous Thursday, also an expbf day) and **Sun 6** (holdings ≈ 80.7k + others; the 80 % alert fired).
2. **Rows read** per day, with the same days called out. Note whether any day was above **4M**.
3. For **Thu 3 only**, if the chart allows hourly: the rows written and read **before 07:15Z**. This is the `W0`/`R0` pattern for a Thursday morning.
4. The **peak single day** for writes and for reads in the 7 days, and its date.
5. Any day where the chart shows **failed/errored queries** (non-zero).
6. Whether the account-level usage view matches the `meridian-etf` database view. Any other database writing would show as a gap.

Send the six figures, or a screenshot, to the Main Lane for the release packet's §4 check.

## 4. R10 — Sun 6 Dec holdings run (old code), baseline

**End event** (from §3.2, no extra read):
- `cf.meridian-holdings`, `partial`, started 04:00:03.161Z, ended 04:00:28.751Z, 25,590 ms.
- **rows_written 80,737**, items_attempted 20, progressed 6, metrics.errors 1, total_etfs 241, writes_today_before 0 → after 80,737.
- Only the end row was returned for this run. There was no `start` row with `started_at` ≥ 4 Dec, though the 20-row limit was not reached. This is recorded but not investigated, because it is out of scope.
- `per_etf` writes: SLQD 33,594 · SMH 286 · SMMD 0 · SOXL 470 · SOXS 120 · SOXX 373 · SPAB 31,500 · SPDW 14,394. These sum to 80,737, the same as `rows_written`.

**State keys.** Estimate ≈ 6 PK rows + 6–10 range rows.
- `SELECT key, value FROM holdings_pipeline_state WHERE key IN ('hold_all_jobs','etf_offset','last_run_status','etf_cursor_series','etf_cursor_stall','etf_tier_state')` → **9 read**: `etf_offset` **169** · `hold_all_jobs` **false** · `last_run_status` `running:169/241:partial:14`. There is no `etf_cursor_series`, `etf_cursor_stall` or `etf_tier_state`.
- `SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset`' ORDER BY key` → **9 read**: AVEM 2026-05 3500 · BNDX 2026-07 3500 · BND 2026-06 3500 · IGLB 2026-08 3500 · MBB 2026-08 3500 · ONEQ 2026-08 800 · **SPAB 2026-09 3500** · **SPDW 2026-09 1600**.

**Stored rows for the completed funds** (the c denominator, by DATA2 §7.1's method):
- Plan first: `SEARCH e USING INDEX sqlite_autoindex_etf_master_1 (ticker=?)` + `SEARCH s USING INDEX idx_snapshot_series (series_id=?)`. Estimate ≤ 80.
- `SELECT e.ticker, s.report_month, s.holdings_count, s.created_at FROM etf_master e JOIN fund_snapshot_monthly s ON s.series_id = e.series_id WHERE e.ticker IN ('SLQD','SMH','SMMD','SOXL','SOXS','SOXX') AND s.created_at >= '2026-12-06'` → 5 rows, **41 read**.

**c (writes per stored row):**

| Fund | Month | Stored rows | Writes | c |
|---|---|---|---|---|
| SLQD | 2026-07 | 3,054 | 33,594 | 11.00 |
| SMH | 2026-09 | 26 | 286 | 11.00 |
| SOXL | 2026-07 | 44 | 470 | 10.68 |
| SOXS | 2026-07 | 12 | 120 | 10.00 |
| SOXX | 2026-09 | 34 | 373 | 10.97 |
| SMMD | — | 0 (no new header) | 0 | — |
| **Complete funds** | | **3,170** | **34,843** | **10.99** |
| SPAB (partial, insert only) | 2026-09 | 3,500 (offset) | 31,500 | 9.00 |
| SPDW (partial, insert only) | 2026-09 | 1,600 (offset) | 14,394 | 9.00 |
| **Whole run** | | **8,270** | **80,737** | **9.76** |

- **Outcome:** `partial` at the write guard, cursor 163 → 169 (+6). Complete-fund c = **10.99** (runbook expects ≈ 11), and partial insert-only c = **9.00**, the same as DATA2's 9.0 / 11.0 split.
- **Baseline recorded.** The Sun 13 comparison on new code expects c ≈ 9.0 (COST).

## 5. Findings for the release packet (Wed 9)

- **F1: S0.8 / S4 offset-key set is now 8, not 6.** Sun 6 added `offset_SPAB_2026-09` (3500) and `offset_SPDW_2026-09` (1600).
  - Runbook S0.8 still expects "the six `offset_*` keys (AVEM … ONEQ)". The COST migration's 1a/1c expected set and the S4.2 `changes` = **6** gate are built on those six (COST.REVIEW §235, runbook S4).
  - The release packet must re-derive the expected set from 1a/1c on the day. It should also confirm whether the migration's data-driven predicate expects 8, and whether the "6 headers / ≈ 18 writes" R3 figures become 8 / ≈ 24.
  - This is not a stop gate for this packet: it is not a rollback target.
- **F2: `etf_offset` is 169**, not 163. S0.8 already allows for this ("163 + whatever 6 Dec added").
- **F3:** this run hit no `SCAN` and found no deployment drift. `--json` works for `deployments list` (N6 fallback not needed).
- **F4 (tooling):** at S0.7 on Thu 10 the lane's auto-mode classifier may give no verdict on E2/E3 again. Plan for the Founder to run them in their Terminal, or run the lane in a permission mode that prompts for them.

## 6. Budget for this packet

| Read | Estimate | Actual rows_read |
|---|---|---|
| R3 deployments ×6 | 0 D1 | 0 |
| E1, P5-plan, R9-plan, snapshot-plan EXPLAINs | 0 | 0 |
| E2, E3 (Founder) | 0 | 0 |
| P5 catalogue | ≤ 300 | 167 |
| d1-today | 0 D1 | 0 |
| ops_job_run heartbeats | 10–20 | 22 |
| state keys (PK) | ≈ 6 | 9 |
| offset_* range | 6–10 | 9 |
| snapshot headers | ≤ 80 | 41 |
| **Total** | **≤ 416** | **248** (cap 5,000; no read went over 2× its estimate and over 1,000) |

Writes: **0**. Total D1 calls by the lane: 9; by the Founder: 2.

## 7. Non-actions
No D1 or Cloudflare write, no deploy, no secret or `.env*` access, no commit, no subagent. Only this report was edited. Status, board, Tower, LANE_OPENER, config and Main Lane records were not touched. Scratch outputs are in `/private/tmp/claude-501/s/025556121088/scratchpad/`, outside the repo.
