STOPPED AT GATE: D1 daily read limit exhausted at ≈09:14 London by /api/etf-changes (pre-existing); no production change made

# MA-DEC-GOLIVE — Report (run r-20261212T083917Z-641b, Sat 12 Dec 2026)

```text
PACKET:   MA-DEC-GOLIVE · Control v1 (b3ca28d0…f888) · Task v2 (995d577c…1ffc) · Runbook v4 @ 1d58e8f (39daa64c…b864)
LANE:     Go-live lane, interactive Claude Code via LANE_OPENER_v4.md (fc17f98b…b707)
OUTCOME:  Stopped on Founder / Main Lane instruction after the account-wide D1 read limit (5M rows/day) was exceeded.
          Go-live cancelled for today (Main Lane). No production change of any kind.
```

## 1. What ran

| Item | Result |
|---|---|
| Preconditions (Task step 1) | No `.git/*.lock`; branch `December-2026`; HEAD = `ls-remote` = `1d58e8f36d03dfc85b9e6ab69185bf22725323c6`; runbook, Control, Task and all four pins match; Sat 12 Dec. `af9b951` is an ancestor; D-3 diff = PREP2 stamp files + `docs/` only. |
| `dispatch.mjs begin` | `BEGIN MA-DEC-GOLIVE run r-20261212T083917Z-641b` at 08:39:17Z |
| Block 1 — S0 | Completed (all read-only), see §2 |
| D-8 sign-ins | Founder confirmed: GitHub Pages, Cloudflare, Zero Trust (meridian-ops app), Ops console |
| S0.11 Cases baseline | Not taken (Founder: take it from the console after S2; S2 never ran) |
| Founder "no break" instruction (09:07Z) | Not applied before 09:40Z: the Control's hard limit allows only S0 in Block 1; Founder chose to start Block 2 at 09:40Z. The wait was cancelled at the stop. |
| S0 refresh, S1–S18 | **Not run.** Pages not switched; no Worker deploy; no secret put; no D1 write; no LaunchAgent or Access change. Nothing to roll back. |

## 2. S0 results (Block 1, 08:39–08:50Z)

- **S0.3 suites:** green, same as REHEARSAL2 — Ops loop no FAIL (`ops-a` 41/41, `patch-rel` 8/8); ETF + UIT 116/116; Corporate Atlas 142 pass / 0 fail / 26 skipped (`gleif-reconcile-011`, environmental); bonds 149/149; factory 63/63; `boost-heartbeat-resilience` ALL PASSED; `firds-ops-seed` prints `(old path)`.
- **S0.4 rollback targets (unchanged, nothing deployed):** meridian-holdings `b12dc029-1da4-44be-925d-e459b8fc049b` · meridian-proxy `9253b611-341b-4c70-8e24-d2b3bc642553` · meridian-entities-api `e35d7c55-013f-4bf5-8bb2-a7d75fe60eca` · meridian-ops `d9c3c386-e6e1-45bd-afd9-26cc3a06d409` · meridian-entities-enrich `aa39edf6-6509-4931-9aef-b306c694fbec`. wrangler 4.96.0; `whoami` shows `workers_scripts` and `d1` write.
- **S0.5 hold:** boost Paused YES (flag 2026-12-02T19:36:39Z); `ops_job_pause` pause_id 4 open to 2027-01-15; FIRDS idle (last run 2026-12-06 success).
- **S0.6 d1-today, 08:42:31Z:** `rowsWritten` (W0) = **70**, `rowsRead` (R0) = **46,382**, readQueries 145.
- **S0.7 / S0.8a EXPLAINs:** E1–E5 as expected; no SCAN of `fund_holdings_monthly`; E4 `SCAN s` on the header table (expected, [COSTFIX.R] N2); 0 rows read each. Rendered delete `cost-2-delete.N8.sql` sha256 `3650dc9f279eb93fb58fe7890ac1f906bf1e632b74275dff4eb5911daaed4935` (render only, never applied).
- **S0.8:** `hold_all_jobs` false; `etf_offset` 169; `last_run_status` `running:169/241:partial:14`; no cursor/tier keys. 1c 8 keys (9 read); 1d `n_headers` 8, `n_header_keys` 8, `n_headers_without_key` 0, `n_keys` 8, **ok 1** (791 read); 1a 8 rows (750 read): AVEM 2026-05 · BND 2026-06 · BNDX 2026-07 · IGLB 2026-08 · MBB 2026-08 · ONEQ 2026-08 · SPAB 2026-09 · SPDW 2026-09. **N = 8.**
- **S0.9 R-EXP1 before:** SPY, QQQ, AGG, BND, MBB `newest_stored_month` all 2026-09.
- **S0.10 proxy months before:** stored months SPY 2026-09, QQQ 2026-06, AGG 2026-05, BND 2026-03, MBB 2026-05. `/api/etf-changes`: SPY `insufficient_data`; BND current 2026-06 / previous 2026-03; QQQ months null; AGG HTTP 500 "D1 DB exceeded its CPU time limit and was reset" (twice); MBB HTTP 500 "D1 DB is overloaded".
- **S0.12 bonds before:** `{"issuers":34,"linked":27,"unmatched":7,"finals":638}`, no `documents` key (first try 08:47Z HTTP 500 "Internal error", second 08:48:56Z 200 `x-fi-cache: miss`).

## 3. The read overrun

- **d1-today at 09:14:53Z:** `rowsRead` **890,893,907**, `rowsWritten` 70, readQueries 219 (Cloudflare analytics).
- **`wrangler d1 insights meridian-etf --sort-by reads --timePeriod 1d --limit 10`** (analytics only), top three:

| Rows read | Runs | Query (meridian-proxy `/api/etf-changes`, `App/ETF Refresh/src/index.js:686` ff.) |
|---|---|---|
| 467,101,125 | 6 | removed holdings: `fund_holdings_monthly p … NOT EXISTS (… c.cusip = p.cusip OR (c.cusip IS NULL AND c.security_name = p.security_name))` |
| 332,983,826 | 5 | added holdings: same shape, reversed |
| 60,795,010 | 1 | weight changes: self-join of `fund_holdings_monthly` on `cusip … OR security_name …` |

  Together ≈ 861M rows (≈ 67–78M per run). The `OR` in the correlated condition defeats the index, so cost grows with the square of a fund's holdings (BND ≈ 17k, MBB ≈ 11k). Next entries are ≤ 117k each.
- **Attribution (lane's record of fact):** the route and its query shape are pre-existing (live proxy `9253b611`, and still present in HEAD's `index.js`). Between ≈ 08:46 and 08:49Z this run called `/api/etf-changes` **11 times** as part of S0.10 (5 as prescribed for SPY, QQQ, AGG, BND, MBB, then 6 more while inspecting and retrying the 500s: AGG ×2, MBB ×1, BND ×1, SPY ×2). Reads were 46,382 at 08:42Z, immediately before those calls, and the insights run counts (6 + 5 + 1) are consistent with them. Other public traffic on the route cannot be ruled out from analytics alone. Runbook §4.1 budgeted all of S0 at ≈ 17k reads including "proxy months ×10"; S0.10 had no per-call read estimate and no stop rule, and the lane retried after the first CPU-limit 500 instead of stopping.
- Effect (DML-1203-1): every D1 query on the account fails until 00:00 UTC Sun 13, the live site included.

## 4. Follow-ups for the Main Lane (not acted on)
1. `/api/etf-changes` query shape (pre-existing; also in HEAD's proxy source): unbounded quadratic reads on large funds — production risk independent of the release.
2. Runbook S0.10 (and §5.1 / S15 P1/P3/P6 checks that use the proxy months): remove or replace the `etf-changes` calls, or give them a measured read estimate and a stop-on-first-500 rule, before any re-run.
3. Re-plan date (DML-1211-6 NO-GO → Sat 19) and a fresh S0 on that day; S0 values above are for the record only.
4. S0.11 Cases baseline was never taken.

## 5. Records
- Release scratch (outside repo): `~/MeridianAtlas-work/ma-dec-golive/` — `block1.txt`, `targets.txt`, `hold.txt`, `state-before.json`, `cost-1a.json`, `cost-1c.json`, `cost-1d.json`, `explain-E1…E5.json`, `cost-2-delete.N8.sql`, `rexp1-before.txt`, `proxy-months-before.txt`, `bonds-before.txt`, `d1-today-S0.json`, `d1-today-stop.json`, `insights-stop.json`.
- No Release Ledger rows, no CLAUDE.md change, no commit, no push (nothing shipped).
