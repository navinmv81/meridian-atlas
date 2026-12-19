# MA-DEC-D1TOOL.E1D.REVIEW — Report (Control v1, Task v1)

```text
PACKET:      MA-DEC-D1TOOL.E1D.REVIEW · dispatcher run r-20261219T084213Z-b684
EXECUTED BY: Independent reviewer (did not build 9bc023d or any earlier tool commit) — interactive Claude Code via LANE_OPENER_v4.md (sha256 fc17f98b…b707 verified)
CONTROL:     MA-DEC-D1TOOL.E1D.REVIEW_Control_v1.md  sha256 da3a56e415f2ba0f7b66b65226d97cf70436e16646de0aeb68b2825590fc9811 (verified)
TASK:        MA-DEC-D1TOOL.E1D.REVIEW_Task_v1.md     sha256 548a7663b39f5ac159e86a49f393bd60372f839d1babd3ce1b43b0a657d546f4 (verified)
BASE:        9bc023d27c3cd43db744f41776809069be7b1e26 = origin/December-2026 (local tracking ref; see §1)
PLAN:        tools/d1-measure/plans/e1d.json  sha256 6f57d312093ead760c12bb9cde13a942f63e03ebc1b38a2aa0be176a7b5aa815 (matches the Control)
VERDICT:     PASS WITH CONDITIONS — every condition is a run fact (R-1 … R-4); none needs a code or plan edit. e1d.json is safe to run today (Sat 19).
```

## 1. Preconditions (Task step 1): all passed
- No `.git/*.lock`. Branch `December-2026`. `git rev-parse HEAD` = `git rev-parse origin/December-2026` = `9bc023d27c3c…`.
  - **Note:** the Task asks for `ls-remote origin`; that is a network call to GitHub, and this Control forbids HTTP. I compared with the local tracking ref instead. The build report (§0 header) recorded `ls-remote` = `9bc023d…` straight after its push.
- Build report `MA-DEC-D1TOOL.E1D_Report.md` sha256 `527e29b08d589748…` ✓. `e1d.json` sha256 `6f57d312…a5aa815` ✓.
- Dispatcher: `eligible` = [MA-DEC-D1TOOL.E1D.REVIEW] only, `running` = []. `begin` printed `BEGIN MA-DEC-D1TOOL.E1D.REVIEW run r-20261219T084213Z-b684`.
- The fixture ledger `tools/d1-measure/test/fixtures/e1d-ledger/ledger.jsonl` and the real ledger `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger/ledger.jsonl` are byte-identical: both sha256 `321c57f1763e…5ad4`, 55 lines. The real ledger was only read.

## 2. Item 1 — the two diagnostics
**Read-only and index-only.** Both are `SELECT`-only (the dry-run reports "read-only, one statement"). Both start with E1′'s `lm` CTE filtered by `s.series_id = ?1`. They reach holdings only through `CROSS JOIN fund_holdings_monthly h ON h.series_id = lm.series_id AND h.report_month = lm.report_month`. That is the same access as `exposure-one-series`, which D1 planned on 18 Dec as `SEARCH h USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)` (`E-M0-E1p`). `etf_master` is reached only by `ticker =` (`sqlite_autoindex_etf_master_1`).
- Each has its own M0 explain first (`E1D-M0-diag-*`, 0 rows). The M-S1 forbid list (`SCAN fund_holdings_monthly`, `CORRELATED`) stops the plan before any read if D1 plans either one differently.

**Budgets cover cost.** `E1-p-APPLE-IVV` read **533** on the same month (507 rows). The diagnostics read the same header and month. Extra cost:
- `diag-tickers`: one `etf_master` seek per ticker group plus one for `m2`.
- `diag-name`: one seek per matching row (≤ 20 output rows, but the seek happens for every row passing the WHERE; a handful).
- Even if D1 counted the GROUP BY / ORDER BY temp b-trees as reads, each stays ≈ 1,100 or below. Budget 2,000 each; the after-call stop is at 4,000.

**They answer the question.** The shipped hit CTE (`App/ETF Refresh/src/index.js:493–503`) keeps a row only if all three hold:
```
JOIN etf_master m ON m.ticker = h.ticker
WHERE (UPPER(h.security_ticker) = ?1 OR UPPER(h.security_name) LIKE ?2)
  AND h.weight_pct > 0
```
- **`exposure-diag-tickers`** tests the join for the whole month:
  - `z.c2` = rows whose `h.ticker` has no `etf_master` row;
  - `g` = the ticker those rows carry, its length (shows trailing blanks) and the count with weight > 0;
  - `m` = `etf_master`'s own IVV row and its series_id.
- **`exposure-diag-name`** finds Apple by a broad `%APPLE%` or by CUSIP `037833100`. On each row it evaluates:
  - the name/ticker test (c7);
  - the weight (c3);
  - the join (c8).

  Whichever is 0 is the part that drops the row. It also reports the month (c6), so a served-month surprise would show too.
- **Limit:** if IVV's Apple row has a NULL or unrelated `security_name` *and* a different CUSIP, diag-name returns 0 rows. `diag-tickers` still covers the join question, and 0 rows is itself the answer "Apple is not identifiable in this month". This is acceptable.
- The kit test (`measure-kit.test.mjs`) checks agreement with the one-series statement (c7 = 1 ∧ c3 > 0 ∧ c8 = 1 ⇔ an `r` row) on the exposure fixture, including the trailing-blank ticker case.

## 3. Item 2 — `E1D-full-APPLE`
**It is the shipped statement, unchanged.** I rebuilt `EXPOSURE_STOCK_SQL` from `src/index.js` (`EXPOSURE_LM_CTE` substituted) and compared it with `statements/exposure-stock.sql`: identical (2,855 characters, trim-equal). The kit file's sha256 is `2ff39c2e…1f86`, the same statement explained as `E-M0-E1` on 18 Dec.
- `git diff ff3c3dd 9bc023d -- "App/ETF Refresh/src" App/ma-etf.js tools/d1-measure/*.mjs` is 0 bytes.
- The binds `APPLE INC`, `%APPLE INC%`, 50, 1000, 13000 are the route's: `exposureLikePattern`, the default limit 50, `EXPOSURE_TREND_MAX_HITS = 1000` (:463) and `EXPOSURE_TREND_CUSIP_MAX_ROWS = 13000` (:458).

**The projection basis is stated and ≥ the bound.** This is a first rung with projection = budget: the ledger holds no `exposure-stock` query (only the explain `E-M0-E1`). The dry-run printed `projection: budget 780,000 (no previous rung in the ledger)`.
- 780,000 ≥ 2.0 × 362,593 + 46,000 = 771,186.
- The tool's pre-call gates were read in `d1m.mjs:555–600`: window, id not in the ledger, `spent today + budget ≤ day cap`, per-step `d1_today_max_rows_read` 2,000,000 (`step.d1_today_max_rows_read ?? plan…`, :566–571), and projection ≤ budget.
- `require_rows` `r` ≥ 1 is present.

**Attempt to break the bound.** The bound comes from the D1 plan `E-M0-E1` (ledger out file `E-M0-E1.tree.txt`, tree sha `c08d14c0…`). Each part:

| Part | Lines | What caps it | Worst (estimate) |
|---|---|---|---:|
| `lm` | `SCAN s USING INDEX idx_snapshot_series` + `SEARCH f EXISTS … idx_holdings_status_series_month` | header rows: ≤ 744 fund-months (expo.json note) | ≈ 1,500 |
| `hit` scan | `SEARCH h USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)` per lm row | Σ newest served month ≤ 362,593 (D2 size bands, 245 series); 1.0513 per row measured twice | ≈ 381,200 |
| `etf_master` | `SEARCH m … (ticker=?)` per row passing WHERE | Apple-named hit rows only | small |
| `agg`, `tk`/`tn`/`tc` | `SCAN hit`, temp b-trees | |hit| (Apple rows in served months), and all three are empty if `agg.n > ?4` (1000) | small |
| `tcn` | `SEARCH c … idx_holdings_cusip`, `LIMIT ?5 + 1` | 13,001 | 13,001 |
| `cand` z | `SCAN tcn` (outer) → `SCAN tc` → `SEARCH z … idx_holdings_cusip`; `WHERE tcn.n <= ?5` depends only on the outer `tcn`, so it is tested before any z seek | 13,000 | 13,000 |
| `cand` x | `x.security_ticker = tk.k`, where tk = hit tickers with `UPPER(security_ticker) = 'APPLE INC'` | no ticker is "APPLE INC" (E0: `security_ticker='NVDA'` → 0 rows; tickers are symbols) | ≈ 0 |
| `cand` y | `UPPER(TRIM(y.security_name)) = tn.k` via `idx_holdings_security_name (<expr>=?)` | **not bound by any bind** — see R-2 | Y (1,012 for the exact name `APPLE INC`) |
| `tr` | `SEARCH t USING INTEGER PRIMARY KEY` per distinct cand id | |x ∪ y ∪ z| | ≤ 13,000 + Y |

- **Expected total:** ≈ 381,200 + 1,500 + 13,001 + 13,000 + 13,000 + 2Y ≈ **421,700 + 2Y**. With Y ≈ 1,012 that is ≈ 423,700, well under 771,186.
- **On this plan, the bound breaks only if Y > ≈ 174,000** (Apple-named rows across *all* months). The whole table is ≤ 744 fund-months (≈ 1.1M rows), and the exact name has 1,012. Not plausible.
- **It also breaks if Σ served holdings grows by more than ≈ 90%** (to ≈ 696,000 at 1.0513 per row). Holdings load on the Sunday cron (next Sun 20 Dec 04:00Z, after today), so this is not plausible today either.
- **The only real path above the bound is a different D1 plan** (R-1). Examples: `SCAN fund_holdings_monthly` in `hit`, or `etf_master` moved outside `lm`/`h`. Either would read on the order of the full table (≈ 1.1M) or worse.

## 4. Item 3 — the whole plan
- **No id collision.** The five `E1D-` ids do not appear in the real ledger (ignoring case; checked with a script against the 55 records). The dry-run against the identical fixture also says `step-id collisions: none`.
- **Worst case today ≤ 1,000,000.** 19 Dec ledger rows_read = **533** (`E1-p-APPLE-IVV`). Budgets 0 + 0 + 2,000 + 2,000 + 780,000 = 784,000. 533 + 784,000 = **784,533 ≤ 1,000,000** (computed). The tool's day-cap gate re-sums today's ledger before every call, so the diagnostics' actual reads count before b.
- **README change is documentation only.** `git diff ff3c3dd 9bc023d -- tools/d1-measure/README.md` adds 8 lines: one `plans/e1d.json` bullet under "Plans" (`@@ -102,6 +102,14 @@`). No code, no config, and no other line changed. Nothing reads the README.
- **Dry-run** (`node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/e1d.json --ledger tools/d1-measure/test/fixtures/e1d-ledger`): exit 0, `planned maximum … 784,000 rows ≤ day cap 1,000,000`. The dry-run path makes no HTTP call; `d1Today()`'s `fetch` is used only by `run()` (:568).

## 5. Item 4 — full suites (fakes only; `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` unset)
| Suite | Tests | Pass | Fail | Skipped |
|---|---:|---:|---:|---:|
| `tools/d1-measure/test` | 87 | 87 | 0 | 0 |
| `App/ETF Refresh/tests` | 248 | 248 | 0 | 0 |
| `App/ETF Refresh/uit/tests` | 13 | 13 | 0 | 0 |
| `App/Corporate Atlas/bonds/tests` | 149 | 149 | 0 | 0 |
| `App/Corporate Atlas/tests` | 168 | 142 | 0 | 26 |
| `App/Ops/tests` | 45 | 44 | 1 | 0 |
| `tools/factory/test` | 78 | 78 | 0 | 0 |

- The one failure is the known, pre-existing `[REL.GO M-2] docs/ mirror … → ["ma-etf.js"]`. `docs/` and `App/ma-etf.js` are unchanged by `9bc023d`.
- The totals match the build report: 87/87, and 261/261 for ETF Refresh + uit.
- `git status --porcelain` was identical before and after the suites.

## 6. Item 5 — verdict: **PASS WITH CONDITIONS** (run facts only; no code or plan edit)
- **R-1 (plan of b).** b's bound holds for D1's plan `E-M0-E1` (18 Dec 12:54Z, binds `NVDA`, tree sha `c08d14c0…`, `m_s1: []`). e1d.json has no explain of `exposure-stock` today, so the tool cannot check b's plan before it reads. A plan flip is the only path above the bound (§3).
  - Since 18 Dec there has been no schema or index change. The statement is byte-identical, and the WHERE terms on `h` are on `UPPER(…)` expressions, so the binds cannot change index choice.
  - Today's two M0 explains re-check the same two access paths (`idx_holdings_series_month`, the `etf_master` autoindex) right before b.
  - I judge the risk low. The Control did not require an explain for b, so this is not a plan defect.
  - **Run fact:** MEASURE.E1D records b's `rows_read` against 771,186. Above it, treat as a plan change and explain before any further `exposure-stock` call.
- **R-2 (name branch is data-bound, not bind-bound).** `tn` takes every distinct `UPPER(TRIM(name))` among hit rows matching `%APPLE INC%` (for example `APPLE INC.`, or any name containing the substring). `y` then reads every row of those names in all months. Only the exact `APPLE INC` (1,012) is measured.
  - It would need > ≈ 174,000 rows to break the bound, so it is safe today.
  - **Run fact:** record b's `rows_read − 1.0513 × Σ` as the measured tcn/cand/tr part. The Main Lane uses it, not the 41,000/46,000 allowance, for Exposure's reserve.
- **R-3 (b runs whatever a shows).** The diagnostics carry no `require_rows`, by design. If diag-tickers shows a systemic ticker mismatch, b still spends its full read (≈ 0.42M expected) and may stop on `require_rows` with no `r` row. That is within budget, and a 0-hit full read is itself a valid measurement.
- **R-4 (C-1 base check).** `ls-remote` was not re-run here (no HTTP). HEAD = local `origin/December-2026` = `9bc023d`. The build report recorded `ls-remote` = `9bc023d` after its push.

**Not a release blocker in this review's scope.** Whether an IVV join defect (if a confirms it) blocks 31 Dec is the Main Lane's call (E1D Control C-5).

## 7. Rules kept
- Wrote only this report. No commit, no code or plan edit, no D1, no wrangler, no HTTP, no secrets or `.env*`, no Status/board/Tower/LANE_OPENER/Main Lane records, no subagents, no in-session deviation.
