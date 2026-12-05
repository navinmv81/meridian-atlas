MA-DEC-ETF.EXPOSURE2.REVIEW — Report: independent review of the exposure read budget, CUSIP bound and apostrophe fix

```text
PACKET:     MA-DEC-ETF.EXPOSURE2.REVIEW · Control v1 (a96ed33e…9cc67) · Task v1 (4354a73b…77e3)
RUN:        r-20261204T204730Z-ba68 · Architect (REVIEW-A) + ETF PL sign-off · interactive, LANE_OPENER_v4
SESSION:    fbcaa2bf… (not 88bc6aa3…, the build)
REVIEWS:    MA-DEC-ETF.EXPOSURE2 · commit 1e966fe (parent 0d0ff32) · report 22d58aee…42da
VERDICT:    NEEDS_FOUNDER_DECISION — the build meets its Control on every item; one design gap (R1, concurrent misses) needs a Founder call before go-live
```

## 1. Verdict in six lines

1. **The build is correct to its Control.** (b′), F1, F2 and gen `x2` are implemented as specified. Every suite is green and golden is 22/22 byte-equal. The mutation check reproduces (13/17 tests fail on `0d0ff32`, including all 9 new ones).
2. **Fail-closed is proven by experiment** on counter read errors, bad counter values, write errors and a missing D1 binding. Cache hits are served in every case.
3. **R1 (decision): concurrent misses are not bounded.** N simultaneous misses all pass the same under-budget reading. Measured: 10 parallel broad misses starting at 1,499,999 end the day at **8,699,999**, which is past the 5M hard limit. A margin does not fix this. An atomic reserve-before-compute (one conditional UPSERT) does. I recommend it before go-live.
4. **F1 is bounded for every input.** E3 goes from 20,001 candidates to 1. The count stops at cap + 1. Placeholders are dropped, and the shared 13,000 cap is the real guard.
5. **F2** maps `‘ ’ ʼ` before validation and keying. Other look-alikes are listed in N6 (list only, no scope creep).
6. **ETF PL: SIGNED WITH CONDITIONS** (R1 decided before go-live; go-live checks in §8). A PASS here is not deploy permission.

## 2. Preconditions (Task step 1)

- No `.git/*.lock`. Branch `December-2026`. `HEAD` = `origin/December-2026` = `1e966fe843746ebc4e85c446802130da41fdde06`, which contains `1e966fe`.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` matches. `dispatch check`: eligible = [MA-DEC-ETF.EXPOSURE2.REVIEW], running = []. `begin` printed `BEGIN MA-DEC-ETF.EXPOSURE2.REVIEW run r-20261204T204730Z-ba68`.
- Control `a96ed33e…` and Task `4354a73b…` match `_Status.json`. Build report sha256 `22d58aee…42da` matches the Control's pin. `index.js` at `1e966fe` is `fcc375b9…a141`, as the build report states.
- Work copy: `git archive 1e966fe` (full tree) in the session scratchpad. Experiments ran there only.

## 3. Q1 — budget (b′)

### 3.1 Order and paths (code read + experiments)

| Check | Result |
|---|---|
| Misses only | Hit path returns before any meter code; experiment: a primed hit is served `200 hit` with `env.DB = undefined`. |
| Counter read before heavy SQL | The D1 call order on a miss is: meter read → `SELECT 1 FROM fund_snapshot_monthly LIMIT 1` → alias → exposure statement → meter UPSERT. The per-isolate latch check comes before the meter read. |
| At/over budget | 503, `Retry-After` = seconds to 00:00 UTC (min 1), `Cache-Control: no-store`, CORS headers present, nothing computed, nothing cached. A refused miss costs **1 D1 call (PK read), 0 writes** (E2b). |
| Under budget | Compute, then one UPSERT adding `meta.rows_read`. Fallback is 250,000 if `meta` is absent. A no-data 404 is charged 1. |
| Front end | `ma-etf.js:2581–2587` shows `data.error` as text and does not retry. A 503 shows the "resting" message. |

### 3.2 Fail closed (experiments, `exp/q1.mjs`)

| # | Injected | Status | Computed? | Cached? |
|---|---|---|---|---|
| E1a | meter read throws | 503, `Retry-After: 60` | no (0 exposure statements) | no |
| E1b | counter value `abc`, `NaN`, `Infinity`, `1.5e6` | 503 | no | no |
| E1b′ | counter value `''`, `' '`, `-9999999999` | 200 (read as 0 / negative) | yes | — (see N1) |
| E1c | UPSERT throws | 503, body `ok:false` | 1 compute, not served | no |
| E1c′ | next miss in the same isolate, D1 healthy | 503, **0 D1 calls** (latch) | no | no |
| E1d | `env.DB` undefined | hit 200; miss 503 | no | — |
| E1e | compute throws and the fallback charge throws | 500 (route's existing path) | — | no |

Both the read and the write fail closed. The write path can only fail after compute, so it costs one unmetered compute per isolate (as the build report's N2 says). Under the account hard limit D1 refuses reads too, so the meter read fails first and nothing is computed.

### 3.3 Concurrency — R1 (experiments, `exp/q1.mjs` E2)

The miss handler does **read → compute → add**, so every miss that starts before the first UPSERT lands sees the same reading.

| N concurrent distinct misses | rows_read each | Start | End of day | Overshoot past 1.5M |
|---|---|---|---|---|
| 5 | 720,000 | 1,499,999 | 5,099,999 | 3.6M |
| 10 | 250,000 | 1,499,999 | 3,999,999 | 2.5M |
| 10 | 720,000 | 1,499,999 | 8,699,999 | 7.2M |

**Bound:** final = used + N × R, where used < 1.5M and R ≈ 0.25–0.72M. The code places no limit on N. N is the number of misses whose compute windows overlap, across all isolates and colos (the cache is per colo). The hard limit is breached when N ≥ (5M − other modules' reads − used) / R. Even with zero other load, that is **≈ 5–7 broad or ≈ 15–20 normal** concurrent misses.

- **Organic UI traffic:** acceptable. The front end sends one search at a time, so N is realistically 1–2.
- **Scripted burst:** not acceptable. The endpoint is public (`Access-Control-Allow-Origin: *`), and ten parallel `fetch`es with distinct terms take every D1 module down for the rest of the UTC day. That is the exact failure (b′) exists to prevent. The prior review accepted "overshoot ≤ concurrent misses × 0.72M" without testing N.
- **A margin does not fix it.** Lowering the budget moves the starting point but leaves N unbounded.
- **Fix (recommended, small):** reserve before compute with one atomic conditional UPSERT, then reconcile after compute:
  - **Reserve:** `INSERT … VALUES (?1, ?2, now) ON CONFLICT(key) DO UPDATE SET value = value + ?2 … WHERE CAST(value AS INTEGER) < ?3`. Here `?2` = a reserve of ≈ 750,000 (at or above the broad-term estimate) and `?3` = the budget. `meta.changes = 1` → compute; `0` → 503.
  - **Reconcile:** one UPSERT of `rows_read − reserve` after compute, which may be negative.
  - D1 executes writes serially on its primary, so the reservation is atomic. Prototype (`exp/reserve.mjs`): 10 reservations of 720k against 1.5M are admitted `1,1,1,0,0,…`, ending at 2.16M (≤ budget + one reserve). The plan is empty (single-row VALUES + PK conflict), as for the current UPSERT.
  - **Effect:** total ≤ budget + one reserve (plus any excess of an actual over the reserve), whatever N is. The meter read is replaced by the reserve. Cost is 2 writes per admitted miss and **0 rows written** per refused miss (the `WHERE` makes it a no-op).
  - **Founder decision needed:** the Control specified "one UPSERT" and 1–2 writes per miss.

### 3.4 Key, rollover, R0, consumers, writes

- **Key:** `exposure_rows_YYYY-MM-DD` from `new Date(nowMs).toISOString().slice(0,10)` (UTC), e.g. `exposure_rows_2026-12-04`. `'exposure_rows_' < 'offset_' < 'writes_today_'`, so the key is outside both the R0 range (`key >= 'offset_' AND key < 'offset\`'`, in `ma-dec-hld-cost-{1-precheck,3-postcheck,rollback}.sql`) and the Ops `writes_today_` range (`index.js` `/api/ops-health`). **Invisible to R0: confirmed.**
- **Rollover:** a new UTC day uses a new key (test, plus code). The key is fixed when the miss starts, so a compute that straddles 00:00 UTC charges the previous day (negligible, N8).
- **Consumers of `holdings_pipeline_state` (every reader at `1e966fe`):**
  - holdings `holdings-pipeline.js:122` reads `key IN ('etf_offset', cursor series, cursor stall)`; lines 324/672 read `key = ?`; deletes are by key.
  - Ops `ops-api.js:826` and `/api/ops-health` read named keys with `IN`, plus the `writes_today_` range.
  - Entities seed/enrich/figi/delta, exp-backfill, bonds and the Corporate Atlas scripts read named keys.
  - The only full listing is a manual `ORDER BY key` in `DEPLOYMENT_READINESS_2026-06-20.md`, which is harmless.
  - **No consumer is affected.**
- **Writes per miss:** 1 statement (experiment: 2 misses → 2 writes, 1 row). rows_written ≈ 2 on the day's first insert (row + PK autoindex) and ≈ 1 on later updates (`value`/`updated_at` are not indexed). Refusals: 0. With R1's fix: 2 statements per admitted miss.

## 4. Q2 — F1 CUSIP bound (experiments, `exp/f1.mjs`; sqlite3 3.51 `.stats` VM steps on the issued statement, 0d0ff32 vs 1e966fe)

| Scenario | cand old → new | VM steps old → new | Trend |
|---|---|---|---|
| E3, placeholder `999999999` (1 hit + 20,000 older) | 20,001 → **1** | 380,986 → 978 | unchanged |
| E3, valid-looking `ABC123XY9`, over cap | 20,001 → **1** | 380,986 → 105,029 (the count reads 13,001 then stops) | unchanged |
| 1,000 hits (= cap), 1,000 distinct CUSIPs × 51 rows | 51,000 → **1,000** | 1,099,994 → 252,056 | unchanged |
| 1,000 hits, 1,000 CUSIPs × 13 rows (= 13,000, at cap) | 13,000 → 13,000 | 377,994 → 496,029 | unchanged |
| 1,001 hits (over the hit cap) | 0 → 0 | 55,007 → 55,013 | `[]` both |
| Placeholder mix (`000000000`, `999999999`, `AAAAAAAAA`, `N/A      `, `123-45-67`, blanks, `0000000O0`) × 3,000 | 18,007 → 3,007 | 344,111 → 83,086 | unchanged |

- **Bounded for every input.**
  - The CUSIP branch can only run when `agg.n ≤ 1,000` hits. At most 1,000 distinct CUSIPs feed `tc`.
  - `tcn` reads at most **cap + 1 = 13,001** covering-index entries (plus ≤ 1,000 seek starts). The `LIMIT` is honoured: VM steps stop at ≈ 13k rows on the 20k and 51k inputs.
  - Over the cap, `z` runs no seeks.
- **The count's own cost:**
  - ≤ 13,001 rows read, about 5% of the ≈ 0.25M floor.
  - Under the cap the CUSIP rows are read twice (count + seek), so the worst case is ≈ 13k + 13k + rowid fetches ≈ 0.04M. The 1,000 × 13 case shows this (+31% VM steps on a synthetic table). That is acceptable.
- **Placeholders:** the filter is a heuristic (`0000000O0` passes, as it should, since it is alphanumeric and not one repeated character). The **shared cap is the real guard**, which is the right design: a per-CUSIP cap could still cost ≈ 1,000 × cap.
- **Narrowing (N4):** over the cap, rows matched *only* by CUSIP (renamed securities with a different name and no shared ticker) drop out of the trend silently. Golden is unaffected. This applies only to terms whose CUSIP set exceeds 13,000 rows.

## 5. Q3 — F2 normalisation (code + `exp/f2.mjs`)

- **Order:** the `.replace(/[‘’ʼ]/g, "'")` runs first, then `trim`, whitespace collapse, `toUpperCase`, regex validation, and then the cache key is built from the normalised `term`. Results:
  - `L’OREAL`, `l‘oreal` and `LʼOREAL` all return 200 with key `stock/L'OREAL/50/plain`.
  - ` O’REILLY ` returns 200 with query `O'REILLY`.
- **Other look-alikes, still 400 (list only, for a later gen bump; not in this packet's scope):**
  - Apostrophe-like: U+FF07 `＇`, U+201B `‛`, U+2032 `′`, U+00B4 `´`, U+0060 `` ` ``.
  - Dashes: U+2010 `‐`, U+2013 `–`, U+2014 `—`. iOS smart punctuation turns `--` into `—`, so `COCA—COLA` is the likeliest real case.
  - U+FF06 `＆`.
  - U+201C/U+201D `“ ”`, which correctly stay refused.
  - U+00A0 (NBSP) is already handled by `\s`. Accented letters pass (`NESTLÉ` → key `NESTL%C3%89`).
  - Simplest later fix: map U+2010–U+2015 → `-` and the apostrophe set → `'`, or NFKC plus those two maps.

## 6. Q4 — same answers

- **Golden 22/22 byte-equal** (exposure suite, re-run here). `golden-daae367.json` is unchanged between `0d0ff32` and `1e966fe` (`git diff --quiet`; sha256 `09d902e9…1899`). The golden test also passes on `0d0ff32`, so the 22 bodies are identical across builds.
- **`x-exposure-budget` is not stored in the cache.** On a miss the header is `9/1500000`. The cached copy's headers have `x-exposure-budget = null`, and the repeat is a hit with no budget header (`exp/q1.mjs` Q4).
- **Gen `x2`:** the only key written is `https://meridian-cache/etf-exposure/x2/stock/NVIDIA/50/fc`.
- `wrangler.toml` is unchanged. Bindings, vars and routes were not touched.

## 7. Q5 — tests

| Suite (at `1e966fe`, full archive) | Result |
|---|---|
| `App/ETF Refresh/tests/*.mjs` | 47 / 47 (etf-exposure 17/17) |
| `App/ETF Refresh/uit/tests/*.mjs` | 13 / 13 |
| `App/Corporate Atlas/tests/*.test.mjs` | 97 pass, 26 skipped, 1 file fail in the archive: `fi-009-worker` needs `git show acfd069:…` (no `.git` in an archive). Run in the repo at HEAD = `1e966fe`: **133/133**. Effective 0 fail. |
| `App/Ops/tests/*.mjs` minus `ingest-contract.mjs` | 19 / 19 |
| `tools/factory/test/*.mjs` | 79 / 79 |

- **Mutation:** `PROXY_SRC = 0d0ff32 index.js` gives **13 fail / 4 pass**, and all 9 new tests are among the failures. The 4 that pass (golden, abuse guard, trend cap, D2) cover unchanged behaviour. This matches the build report.
- **Nothing weakened.** All 8 removed test lines are replaced by stricter or updated ones:
  - D1 call counts 3/2 → 5/4 (meter read + UPSERT), plus a new "hit has no budget header" assertion.
  - `x1` → `x2` key prefix.
  - The "D1 down → 500" case became "→ 503" (fail closed), and a new case keeps the 500 path (meter fine, statement fails, 250k charged).
  - `okScan` gains `tcn`, and the holdings alias set gains `c`, with a new assertion that the CUSIP count is `SEARCH c USING COVERING INDEX idx_holdings_cusip (cusip=?)`.
- **`holdings-proxy.test.mjs`:** the only change adds the live `holdings_pipeline_state` DDL (same as `schema-phase1-holdings.sql`) to the fixture schema. Without it the exposure route returns 503 by design. No assertion changed. This is explained and correct.
- **Test gap (note):** no test covers concurrent misses. R1's fix should add one (N parallel misses → at most ⌈budget / reserve⌉ admitted).

## 8. Findings

| # | Type | Finding | Blocks go-live? |
|---|---|---|---|
| **R1** | **must-fix (recommended) — Founder decision** | Concurrent misses all pass one under-budget reading. Overshoot = N × R with N unbounded; 10 parallel broad misses → 8.7M (§3.3). Fix: atomic conditional reserve before compute + reconcile after (2 writes per admitted miss, 0 per refusal), with a concurrency test. Alternative: Founder accepts the residual burst risk for December, relying on organic UI traffic | **Yes, unless the Founder accepts the risk** |
| N1 | note | Counter text `''`, `' '` or a negative number reads as ≤ 0 and computes (E1b′). Only this code writes the key (always an integer string), so this is not reachable in normal use. It also gives an operator a clean manual reset (`DELETE` the key), which belongs in the runbook, not in a write | No |
| N2 | note | UPSERT failure costs one unmetered compute per isolate. Agrees with the build's N2. Acceptable | No |
| N3 | note | Refused misses cost 1 PK read each and 0 writes. Workers Free caps requests at 100k/day, so refusals are ≤ 0.1M reads/day | No |
| N4 | note | Over the 13,000 cap, CUSIP-only trend rows (renames) drop silently. Under the cap the CUSIP rows are read twice (≤ ≈ 0.04M). Golden unaffected. Fold into the January `entity_exposure_monthly` work with EXPOSURE.REVIEW N4/N5 | No |
| N5 | note | The placeholder filter is heuristic; the shared cap is the guard. Correct as built | No |
| N6 | note | F2 look-alikes still refused (§5). Dashes are the likeliest real case (`COCA—COLA`). Later gen bump; list only | No |
| N7 | note | `x-exposure-budget` is not in `Access-Control-Expose-Headers`. Check it with `curl -sI`, not page JS. Intended (as D9) | No |
| N8 | note | A compute that straddles 00:00 UTC charges the previous day | No |
| N9 | note | The meter's writes (≤ ≈ 10/day) are not in the shared `writes_today_` guard. Negligible | No |
| N10 | note | Stale keys accrue one per day. No clean-up in December, as the Control allows. A later ETF packet can drop old keys with one PK-range DELETE | No |
| N11 | note | Product effect of 1.5M/day: ≈ 2–6 distinct uncached searches site-wide per day (per colo), then new terms rest until 00:00 UTC while cached ones keep working. Accepted in DML-1204-4. Re-examine after a week of go-live data | No |

## 9. ETF Product Lead sign-off — **SIGNED WITH CONDITIONS**

- **Answers:** unchanged for all 22 golden queries. The only user-visible changes are intended:
  - the "resting until 00:00 UTC" message once the daily budget is used;
  - smart-apostrophe names now work;
  - the trend narrows only beyond 13,000 CUSIP rows (N4).
- **Domain rules:** the counter lives in the ETF domain's own state table under a key no other job reads. There is no schema change, no new binding, no cron and no secret.
- **Condition 1:** R1 is decided before go-live, either by the atomic reserve fix (recommended, small packet with its own review, gen bump not needed because bodies are unchanged) or by the Founder's explicit acceptance of the burst risk, recorded in the Decisions Log.
- **Condition 2:** the go-live checks below are in runbook step 4a, before step 5 (EXPOSURE.REVIEW N6 still applies: no X1-only rollback after step 5).

### Go-live checks (runbook step 4a, after the meridian-proxy deploy)

1. **One cold miss:** `curl -sI '<proxy>/api/etf-exposure?stock=NVIDIA&meta=fc'` → `200`, `x-exposure-cache: miss`, `x-exposure-budget: <n>/1500000`. Record `n`; it is the real `rows_read`.
2. **Broad term:** `stock=A` once, cold. Record its `n`. This settles EXPOSURE.REVIEW N1 (temp-table billing) and sizes R1's reserve.
3. **Repeat of check 1** from the same location → `x-exposure-cache: hit`, **no** `x-exposure-budget` header, same body bytes.
4. **Counter row visible:** one PK read, `SELECT key, value FROM holdings_pipeline_state WHERE key = 'exposure_rows_<UTC date>'`. The value should be about the sum of the `n`s above.
5. **F2:** `stock=L%E2%80%99OREAL` → 200, `"query":"L'OREAL"`.
6. **Do not** force a 503 in production: no setting the counter to ≥ 1.5M, and no burst test. The 503 and fail-closed paths are proven by tests and by this review's experiments.
7. **Day after:** compare the counter with Ops `cf/d1-today` rows read. If the counter often reaches 1.5M, revisit the budget (N11).
8. **If R1 is fixed:** with checks 1–2, confirm the counter moved by `reserve` then by `rows_read − reserve` (net = `rows_read`).

## 10. Non-actions

- **D1:** none. No EXPLAIN was needed: the build's live EXPLAIN (0 rows, no SCAN) plus the local-plan assertions in the suite cover the changed SQL. No table reads or writes and no system-table reads.
- **No** live HTTP calls, deploys, commits, pushes, secrets or `.env*`, installs or subagents. `13F Seed/gleif-seed.js` untouched.
- **Repo writes:** this report only. Experiments and archives are in the session scratchpad (`exp/q1.mjs`, `exp/f1.mjs`, `exp/f2.mjs`, `exp/reserve.mjs`, `full/`).
