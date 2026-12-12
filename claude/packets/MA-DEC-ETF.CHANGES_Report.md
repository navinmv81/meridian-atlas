# MA-DEC-ETF.CHANGES — Report (run r-20261212T095722Z-9161, Sat 12 Dec 2026)

```text
PACKET:   MA-DEC-ETF.CHANGES · Control v1 (94f82d38…5086) · Task v1 (2a2b6174…e774)
LANE:     Engineering Lead (ETF domain), interactive Claude Code via LANE_OPENER_v4.md (fc17f98b…b707)
BASE:     1d58e8f36d03dfc85b9e6ab69185bf22725323c6 (= origin/December-2026 at start)
OUTCOME:  Built and measured. Changes, Overlap and Compare each read every fund-month once (≤ 20,001 rows per month).
          On the production-sized fixture the answers are byte-identical to 1d58e8f.
          Build only: no deploy, no live call to the three routes, 0 D1 reads (item 4 live EXPLAINs → the review).
```

## 1. Preconditions (Task step 1)
- No `.git/*.lock`. Branch `December-2026`. HEAD = `ls-remote origin refs/heads/December-2026` = `1d58e8f36d03dfc85b9e6ab69185bf22725323c6`.
- All 14 pins match (`shasum -a 256 -c`). The Control and Task SHA-256 values match `_Status.json`.
- `dispatch.mjs check` listed exactly one eligible packet, `MA-DEC-ETF.CHANGES`, with nothing running. `begin` printed `BEGIN MA-DEC-ETF.CHANGES run r-20261212T095722Z-9161`.

## 2. What changed — `App/ETF Refresh/src/index.js` (meridian-proxy)
**One holdings statement per call replaces the quadratic ones.** Each fund-month becomes a `MATERIALIZED` CTE read from `idx_holdings_series_month (series_id, report_month)` with `LIMIT 20001`. Everything else runs over those CTEs:

- **Matching.** The CUSIP match and the name match are two separate equality joins (`UNION ALL`), or uncorrelated `NOT IN` sets. The matched month is reached through an automatic index on `cusip` or `security_name`.
- **No cross-column `OR`.** None remains in any join or `EXISTS`, and there are no correlated subqueries.
- **No `idx_holdings_cusip`.** The new statements never use it (C-5: the January drop list is unaffected). The tests check this.

| Route | Before (1d58e8f) | After |
|---|---|---|
| `/api/etf-changes` (`:813`) | 3 statements: new and exited (correlated `NOT EXISTS … cusip = … OR (cusip IS NULL AND name = …)`), weight changes (self-`JOIN … OR …`) | `CHANGES_SQL` (`:71`): one statement, rows tagged `n`/`x`/`w`, plus a `z` row with the month sizes |
| `/api/etf-overlap` (`:878`) | shared self-`JOIN … OR …`; country self-`JOIN` on country (also rows A × rows B); 2 totals reads | `OVERLAP_SQL` (`:109`): shared, country and totals in one statement |
| `/api/etf-compare` (`:951`) | per fund: top10, countries and concentration (3 reads of the month); per pair: self-`JOIN … OR …` | `compareSql()` (`:131`): one statement for all funds and pairs. The month pick, the header and the per-pair `etf_master` lookups are unchanged |

**Matching semantics are unchanged.** Changes and weight changes treat `''` as a CUSIP; Overlap and Compare do not; `000000000` and `NULL` fall back to the name, exactly as before.

**The answers are reproduced to the last bit.** That includes 1d58e8f's implicit rules, which were found empirically on SQLite 3.51 and are now pinned by tests:
- Rows arrive in id order. `ORDER BY … LIMIT` keeps ties in id order.
- `ORDER BY` after a `GROUP BY` puts ties in **descending** group-key order. The tie test fails with ascending order (checked).
- Bare columns of a `GROUP BY` with no aggregate come from the group's first row.
- Weight-change bare columns come from the first row that reaches `MAX(p.weight_pct)`, the query's last min/max aggregate.
- Compare's pair sum is a window `SUM` in the old (a.id, b.id) order.
- **Country overlap** (1d58e8f sums a.weight over every (a, b) pair) is computed as Σ a.weight × n(b). Each weight is split (Veltkamp, 2^15 + 1), so every product is exact and `SUM` (KBN) rounds the exact total. A plain `a.weight × n` differed from 1d58e8f in the last digit; that diff was found and fixed.
- Pairs are `MATERIALIZED`. Without this, the planner traded the window's sort for a nested scan of the second month, which is quadratic in temp space. That plan was caught in the local `EXPLAIN` and fixed, and the tests now assert that every pair join is `SEARCH y USING AUTOMATIC … INDEX`.

**Guard (`DIFF_MAX_ROWS = 20000`, `:47`).**
- If either month has more than 20,000 rows, nothing is compared. The read still stops at 20,001 rows per month.
- **Changes:** the existing fields (empty lists), plus `too_large: true`, `limit: 20000` and `reason` ("X has more than 20,000 holdings in a month — too many to compare here.").
- **Overlap:** the same fields, plus `error` = `reason`, so `ma-etf.js` shows the sentence. Totals are reported as 0.
- **Compare:** the over-limit fund gets `too_large`/`reason` with empty `top10`/`countries` and `concentration: null`. Pairs that include it are omitted; the other funds are answered normally.
- **Why 20,000:** it is above the largest fund served (BND ≈ 17.4k), so no current fund is refused. At the limit the measured cost is bounded, about 2 × 20,001 persistent rows per month pair. In node:sqlite the full-size BND call takes ≈ 0.13 s of SQL and ≤ 1.4 ms of Worker JS (§3).
- Response shapes are additive: no existing field was removed or renamed.

## 3. Measurement (item 3) — production-sized fixture
**Fixture** (`tests/fixtures/etf-changes/fixture.mjs`): live DDL (CR §3 index set), node:sqlite, seeded.

| Fund | Month 2026-05 | Month 2026-06 |
|---|---|---|
| BND | 17,700 | 18,396 |
| AGG | 13,600 | 14,132 |
| MBB | 11,500 | 11,948 |
| SML | 32 | 34 |

- BND and AGG share ≈ 13k CUSIPs.
- Every month carries duplicate CUSIPs, `000000000`, `NULL` and `''` CUSIPs, repeated and `NULL` names, name-only ↔ CUSIP switches, weights ≤ 0, `NULL` countries, and quantised (tied) weights.

**Method** (`tests/fixtures/etf-changes/measure.mjs`):
- Each statement a route call sends is re-run once in the `sqlite3` shell (3.51.0) with `.scanstats on`. `rows=` is SQLITE_SCANSTAT_NVISIT: rows visited per plan loop, counted before residual `WHERE` terms.
- **persistent** = loops on `fund_holdings_monthly` / `etf_master` / `fund_snapshot_monthly` b-trees. This is what D1 bills as rows read.
- **temp** = loops over CTEs, subqueries and automatic indexes. Whether D1 bills these is still not established (ETF.EXPOSURE.REVIEW).
- JSON is compared old vs new byte for byte. Times are in-process node:sqlite; "JS" = wall − SQL time, the part a Worker pays as CPU.
- Raw output: `measure.json` sha256 `ea7d22a0…9e51` (scratch, not committed; rerun with the script).
- A first run counted 0 for the holdings reads: the shell evaluated `'2026-06'` as 2020. The quoting is fixed, and both the script and the test now fail if fewer rows are counted than the months hold.

| Call | Month rows | Old rows read | **New rows read** | New temp | Target 2×+100 | ≤ target | JSON identical | Old ms | New ms | New JS ms |
|---|---|---|---|---|---|---|---|---|---|---|
| /api/etf-changes?symbol=BND | 36,096 | 666,669,999 | **36,101** | 477,083 | 72,292 | yes | yes | 56177 | 128 | 1.4 |
| /api/etf-changes?symbol=AGG | 27,732 | 392,836,816 | **27,737** | 354,658 | 55,564 | yes | yes | 32026 | 90 | 0.4 |
| /api/etf-changes?symbol=MBB | 23,448 | 280,966,963 | **23,453** | 295,345 | 46,996 | yes | yes | 19921 | 69 | 0.4 |
| /api/etf-changes?symbol=SML | 66 | 2,332 | **71** | 775 | 232 | yes | yes | 1 | 1 | 0.2 |
| /api/etf-changes?symbol=BND&meta=fc | 36,096 | 666,670,000 | **36,102** | 477,083 | 72,292 | yes | yes | 57300 | 126 | 0.7 |
| /api/etf-overlap?a=BND&b=AGG | 32,528 | 497,176,558 | **32,534** | 620,668 | 65,156 | yes | yes | 57224 | 110 | 0.7 |
| /api/etf-overlap?a=AGG&b=BND | 32,528 | 497,525,430 | **32,534** | 620,473 | 65,156 | yes | yes | 57288 | 115 | 0.9 |
| /api/etf-overlap?a=BND&b=MBB | 30,344 | 420,349,990 | **30,350** | 481,825 | 60,788 | yes | yes | 39881 | 73 | 0.5 |
| /api/etf-overlap?a=MBB&b=SML | 11,982 | 811,934 | **11,988** | 168,932 | 24,064 | yes | yes | 77 | 16 | 0.2 |
| /api/etf-overlap?a=SML&b=AGG&meta=fc | 14,166 | 932,822 | **14,174** | 199,241 | 28,432 | yes | yes | 105 | 29 | 0.2 |
| /api/etf-compare?symbols=BND,AGG | 32,528 | 256,993,354 | **32,538** | 638,393 | 65,156 | yes | yes | 25883 | 76 | 0.6 |
| /api/etf-compare?symbols=BND,AGG,MBB | 44,476 | 641,428,894 | **44,494** | 1,032,034 | 89,052 | yes | yes | 56885 | 126 | 0.4 |
| /api/etf-compare?symbols=SML,MBB&meta=fc | 11,982 | 430,274 | **11,992** | 202,584 | 24,064 | yes | yes | 41 | 27 | 0.3 |

("Month rows" for Changes = both months of the fund; for Overlap and Compare = each fund's served month. The constant +5…+18 is the `etf_master`, header and month-pick reads.)

- **Persistent rows:** every new call reads its months once plus a constant, ≈ ½ of the target and ≈ 18,000× less than the old call for BND. The old figures match the live evidence in order of magnitude (DML-1212-2: 467M / 333M / 61M rows over 6 / 5 / 1 calls).
- **If D1 also bills temp rows:** a call would cost persistent + temp, up to ≈ 0.51M (BND Changes) and ≈ 1.08M (3-fund Compare), i.e. ≈ 7–14× the month rows. That is still ≈ 600× less than now, but **above the 2× target**. This is the one open reading of the target. Settle it in the review or on the first post-deploy call with `meta.rows_read` for one Changes call on BND: ≈ 36k → temp not billed; ≈ 0.5M → billed.
- **CPU:** Worker JS per call is ≤ 1.4 ms (Free plan limit 10 ms CPU). The SQL itself runs in D1 (≈ 0.13 s locally for BND, versus 20–57 s for the old SQL that hit D1's "exceeded its CPU time limit" on 12 Dec).

## 4. EXPLAIN on the live schema (item 4)
**Not run: EXPLAIN in the review.** The Task allows live EXPLAINs only on Mon 14 after 07:10Z, and this run was Sat 12. The work is done, so there was no wait. 0 D1 reads and 0 live calls in this run.

Locally (node:sqlite 3.51.2, live DDL), the plans for all 13 calls at fixture scales 0.02, 0.1 and 1 are:
- `SEARCH fund_holdings_monthly USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)` for every holdings access;
- no `SCAN fund_holdings_monthly`, no `CORRELATED`, no `idx_holdings_cusip`;
- every pair join is `SEARCH y USING AUTOMATIC [PARTIAL] COVERING INDEX (cusip=? | security_name=?)`.

**For the reviewer's live EXPLAIN (render from `CHANGES_SQL` / `OVERLAP_SQL` / `compareSql`):**
1. D1 must accept `AS MATERIALIZED`, window functions and `?NNN` parameters.
2. D1 must still choose automatic indexes for the pair joins (`automatic_index` on).
3. Settle the temp-row billing question (§3).

## 5. Tests (item 5)
- **New `tests/etf-changes.test.mjs` (7 tests).** The fixture runs at scale 0.1 plus a 20,400-row fund `BIG`.
  1. Fixture edge cases are present.
  2. Byte-identical JSON vs 1d58e8f for all 13 route calls.
  3. Tie order (hand-built equal weights, equal weight changes, equal country sums).
  4. Plans: one bounded statement per call; index seeks only; pair joins by automatic index.
  5. Rows read (`.scanstats`): ≥ month rows and ≤ 2 × month rows + 100.
  6. Guard: Changes, Overlap and Compare over the limit; the read stops at 20,001; the other funds in a Compare are still answered.
  7. Guard boundary: exactly 20,000 rows is compared.
- **Existing tests unchanged.** P3, P6, P10–P13 (`holdings-proxy.test.mjs`) and `holdings-uit-routes.test.mjs:59` pass without edits, because shapes and month logic are unchanged. No pinned test line was edited.
- **Suite:** `node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs` → **123/123** pass (116 before + 7 new).
- **Mutation check:** `PROXY_SRC=tests/fixtures/etf-changes/index-1d58e8f.js` → 1d58e8f **fails 3**: plans (correlated / no bounded statement), rows read (quadratic) and guard (no `too_large`). The equality tests pass, as they must against the reference itself.
- **Other mutations:** ascending tie order fails the tie test. Plain `a.weight × n` country sums fail equality at full size. Non-`MATERIALIZED` pairs fail the plan test.

## 6. Files (one commit on 1d58e8f)
- `App/ETF Refresh/src/index.js` — sha256 `9493c0ce…491d`
- `App/ETF Refresh/tests/etf-changes.test.mjs` — `7bca3854…fcf8`
- `App/ETF Refresh/tests/fixtures/etf-changes/fixture.mjs` — `08b71d9e…7b03`
- `App/ETF Refresh/tests/fixtures/etf-changes/measure.mjs` — `965b3802…d56a`
- `App/ETF Refresh/tests/fixtures/etf-changes/index-1d58e8f.js` — `a0c1bc42…dea`, byte copy of 1d58e8f's `src/index.js`, the reference for the equality tests (precedent: `fixtures/uit-writer-f099080/`)
- This Control, Task and Report, and the 14 pinned Main Lane records, unedited (re-verified before commit).
- Not committed: `MA-DEC-ETF.CHANGES_Status.json` (not in the allowed paths; dispatcher-owned).

## 7. Consequences (C-5) and follow-ups for the Main Lane
1. **Deploy:** the release's meridian-proxy deploy (S5) carries this change. Nothing was deployed here.
2. **Runbook v5:** S0.10, S5 and P1–P3 can call `/api/etf-changes`, `/api/etf-overlap` and `/api/etf-compare` again only on the new code. Per-call budget ≈ 2 × month rows (BND ≈ 36k persistent; up to ≈ 0.5M if temp is billed), with stop-on-first-500. **Never call them on the old proxy (`9253b611`).**
3. **Daily budget:** even bounded, BND Changes costs ≈ 36k rows per call, so about 140 calls/day would use the 5M read limit (about 10 if temp is billed). The routes have no edge cache or meter. That is a separate packet (cache / meter like `/api/etf-exposure`), not done here.
4. **January drop list:** unaffected; `idx_holdings_cusip` is not used.
5. **Front end (`ma-etf.js`, unchanged):** Changes ignores `too_large`, so an over-limit fund shows "None" lists; Compare shows empty top10 for it. Overlap shows the reason via `error`. No current fund is over the limit; a front-end wording follow-up is optional.
6. **Engine-version note:** the equality proof is on SQLite 3.51 (KBN `SUM`, tie behaviour). D1's engine version is not checked here. The review's live EXPLAIN confirms the plan shape but not tie order; results differ only on exact ties.
