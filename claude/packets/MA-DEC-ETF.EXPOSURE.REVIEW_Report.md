MA-DEC-ETF.EXPOSURE.REVIEW — Report: independent review of the exposure cache/bound (X1) and COST rollback R1

```text
PACKET:     MA-DEC-ETF.EXPOSURE.REVIEW · Control v1 (15185ea5…7e684) · Task v1 (0ebc2f19…aa072)
RUN:        r-20261204T181505Z-ea43 · Architect (REVIEW-A) + ETF Product Lead · session bb3d57f7… (≠ build 632f007a…)
SCOPE:      git diff daae367 0d0ff32 · EXPOSURE Control v1 / Report 2da0c1d0…b4e4 · COST.REVIEW 2cc0379c…de72 §8 R1, §10
VERDICT:    PASS_WITH_NOTES — 0 must-fix that blocks the holdings release; 3 should-fix before go-live (17 Dec); 9 notes.
            ETF PL: SIGNED WITH CONDITIONS. This PASS is not deploy permission.
```

## 1. Result in six lines

1. **Same answers — confirmed.** I regenerated the golden from the **daae367** source (`index.js` sha256 `f8c447b4…6270`) with `gen-golden.mjs`: byte-identical to the committed `golden-daae367.json` (sha256 `09d902e9…1899`). The 0d0ff32 handler produces the same file. So the golden is not self-referential.
2. **Bounded — confirmed on the live schema.** Live EXPLAIN (5 statements, 0 rows read, 0 written): every `fund_holdings_monthly` access is a `SEARCH` (series+month; ticker/name/cusip equality; rowid). The ≈ 0.25M per uncached UI search is right for normal terms; up to ≈ 0.72M for a broad term if D1 bills temp-table reads (not established; §3.2).
3. **One unbounded edge found (should-fix, F1):** the trend's CUSIP branch is **not** covered by the 1,000-hit cap. One matched row carrying a shared 9-character placeholder CUSIP makes the trend read every row with that CUSIP (experiment E3: 1 hit → 20,001 candidate rows). The "≤ 13 × hits" claim holds for ticker and name keys only.
4. **Cache — correct.** Normalised key, generation constant, 12 h / 5 min / never for errors, CORS static `*`. Per-colo, as documented. No partial-month poisoning under the header-gated writer.
5. **Q4 recommendation:** a **metered daily miss budget** (D1 counter of actual `meta.rows_read`, refuse uncached exposure computation with 503 above ≈ 1.5M/day). Small ETF packet, **release condition for go-live 17 Dec**, not for the holdings release (X1 is ≥ 5× cheaper than what is live today).
6. **Part B — confirmed.** R0b-C live plan = covering MAX seeks; union R0 ∪ R0b in R1 and R2; runbook carries §10 conditions 2–6 and M4; the failed-first-chunk test fails on the daae367 rollback file (mutation) and passes on 0d0ff32.

## 2. Preconditions (Task step 1)

- No `.git/*.lock`. Branch `December-2026`. `git fetch` → HEAD = `origin/December-2026` = `0d0ff326dfd2…`, which contains `0d0ff32` (it is HEAD).
- LANE_OPENER_v4 sha256 `fc17f98b…b707` matches the fixed line. `dispatch.mjs check`: eligible = [MA-DEC-ETF.EXPOSURE.REVIEW], running = []. `begin` → `BEGIN … run r-20261204T181505Z-ea43`.
- Control and Task sha256 match `_Status.json`. EXPOSURE Report sha `2da0c1d0…b4e4` and COST.REVIEW Report sha `2cc0379c…de72` match the Control.
- Session `bb3d57f7…` ≠ `632f007a…`. D1 calls at 18:20:13Z and 18:20:20Z — outside every freeze window (05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z); Friday.

## 3. Q1–Q2 — correctness and bounds

### 3.1 Golden and suites (temp copies, `git archive`)

| Check | Result |
|---|---|
| Golden regenerated from **daae367** `index.js` | `cmp` identical to committed golden (sha256 `09d902e9…1899`) |
| Golden generated from **0d0ff32** `index.js` | identical to the daae367 output (22 queries) |
| `App/ETF Refresh/tests/*.mjs` | **38 / 38** |
| `App/ETF Refresh/uit/tests/*.mjs` | 13 / 13 |
| `App/Corporate Atlas/tests/*.test.mjs` | 97 pass, 26 skipped, 1 fail in the archive = `fi-009-worker` needs a `.git` (`git show acfd069:…`); in the repo tree (Corporate Atlas unchanged by this commit) it passes **133/133** |
| `App/Ops/tests/*.mjs` except `ingest-contract.mjs` | 19 / 19 (full-repo archive) |
| `tools/factory/test/*.mjs` | 79 / 79 |

### 3.2 Live EXPLAIN ledger (D1 `meridian-etf --remote --json`, statements generated from the 0d0ff32 source constants, literals inlined)

| # | Statement | rows read / written | Live plan (holdings accesses) |
|---|---|---|---|
| 1 | Stock `NVIDIA`, limit 50 | 0 / 0 | lm: `SCAN s USING INDEX idx_snapshot_series` + `SEARCH f EXISTS COVERING idx_holdings_status_series_month (status, series, month)`; `SEARCH h idx_holdings_series_month (series_id=? AND report_month=?)`; trend `MERGE (UNION)` of `SEARCH x COVERING idx_holdings_security`, `SEARCH y COVERING idx_holdings_security_name (<expr>=?)`, `SEARCH z COVERING idx_holdings_cusip (cusip=?)`; `SEARCH t INTEGER PRIMARY KEY` |
| 2 | Stock `A` (broadest), limit 50 | 0 / 0 | identical to #1 |
| 3 | Stock `L'OREAL`, limit 100 | 0 / 0 | identical to #1 |
| 4 | Country `US`, limit 50 | 0 / 0 | lm as #1; `SEARCH h idx_holdings_series_month (series, month)`; temp b-tree GROUP BY; scalar subqueries over `g` |
| 5 | R0b (shipped) | 0 / 0 | `MATERIALIZE x`: `SCAN e`; `SEARCH f COVERING idx_holdings_status_series_month (snapshot_status=? AND series_id=?)`; `SEARCH s COVERING idx_snapshot_series (series_id=?)` |
| 6 | `SELECT … FROM sqlite_stat1` | error `no such table` | — (no ANALYZE statistics on this DB) |

**No SCAN of `fund_holdings_monthly` or of its indexes in any variant**, including the broadest term. The plan is literal-independent (the same for `NVIDIA`, `A`, `L'OREAL`). Local plans (node:sqlite) match the live ones except that SQLite 3.4x picks `UNION USING TEMP B-TREE` locally and `MERGE (UNION)` live — same access paths.

### 3.3 Rows per uncached call — my estimate (H ≈ 806 headers, V ≈ 0.24M newest-served-month rows, T ≈ 0.72M)

| Call | Index/table reads | + temp-table reads, if D1 counts them | Report says |
|---|---|---|---|
| Stock, narrow (hits ≈ 100s) | 3H + V + trend ≈ 0.243M + ≤ 13×hits | + ≈ 5×hits (sort, agg, tk, tn, tc) — negligible | ≈ 0.245M ✔ |
| Stock, broad `INC` (hits ≈ 0.3–0.4 V, trend off) | ≈ 0.243M | + 2×hits ≈ +0.15–0.2M → ≈ 0.4–0.45M | — |
| Stock, broadest `A` (hits ≈ V) | ≈ 0.243M | + 2V ≈ +0.48M → **≈ 0.72M** | ≈ 0.72M ✔ |
| Country `US` (hits ≈ 0.6 V) | ≈ 0.243M | + sorter ≈ 0.6V → ≈ 0.39M | ≈ 0.243M (temp not counted) |
| Any term with a placeholder-CUSIP hit (F1) | + 2 × rows with that CUSIP (index + rowid) | — | not covered |

**Temp-table reads (the report's open question).** Cloudflare's D1 pricing page defines rows read as "how many rows a query reads (scans)" and gives only table-scan and index examples; it does not say whether ephemeral tables (materialised CTEs, sorters) count. It is **not established**. Reasoning from the plan: the only temp-table work proportional to V is the `hit` sort/agg (stock) and the GROUP BY sorter (country); everything else is ≤ 1,000 rows. So the counted cost lies between ≈ 0.243M and ≈ 0.72M per call; for typical company-name searches the difference is negligible. **How to settle it at no table cost:** at release step 4a, read `meta.rows_read` (or `wrangler d1 insights`) for one cold `stock=A&meta=fc` and one cold `stock=NVIDIA&meta=fc`: equal-ish → temp not counted; ≈ 3× → counted. (A constant-only CTE probe would also settle it without touching a table, but it is neither an EXPLAIN nor a system-table read, so I did not run it under this Control.)

### 3.4 Judgement calls D1–D9

| # | Verdict | Front-end effect (`App/ma-etf.js` `runExposureSearch`, explicit search, not per keystroke) |
|---|---|---|
| D1 merged statement | **Acceptable.** Golden byte-equal incl. float sums and ties | none |
| D2 trend narrowing | **Acceptable.** Invisible while the security has a current holder; UI shows trend only for ≥ 2 months and only when `etfs` is non-empty | none in practice |
| D3 meta narrowing | **Acceptable.** Note N3: `lm.filing_date` is `MAX(filing_date)` over all served headers of the series, not the newest month's own date — identical in practice | none |
| D4 trend cap 1,000 → `[]` | **Acceptable** for ticker/name keys; **does not bound the CUSIP branch** (F1) | broad terms lose a trend the UI barely showed |
| D5 new 400s | **Acceptable, with F2.** UI prints `data.error` (static server text, no reflection → no XSS). `USA` now shows "Invalid country: use a 2-letter ISO…" instead of an empty result — clearer. **But** a typographic apostrophe (`L’OREAL`, `O’REILLY` — iOS/macOS smart punctuation) is refused (E1) | mobile users typing names with ’ get an error |
| D6 `return await` | **Correct and necessary** (verified by the TTL/500 test) | none |
| D7 floor 9 → 8 | **Justified.** I counted the statements the test sees: daae367 **10**, 0d0ff32 **8** — exactly the 4 → 2 merge; per-statement plan assertions unchanged | — |
| D8 no `ma-etf.js` de-dup | **Acceptable.** Repeats are cache hits; the UI fires on explicit search only | — |
| D9 `x-exposure-cache` header | **Acceptable.** Not in `Access-Control-Expose-Headers`, so browsers cannot read it — fine, it is for curl/release checks | — |

## 4. Q3 — cache

- **Key:** `https://meridian-cache/etf-exposure/x1/<kind>/<encodeURIComponent(term)>/<limit 0–100>/<fc|plain>` — same synthetic-host convention as the proxy's DCF/fund/holdings keys. Normalisation (trim, collapse whitespace, upper-case, clamp limit, ignore unknown params and non-`fc` meta) verified by the suite and by reading the code. Generation constant `x1` with a "bump on any SQL/body change" comment.
- **TTL:** 43,200 s for results; 300 s for empty results and the no-data 404; 400 `no-store`, 500 never put. `Cache-Control: public, s-maxage` is honoured by `cache.put` (Cloudflare Cache API doc: Cache-Control directives apply). Cache API on `workers.dev` was proven on this account (ML-1030-5, NML-1112-6).
- **Per colo:** confirmed by Cloudflare's Cache page ("contents of the cache do not replicate outside of the originating data center"). A popular term costs one uncached call **per colo per 12 h**, not one per day. Budget planning must use colos × distinct terms.
- **Key-space blow-up:** the validation bounds key **length and alphabet**, not **count**: `\p{L}` admits every script, so the key space is effectively unbounded (E2: 30 random valid terms → 30 keys, 90 D1 statements). Cache storage is free and LRU-evicted, so the blow-up itself costs nothing; **the cost is that every distinct term is a full uncached call** (Q4). The guard's real value is refusing LIKE wildcards and junk — it is not a budget guard.
- **Poisoning:** under the header-gated writer (daae367 M1/M3), a month is visible only once its header exists, and the header lands last, so a partial month cannot be cached. The one path is the **old writer** after a writer-only rollback (header-first months): then a partial month could be cached for up to 12 h — but it would be served uncached as well, and COST.REVIEW N3/M4 already govern that state. Acceptable given the header rule. After a new holdings month lands, answers are up to 12 h stale — acceptable (≤ 3 writes/week).
- **Degradation:** if D1 hits its daily limit, cached answers keep serving (good); misses return 500, never cached (good); the alias lookup silently falls back on error (pre-existing, harmless).

## 5. Q4 — residual risk and recommendation

The hard limit: 5M rows read/day account-wide; above it every D1 module is down until 00:00 UTC. At ≈ 0.245M per uncached search (≈ 0.72M for a broad term if temp reads count), **≈ 7–20 distinct uncached searches** (summed over colos) exhaust it, before counting holdings, Entities, Ops and boost reads. Today's live proxy (`9253b611`, 26 Oct, pre-daae367) is worse still: its correlated-MAX P15/P18 plus full-scan P16/P17 cost several million per search.

| Option | Cost | Risk / effect | Verdict |
|---|---|---|---|
| (a) Accept and monitor | 0 | One curious user or a crawler typing 10–20 names takes every module down for the day. Monitoring only tells us afterwards | Not enough for a public go-live |
| (b) Breaker on Ops `cf/d1-today` | New subrequest per miss; proxy needs a credential/Access service token for meridian-ops (secret + config change); analytics lag minutes | Account-wide view (good), but stale and adds a cross-Worker dependency and a secret | Second choice |
| **(b′) Metered miss budget in D1** (recommended) | One PK read before and one UPSERT after each **miss** (hits untouched): `value = value + meta.rows_read` under a dated key (e.g. `holdings_pipeline_state` key `exposure_rows_YYYY-MM-DD`, which sorts before `offset_` and so is invisible to R0); ≤ a few dozen writes/day; no schema change, no new service, no index | Refuse **uncached** computation with 503 + `Retry-After` (until 00:00Z) once the day's metered rows ≥ a cap (proposal **1.5M/day**, 30% of the limit; ≈ 6 searches, ≈ 2 broadest); cached answers keep working. Uses D1's own `rows_read`, so it also settles the temp-table question and covers F1 automatically. Overshoot ≤ concurrent misses × 0.72M | **Recommend** |
| (c) Minimum term length / ticker-only fast path | Code only | **Term length does not reduce reads**: a contains-match reads all of V whatever its length. Only a ticker-only path (seek `idx_holdings_security`) is cheap, and it drops name matches → changes answers (product decision) | Not for December |
| (d) Precomputed popular-term list | Needs a write job or cron slot (4/5 used) | Data staleness; new recurring component | No |

**Recommendation:** ship X1 with the holdings release as built (it is a strict improvement and must not wait). Open a small ETF packet for **(b′)**, which also carries the F1 and F2 fixes and bumps `EXPOSURE_CACHE_GEN` to `x2`. Make (b′) a **release condition for the go-live (Thu 17 Dec)**, not for the holdings release. In January, serving from `entity_exposure_monthly` (Entities) removes the V floor.

## 6. Q5 — Part B (HLD.COST rollback R1)

- **R0b-C materialised correctly.** `WITH x AS MATERIALIZED (…) … WHERE mc IS NOT NULL AND (mh IS NULL OR mc > mh)`. Live plan #5 = SCAN etf_master + one covering MAX seek on each of `idx_holdings_status_series_month (snapshot_status=? AND series_id=?)` and `idx_snapshot_series (series_id=?)` per series — the review's R0b-C. Reads ≈ E + 2E ≈ 2.5k. ✔
- **Union in R1 and R2.** Header comment, R1 ("each pair of the UNION … a pair in both is run once"), R2 ("same UNION … then re-run R0b: expect no rows"). R1 stays self-guarding (`snapshot_status='complete' AND NOT EXISTS header`), so a spurious pair cannot do harm. ✔
- **Runbook vs COST.REVIEW §10.** Condition 2 → §2 + step 0 (STOP if holdings ≠ `b12dc029…`) ✔; 3 → §3 hold from step 1 to 5, `hold_all_jobs` or recorded no-`/run` incl. boost ✔; 4 → step 3 **HARD GATE** 3a = 0 and 3b = 0 before any reader or the writer ✔; 5 → §3a item 5 order migration → proxy → entities-api → writer, readers-only rollback forbidden ✔ (M4 table unchanged) ✔; 6 → §5 `per_etf w / rows ≈ 9.0` per fresh month and R-EXP1 `newest_stored_month` before (Sat 12) / after (Mon 14) ✔; 7 → R2 follow-up listed as not a gate ✔.
- **Test.** `R0b finds a keyless header-less month (first chunk failed)…` (NEWF no header at all; OLDF served 2026-08 + failed 2026-11) and the R0b local-plan test **fail on the daae367 rollback file** (mutation, 2 of 6 fail, 4 old pass) and pass on 0d0ff32. ✔
- Note N7 (wording): runbook §4 and the EXPOSURE report §9 call the proxy rollback target "the uncached daae367-era route". `9253b611` (26 Oct) **predates** daae367: it is the correlated-MAX route, several million reads per search. The M4 consequence is unchanged; the D1-read warning should say "pre-daae367, ≈ 2–4M per search".

## 7. Q6 — tests

- **Mutation:** `PROXY_SRC` = daae367 `index.js` → 7 of 8 new exposure tests fail; "same answers" passes by design. Rollback tests on the daae367 SQL → the 2 new ones fail. ✔
- **D7** justified (10 → 8 exactly). **Nothing weakened:** the diff of `tests/` removes no assertion other than the D7 floor line.
- **Gap (feeds F1):** the "bounded" test checks plan shape only; it cannot see a range read through an equality seek on a high-cardinality key (the same gap DML-1130-5 recorded for A05). A test with a shared placeholder CUSIP would have caught F1.

## 8. Findings

| # | Type | Finding | Blocks? |
|---|---|---|---|
| **F1** | **should-fix (before go-live)** | Trend CUSIP branch is not bounded by the 1,000-hit cap. `tc` takes every 9-char, non-`000000000` CUSIP of the hit rows; `cand` then reads **all** rows with that CUSIP in all months (+ rowid fetch each). A placeholder CUSIP (anything other than `000000000`: e.g. `999999999`, padded `N/A`) on one matched row costs 2 × its row count. E3: 1 hit → 20,001 candidates. Ticker and name keys are bounded (every V row with that key is itself a hit). **Fix (in the (b′) packet, gen `x2`):** cap each key's seek (e.g. keep a CUSIP only if `(SELECT COUNT(*) FROM (SELECT 1 FROM fund_holdings_monthly c WHERE c.cusip = k LIMIT 5001)) ≤ 5000`, itself ≤ 5k covering reads), or treat all-same-digit CUSIPs as placeholders; add a test with a shared placeholder. Release lane: (b′)'s meter covers it in the meantime | No (holdings release); yes for go-live with (b′) |
| **F2** | should-fix (before go-live) | Typographic apostrophes `’ ‘` (smart punctuation on Apple devices) are refused with 400 (E1: `L’OREAL`, `O’REILLY`). Fix: map U+2018/U+2019 → `'` before validation (server; gen bump) | No |
| **F3** | should-fix → Q4 | The abuse guard bounds key length/alphabet, not key count or cost; each distinct valid term is a full uncached call. Addressed by (b′) | Go-live condition |
| N1 | note | Temp-table billing not established; settle with `meta.rows_read` at step 4a (`stock=A` vs `stock=NVIDIA`) | No |
| N2 | note | Cache is per colo: real uncached-call count = distinct terms × colos per 12 h | No |
| N3 | note | `lm.filing_date` = MAX over all served headers of the series, not the newest month's date (D3) | No |
| N4 | note, pre-existing (kept for golden) | Stock `total_assets_exposed` = `SUM(m.net_assets)` over matching **rows**, so a fund with two matching rows (e.g. `NVIDIA CORP` and `nvidia corp `) is counted twice; country's is the first ticker group's sum (EXPOSURE Q1). Fix in an ETF packet with a gen bump | No |
| N5 | note, pre-existing | The trend counts rows of any `snapshot_status` (as daae367's P16 did), so a held month's rows can appear in the trend before its header lands | No |
| N6 | note | **No X1-only rollback once the writer is live:** a proxy rollback is forbidden by M4 after step 5. So X1 must be verified at step 4a, before step 5 (see release conditions). If X1 misbehaves after step 5, the remedy is a roll-forward (e.g. deploy the daae367 `index.js` proxy, dual-condition correct but uncached) — never `wrangler rollback 9253b611` alone | No (release condition) |
| N7 | note | Runbook §4 / EXPOSURE §9 wording: `9253b611` is pre-daae367, not "daae367-era" (§6) | No |
| N8 | note | The report's §3.1 says `hit` is re-read twice; the plan shows five re-reads (sort, agg, tk, tn, tc), the last three only when ≤ 1,000 hits — immaterial | No |
| N9 | note | `sqlite_stat1` does not exist on `meridian-etf`; future estimates cannot use it (DML-1130-5's rule names it as an option) | No |

## 9. ETF Product Lead sign-off — **SIGNED WITH CONDITIONS**

- Same answers on complete data: verified independently (golden regenerated from daae367 source). D1–D9 accepted; D2/D3 narrowings are invisible in the UI's normal use.
- Bounded on the live schema: verified for every variant and the broadest term, with F1 as the one data-dependent exception.
- Cache semantics consistent with the header rule; no partial-month caching under the new writer.
- Part B: R1 closed as COST.REVIEW §8 required.
- Conditions:
  1. Deploy order and gates of COST runbook §3/§3a unchanged; X1 ships inside step 4a.
  2. At step 4a, **before step 5**: `/api/etf-exposure?stock=NVIDIA&meta=fc` and `?country=US&meta=fc` return 200 with the expected shape; the repeat shows `x-exposure-cache: hit` (a double `miss` = cache absent: report, then apply the uncached budget); record `meta.rows_read`/D1 insights for one cold `stock=NVIDIA` and one cold `stock=A` (N1). If any of this fails, roll back the proxy **then** (writer not yet live), not after step 5 (N6).
  3. (b′) metered miss budget + F1 + F2 (gen `x2`) built, reviewed and deployed **before go-live 17 Dec**.
  4. Runbook wording N7 corrected by the release packet (no code impact).

## 10. Release conditions for meridian-proxy

1. Holdings release per COST runbook §3/§3a (migration → hard gate → proxy → entities-api → writer). Rollback target re-read (`9253b611…`).
2. ETF PL conditions 2 (step-4a checks before step 5, read-meter for N1) and 4.
3. Go-live (17 Dec) additionally requires the (b′) packet (with F1, F2) deployed and verified.
4. Follow-ups: N4 totals fix (ETF), January `entity_exposure_monthly` serving (Entities), COST R2 (already listed).

## 11. Experiments (temp copies, scratchpad only)

- **E1** validation vs real input: `L'OREAL`, `BERKSHIRE HATHAWAY INC-CL B`, `AT&T`, `T-MOBILE US`, `ÆON`, `NESTLÉ` → 200; `L’OREAL`, `O’REILLY`, `MSCI*`, `#1 CO` → 400.
- **E2** 30 random valid terms → 30 cache keys, 90 D1 statements (3 per miss).
- **E3** fixture + 20,000 older rows sharing CUSIP `999999999` + one `TINYMATCH CORP` row with that CUSIP in a newest month → 1 hit, trend computed, `cand` = 20,001 rows.
- Golden regeneration and mutation runs as in §3.1 and §7.

## 12. Non-actions

- **D1:** 2 calls, 6 statements: 5 `EXPLAIN QUERY PLAN` (0 rows read, 0 written) and 1 `sqlite_stat1` read (failed: no such table, 0 rows). No table rows read or written; no DDL, `--file` or PRAGMA.
- **No** live HTTP calls to the Workers, deploys, rollbacks, `deployments list`, commits, pushes, installs, secrets or `.env*`. `13F Seed/gleif-seed.js` untouched. No subagents.
- **Web:** Cloudflare docs fetched read-only (D1 pricing/limits, Workers Cache API, How the cache works).
- **Repo writes:** this report only. No Status, board, Tower, `claude/factory/`, LANE_OPENER or Main Lane record edited. One read-only test (`fi-009-worker`) run in the repo tree; `git status` of `App/` unchanged afterwards.
