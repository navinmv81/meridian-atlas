# MA-DEC — Public-route cost inventory (C-9) — PARTIAL (run stopped at gate)

MA-DEC-ROUTE.COST, Tue 15 Dec 2026, run `r-20261215T075636Z-903c`. Source: `a4a9087` (release). Live code: the deployed versions read today with `wrangler deployments list`, mapped to commits by the Release Ledgers. **The run stopped after one measurement read 5.95M rows (see the Report). Rows marked *est.* are not measured.** Verdict key (Control): OK < 50k · WATCH 50k–500k · BLOCKER > 500k per call · GUARD = needs a guard. "Calls/day to 5M" = 5,000,000 ÷ worst case.

**Billing facts used (measured today):** D1 bills rows that pass through temp sort B-trees (L3: 744-row table + ORDER BY = 1,488 rows), and D1 can bill far more than local SQLite for MATERIALIZED CTE / `NOT IN` shapes (M1: 5,946,020 vs ≈ 33k predicted). Sizes: holdings rows served Σ 740,009 (744 headers, 245 series); largest fund-month BND 17,489; `entity_master` ≈ 43–45k rows (earlier reports); `manageraliases` ids issued 71,314; `holding13f_normalized` ids issued 378,739; `entity_exposure_monthly` ≈ 120.6k rows; `bond_issuance` 943, `bond_issuer_link` 34.

## Deployed versions (read 07:57–07:59Z)

meridian-proxy `9253b611` (commit `721d093`, 26 Oct) · meridian-entities-api `e35d7c55` (`74a9a03`) · meridian-ops `d9c3c386` (`7c0ad2e`/`e93d71e`) · meridian-control `0b832475` (`b3a9be8`) · meridian-holdings `b12dc029` (`b3a9be8`) · meridian-entities-enrich `aa39edf6` (`bc1d079`) · -seed `135607d4` · -figi `5c8c547c` · -delta `47c216c0` · meridian-bootstrap `4e417f40` · meridian-13f `c93145c9` (12 Aug) · meridian-filings `24068fab` (9 Aug) · meridian-firds not deployed. Auth per MA-DEC-ASSESS.SEC §1 (source `5af1351`), updated for FIX0/FIX0.GO2.

## meridian-proxy (public, anonymous, ACAO `*`)

| Route | Tables · plan (live D1 EXPLAIN today unless cited) | Worst case per uncached call, live | Release (a4a9087) | Cache / meter | Calls/day to 5M | Verdict |
|---|---|---|---|---|---|---|
| GET `/api/ops-health` | pipeline state, `etf_master`, bootstrap state | 491 measured (MON26, Oct) | **410, 0 D1** (moved to ops admin) | none | ≈ 10k (live) | OK |
| `/api/etf-list` (`?etflist`, `meta=fc`) | SCAN `fund_snapshot_monthly` via `idx_snapshot_series` + temp sort; SCAN `etf_master` (P01/P02) | *est.* ≤ 3k (744 + 744 sorted + 264; fc +≈ 1k) | same | none | ≈ 1,600 | OK |
| `/api/etf-snapshot` | PK + `idx_snapshot_series` LIMIT 3 | *est.* < 10 | same | none | — | OK |
| `/api/etf-holdings-stored` | SEARCH `idx_holdings_series_month` + temp sort (P04) | *est.* ≤ 35k (BND 17,489 + sorted) | same + COMPLETE_MONTHS probe; 404 for unserved month | none | ≈ 140 | OK (top of band) |
| `/api/etf-changes` | live: CORRELATED NOT EXISTS / OR self-join (P09/P10) | *est.* ≥ 78M BND (CHANGES report) | **measured 5,946,020 on EEM (1,231 × 1,244); ≈ 1.2B projected BND** | none | < 1 | **BLOCKER (both)** |
| `/api/etf-overlap` | live: same construction as Changes | *est.* tens of millions | same CTE/pairs shape — **unmeasured; presume as Changes** | none | < 1 | **BLOCKER** |
| `/api/etf-compare` | live: per-fund + pair self-joins | *est.* tens of millions | **fails on D1** (error 7500, CHANGES.REVIEW) | none | — | **BLOCKER** |
| `/api/etf-exposure` | live: `SCAN h` + correlated MAX subquery (P11); trend `SCAN idx_holdings_month` (P12) | *est.* ≈ 1.9M (EXPOSURE report) | bounded plan; *est.* 0.25M (persistent) to ≥ 0.72M (temp); **unmeasured on D1** | release: edge cache 12 h + meter 2.5M Mon–Sat / 1.0M Sun (reconciles **after** the call) | live ≈ 2 · release ≥ 7 | **BLOCKER (live) · GUARD + measure (release)** |
| `/api/universe-changes` | `universe_changes_monthly` (empty) → returns after 1 row | **1 measured (L5)** | same | none | — | OK today · latent BLOCKER: if the table is filled, the stats count reads every `complete` row via `idx_holdings_status_series_month (snapshot_status=?)` (P07) ≈ 0.74M; writer `computeUniverseChanges` has no caller |
| `/api/etf-holdings`, `/api/etf-prospectus` | `etf_master` PK + edge cache + SEC | *est.* 1 | same | edge cache | — | OK |
| `/api/13f-search`, `/api/13f-filings`, `?symbol/search/fundsymbol/dcf/quickprofile/ipos/url` | no D1 (SEC / FMP / Yahoo) | 0 | same | some edge cache | — | OK (D1) |

## meridian-entities-api (public, anonymous; source unchanged in shape between `74a9a03` and release except BND-02)

| Route | Plan (EXPLAIN today) | Worst case | Verdict |
|---|---|---|---|
| `/api/entities/search?q=` | **SCAN entity_master** + temp sort (E01), leading-wildcard LIKE on two columns | *est.* ≈ 45k scan + ≤ 45k sorted ≈ 90k for a broad 2-letter q; no cache | **WATCH** (≈ 55 calls/day to 5M; called as you type from `ma-search.js`) |
| `/api/entities/:id` | PK; `entity_isin_map` + FIRDS PK (E05); redirect PK | *est.* < 1k | OK |
| `/api/entities/:id/graph` | month probe MULTI-INDEX OR (E02) + temp sort; children/holders index + sort (E03/E04) | *est.* ≤ 2 × the entity's exposure rows (bounded by ≈ 120.6k table); fund holders largest | WATCH-bounded (unmeasured) |
| `…/:id/etf-exposure` | `idx_exposure_entity` + GROUP BY + automatic indexes (E06) | *est.* ≤ few k | OK |
| `…/:id/instruments` (unpaged / paged) | `idx_iem_entity_key` + sort (E07); paged count capped 1,001 | *est.* ≤ 2 × mapped instruments of the entity | OK / WATCH for very large issuers (unmeasured) |
| `…/:id/exposure` | `idx_exposure_entity` + partial sort (E08) | *est.* ≤ few k | OK |
| `…/:id/issuer-panels` | all index SEARCH by entity / cik (E09–E15), `SCAN fel` 264 | *est.* ≤ ~10k for the largest issuers | OK (unmeasured) |
| `/api/entities/isin/:isin`, `/api/instruments/:key` | index lookups | *est.* < 100 | OK |
| `/api/exposure/etf/:symbol` (R-EXP1) | cached; guard 422 above 50k est. | **38,994 max measured** (VXUS, W1R5) | OK |
| `/api/fi/coverage`, `/api/fi/{issuers,ciks,bonds}/…` | bond tables (943 + 34 rows) | **≈ 1.5k measured** (BND.CHECK §5); release +≈ 305 | OK |
| `/(admin/)exceptions*` | 410, 0 D1 | 0 | OK |

## meridian-13f (public, anonymous; deployed 12 Aug, source unchanged since `993dd03`)

| Route | Plan | Worst case | Verdict |
|---|---|---|---|
| `/api/13f-search` | **SCAN managermaster** + **SCAN manageraliases** (covering) + sorts (T01/T02) | *est.* ≈ 71k aliases + managermaster (size not read) + sorted matches ≈ 80–150k; no cache | **WATCH** |
| `/api/13f-manager` | PK / autoindex lookups | *est.* < 100 | OK |
| `/api/13f-manager-holdings` | SEARCH `(accession_number, cik)` + `idx_instrument_cusip6` + sort (T03) | *est.* ≤ 3 × the filing's lines (largest filers tens of thousands) | WATCH-bounded (unmeasured) |
| `/api/13f-filings` | `idx_filing13f_cik` | *est.* < 100 | OK |

meridian-filings: `/api/filing-doc`, `/api/issuer-filings` — no D1. OK.

## meridian-ops / meridian-control / job Workers

| Route | Auth | Worst case | Verdict |
|---|---|---|---|
| ops GET `/api/ops/openfigi-status` | **anonymous until runbook S13** | live: 4 × `COUNT(*)` ≈ 171k *est.* (ASSESS.OPS); release: snapshot, ≈ 1 row hit, ≤ 2 recounts/day | **WATCH (live)** → OK after release + S13 |
| ops GET `/api/ops/budget-risk` | anonymous until S13 | 1 PK row | OK |
| ops GET `/api/ops/cf/d1-today`, `/cf/invocations` | anonymous until S13 | 0 D1 (CF GraphQL) | OK (D1) |
| ops `/api/ops/admin/*` (jobs, `?view=health`, console, exceptions, cases, dq) | Access + JWT | ops tables ≤ ≈ 1.2k rows; health ≈ 491 | OK |
| ops POST `/api/ops/ingest/run-event`, `/sweep` (+ dead-man) | emitter key | sweep reads openfigi/instrument/entity counts (see ASSESS.OPS) | not public — out of C-9 scope |
| control GET `/api/ops/{sprint-board,release-ledger,events,drift}` | anonymous | 410, 0 D1 (FIX0.GO) | OK |
| control POST `/api/ops/admin/*` | Access + JWT | small legacy tables | OK |
| holdings `/run`; enrich/seed/figi/delta `/run`, figi `/rematch` | secret / bearer (401 before D1) | job writers (58k rule etc.) | not public — out of scope |
| bootstrap any path | — | 404, 0 D1 | OK |

## Must change before the 26 Dec release (recommendation, no build)

1. **`/api/etf-changes`, `/api/etf-overlap`, `/api/etf-compare` (release):** do not ship a4a9087's SQL. CHANGES2 redesigns for D1. Its review measures smallest-pair-first (XLE ≤ 30 rows/month), then mid, then largest. The kill switch ships **OFF** unless every measurement is within budget.
2. **`/api/etf-exposure` (release):** measure on D1 smallest-term-first before go-live. The meter cannot stop a single over-cost call; if one broad term > 500k, add a per-call pre-check (e.g. a match-count probe with a hard cap) or keep stock search narrowed.
3. **C-4 / runbook v5:** no D1 cost estimate from local SQLite. Every live call is measured on D1 at the smallest input first. Temp sort rows are billed.
4. **openfigi-status:** S13 (Access) and the OPS.SECURE snapshot ship together, as planned.

## Can wait for January

- Entity search (FTS or prefix index, or a cache + minimum query length), 13F manager search (cache or prefix-only match), graph month probe (two indexed MAX probes instead of OR), 13F holdings and instruments sorts — all WATCH, measured nowhere yet.
- `/api/universe-changes`: remove the stats count or guard it, or remove the dead writer path, before anyone fills `universe_changes_monthly`.
- Live (old) Changes/Overlap/Compare/exposure stay live until 26 Dec under DML-1212-7's accepted risk; this inventory adds nothing new there.
