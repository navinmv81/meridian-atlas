MA-DEC-ETF.EXPOSURE — Report (build only): /api/etf-exposure cached and bounded (X1) + HLD.COST rollback R1

```text
PACKET:     MA-DEC-ETF.EXPOSURE · Control v1 (06c029d5…b49a) · Task v1 (26331aa6…d8d1)
RUN:        r-20261204T124927Z-e84e · Engineering Lead (ETF domain rules) · interactive Claude Code, LANE_OPENER_v4
COMMIT:     0d0ff326dfd22d42ff32111f3b1d6d88a72f8e91 on December-2026 (parent daae367), pushed; ls-remote = 0d0ff32
OUTCOME:    BUILD COMPLETE — all suites green; no /api/etf-exposure variant plans a scan of fund_holdings_monthly or
            its indexes (live EXPLAIN); daae367 bodies byte-identical on the complete-data golden fixture; R0b + union
            in the rollback file and runbook. NOT DEPLOYED. For MA-DEC-ETF.EXPOSURE.REVIEW.
```

## 1. Result in six lines

1. **Cached:** every response goes into `caches.default` under a normalised key (`gen x1 / kind / term / limit / fc`). Results are kept 12 h (`public, s-maxage=43200`), empty results and the no-data 404 for 5 min, and 400/500 never. A hit makes 0 D1 calls. The Cache API works on this account's `workers.dev` (proven 30 Oct and 12 Nov).
2. **Bounded:** one statement per call (was 2 for rows/agg, plus a full-index-scan trend and meta). Live plans show `fund_holdings_monthly` reached only by `SEARCH`.
3. **Cost per uncached UI search:** stock ≈ 1.92M → ≈ 0.25M rows; country ≈ 1.2M → ≈ 0.24M (§3). **The ≤ 50k aim is not reachable in this scope** (§3.2). Every variant is at or just under 250k.
4. **Same answers:** 22 queries over a complete-data fixture return the daae367 body byte for byte. There are two documented narrowings (trend identity, meta funds; D2/D3) and one input-validation change (D4).
5. **Part B:** R0b-C is in `ma-dec-hld-cost-rollback.sql` (materialised; live plan = review R0b-C). R1/R2 run over the union of R0 keys and R0b pairs. The runbook carries the review's §10 conditions 2–6 as explicit steps. A migration test covers a failed first chunk.
6. **Residual risk:** about 20 distinct uncached searches a day still use the 5M daily read budget. The cache is per colo. A follow-up is proposed (§8).

## 2. Preconditions (Task step 1)

- No `.git/*.lock`. Branch `December-2026`. HEAD = `ls-remote` = `daae367e42833f8f610af3c89de1ee0704d18ed5`.
- All 7 pins match. Control and Task match `_Status.json`. The LANE_OPENER_v4 sha matches.
- `dispatch.mjs check`: eligible = [MA-DEC-ETF.EXPOSURE], running = []. `begin` → `BEGIN … run r-20261204T124927Z-e84e`.
- EXPLAINs ran at 13:04:54Z and 13:05:24Z, outside every freeze window.

## 3. Part A — per-variant rows read per uncached call

Sizes come from earlier reports, with no table reads in this run:

- H ≈ 806 headers (DATA2 Q01).
- V ≈ 0.24M rows in each series' newest served month (COST.CR.REVIEW X6).
- T ≈ 0.70–0.72M rows in `fund_holdings_monthly` (CR).
- hits = matching rows in V.

The UI always sends `meta=fc` (`ma-etf.js:2578`).

### 3.1 Table

| Variant | daae367 (before) | Plan (live) | After | Plan (live) |
|---|---|---|---|---|
| P14 any-data probe | 1 | SCAN header COVERING, LIMIT 1 | 1 | unchanged |
| Alias lookup | ≈ 1 | SEARCH `idx_etf_aliases_alias` | ≈ 1 | unchanged |
| P15 stock rows | ≈ 2H + V ≈ 0.24M | lm + SEARCH h (series, month) | — | merged into one statement |
| P15 stock agg | ≈ 0.24M | same | — | merged |
| P16 stock trend | **≈ T ≥ 0.72M** | **SCAN h USING INDEX idx_holdings_month** (#8) | ≤ ≈ 13 × hits, 0 above 1,000 hits | SEARCH covering `idx_holdings_security` / `idx_holdings_security_name` / `idx_holdings_cusip` + rowid |
| P17 stock meta=fc | **≈ T ≥ 0.72M** | **SCAN fund_holdings_monthly USING INDEX idx_holdings_series_month** (#9) | 0 extra | from `lm.filing_date` inside the statement |
| P18 country rows | ≈ 0.24M | lm + SEARCH h | — | merged |
| P18 country agg | ≈ 0.24M | same | — | merged |
| P19 country meta=fc | **≈ T ≥ 0.72M** | **SCAN … USING INDEX idx_holdings_series_month** (#12) | 0 extra | from `lm.filing_date` |
| **Stock statement (new)** | — | — | ≈ 3H + V + trend ≈ 0.243M; ≤ 0.256M at the trend cap | #3 |
| **Country statement (new)** | — | — | ≈ 3H + V ≈ 0.243M | #4 |

| Call (uncached) | Before | After | Cached repeat |
|---|---|---|---|
| UI stock search (`stock=…&meta=fc`) | ≈ 1.92M | ≈ 0.245M (narrow) · ≤ 0.256M | 0 |
| `stock=…` (no meta) | ≈ 1.20M | same as above | 0 |
| UI country search (`country=…&meta=fc`) | ≈ 1.20M | ≈ 0.243M | 0 |
| `country=…` (no meta) | ≈ 0.48M | ≈ 0.243M | 0 |

- **3H instead of 2H.** `lm` now reads `filing_date`, so the header scan is non-covering (+H ≈ 806 reads). That is what removes P17/P19.
- **Trend bound.** Every name or ticker key's rows in V are themselves hits, and funds hold about 3 months (T/V). So the seeks read about 3 × hits per path, plus the cusip path and one rowid fetch per candidate: ≤ ≈ 13 × hits. Above `EXPOSURE_TREND_MAX_HITS` = 1,000, the keys are empty and no seek runs. The cap gates the outer loop (`agg CROSS JOIN hit`).
- **Temp tables.** The merged statement materialises the match set (`hit`) and re-reads it twice (top-N sort and aggregates). If D1 counts temp-table reads in `rows_read` (not established), a term that matches most of V (for example `A`) could cost up to ≈ V + 2V ≈ 0.72M once. That is still below daae367's ≈ 1.9M for the same call, and it is cached afterwards. For normal company-name searches, hits are a few hundred.

### 3.2 Why not ≤ 50k

The stock predicate is `UPPER(security_ticker) = term OR UPPER(security_name) LIKE '%term%'`. A contains-match cannot use any index. The country predicate `UPPER(issuer_country) = ?` has no index.

So the same answers require reading every row of each fund's newest served month (V ≈ 0.24M). That is the floor for this route on this schema.

Getting under it needs a smaller pre-built source:

- `entity_exposure_monthly` (Entities domain, January, as the Control anticipates), or
- a per-month security dictionary.

Adding an index on `issuer_country` or a name-token index means one `CREATE INDEX` over ≈ 0.72M rows. That is about 7× the 100k/day write hard limit (CR §5), so it is not a fix here. **No variant plans a full scan, so the stop gate does not fire.**

## 4. Part A — what changed (`App/ETF Refresh/src/index.js`, the exposure route and its helpers only)

- The route is now one line: `return await handleEtfExposure(env, params, corsHeaders, ctx)`. A module-level block holds the constants, validation, build and cache.
- `LATEST_COMPLETE_CTE` was used only by this route. It is replaced by `EXPOSURE_LM_CTE`: the same header + `EXISTS 'complete'` rule (daae367 M2), plus `MAX(s.filing_date)`.
- **Stock statement** (`EXPOSURE_STOCK_SQL`, one call):
  - `hit` (MATERIALIZED) = the old P15 join and predicate.
  - `agg` = `COUNT(*)`, `COUNT(DISTINCT etf_ticker)`, `SUM(net_assets)` in the same row order as daae367, and the newest filing date.
  - Trend keys:
    - `tk` = raw tickers whose UPPER equals the term;
    - `tn` = `UPPER(TRIM(name))` values that match the term;
    - `tc` = real 9-character CUSIPs (not `000000000`).
  - `cand` = their index seeks across all months, of any status, as the old trend did.
  - `tr` = the old trend predicate re-applied, `GROUP BY report_month DESC LIMIT 3`.
  - Output is a `UNION ALL` tagged `r` / `a` / `t`, mapped to the old key order in JS.
- **Country statement** (`EXPOSURE_COUNTRY_SQL`, one call):
  - `g` (MATERIALIZED) = the old P18 `GROUP BY h.ticker` plus `SUM(m.net_assets)` per group.
  - `r` = the top N by `country_weight`.
  - `a` = the first ticker group's `SUM(net_assets)`, plus the newest filing date. This reproduces daae367's `.first()` on an unordered `GROUP BY` (note Q1).
- **Validation** runs before any D1 call:
  - stock: trimmed, whitespace collapsed, upper-cased, then `^[\p{L}\p{N} .,&'()/+!:-]{1,64}$`. This refuses `% _ " \`, `;`, `<`, controls, and more than 64 characters;
  - country: `^[A-Z]{2}$`;
  - limit: clamped to 0–100, with garbage → 50.
  - A refusal is a 400 with `Cache-Control: no-store`.
- **Cache:** `caches.default` (guarded if absent), key `https://meridian-cache/etf-exposure/x1/<kind>/<term>/<limit>/<fc|plain>`. On a miss the response is stored through `ctx.waitUntil`. A hit returns the stored bytes with `x-exposure-cache: hit`; a miss carries `miss`. **Bump `EXPOSURE_CACHE_GEN` with any change to this route's SQL or body.**

## 5. Judgement calls (for the review)

| # | What | Why |
|---|---|---|
| D1 | One statement per call: `hit`/`g` materialised and shared | P15/P18 read V twice per call. Merging halves it. The CTE keeps daae367's row order, so float sums and tie order are identical (golden byte-equal, including ties at 7.1 and sums of non-round net_assets) |
| D2 | **Trend narrowing.** The trend counts rows, in any month, of the identities (ticker, name or CUSIP) that matched in some fund's newest served month. daae367 also counted a different security that matches the term but appears only in older months (test "documented narrowing": `APPLE HOSPITALITY REIT` in an older month no longer joins `APPLE`'s 2026-06 bucket) | An exact trend needs a contains-match over all months (≈ T). The narrowing is invisible when the security still has a current holder, which is the case the trend is shown for. The UI hides the trend when `etfs` is empty (`ma-etf.js:2604`) |
| D3 | **meta=fc narrowing.** `asOfDate` = the newest **served** header filing date of the funds in the result. daae367 used any header (served or not) of any fund that matched in any month | Same cost reason. Consistent with daae367's header rule (no in-progress months). Identical for complete data whose matches are current |
| D4 | **Trend cap 1,000 matches** → `trend: []` above it | Bounds the seeks (≤ ≈ 13k). A broad substring (`INC`, `A`) has no meaningful single-security trend, and the UI shows a trend only when there are ≥ 2 months |
| D5 | **Input refusals** are new 400s: country not 2 letters (`USA` used to return an empty 200); stock with `% _ " \ ; < >`, controls or > 64 characters; a negative limit no longer means "no LIMIT" | The Control's abuse guard: the key space is bounded, and LIKE wildcards cannot be injected. Real names pass (`AT&T`, `L'OREAL`, `BRK.B`, `NESTLÉ`, `3M`, `C`, `S&P 500`). A newline is whitespace and is collapsed, not refused |
| D6 | `return await` on the route call | Without `await`, a D1 error inside the handler escaped the route's `try`/`catch` (500). This was found by the TTL/no-cache-on-error test |
| D7 | `holdings-proxy.test.mjs` floor: changed-statement count ≥ 9 → ≥ 8 (comment added) | The route now issues fewer statements. The per-statement plan assertions are unchanged and pass |
| D8 | `ma-etf.js` untouched (no de-duplication) | Optional, "only if the review requires". A repeated search is now a cache hit |
| D9 | Response header `x-exposure-cache` (hit/miss) added; body unchanged | Release verification (runbook step 4a), the same convention as R-EXP1's `x-exp-cache` |

## 6. Live EXPLAIN ledger (D1, 2 calls, `wrangler d1 execute meridian-etf --remote --json --command`)

**Totals:** 15 statements, all `success: true`.

- 14 EXPLAIN QUERY PLAN statements read 0 rows and wrote 0. Literals were inlined from the shipped source's own bindings: generator run on the fixture; command sha256 `a5a75037…9b33`.
- 1 `sqlite_master` index list read 181 rows.

| # | Statement | Live plan (abridged) |
|---|---|---|
| 1 | P14 (unchanged) | SCAN fund_snapshot_monthly COVERING idx_snapshot_series (LIMIT 1) |
| 2 | Alias (unchanged) | SEARCH etf_aliases USING INDEX idx_etf_aliases_alias (<expr>=?) |
| **3** | **NEW stock** | MATERIALIZE hit ← MATERIALIZE lm (SCAN s USING INDEX idx_snapshot_series · SEARCH f EXISTS COVERING idx_holdings_status_series_month (status, series, month)) · SCAN lm · **SEARCH h USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)** · SEARCH m PK. Then agg: SCAN hit. Trend: MERGE (UNION) of **SEARCH x COVERING idx_holdings_security (security_ticker=?)**, **SEARCH y COVERING idx_holdings_security_name (<expr>=?)** and **SEARCH z COVERING idx_holdings_cusip (cusip=?)**, each over `tk`/`tn`/`tc` = SCAN agg → SCAN hit. Then SCAN cand · **SEARCH t USING INTEGER PRIMARY KEY** · temp b-trees |
| **4** | **NEW country** | MATERIALIZE g ← MATERIALIZE lm (as #3) · SCAN lm · **SEARCH h idx_holdings_series_month (series=? AND month=?)** · SEARCH m PK · temp b-tree GROUP BY. Then SCAN g, a CONSTANT ROW, and scalar subqueries over g |
| 5–7 | daae367 alias, P15 rows, P15 agg | SEARCH alias · lm (COVERING) → SEARCH h (series, month) ×2 |
| **8** | daae367 P16 trend | **SCAN h USING INDEX idx_holdings_month** (full) |
| **9** | daae367 P17 meta | SEARCH header (series_id=?) ← LIST SUBQUERY **SCAN fund_holdings_monthly USING INDEX idx_holdings_series_month** (full) |
| 10–11 | daae367 P18 rows, agg | lm → SEARCH h (series, month) ×2 |
| **12** | daae367 P19 meta | **SCAN fund_holdings_monthly USING INDEX idx_holdings_series_month** (full) |
| 13 | R0b (first draft, not shipped) | SCAN e USING INDEX autoindex + correlated MAX seeks **repeated 3×** (the subquery was flattened). Fixed by materialising → #15 |
| 14 | `sqlite_master` indexes | Live set = fixture set: 7 holdings indexes, `idx_snapshot_series` + PK, `idx_etf_aliases_alias`, etf_master PK + 3 |
| **15** | **R0b (shipped)** | MATERIALIZE x: SCAN e · CORRELATED SCALAR SUBQUERY **SEARCH f COVERING idx_holdings_status_series_month (snapshot_status=? AND series_id=?)** · **SEARCH s COVERING idx_snapshot_series (series_id=?)** · SCAN x · temp b-tree ORDER BY. Identical to the review's R0b-C. ≈ E + 2E ≈ 2.5k reads |

**Only CTEs, header-index scans and the etf_master scan are SCANs. `fund_holdings_monthly` is reached by `SEARCH` only, under every alias (h, f, x, y, z, t), and no index of it is scanned.**

## 7. Tests and mutation check

| Suite | Baseline (daae367) | After (0d0ff32) |
|---|---|---|
| `App/ETF Refresh/tests/*.mjs` | 28 / 28 | **38 / 38** (+8 `etf-exposure.test.mjs`, +2 migration) |
| `App/ETF Refresh/uit/tests/*.mjs` | 13 / 13 | 13 / 13 |
| `App/Corporate Atlas/tests/*.test.mjs` + `fi-009-explain.mjs` + `entities-api-retirement.mjs` | 126: 100 pass, 26 skipped, 0 fail | 126: 100 pass, 26 skipped, 0 fail |
| `App/Ops/tests/*.mjs` except `ingest-contract.mjs` | 19 / 19 | 19 / 19 |
| `node --test tools/factory/test/*.mjs` | 79 / 79 | 79 / 79 |

**New `etf-exposure.test.mjs`.** It runs the real handler over node:sqlite on the live index set, with an in-memory `caches.default`.

1. **Same answers:** the 22 golden queries are byte-equal to `tests/fixtures/etf-exposure/golden-daae367.json`. That file was produced from daae367's `index.js` (sha256 `f8c447b4…6270`) by `gen-golden.mjs`. Golden sha256 `09d902e9…1899`. Only the clock-dependent `freshness.status` is stripped.
2. Cache miss → hit: 0 D1 calls on a hit, and the same bytes, CORS and content type.
3. Key normalisation: case, outer and repeated whitespace, unknown params and non-fc `meta` share one key; limit, fc and kind split keys; limit is clamped before keying.
4. TTL headers: 43200 for results; 300 for empty results and the no-data 404; `no-store` for 400; a 500 is not cached.
5. Invalid input: 14 refusals with 0 D1 calls and nothing keyed; 8 real names pass.
6. Bounded plans: every statement of 5 variants; a SCAN whitelist; holdings `SEARCH` must be an equality seek; the trend uses the three identity indexes.
7. Trend cap: 1,001 matches → `[]`; 111 matches → the trend includes another fund's older month found through the name index.
8. The D2/D3 narrowing, pinned.

**Mutation check.**

- `PROXY_SRC` = daae367 `index.js`: **7 of 8 new tests fail**. "Same answers" passes by design: it is the equivalence test. `holdings-proxy.test.mjs` on daae367 still passes 7/7.
- Part B tests against daae367's rollback file: the 2 new tests fail and the 4 old ones pass.

## 8. Part B — HLD.COST rollback R1 (no Worker code)

- **`ma-dec-hld-cost-rollback.sql`:**
  - **R0b** in the review's recommended form R0b-C: per `etf_master` series, `MAX` complete row month (`mc`) vs `MAX` header month (`mh`); act where `mc > mh` or `mh IS NULL`.
  - Wrapped in `WITH x AS MATERIALIZED` so each MAX runs once per series (live #13 vs #15).
  - R1 and R2 now say "each pair of the UNION of R0 keys and R0b pairs, once each". R2 adds "re-run R0b: expect no rows (a row is a further header-less month: R1/R2 it and repeat)".
  - The header notes the R0b-C scope (newest header-less month) and R0b-D as the complete form, at ≈ 0.24M per month.
- **`MA-DEC-HLD.COST_Runbook.md`:**
  - **§2:** re-read the targets, and STOP if holdings is not `b12dc029…`. The proxy target was re-read 13:05Z: `9253b611…`, unchanged.
  - **§3:** the hold from step 1 to step 5 is mandatory: `hold_all_jobs`, or a recorded confirmation that no `/run` caller is active, the boost LaunchAgent included (N5). Step 3 is a **hard gate**: 3a = 0 and 3b = 0 before any reader or the writer (R3). Step 4a adds the exposure cache check.
  - **New §3a:** release conditions 1–7 as ordered steps. Order: migration → proxy → entities-api → writer. Never roll back the readers alone while the new writer is live (M4).
  - **§4:** full rollback runs R0 + R0b, R1 for the union, R2 for the union, and an R0b re-run. The proxy rollback note now says it also reverts this packet's exposure change.
  - **§5:** `per_etf w / rows ≈ 9.0` recorded per fresh month; R-EXP1 `newest_stored_month` recorded before (Sat 12) and after (Mon 14) per sampled fund.
- **`hld-cost-migration.test.mjs`:**
  - The fixture gains `etf_master` (live column set).
  - **New case:** NEWF (first chunk failed, no header at all) and OLDF (served 2026-08, then a failed 2026-11 first chunk). Neither has a key. R0 shows only the 6 keys. R0b returns exactly NEWF 2026-11 (mh NULL) and OLDF 2026-11 (mh 2026-08). R1 over the 8-pair union resets 3 + 2 rows. R2 = 0 for all 8. OLDF 2026-08 is untouched. The R0b re-run is empty.
  - Plus a local plan test: no scan of f or s, covering MAX seeks.

## 9. Dry run and rollback target (meridian-proxy, `App/ETF Refresh/wrangler.toml`)

- `wrangler deploy --dry-run -c wrangler.toml`: 93.61 KiB / gzip 20.04 KiB. Bindings: `env.DB (meridian-etf)` only. No vars, routes or crons. The toml is byte-identical to daae367.
- **Live version (rollback target):** `9253b611-341b-4c70-8e24-d2b3bc642553` (deployed 2026-10-26 19:46Z; `deployments list`, 13:05Z). This equals runbook §2.
- Deploy with the holdings release, runbook step 4a. Rollback is `wrangler rollback 9253b611-341b-4c70-8e24-d2b3bc642553 -c "App/ETF Refresh/wrangler.toml"`. It restores the uncached daae367-era route (it never touches the writer), and the M4 order still applies.

## 10. Notes, risks and proposed follow-ups

- **Q1 (pre-existing quirk, preserved).** Country `total_assets_exposed` is daae367's `.first()` of an unordered `GROUP BY h.ticker`: the alphabetically first exposed fund's net_assets × its matching rows, not a universe total. It is kept byte-identical because the Control requires the same values. It is a candidate fix for an ETF packet, with a cache-gen bump.
- **Residual budget.** About 0.245M per uncached distinct search means about 20 a day fill the 5M daily read limit. The cache is per Cloudflare colo, 12 h. Proposed follow-ups, for the Main Lane to decide:
  - **(a)** a small ETF packet: a daily uncached-call budget for this route (refuse with 503 + `Retry-After` after N misses a day; a counter in `holdings_pipeline_state`);
  - **(b)** January (Entities): serve from `entity_exposure_monthly` (or a per-month security dictionary) to get under 50k.
- **Measure at release.** No `rows_read` was measured, because table reads were prohibited. At step 4a, the release lane should read the D1 dashboard's query insights (rows read) for one cold `stock=NVIDIA&meta=fc` and one cold `country=US&meta=fc`. That settles whether temp-table reads count (§3.1).
- **N1 discipline kept.** The EXPLAINs used inlined literals; `LIKE '%…%'` and equality plans do not depend on literal vs bound values here. The shipped code binds `?1`–`?4`.
- The front end needs no change. The cached and uncached bodies are the same bytes.

## 11. Non-actions

- **D1:** 2 calls, 15 statements. 14 EXPLAIN QUERY PLAN (0 table rows read) and 1 `sqlite_master` read (181 rows). 0 written. No migration, DDL, `--file` or PRAGMA.
- **No deploy or rollback.** One read-only `deployments list` and one `--dry-run`. No toml, cron, secret or route change. No `.env*` opened. `13F Seed/gleif-seed.js` not touched.
- **Git:** one commit with an explicit file list (no `-A`, `.` or directory adds), no amend, reset, rebase, pull or force. Pushed `December-2026`.
- **Not edited:** Status files, STATUS_BOARD, Tower, `claude/factory/`, LANE_OPENER files and Main Lane records (the pinned records were committed unedited). No subagents.
- **Scratchpad (not in repo):** daae367 `index.js` copy, EXPLAIN command, results and ledger (`explain-ledger.txt` sha256 `745b5c78…d269`).
