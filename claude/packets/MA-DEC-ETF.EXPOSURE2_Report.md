MA-DEC-ETF.EXPOSURE2 — Report: exposure read budget (b′), CUSIP trend bound (F1), smart apostrophes (F2) — build only

```text
PACKET:     MA-DEC-ETF.EXPOSURE2 · Control v1 (c510592a…c7c2) · Task v1 (24001730…d13d)
RUN:        r-20261204T184638Z-1884 · Engineering Lead (ETF domain rules) · interactive, LANE_OPENER_v4
COMMIT:     1e966fe843746ebc4e85c446802130da41fdde06 on 0d0ff32 · pushed · ls-remote December-2026 = 1e966fe
RESULT:     Built and tested. NOT deployed (deploys in go-live, meridian-proxy runbook step 4a).
REVIEWER:   MA-DEC-ETF.EXPOSURE2.REVIEW
```

## 1. Result in six lines

1. **(b′) metered miss budget** in `/api/etf-exposure`: misses only; PK read of `exposure_rows_YYYY-MM-DD` before compute; ≥ 1,500,000 → 503 + `Retry-After` to 00:00 UTC; else compute + one UPSERT of `meta.rows_read` (fallback 250,000). Fails closed on counter read **and** write errors.
2. **F1**: placeholder CUSIPs dropped; the CUSIP branch runs only when all its CUSIPs together hold ≤ 13,000 rows (counted with `LIMIT cap+1`). Review E3 case: **20,001 → 1** trend candidate.
3. **F2**: U+2018/U+2019/U+02BC → `'` before validation and keying (`L’OREAL` keyed `…/stock/L'OREAL/50/plain`).
4. **Gen `x1` → `x2`**; `x-exposure-cache` kept; `x-exposure-budget: <used>/<budget>` on misses (not stored in the cached copy).
5. **Golden 22/22 byte-equal** (golden file unchanged, sha256 `09d902e9…1899`). All suites green. Mutation: all 9 new tests fail on `0d0ff32`.
6. Live EXPLAIN (4 statements): **0 rows read, 0 written**; no SCAN of `fund_holdings_monthly`. Dry run: only `env.DB`; `wrangler.toml` unchanged.

## 2. Preconditions (Task step 1)

- No `.git/*.lock`. Branch `December-2026`. `git rev-parse HEAD` = `ls-remote origin refs/heads/December-2026` = `0d0ff326dfd22d42ff32111f3b1d6d88a72f8e91`.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` matches. `dispatch check`: eligible = [MA-DEC-ETF.EXPOSURE2], running = []. `begin` → `BEGIN MA-DEC-ETF.EXPOSURE2 run r-20261204T184638Z-1884`.
- Control `c510592a…` and Task `24001730…` match `_Status.json`. All 7 pins matched at start and again just before the commit (`b585f8a5`, `15185ea5`, `0a90cd06`, `a2bb6e33`, `0ebc2f19`, `2da0c1d0`, `d89ad5b3`).
- D1 call at 18:53:07Z on Friday, outside every freeze window.

## 3. What changed (`App/ETF Refresh/src/index.js`, the `/api/etf-exposure` route and helpers only; sha256 `fcc375b9…a141`)

### 3.1 (b′) metered miss budget

| Item | Built |
|---|---|
| Constants | `EXPOSURE_DAILY_ROWS_BUDGET = 1500000`, `EXPOSURE_ROWS_FALLBACK = 250000` |
| Key | `holdings_pipeline_state` key `exposure_rows_YYYY-MM-DD` (UTC date of the miss). `'exposure_rows_…' < 'offset_'`, so rollback R0's offset_ key range (from `offset_` up to the next prefix) never returns it (asserted in the test). No other code reads the table by a range that includes it: Ops health reads named keys and the `writes_today_` range; the Corporate Atlas and bonds scripts read named keys. |
| Hit | Unchanged: `cache.match` first; no meter call. |
| Miss, step 1 | `SELECT value FROM holdings_pipeline_state WHERE key = ?` (PK seek). Error or non-numeric value → **503**, `Retry-After: 60`, no compute. |
| Miss, step 2 | `used ≥ budget` → **503** `{ok:false,error:"busy: exposure search is resting until 00:00 UTC — try a recent search or later"}`, `Retry-After` = seconds to 00:00 UTC (min 1), `Cache-Control: no-store`, not cached, `x-exposure-budget: used/budget`. |
| Miss, step 3 | Compute (unchanged statements, plus `?5` for F1). |
| Miss, step 4 | One UPSERT: `INSERT … VALUES (?1, CAST(CAST(?2 AS INTEGER) AS TEXT), datetime('now')) ON CONFLICT(key) DO UPDATE SET value = CAST(CAST(value AS INTEGER) + CAST(?2 AS INTEGER) AS TEXT), …`. Adds the exposure statement's `meta.rows_read`, or 250,000 if `meta`/`rows_read` is absent. The no-data 404 path charges 1. The integer casts matter: JS numbers bind as REAL, which stored `'9.0'` before the cast. |
| UPSERT failure | **503**, nothing served or cached. The isolate then refuses all misses until 00:00 UTC (module-level latch), so it cannot keep computing unmetered. |
| Compute failure | Best-effort charge of the 250,000 estimate, then the route's existing 500 (never cached). |

**Writes per miss:** 1 UPSERT. The first miss of the day inserts (table row + PK autoindex entry ≈ 2 rows written); later misses update `value`/`updated_at` only. Neither column is indexed, so ≈ 1 row written. With D1's index-write accounting that is ≈ 1–2 per miss, inside the Control's ≈ 2–3. **Reads added per miss:** 1 (PK seek). Hits: 0.

**Stale keys:** one row per UTC day (≈ 30/month, ~60 bytes each). Not cleaned up in December, as the Control allows. A later ETF packet can drop keys older than N days with one PK-range DELETE.

**Overshoot:** the check runs before compute, so concurrent misses can all pass one under-budget reading. Worst case ≈ budget + (concurrent misses × ≈ 0.72M). With UI-driven traffic that is one or two calls.

### 3.2 F1 — CUSIP trend bound

- `tc` now also requires `cusip NOT GLOB '*[^0-9A-Za-z]*'` (alphanumeric only) **and** `replace(cusip, substr(cusip,1,1), '') <> ''` (not one repeated character: `000000000`, `999999999`, `AAAAAAAAA`, …). Length 9 is still required.
- New `tcn` = `COUNT(*)` of `(SELECT 1 FROM tc CROSS JOIN fund_holdings_monthly c ON c.cusip = tc.k LIMIT ?5 + 1)`. The check itself reads ≤ cap + 1 covering index entries.
- The `z` branch is now `z.cusip IN (SELECT k FROM tc WHERE (SELECT n FROM tcn) <= ?5)`. Over the cap, the IN list is empty and no seeks run.
- `?5 = EXPOSURE_TREND_CUSIP_MAX_ROWS = 13000` = 13 months × the 1,000-hit cap, the same bound the ticker/name branches have. Worst case for the CUSIP branch: ≤ 13,001 (count) + 13,000 (cand) + 13,000 (rowid fetch) ≈ 39k reads, against the ≈ 0.25M floor.
- **Why one shared cap, not a per-CUSIP cap:** a per-CUSIP limit (review's example of 5,000) can still cost up to 1,000 CUSIPs × 5,001 ≈ 5M reads in the count alone on a 1,000-hit term. A single shared cap bounds the whole branch.
- **E3 proof** (test `F1: the review's E3 case…`): 20,000 older rows sharing one CUSIP + one `TINYMATCH CORP` hit with it. The number of trend candidates (`cand`) the issued statement reads is **1** for both a placeholder (`999999999`) and a valid-looking shared CUSIP (`ABC123XY9`, over the cap). The same test against `0d0ff32` reports **20,001**.
- A valid CUSIP under the cap still feeds the trend (test `REALCO`; golden NVIDIA trend via `NVIDIA CORPORATION`/`67066G104` unchanged).

### 3.3 F2 — smart apostrophes

`params.get('stock').replace(/[‘’ʼ]/g, "'")` runs before trim, upper-case, validation and keying. `L’OREAL`, `l‘oreal` and `LʼOREAL` share the key `…/x2/stock/L'OREAL/50/plain` with `L'OREAL`. `O’REILLY` → 200, query `O'REILLY`. Other typographic quotes (`“ ”`) are still 400.

### 3.4 Cache generation and headers

`EXPOSURE_CACHE_GEN = 'x2'`. The response bodies are unchanged; only the keys change. `x-exposure-cache` is kept. `x-exposure-budget` is sent on every miss (200/404 and 503 when the meter was read). It is not stored in the cached copy, so hits never replay a stale meter. It is not in `Access-Control-Expose-Headers`, which is fine because it is for curl/release checks (as D9).

## 4. Tests

| Suite | Result |
|---|---|
| `App/ETF Refresh/tests/*.mjs` | **47 / 47** (etf-exposure 17, hld-cost-migration 6, holdings-cursor 16, holdings-proxy 7, ops-health 1) |
| `App/ETF Refresh/uit/tests/*.mjs` | 13 / 13 |
| `App/Corporate Atlas/tests/*.test.mjs` | 98 pass, 26 skipped (environment-gated, as before), **0 fail** |
| `App/Ops/tests/*.mjs` except `ingest-contract.mjs` | 19 / 19 |
| `tools/factory/test/*.mjs` | 79 / 79 |

**New tests (9):** under budget computes and adds `rows_read`; `meta` absent → 250,000; at budget (1,500,000) and over (2,400,000) → 503 + `Retry-After` (10800 at 21:00Z), only the counter read, nothing cached; just under → computes, then the next miss is refused; hit served when over budget and when the counter is unreadable, while a miss is refused with 503 and nothing is computed; UPSERT failure → 503, latch, recovery at 00:00 UTC; day rollover → new key, yesterday's exhausted budget no longer applies (`Retry-After: 1` at 23:59:59Z); F1 E3 (placeholder and over-cap); F1 placeholders ignored while a real CUSIP still works; F2 apostrophes.

**Existing tests adjusted (needed by the change; no assertion removed):**
- D1 call counts on a miss: 3 → 5 (stock) and 2 → 4 (country), adding the meter read and the UPSERT. A new assertion checks that a hit has no `x-exposure-budget` header.
- Key prefix `x1` → `x2`.
- `prepare()` throws everywhere → now **503**, because the meter read fails first (fail closed). The 500 path is kept with a new case: meter works, the exposure statement throws → 500, and the 250,000 estimate is charged.
- `bounded` test: the new CTE `tcn` was added to the allowed scans, and `c` to the holdings aliases that must be equality seeks. A new assertion checks that the CUSIP count is `SEARCH c USING COVERING INDEX idx_holdings_cusip (cusip=?)`.
- `holdings_pipeline_state` (the live table, `schema-phase1-holdings.sql`) was added to the exposure fixture schema and to `holdings-proxy.test.mjs`'s schema. Without it the route returns 503 by design, which is what broke 2 holdings-proxy tests on the first run.

**Golden:** `golden-daae367.json` unchanged (sha256 `09d902e9…1899`). It was regenerated from the **daae367** source with the updated fixture, and generated from the **new** source: both are `cmp`-identical to the committed file, 22 queries.

**Mutation (`PROXY_SRC` = `git show 0d0ff32:…/index.js`):** 13 of 17 fail, including **all 9 new tests**. The 4 that pass are golden, abuse guard, trend cap and D2, which are unchanged behaviour by design.

## 5. Checks

### 5.1 Live EXPLAIN (D1 `meridian-etf --remote --json`, one call at 18:53:07Z, statements taken from the new source constants with literals inlined)

| # | Statement | rows read / written | Plan |
|---|---|---|---|
| 1 | Meter read `exposure_rows_2026-12-04` | 0 / 0 | `SEARCH holdings_pipeline_state USING INDEX sqlite_autoindex_holdings_pipeline_state_1 (key=?)` |
| 2 | Meter UPSERT (250000) | 0 / 0 | empty plan (single-row VALUES insert, PK conflict check) |
| 3 | Stock `NVIDIA`, limit 50, caps 1000/13000 | 0 / 0 | as EXPOSURE.REVIEW #1, plus `MATERIALIZE tcn` → `SCAN tc` + `SEARCH c USING COVERING INDEX idx_holdings_cusip (cusip=?)`; `z` still `SEARCH z USING COVERING INDEX idx_holdings_cusip (cusip=?)` |
| 4 | Stock `A` (broadest) | 0 / 0 | identical to #3 |

No `SCAN` of `fund_holdings_monthly` or its indexes. The only SCANs are `s USING INDEX idx_snapshot_series` (as before) and the CTE/temp objects `lm`, `hit`, `agg`, `tk`, `tn`, `tc`, `tcn`, `cand`, `tr` and the subqueries. The local plan (node:sqlite) matches, except that `UNION USING TEMP B-TREE` is used locally and `MERGE (UNION)` live, as the review noted.

### 5.2 Dry run and config

`npx wrangler deploy --dry-run -c "App/ETF Refresh/wrangler.toml"` (wrangler 4.96.0): upload 96.98 KiB / gzip 21.05 KiB; bindings: `env.DB (meridian-etf)` only. `wrangler.toml` is unchanged (`git diff --quiet`). Bindings, vars and routes are unchanged, and there are no new secrets.

## 6. Notes for the reviewer and the release

- **N1 (release step 4a):** after the deploy, the first cold `stock=NVIDIA&meta=fc` miss shows `x-exposure-budget` with the actual `rows_read`. A cold `stock=A` miss next to it settles the review's temp-table question N1 for free. Expect `holdings_pipeline_state` to gain one `exposure_rows_<date>` row.
- **N2 (judgement call):** the Control says a write failure must fail closed. The UPSERT can only fail **after** compute, so a write failure costs one unmetered compute per isolate. That call returns 503 and nothing is served or cached, and the isolate latch stops any further misses there until 00:00 UTC. Other isolates each learn the same way: at most one compute per isolate per day while D1 accepts reads but refuses writes. Under the hard limit described in CLAUDE.md, D1 fails reads too, so the meter read fails first and nothing is computed. Reserving before compute would have needed two UPSERTs per miss, which the Control did not specify.
- **N3:** the meter read failure uses `Retry-After: 60` and the message `busy: exposure search is unavailable right now — try a recent search or later`. The Control fixed the wording only for the over-budget 503. The front end shows `data.error` as plain text.
- **N4:** only the exposure statement's `meta.rows_read` is metered. P14 (`LIMIT 1`) and the alias PK lookup use `.first()`, which returns no `meta`; each reads ≈ 1 row.
- **N5:** F1 lowers the CUSIP-branch bound but does not change the ticker/name branches. Their "≤ 13 × hits" bound holds while each identity's older rows are few, as the review established.
- **N6:** EXPOSURE.REVIEW N4 (double-counted `total_assets_exposed`) and N5 (trend counts any `snapshot_status`) are untouched, so the golden stays byte-equal.
- **Rollback:** the proxy rollback rules of COST runbook §3a/M4 are unchanged. Rolling back to the `0d0ff32` build drops only the budget, F1 and F2, and serves gen-`x1` keys again (old `x1` entries expire within 12 h). The meter rows can stay.

## 7. Non-actions

- **D1:** 1 call, 4 `EXPLAIN QUERY PLAN` statements, 0 rows read and 0 written. No table reads or writes, no system-table reads, no DDL, `--file` or PRAGMA.
- **No** deploys, rollbacks, live HTTP calls to Workers, secrets or `.env*`, front-end edits, or other routes or Workers. `13F Seed/gleif-seed.js` untouched. No subagents. No amend, reset, rebase, pull, force or delete; `git add` used explicit paths only.
- **Repo writes:** `App/ETF Refresh/src/index.js`; `App/ETF Refresh/tests/etf-exposure.test.mjs`, `tests/fixtures/etf-exposure/fixture.mjs`, `tests/holdings-proxy.test.mjs`; this report. Committed with the 7 pinned Main Lane records and this packet's Control and Task, all unedited (hashes rechecked before the commit). No Status, board, Tower, `claude/factory/` or LANE_OPENER edits. Scratch files only in the session scratchpad.
