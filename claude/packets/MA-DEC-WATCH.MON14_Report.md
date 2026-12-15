# MA-DEC-WATCH.MON14 — Report (Control v1, Task v1)

Run `r-20261214T071551Z-93ea` · Ops/Tech-Ops analyst · interactive Claude Code via LANE_OPENER_v4 · Mon 14 Dec 2026, 07:15–07:18Z.

## 0. Preconditions

- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = `origin/December-2026` = `a4a9087` (after `git fetch`).
- LANE_OPENER_v4 sha256 `fc17f98b…b707` matches the fixed line.
- Control v1 `64abbf4c…98ee` and Task v1 `7cbcfac9…948e` match `MA-DEC-WATCH.MON14_Status.json`.
- `dispatch.mjs check`: eligible = [MA-DEC-WATCH.MON14], running = [].
- Time 07:15Z Mon 14: after 07:10Z and outside the 11:40–12:10 and 17:40–18:10 windows.

## 1. Verdicts

| # | Item | Verdict |
|---|---|---|
| 1 | S-2 seed shells | **PASS.** Exactly 6 rows, every `ok` = 1. |
| 2 | Sun 13 holdings | **As expected.** `partial` at the 80k guard: 80,560 written, errors 0, cursor 169 → 171. The offset set is still N = 8, but its members changed (SPDW out, SPIB in). |
| 3 | Sun 13 FIRDS | **PASS.** LaunchAgent loaded, not paused. `success` at 11:02:04Z. `firds_ref_refreshed` was 859 (usually 67–108; noted). |
| 4 | Mon 14 entities-seed | **PASS.** `success` with 4/4 steps, 04:00:05 → 04:05:13Z. |
| 5 | Weekend heavy-route queries | **None since the Sat 12 overrun.** The three `/api/etf-changes` statements have the same run counts and row totals as the 09:14Z Sat 12 snapshot. No Overlap or Compare statement is in the top 15. |
| 6 | `d1-today` | 1,001,516 rows read / 36,034 written (36 % of the write cap). The figure was the same before and after this run because the analytics lag. |

**C-5 escalation:** not triggered. No Sunday holdings or FIRDS run failed, and S-2 has no `ok` = 0. Two side findings for the Main Lane are in §8 (not C-5 triggers).

## 2. Item 1 — S-2 (one `--command`, the v1 report §5 statement unchanged)

At 07:16:32Z the statement returned 6 rows and read **30 rows**:

| entity_id | normalized_name | lei | cik | iem | exposure | q_status | q_isin_hint | ok |
|---|---|---|---|---|---|---|---|---|
| 748876 | CHEESECAKE FACTORY INC/THE | NULL | NULL | 0 | 0 | pending | NULL | 1 |
| 762877 | GLADSTONE INVESTMENT | NULL | NULL | 0 | 0 | pending | NULL | 1 |
| 756869 | OTP BANK NYRT | NULL | NULL | 0 | 0 | pending | NULL | 1 |
| 758291 | TAIWAN SEMICONDUCTOR CO | NULL | NULL | 0 | 0 | pending | NULL | 1 |
| 752980 | TAIWAN SEMICONDUCTOR MANUFACTURING CO | NULL | NULL | 0 | 0 | pending | NULL | 1 |
| 769962 | TSMC | NULL | NULL | 0 | 0 | pending | NULL | 1 |

- This matches the replica expectation of 6 rows after the seed, all `ok` = 1 (C-3: this is the first real occurrence, and it agrees).
- **Disclosure:** the statement was issued twice. The first run (07:16:20Z, 30 rows read, `success`) returned the same results, but my own `tail` cut its displayed output. I re-issued it unchanged once, to capture the full result. That was not a retry after an error. Both runs are in the ledger (§7).
- The query does not return creation time. That these 6 shells were created by today's 04:00 seed rather than by an earlier writer is inferred, not read.

## 3. Item 2 — Sun 13 `cf.meridian-holdings` (old code, 80k guard)

**End event:** `partial`, trigger `cron:0 4 * * sun`.
- Started 2026-12-13T04:00:03.081Z, ended 04:00:22.578Z (19,497 ms).
- `end_only` = 1: there is no start row, the same as on Sun 6.
- **rows_written 80,560**; items_attempted 20, progressed 2; cursor_before `169` → cursor_after `171`.
- metrics: errors 0, total_etfs 241, writes_today_before 0 → after 80,560.
- `per_etf`: SPAB 31,500 · SPDW 12,572 · SPEM 30,188 · SPIB 6,300 (sum 80,560 = rows_written).
- `next` begins SPEM, SPIB, SPLG, …

**Baseline:** Sun 6 (REHEARSAL.ONLINE §4) was `partial`, 80,737 written, errors 1, cursor → 169. This week is consistent with that, and errors fell from 1 to 0.

**State keys (key reads, 07:16:57–58Z).**

PK key read (9 read):
- `etf_offset` **171** (Sat 12 S0: 169)
- `hold_all_jobs` false
- `last_run_status` `running:171/241:partial:18`
- No `etf_cursor_series`, `etf_cursor_stall` or `etf_tier_state` key exists.

Offset keys (range read, 9 read):

| Key | Sun 6 / Sat 12 S0 | Mon 14 |
|---|---|---|
| AVEM 2026-05 | 3500 | 3500 |
| BND 2026-06 | 3500 | 3500 |
| BNDX 2026-07 | 3500 | 3500 |
| IGLB 2026-08 | 3500 | 3500 |
| MBB 2026-08 | 3500 | 3500 |
| ONEQ 2026-08 | 800 | 800 |
| SPAB 2026-09 | 3500 | **7000** |
| SPDW 2026-09 | 1600 | **gone** (completed: 12,572 writes) |
| SPIB 2026-09 | — | **700 (new)** |

- The count is still **N = 8**, but the set changed: SPDW is out and SPIB is in.
- For the COST migration this changes nothing in method, because N and the set come from the day's 1d/1a pre-check (af9b951). Any rendered artefact keyed to the Sat 12 set (for example the `cost-2-delete.N8.sql` scratch render) is now stale for SPDW/SPIB.
- SPEM wrote 30,188 rows and has no offset key, so it completed.
- The cursor moved 169 → 171 while SPAB is still partial (offset 7000). This is the known old-writer behaviour that strands a month, recorded as fact only.

## 4. Item 3 — Sun 13 FIRDS (local LaunchAgent, old path)

`App/Corporate Atlas/scripts/firds-seed-status.sh` (local, no D1):
- wrangler pinned 4.96.0 = installed 4.96.0.
- LaunchAgent `com.meridianatlas.firds-weekly-seed` **loaded**; plist present.
- Paused: **NO**.
- Last run: `2026-12-13T11:02:04.701Z | success | firds_instrument_reference:+64 entity_isin_map:+71 instrument_master:+64 entity_enrichment_queue:+0 entity_master:+51 firds_ref_refreshed:859`.

Log tail (last 5 lines, no secrets): weekly `success` on 15 Nov, 22 Nov, 29 Nov, 6 Dec and 13 Dec, all at ≈ 11:02Z.

The run is not reported to Ops: `ops_job_run` holds no FIRDS end event, as the Control expected.

**Note:** `firds_ref_refreshed` 859 is 8–13× the last five weeks (67–108). The run succeeded. Whether 859 is expected (for example after the 6 Dec cycle) was not investigated, because it is out of scope.

## 5. Item 4 — Mon 14 `cf.meridian-entities-seed`

`success`, trigger `cron:0 4 * * mon`.
- Started 2026-12-14T04:00:05.222Z, ended 04:05:13.662Z (308,440 ms).
- items 4/4, `steps_completed` 4, `end_only` 0.
- It fired on Monday, which confirms the MA-OCT-012 named-day fix again.

## 6. Item 5 — weekend D1 insights

Command: `wrangler d1 insights meridian-etf --sort-by reads --timePeriod 3d --limit 15 --json` (07:17:10Z; analytics only, not D1 rows). The 3-day window starts ≈ Fri 11 07:17Z, so it includes the Sat 12 morning overrun.

| Rows read (total) | Runs | Statement / route |
|---|---|---|
| 467,101,125 | 6 | `/api/etf-changes`, removed holdings (correlated `NOT EXISTS … OR`) |
| 332,983,826 | 5 | `/api/etf-changes`, added holdings |
| 60,795,010 | 1 | `/api/etf-changes`, weight-change self-join |
| 187,572 | 31,262 | `INSERT INTO entity_master … ON CONFLICT` (seed / FIRDS) |
| 117,053 | 9 | `SELECT DISTINCT report_month FROM fund_holdings_monthly WHERE series_id = ?` (avg 13,005) |
| 81,425 | 9 | stored-holdings body read (`/api/etf-holdings-stored`, avg 9,047) |
| 27,214 | 10 | entities-api exposure `EXP_SQL` (`WITH RECURSIVE e AS …`, avg 2,721) |
| ≤ 37,596 each | — | remaining 8 entries: enrichment, seed, FIRDS and etf-list reads |

**Finding:**
- The three `/api/etf-changes` rows show **exactly the same run counts (6 / 5 / 1) and row totals** as the Sat 12 09:14Z snapshot in `MA-DEC-GOLIVE_Report_stop2.md` §3.
- So the route ran **no further heavy statement** between that snapshot and now. That covers the D1 lockout until 00:00Z Sun 13, and all of Sun 13 and Mon 14.
- No Overlap or Compare statement shape appears in the top 15. The exposure statement is light (avg 2,721 rows).
- The `DISTINCT report_month` (9 runs) and stored-holdings (9 runs) reads are consistent with the Sat 12 S0 "proxy months" calls. They are not heavy.
- Limit: insights aggregate over the window and cannot be split at Sat 00:00Z. A query shape that was not in the top 15 by reads could exist, but would be below 3,420 rows total.

## 7. Item 6 — `d1-today` and query ledger

| Read | When (Z) | rowsRead | rowsWritten | readQueries |
|---|---|---|---|---|
| before | 07:16:10 | 1,001,516 | 36,034 | 27,388 |
| after | 07:17:36 | 1,001,516 | 36,034 | 27,388 |

The "after" figure is identical because of the Cloudflare analytics lag. The measured reads of this run (below) come from each statement's `meta.rows_read`.

| Statement | Estimate | Rows read |
|---|---|---|
| S-2 (run 1, display cut) | ≤ 200 | 30 |
| S-2 (run 2, captured) | ≤ 200 | 30 |
| `ops_job_run` EXPLAIN (`SEARCH … idx_ops_job_run_received (received_at>?)`) | 0 | 0 |
| `ops_job_run` ends since 2026-12-12T00:00Z (`phase='end'`, LIMIT 40) → 19 rows | ≤ 40 | 34 |
| `holdings_pipeline_state` PK keys | ≤ 15 | 9 |
| `holdings_pipeline_state` `offset_*` range | ≤ 15 | 9 |
| `d1-today` ×2 | 0 | 0 |
| `d1 insights` | analytics | 0 |
| **Total** | **≤ 2,000** | **112** |

No error and no read above 2× its estimate. 0 D1 writes.

## 8. Other end events since Sat 12 00:00Z (for the Main Lane, not C-5 triggers)

1. **`local.health-check` failed 3×**: Sat 12 at 12:00, 18:00 and 22:00Z, all `http_500` "sweep failed: 500". All three were received late, at Sun 13 08:00:11Z. They fall inside the Sat 12 D1 read lockout (≈ 09:14Z → 00:00Z Sun 13), which explains them. Every run from Sun 13 08:00Z on succeeded.
2. **Sun 13 06:00 `entities-enrich.phase1` was `skipped`, reason `budget`.** This was the same day as the 80,560-write holdings run. On Sat 12 and Mon 14 it ran (100 attempted, 0 ISINs populated). If the budget gate is meant to yield to Sunday holdings, this is expected.
3. **Other runs:**
   - `expbf` was `skipped` on Sat 12 (`empty_input`), Sun 13 and Mon 14 (`out_of_window`), which matches `SKIP_UTC_DAYS`. On Mon 14 `analytics_U` was 35,812.
   - `phase23` succeeded Sat 12 and Sun 13. On Mon 14 it was `partial`: phase3 processed 41, deferred 4.
   - `local.health-check` succeeded Sat 12 08:00 and Sun 13 08:00, 12:00, 18:00 and 22:00.

## 9. Non-actions

- Reads only: 0 D1 writes, no deploy, code edit, commit, push or secret.
- No `.env*` was read. FIRDS log lines were checked for secrets before quoting.
- No HTTP call to any proxy route. The only HTTP calls were the two `d1-today` GETs on `meridian-ops`.
- No subagents.
- The only file written is this report. No Status, board, Tower, LANE_OPENER or Main Lane record was edited.
- Scratch JSON outputs are outside the repo in the session scratchpad and are not committed.
