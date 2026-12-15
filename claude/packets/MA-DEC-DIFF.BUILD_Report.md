# MA-DEC-DIFF.BUILD — Report (Control v1, Task v1)

```text
RUN:        r-20261215T151437Z-21dd · interactive Claude Code via LANE_OPENER_v4 · Tue 15 Dec 2026, from 15:14Z
ROLE:       Engineering Lead under ETF PL domain rules
BASE:       a4a9087b5b483229a0a08ccf4015b4dd68588053 (= origin/December-2026 at start)
COMMIT 1:   b89317a  "safety" — kill switches (all off), D1-limits harness, front-end messages, packet records
COMMIT 2:   the commit that adds this report — "features" (its own hash is not written here; see git log / the reply)
OUTCOME:    both commits built and green; pushed together after commit 2
```

## 0. Preconditions, scope, what this run did not do
- No `.git/*.lock`; branch `December-2026`; HEAD = `git ls-remote origin refs/heads/December-2026` = `a4a9087b5b48…`.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` ✓. Control v1 `07fb3494…bf0` ✓, Task v1 `212d631b…dcc` ✓ (Status file).
  `dispatch.mjs check`: eligible = [MA-DEC-DIFF.BUILD], running = []. `begin` → `BEGIN MA-DEC-DIFF.BUILD run r-20261215T151437Z-21dd`.
- All 15 pinned records matched their sha256 before commit 1 and were committed unedited.
- **0 D1 calls of any kind, 0 `wrangler`, 0 HTTP to D1-backed routes, no deploy, no `docs/`, no stamp.** No secret or
  `.env*` read. No other Worker, no `holdings-pipeline.js`. No Status / board / Tower / LANE_OPENER / config /
  `CLAUDE.md` / Decisions Log written or committed. No amend, reset, rebase, pull or force. No subagent.
- **Disclosure (staging):** while preparing commit 2 I first staged the kit's `statements/` and `rendered/` folders by
  directory path, which the Rules prohibit. I unstaged both with `git restore --staged` (index only, before any commit)
  and re-added their 63 files one by one by name. Every file in both commits was staged by name.
- **Every figure below is local (node:sqlite / sqlite3 3.51), unmeasured on D1**, unless it quotes a committed report.

## 1. Limits applied (harness `App/ETF Refresh/tests/d1-limits.{mjs,test.mjs}`)
| Limit | Value | How it is enforced |
|---|---|---|
| Compound SELECT terms | ≤ 5 | static count of UNION/INTERSECT/EXCEPT per level **and** sqlite3 `.limit compound_select 5` + `EXPLAIN` |
| SQL statement length | ≤ 100,000 bytes | static UTF-8 byte count **and** `.limit sql_length 100000` |
| Bound parameters | ≤ 100 | static SQLite numbering (`?NNN`, bare `?`) **and** `.limit variable_number 100` |
| Lint | — | no scalar subquery and no `IN (SELECT …)` / `NOT IN (SELECT …)` in a row-level `WHERE` or `ON`, unless the subquery only reads a **one-row** `MATERIALIZED` CTE that is joined into the same SELECT |

Source: Cloudflare, *D1 Limits*, https://developers.cloudflare.com/d1/platform/limits/ — as quoted in
`MA-DEC-ETF.CHANGES.REVIEW_Report.md` §1 ("Maximum `SELECT` terms in a compound statement … 5", page modified
2026-11-30). **Not re-read in this session** (no fetch tool without a subagent; subagents prohibited). The 100,000-byte
and 100-parameter values are the same page's published limits. A harness self-test proves the sqlite3 shell refuses 6
terms, `?101` and a 100,001-byte statement, and accepts 5 terms and `?100`.

**Statements covered:** every `env.DB.prepare(…)` site of `src/index.js` — 41 at a4a9087, 43 after commit 2 (the
meter's two sites in `diffServe`): 28 literal SQL texts, 14 sites naming 8 constants, 1 builder, `compareSql` for all 7 fund combinations (1, 2 or 3 of fund indexes 0–2), and a recorded fixture run of
the Changes / Overlap / Compare / Exposure calls proving the routes send nothing else. **54 statements after commit 2.**

**Lint scope (judgement — reviewer please confirm).** Two constructs are reported as exemptions, not passes, because the
Control's wording does not name them: (a) `EXISTS (SELECT …)` probes (`COMPLETE_MONTHS_SQL`, exposure's `lm`) — a
correlated index probe, the HLD.COST month pick; (b) the meter's `ON CONFLICT … DO UPDATE … WHERE (SELECT … FROM
json_each(value))` — evaluated once, on the single conflicting primary-key row. If the reviewer wants either counted,
the harness change is one line and the statements would need a redesign (the meter is shared with exposure x3).

## 2. Term counts per statement and lint, before (a4a9087) → after (commit 2)
| Statement | Terms before → after | Bytes after | Params after | Lint before | Lint after |
|---|---|---|---|---|---|
| `CHANGES_SQL` | 4 → 4 | 3,027 | 5 | **3 × `(SELECT ok FROM fits)` (H1), 4 × `NOT IN (SELECT …)` (H2)** | clean |
| `OVERLAP_SQL` | 3 → 3 | 3,066 | 6 | **2 × `(SELECT ok FROM fits)`** | clean |
| `compareSql`, 1 fund | 4 → 4 | 1,244 | 4 | **3 × `(SELECT COUNT(*) FROM h<i>)` per row** | clean |
| `compareSql`, 2 funds | **9** → 2 × 4 (fund) + 1 × 2 (pair), one batch | 1,244 / 1,475 | 4 / 6 | **as above + 2 in the pair** | clean |
| `compareSql`, 3 funds | **15** → 3 × 4 (fund) + 3 × 2 (pair), one batch | 1,244 / 1,475 | 4 / 6 | **as above + 6 in the pairs** | clean |
| `EXPOSURE_STOCK_SQL` | 3 → 3 | 2,855 | 5 | **3 × `IN (SELECT k FROM tk/tn/tc)`, 1 × `(SELECT n FROM tcn)`**; [EXISTS exempt] | clean; [EXISTS exempt] |
| `EXPOSURE_COUNTRY_SQL` | 2 → 2 | 1,237 | 2 | [EXISTS exempt] | unchanged |
| `EXPOSURE_CLAIM_SQL` / `_RECONCILE_SQL` / `_METER_READ_SQL` | 1 | 1,054 / 452 / 55 | 6 / 3 / 1 | [upsert WHERE exempt] / — / — | unchanged |
| `COMPLETE_MONTHS_SQL` | 1 | 290 | 2 | [EXISTS exempt] | unchanged |
| 28 literal statements (etf-list, snapshot, holdings-stored, universe-changes, look-ups) | 1 each | ≤ 593 | ≤ 3 | — | — |

**Harness at the end of commit 1:** 18 known failures, reported as node:test `todo` (suite green): `compareSql` 2- and
3-fund on **terms** and **sqlite** (SQLite's own compound limit) ×4 combinations; **lint** on `CHANGES_SQL`, `OVERLAP_SQL`,
`EXPOSURE_STOCK_SQL` and all 7 `compareSql` combinations. An exact-list test fails on any unlisted failure and on any
listed one that stops failing. **At the end of commit 2: the list is empty; 58/58 harness tests pass.**
`PROXY_SRC=<a4a9087 index.js>` → 19 failures (the 18 + the exact-list test).

## 3. Commit 1 — "safety" (`b89317a`, releasable alone)
- **Kill switches** (`src/index.js`): `CHANGES_ENABLED`, `OVERLAP_ENABLED`, `COMPARE_ENABLED`, `EXPOSURE_ENABLED`, all
  `false`. Off → HTTP 503, `Cache-Control: no-store`, CORS, JSON `{ <route's existing fields, empty>, error:
  'temporarily unavailable', unavailable: true, reason: 'temporarily unavailable' }`, returned as the route's first
  statement — before parameter checks, any D1 call, cache read or meter touch. `error` is included so the **live**
  (November) page, which prints `data.error` for Overlap/Compare/Exposure, shows a sentence, not "undefined".
  To flip: set the constant to `true`, deploy `meridian-proxy` (runbook v5); off again: `false` + deploy, or roll back.
- **Switch tests** (`tests/kill-switch.test.mjs`, 4 tests): shipped source has all four `= false`; off → for 15 calls
  (incl. bad params and `meta=fc`) 503/unavailable/no-store/CORS/exact key order and **zero touches** of `env.DB`,
  `caches.default` and `ctx.waitUntil` (Proxy stubs that throw and record any property access); each switch alone on →
  only that route reads D1, the other three stay 503 with 0 D1 calls; an unswitched route still answers.
  `PROXY_SRC=a4a9087` → 3 of 4 fail.
- **Front end** (`App/ma-etf.js`): one escaped plain sentence for `unavailable`, for `too_large`/`reason`, and for
  `busy` / `exhausted` / fail-closed refusals on Changes, Overlap and Compare; Exposure gains the `unavailable` sentence
  (its busy-retry/exhausted UI is unchanged). Compare shows each too-large fund's reason above the grid. Changes no
  longer throws on a non-200 with a JSON body. **Prefetch:** none fired before this build — the three tool panels had
  auto-run hooks (`setTimeout(run…, 100)` when opened with prefilled tickers), but no caller passes enough prefill to
  trigger them; Changes fetches only on its tab click. The three hooks are removed (prefill stays in the inputs), so
  every fetch now follows an explicit click or Enter. Response shapes only gained fields.
  `tests/etf-diff-ui.test.mjs` (5 tests; `ETF_SRC=a4a9087 ma-etf.js` → 5/5 fail).
- **Test loader** `tests/load-proxy.mjs`: the feature suites (`etf-changes`, `etf-exposure`, `holdings-proxy`,
  `holdings-uit-routes`, the harness, cache/meter) import `src/index.js` with the switch constants flipped to `true`
  in a temp copy — the shipped text is tested with one constant changed. A source with no switches (1d58e8f, a4a9087)
  is imported unchanged, so mutation checks still work.
- Suite after commit 1: ETF + UIT **169 pass, 18 todo, 0 fail** (was 123/123 at a4a9087).

## 4. Commit 2 — "features" (design (c), DIFF.EST §2)
- **Gate (item 5):** `fits` is `MATERIALIZED` (one row) and read only as `FROM fits CROSS JOIN … WHERE fits.ok` in
  Changes (n/x/w), Overlap (s/c) and every Compare statement. **Anti-joins:** `diffOnlyIn`'s two `NOT IN (SELECT …)` lists
  are now `MATERIALIZED` key CTEs (`<y>_c` = distinct non-NULL CUSIPs, `<y>_n` = distinct names of NULL-CUSIP rows) and
  `LEFT JOIN … WHERE <y>_c.k IS NULL AND <y>_n.k IS NULL`. Local plan: four `SEARCH … USING AUTOMATIC COVERING INDEX (k=?)`
  look-ups, no `CORRELATED`, months by `idx_holdings_series_month` (asserted in `etf-changes.test.mjs`).
- **Compare (item 6):** `compareSql(funds)` returns `[{sql, params}]`: one statement per fund (t / c / k / z, 4 terms)
  and one per pair (p, 1 term + the 2-term pair CTE), sent as **one `env.DB.batch()`**; 3-fund cap (`.slice(0, 3)`) kept.
  Consequence: each month is read once per statement using it — **k reads per month for a k-fund call (3 for 3 funds)**,
  vs 1 in a4a9087's single statement. The rows-read test bound now counts that (local, unmeasured on D1). *Alternative
  for the reviewer:* pack each pair into a fund statement (4 + 1 = 5 terms) — each month read twice for 3 funds — not
  done, because the Control specifies one statement per fund plus one per pair.
- **Exposure (item 7):** `tcn` is `MATERIALIZED` (one row) and read by `FROM tcn CROSS JOIN tc … WHERE tcn.n <= ?5`;
  `cand`'s three branches join `tk` / `tn` / `tc` instead of `IN (SELECT k …)`. Found while testing: with `cand` as a
  join of joins, SQLite flipped `tr`'s join and planned `SCAN t USING INDEX idx_holdings_month` (a full index scan) —
  fixed by `cand CROSS JOIN fund_holdings_monthly t` (cand stays outer; id seeks), caught by the existing
  "bounded" exposure test. `EXPOSURE_CACHE_GEN` x3 → **x4** (three key assertions in `etf-exposure.test.mjs` updated).
- **Edge cache + shared meter (item 8):** `diffServe()` for Changes, Overlap, Compare. Key =
  `https://meridian-cache/etf-diff/d1/<route>/<symbols in request order>/<resolved months>/<fc|plain>` (`DIFF_CACHE_GEN
  = 'd1'`); months are resolved first by the route's existing header look-ups, so a new served month is a new key
  (Compare adds each symbol's newest header month and `nf` for not found). TTL 86,400 s. Not cached: errors, 404s,
  insufficient data, `too_large` (treated as a refusal — judgement), meter refusals, the switched-off 503. A hit makes
  no meter or heavy statement and is never charged. Meter: key `diff_meter_YYYY-MM-DD` (sorts before
  `exposure_meter_`, `offset_`, `writes_today_`), budget **500,000**, the exposure meter's own claim / read / reconcile
  SQL; rows reconciled = summed `meta.rows_read` of the heavy statement(s) (Compare: the batch), reserve kept when any
  meta is missing or compute throws. Refusals 503 `{ok:false, error:'busy', retryAfterSec:5}` /
  `{ok:false, error:'exhausted', resumesAt}`; fail closed as exposure (own per-isolate `diffMeterDownUntil`).
  Meter writes: ≤ 2 per uncached call against the 100k/day limit.
- **Equality and tests (item 9):** answers **byte-identical to `1d58e8f`** on the full fixture for all 13 route calls
  and the tie test (`etf-changes.test.mjs`); exposure byte-identical to the `daae367` golden set (22 queries). Guard
  boundaries (20,000 compared, 20,001 refused, read stops at 20,001) pass through `diffServe`. New
  `etf-diff-cache-meter.test.mjs` (12): miss/hit for each route (same bytes, no heavy/meter statement on hit, not
  charged); key normalisation, order, `meta`, and **new month ⇒ miss**; never-cached cases; one meter row/day shared by
  the three routes, Compare charged the batch sum; no meta ⇒ reserve; exhausted (Retry-After to 00:00 UTC);
  busy + stale-claim expiry; **concurrency** N = 2, 5, 12 parallel misses ⇒ exactly 1 computes, N − 1 `busy`, no claim
  left; fail closed (claim, classify, malformed value); reconcile failure ⇒ isolate refuses until 00:00 UTC then
  recovers; hits served when exhausted or meter unreadable; compute error keeps the reserve, 500 not cached.
- **Mutation check against `a4a9087`** (`PROXY_SRC` / `ETF_SRC` = its files): d1-limits 19 fail · kill-switch 3 fail ·
  cache-meter 12/12 fail · etf-changes 2 fail (batch/statement count, rows bound) · etf-exposure 2 fail (x4 keys) ·
  etf-diff-ui 5/5 fail · **all equality tests pass** (a4a9087 and commit 2 give the same answers).
- **Suites at commit 2:** `node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs` →
  **208/208 pass, 0 todo**. Ops + Corporate Atlas + factory → 264 pass, 26 skipped, **1 expected fail**: `ops-a.test.mjs`
  [REL.GO M-2] docs mirror differs on `ma-etf.js` — this Control changes `App/ma-etf.js` and forbids `docs/` (C-5: docs
  and stamps belong to the release packet). Same treatment as MA-DEC-ETF.EXPOSURE3 §7 D1. Baseline at a4a9087: 0 fail.
- Test changes to existing files: the four feature suites load through `load-proxy.mjs`; `etf-changes.test.mjs`'s
  "one statement per call" test now expects k + k(k−1)/2 statements in one batch for Compare, checks every statement's
  plan, and its rows bound counts k reads per Compare month; the changes fixture's D1 adapter records batch numbers.

## 5. Placeholders (set by MA-DEC-DIFF.MEASURE; no value argued from local figures)
| Constant | Value now | Why this value |
|---|---|---|
| `DIFF_MAX_ROWS` | 20,000 | carried from a4a9087 (above BND ≈ 17.5k); **PLACEHOLDER**, not a cost figure |
| `DIFF_CLAIM_RESERVE` | 500,000 | = the whole daily budget, so at most one uncached call is in flight; **PLACEHOLDER**, not a cost estimate |
Also fixed, not placeholders: `DIFF_DAILY_ROWS_BUDGET` 500,000 (Control item 8 / DML-1214-4), `DIFF_TTL` 24 h,
`DIFF_CLAIM_TTL_MS` 120 s, `DIFF_CACHE_GEN` `d1`, `EXPOSURE_CACHE_GEN` `x4`.

## 6. Measurement kit (item 10) — `App/ETF Refresh/tests/fixtures/measure-d1/` (files only, not run)
- `build-kit.mjs` generates everything from the source's own SQL; `tests/measure-kit.test.mjs` (6 tests) fails if the
  kit is stale, compiles every file under D1's limits, proves the H1/H2 variants carry only the construct under test
  and **return the same rows** as the shipped Changes statement on the fixture, checks ladder order and the README index.
- `statements/` (9): `changes`, `changes-h1-inlined` (gate as plain CTE + `(SELECT ok FROM fits)` per row),
  `changes-h2-notin` (gate joined, `NOT IN` lists back), `overlap`, `compare-fund`, `compare-pair`, `exposure-stock`,
  `exposure-sizing` (returns `hits`, `|tc|`), `resolve-months` (`COMPLETE_MONTHS_SQL`).
- `ladder.json` + `rendered/` (54 files: each rung's SQL with literals, + `.explain.sql`; `R-<fund>.sql` month look-ups):

| Rung | Changes | Overlap | Compare fund | Compare pair | Budget (plan C) |
|---|---|---|---|---|---|
| C1 | XLE `S000006410` 2026-06/2026-03 (25/26) ✓, + H1 and H2 variants | XLE vs XLE prev | XLE 2026-06 | XLE vs XLE prev | ≤ 3,000 |
| C2 | IVV `S000004310` **UNCONFIRMED** (≈ 507, Nov) | IVV vs VOO `S000002839` **UNCONF.** | IVV **UNCONF.** | IVV vs VOO **UNCONF.** | ≤ 30,000 |
| C3 | EEM `S000004266` 2026-02/2025-11 (1,231/1,244) ✓ | EEM vs EEM prev | EEM 2026-02 | EEM vs EEM prev | ≤ 150,000 |
| C4 | AVEM `S000066454` 2026-05 (3,921) **UNCONF.** | AVEM vs BNDX `S000035729` 2026-07 (7,380) **UNCONF.** | AVEM | AVEM vs BNDX | ≤ 600,000 |
| C5 | BND `S000002564` 2026-03/2025-12 ✓ | BND vs AGG `S000004362` 2026-05 ✓ | BND | BND vs AGG | only if C2–C4 hold |
| E1–E3 | exposure `NVDA` (|tc| ≈ 1), `APPLE` (≈ 10), `CORP` (≈ 100) — **all UNCONFIRMED**; each with a sizing statement | | | | stop if rows_read ÷ |tc| grows |

  ✓ = size read on D1 in a committed report (sources in `ladder.json`). Rungs whose months are unknown have no rendered
  file until MEASURE runs the `R-` look-up. **Gaps for MEASURE:** no ≈ 250-row fund is in the committed records, so C2
  is ≈ 500 rows (≈ 20 × C1, over the 10 × step rule) — pick a ≈ 250 fund from step R; AVEM 2026-05 and BNDX 2026-07 come
  from the HLD.COST 1a list and may be stranded months; the exposure sizing statement reads the same hit set as a full
  exposure call (estimate up to ≈ 0.72M rows, unmeasured), so the exposure ladder needs its own day.

## 7. Notes for the reviewer
1. Lint exemptions (§1): `EXISTS` probes and the meter upsert's `DO UPDATE … WHERE`.
2. `too_large` answers are not cached (read as a refusal). Caching them would save repeat reads; one-line change.
3. Compare now reads each month k times (§4); the 5-term packing alternative halves that for 3 funds.
4. Off-response shape includes `error` (for the live page) in addition to `unavailable` and `reason`.
5. `ops-a` [REL.GO M-2] fails until the release packet regenerates `docs/` (§4).
6. The D1 limits page was not re-read this session; values are as quoted in the CHANGES.REVIEW report.
