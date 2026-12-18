# MA-DEC-D1TOOL.EXPO.REVIEW — Report (independent review of 7f649e7, desk only, no D1)

```text
PACKET:    MA-DEC-D1TOOL.EXPO.REVIEW · Control v1 (5a26a25e…cab3) · Task v1 (bf9db49a…0cc4) · run r-20261218T124130Z-3ec7
EXECUTED:  Independent reviewer (did not build 7f649e7 or any earlier tool commit), interactive Claude Code via LANE_OPENER_v4.md (fc17f98b…b707), 2026-12-18
BASE:      7f649e78867dc99b1e3260084c744bea2daaee26 = HEAD = ls-remote origin refs/heads/December-2026
VERDICT:   PASS — no condition needs a code or plan edit. The run facts for MEASURE v9 are in §6.
```

## 0. Preconditions (all hold)
- There is no `.git/*.lock`. The branch is `December-2026`. HEAD equals origin, at `7f649e7…` (full sha above).
- The build report `MA-DEC-D1TOOL.EXPO_Report.md` has sha256 `d1c93354d17cefe2…`, which matches the Control's prefix.
- `tools/d1-measure/plans/expo.json` has sha256 `27d7468ec97888fc8955e1f23f8b273a80df2537dfff7bcbafe0c56e0acae0b8`, which matches the Control.
- `dispatch check` listed only this packet as eligible, with nothing running. `begin` printed `BEGIN … run r-20261218T124130Z-3ec7`.
- No D1, no wrangler and no HTTP were used. The work was local tests, local SQLite and read-only file reads. No code or plan was edited, and nothing was committed.
- The Main Lane spot checks were re-checked, not relied on:
  - `git diff f8471a7 7f649e7 -- "App/ETF Refresh/src" App/ma-etf.js` is 0 bytes.
  - The commit's 16 files are all tool, kit, kit-test or packet-record files.
  - `d1m.mjs` has no `--file`; it sends `--command`.
  - The working tree under `tools/` and `App/ETF Refresh/` is clean against 7f649e7.

## 1. Pairs statements (Control item 1): **holds**
**Byte identity.** I checked this independently of the builder's test, with a direct prefix check on the kit files. Each new statement is its shipped statement's text up to and including the pairs CTE, byte for byte, with only the CTE list's trailing comma removed:
- `changes.sql` up to `pairs … LIMIT ?6)`;
- `overlap.sql` up to `pairs … LIMIT ?7)`;
- `compare-pair.sql` up to `pr … LIMIT ?7)`.

That text is followed by one aggregate `FROM <cte>`. The shipped kit statements (`changes`, `overlap`, `compare-pair`, `exposure-stock`) are byte-identical to `f8471a7`. They are generated from `src/index.js` through `loadProxy`, so they are the route's own text. The placeholder sets are identical (?1–?7 for Changes, ?1–?8 for the other two), so the bind order is the shipped one. The route's own bind is `index.js:1149`: series, current, previous, ROWS+1, ROWS, PAIRS+1, PAIRS.

**Join semantics, line by line.** These are the same text as shipped, so they are the same by construction. As shipped:
- **Changes.** The CUSIP branch takes x CUSIPs that are `NOT NULL` and not `'000000000'`. `''` counts as a CUSIP, so `''`×`''` rows pair. There is no weight filter. The name branch takes x CUSIPs that are NULL or `'000000000'`.
- **Overlap and Compare pair.** `''` is not a CUSIP and goes to the name branch. Both sides need `weight_pct > 0`, so NULL weights are excluded.
- NULL names never match, under SQL equality.

**Counts equal the shipped CTE on the local fixture.** I used my own formula, not the builder's nested loop: a GROUP BY product, Σ cnt_x·cnt_y per CUSIP plus Σ per name, with each kind's filters. I ran it on the etf-changes fixture (scale 0.04) plus three adversarial fund-months. Those fund-months had `''`×`''`, `''` with a zero weight, a NULL weight, a negative weight, `000000000` against the same name under NULL and a real CUSIP, duplicate CUSIPs, a NULL name with a `''` CUSIP, and a `000000000` row with weight 0.
- **137 cases** (Changes, Overlap, Compare pair): **0 mismatches**.
- The builder's own tests also pass. They check the count against a direct count at caps 1,400 and want−1, and check that `rows_fit AND pairs_fit` equals the shipped statement's own `fits.ok`, with both gate outcomes exercised.

**Gate equivalence.** The shipped gate is rows ≤ 700 on both sides, then COUNT(pairs) ≤ 1,400, with pairs stopped at 1,401. The count statement binds pairs LIMIT 40,001 but tests ≤ 1,400 in `pairs_fit`, so the boolean is the same. For months ≤ 700 rows, row LIMIT 20,001 and 701 read the same rows, so the pairs set is the same. The count is exact up to 40,000.

**Read-only and lint.** The kit test passes: `lintViolations` is empty, `checkReadOnlySingle` holds, and there are ≤ 5 compound terms. The dry-run renders each statement as "read-only, one statement".

**Budget against cost.** Each count's work is a **subset of the full statement already measured on the same fund-months**:
- **Changes.** The full statement counts `cur`×2 and `prv`×2 (`fits` plus the `z` row) and `pairs`×1, and then also runs `cur_c/_n`, `prv_c/_n`, `wc` and the `n`, `x` and `w` scans. The count does `cur`×2, `prv`×2 and `pairs`×1 only. The unused `cur_c…prv_n` CTEs are never referenced, so they are not built. Expected ≤ 22,287 (IVV) and ≤ 16,547 (VOO), against budgets of 23,000.
- **Overlap.** The full statement does `ha`×3, `hb`×3 and `pairs`×1, plus `sh`, `na/nb/ca/cb`. The count does `ha`×2, `hb`×2 and `pairs`×1. Expected ≤ 21,060, against a budget of 22,000.
- **Compare pair: not a strict subset** (R-2). The count adds one more `COUNT(ha)` and `COUNT(hb)` (≈ 1,026 rows) and drops `po` (a window over `pr`). It may come out near 7,554 in either direction, against a budget of 8,000. If it goes over, nothing stops: the overspend stop is at > 2 × budget = 16,000 (`d1m.mjs:522`), and this is that statement's only rung, so no later projection uses it.

## 2. Exposure steps (Control item 2): **holds**
- **M0 and alias-aware M-S1.** There are explains for E0-ticker, E0-name, E1′ and E1, plus the three pairs statements. They come first, with budget 0. `expo.m_s1` is identical to the draft `exposure.json`'s.
  - I ran `mS1(planNodes(EXPLAIN QUERY PLAN …), expo.m_s1, sql)` on every explain step's rendered SQL over both local fixtures (etf-exposure and etf-changes). It found **no hits** on any of the 7.
  - Negative controls: a tree with `SCAN h` against the E1′ text is caught (`h = fund_holdings_monthly in the statement`). So is a plain `SCAN fund_holdings_monthly` against E0.
- **E0 uses index seeks only.**
  - Locally, the ticker statement plans as `SEARCH fund_holdings_monthly USING INDEX idx_holdings_security (security_ticker=?)` and the name statement as `… USING INDEX idx_holdings_security_name (<expr>=?)`. Each also uses a temp B-tree for COUNT(DISTINCT).
  - Both indexes are in the live-schema migration (`ma-dec-hld-cost-0-live-schema.sql:55,59`). The name statement's expression, `UPPER(TRIM(security_name))`, matches the index expression exactly.
  - E0's own explains run before either E0 read, so a D1 plan that scans the table stops there. The builder's canned end-to-end test covers this.
- **E1′ is the shipped statement with nothing else changed.** `diff exposure-stock.sql exposure-one-series.sql` is exactly one added line, `AND s.series_id = ?6`, inside `lm`. `exposure-stock.sql` equals `EXPOSURE_STOCK_SQL` at f8471a7, and E1′ uses the route's binds 50 / 1,000 / 13,000.
- **E1 is out, and nothing can run it today.**
  - `expo.json` has no `exposure-stock` query, only the explain `E-M0-E1`.
  - Across all six plans, the only `exposure-stock` queries are in `exposure.json`, which is `runnable: false`. `d1m` refuses it (`d1m.mjs:415`, "marked not runnable (draft)").
  - The reasoning for leaving E1 out is sound: up to ≈ 725k at about 2 reads per row, and 206,333 + 159,100 + 725,186 > 1,000,000.
- **E0 and E1′ budgets (20,000 each) are evidence-based, with margin.**
  - E0 reads one index range plus the table rows for one ticker or one name across all months. That is a few thousand rows at most, even for "APPLE INC" across bond funds.
  - E1′ reads IVV's newest month (507 rows, about 1k reads) plus the NVDA-CUSIP and ticker rows across months through `tcn`, `cand` and `tr` (id seeks).
  - The budgets are the BUILD.REVIEW §6 caps. An overrun stops only above 40,000, which is still far inside the day cap.

## 3. Whole plan (Control item 3): **holds**
- **Steps and budgets.** 16 steps with unique ids. Budgets sum to **159,100** (recomputed).
- **Spend today.** Today's spend in the ledger is **206,333** (recomputed from `t_start` 2026-12-18), so the worst case is **365,433 ≤ 1,000,000**.
- **No id collisions.** The fixture ledger and the real ledger are **byte-identical**: sha256 `f94a21fbceb65e2197733ee98b8f87934b1a4a91a3bbc447c014b0bccfaf40e0`, 39 lines, read only. Neither has a step starting `E-`. No expo id appears in `ledger.jsonl` or `attempts.jsonl` (39 lines).
- **Every projection ≤ its budget** (dry-run, which the builder's test reruns):
  - First rungs are at their budget.
  - VOO is IVV's ratio × 1,037, and SPY is VOO's ratio × rows_in (≤ 1,400). Both are bounded by the subset argument in §1: at most 21.98 × 1,037 = 22,793 and at most 15.96 × 1,400 = 22,344.
- **SPY window is correct.**
  - `pick.window` is [400, 700], inclusive both ends (`pickSeries`, `d1m.mjs:374`). 700 is the shipped `DIFF_MAX_ROWS`; a 701-row month answers `too_large` on the route anyway.
  - `resolve-size` is the route's own served-month pick (two newest complete months). The route uses `monthList[0]` and `[1]` (`index.js:1142`).
- **SPY out of range stops before its pairs step.** No candidate, which includes a single served month, sets a stop at E-R-SPY (`d1m.mjs:550`). The run halts before `E-changes-pairs-SPY`. Because SPY runs last, nothing else is lost. The canned test covers this.

## 4. Suites and source (Control item 4)
| Suite | Result |
|---|---|
| `tools/d1-measure/test` | **73/73 pass** |
| `App/ETF Refresh/tests` + `uit/tests` | **258/258 pass** |
| Corporate Atlas + bonds + Ops + factory | **440 tests: 413 pass, 26 skipped, 1 fail.** The failure is the known `ops-a` "[REL.GO M-2] docs/ mirror → [\"ma-etf.js\"]", with the same counts as the build report. `ma-etf.js` is unchanged by 7f649e7, and `docs/` is regenerated by the release packet. |

`src/` and `ma-etf.js` are unchanged against f8471a7 (0-byte diff). `exposure.json` is unchanged and still the draft.

## 5. Verdict: **PASS**
None of the findings needs a code or plan edit. R-1…R-5 are run facts for MEASURE v9. N-1 is a nit for the record only.

## 6. Run facts for MEASURE v9
- **R-1 (the VOO gate).** `E-changes-pairs-VOO` runs only if `E-changes-pairs-IVV` reads **≤ 22,490**: 23,000 × 1,014 ÷ 1,037. Otherwise its projection stops the run before the call, and Overlap, Compare, Exposure and SPY are lost. The expected reading is well below this, because the count is a strict subset of the 22,287 full read (§1). If it does stop, that is the safe outcome, so report it rather than re-plan in-session.
- **R-2 (Compare pair).** `E-compare-pair-pairs-IVV-VOO` may read a little above its 8,000 budget, up to about 1k (§1). That is not a stop below 16,000 and affects no later projection. Record the over-run as it is.
- **R-3 (M-S1 on D1).** The local M-S1 checks are clean, but D1's planner can differ. A hit at `E-M0-E1` (the full-E1 explain, the 7th step) stops the run before E0, E1′ and SPY. That is the designed safe stop; record which node hit.
- **R-4 (confirm sizes).** Check that the count rows' `a_rows`/`b_rows` equal the rows_in literals: IVV 507/507, VOO 519/518, IVV vs VOO 507/519. For SPY, `a_rows`/`b_rows` can differ from the header `holdings_count` the pick used; record both.
- **R-5 (check before the first call).** The ledger must still be sha256 `f94a21fb…`, 39 lines, with 206,333 spent today. Stay inside the 12:10–17:30Z window; the tool also blocks 17:40–18:10Z.
- **N-1 (nit).** `zero_weight_pairs` counts `xw <= 0 OR yw <= 0`, so pairs with a NULL weight are not counted. That only matters for Changes, which has no weight filter. It is a diagnostic column only; `pairs` is unaffected.
