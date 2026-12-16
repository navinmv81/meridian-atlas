# MA-DEC-DIFF.HARDEN — Report (Control v1, Task v1)

```text
RUN:       r-20261215T174648Z-c936 · interactive Claude Code via LANE_OPENER_v4 · Tue 15 Dec 2026, from 17:46Z
ROLE:      Engineering Lead under ETF PL domain rules
BASE:      126d9e672e63f4ad587cd87a34c0a5eaaa764616 (= ls-remote origin refs/heads/December-2026 at start)
COMMIT:    d7cf151eb703813338d9cbae12090b66de1b27b5 (one commit on 126d9e6, pushed; ls-remote origin refs/heads/December-2026 = d7cf151eb703813338d9cbae12090b66de1b27b5)
OUTCOME:   S-1…S-6, F1 and the kit gaps (G2, G4, G5, R0) built and tested. All four switches stay OFF.
```

## 0. Preconditions and what this run did not do
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `126d9e67…4616`.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` ✓. Control v1 `b3e1d49d…6977` ✓ and Task v1 `bdb5b28f…68d4` ✓ (Status file).
  `dispatch.mjs check`: eligible = [MA-DEC-DIFF.HARDEN], running = []. `begin` → `BEGIN MA-DEC-DIFF.HARDEN run r-20261215T174648Z-c936`.
- Pins (Task table) ✓: BUILD.REVIEW Control `92f73805…2a9c`, Report `0e5764ee…6fb5`, Task `c0f3d048…4951`, re-checked before commit; committed unedited.
- C-2: `holdings-proxy.test.mjs` and `holdings-uit-routes.test.mjs` are not changed (the pinned lines are untouched).
  `holdings-pipeline.js` is not changed.
- **0 D1 calls, 0 `wrangler`, 0 HTTP to any D1-backed route, no deploy, no Cloudflare API, no web page read.**
  No `docs/`, no stamps, no switch flipped (`src/index.js:24–27` still `= false`), no `.env*` read, no subagent.
  `App/ma-etf.js` is not changed.
- **Every figure below from a local run is local and unmeasured on D1.** No reserve or cap value is a D1 cost: they
  stay placeholders until MEASURE sets them (M-4).

## 1. Conditions — what was built, and where
Line numbers are in `App/ETF Refresh/src/index.js` at the commit.

### S-1 — daily call cap and minimum charge on the diff meter
- `DIFF_DAILY_CALL_CAP = 250` (`:259`) and `DIFF_MIN_CHARGE = 2000` (`:261`), both marked **PLACEHOLDER**.
- The diff meter value is now `{"c", "n", "f"}`. The claim (`meterClaimSql(true)`, `:677–700`) admits a miss only
  while `n < ?7` (the cap), adds 1 to `n` in the same write, and refuses a missing, negative or non-integer `n`, so the
  meter fails closed (`:697–699`; `meterState` `:726`).
- `diffServe` binds the cap as `?7` (`:310–311`) and refuses with `exhausted` when `n ≥ cap` (`:323`).
- Every reconcile charges `max(rows, DIFF_MIN_CHARGE)` (`:331`).
- **Meter writes per uncached call: ≤ 2 rows written.** That is one claim UPDATE and one reconcile UPDATE (the day's
  first claim is an INSERT, ≈ 2 with the TEXT primary-key index). A refusal writes 0, because the claim's WHERE is false.
  - Local check (node:sqlite `total_changes()`): 2 per admitted call, 0 per refusal.
  - **Daily worst case: 2 × 250 + 1 = 501 rows written**, which is 0.5 % of the 100k/day account write limit. These
    writes are still not in `writes_today_`; the call cap is what bounds them (BUILD.REVIEW §4).
  - With the placeholders, the row budget refuses first: (500,000 − 100,000) ÷ 2,000 + 1 = **201** calls on a day
    starting at 0. The call cap of 250 is the backstop if MEASURE lowers the minimum charge or the reserve.

### S-2 — admission `committed + live + reserve ≤ budget`
- `diffServe` binds `?6 = budget − DIFF_CLAIM_RESERVE + 1` against the shared claim's `… < ?6` (`:310`).
  So `c + Σ claims + reserve ≤ budget`, as the review proposed, with no new SQL for this rule.
- Classification: `exhausted` if `n ≥ cap` or `c + expired + reserve > budget`; otherwise `busy` (`:322–327`).
- **`DIFF_CLAIM_RESERVE` 500,000 → 100,000 (PLACEHOLDER, `:256`).** Under S-2, a reserve equal to the budget would
  admit one uncached call a day. 100,000 = budget ÷ 5 is not a cost estimate. MEASURE sets it to 2 × the measured worst call (M-4).
- Consequence: at most 5 uncached calls are in flight (local concurrency test N = 2, 5, 6, 12). Committed never passes
  the budget while each call stays within its reserve. The exposure admission is unchanged (`?6 = budget`).

### S-3 — `ctx.waitUntil`; expired claims charged (both meters, shared code)
- `meteredCompute` (`:750–773`) runs compute → reconcile → cache put as one promise. It hands that promise to
  `ctx.waitUntil` before the compute finishes (`:772`) and awaits the same promise for the response.
  Used by `diffServe` (`:328`) and by `handleEtfExposure`.
- The shared claim (`meterClaimSql`, `:677`) prunes an expired claim **and adds its reserve to `c` in the same write**
  (`METER_EXPIRED_CLAIMS`, `:666`). Admission counts every standing claim, live or expired (`METER_ALL_CLAIMS`).
- The shared reconcile (`meterReconcileSql`, `:702`) checks whether its claim was already charged (claim gone). If so,
  it adds only `max(rows − reserve, 0)`, so there is no double charge.
- Exposure classification uses `c + expired` (`handleEtfExposure`). Exposure stays **off**.

### S-4 — `pairs` size guard
- `DIFF_MAX_PAIRS = 40000` (`:79`, **PLACEHOLDER**). That is 2 × `DIFF_MAX_ROWS`, above every pair set in the local
  fixture (the largest is BND Changes: 26,456).
- `diffPairs` ends the compound with `LIMIT ?` = cap + 1 (`:93–102`).
- `diffFits` (`:86–89`) becomes `CASE WHEN <months fit> THEN (SELECT COUNT(*) FROM pairs) <= cap ELSE 0 END`.
  CASE is lazy, so a too-large month never builds the pairs. Local test: BIG, 20,001 same-name NULL-CUSIP rows a
  side, returns only the z row.
- Changes binds `?6/?7`, Overlap and the Compare pair statement bind `?7/?8`. In Compare, `pr` now precedes `fits`.
- Each z or p row carries `fits.ok`:
  - Changes `d` (`:142`);
  - Overlap `asset_cat` (`:179`);
  - Compare pair `n2` (`:217`).
- Months fit but `ok = 0` → `too_large: true, pairs_limit: 40000` and a plain reason (`diffTooManyPairs`, `:113`):
  - Changes `:1123`, `:1139–1140`;
  - Overlap `:1202–1203`, `:1238–1240`, with `error` = `reason` for the live November page;
  - Compare `:1351` (pair not scored) and `:1363` (call-level reason, so the page shows it).
- **Answers under the cap are byte-identical.** On a fixture at exactly 40,000 pairs (`etf-diff-harden` "S-4 at the
  cap"), Changes, Overlap A/B and B/A, and Compare equal 1d58e8f's JSON. At 40,001 the call is refused with the reason.

### S-5 — cache `too_large`, caps in the key
- The three routes return `cacheable: true` for `too_large` answers (`:1155`, `:1226`, `:1366`).
- `diffCacheKey` adds `r<DIFF_MAX_ROWS>p<DIFF_MAX_PAIRS>` after the generation (`:267–269`).
- `DIFF_CACHE_GEN` `d1` → **`d2`** (`:250`).
- Tests:
  - a month-too-large answer and a pairs-too-large answer are each a hit the second time and never charged;
  - a build with `DIFF_MAX_PAIRS = 50000` gets a new key (a miss) and compares P1.

### S-6 — harness lint (`tests/d1-limits.mjs`)
- `IN <table or CTE name>` and `NOT IN <name>` are flagged anywhere (`:255`).
- A subquery in the SELECT list, ORDER BY or HAVING of a multi-row SELECT is flagged (`:262`; `owningSelect` `:206`,
  `selectIsOneRow` `:222`, `forwardFromNames` `:192`):
  - one row means no FROM, a FROM of one-row MATERIALIZED CTEs only, or plain aggregates with no GROUP BY;
  - a read of a joined one-row CTE is still exempt.
- Window aggregates (`MAX(w) OVER ()`, `… FILTER (…) OVER`) no longer make a CTE "one row" (`hasPlainAggregate`, `:106`).
- LIKE/GLOB patterns (`likePatterns` `:293`, `likeViolations` `:306`, rule `like` `:388`; `D1_LIMITS.likePatternBytes = 50` `:29`):
  - every literal pattern must be ≤ 50 bytes;
  - every bound pattern needs a declared maximum ≤ 50, which the test takes from the route: exposure
    `?2 = exposureLikePattern('x' × EXPOSURE_TERM_MAX_BYTES)` = 50 bytes;
  - any other operand is refused;
  - a recorded-run test checks every bound pattern of the golden exposure queries is ≤ 50 bytes.
- The sqlite3 probe now shows the run-time limit: a 50-byte pattern runs, a 51-byte one (and `%` + 25 × `É`) fails.
- The lint's own cases are the review's probes (`d1-limits.test.mjs:138–`).
- Result: **all 56 statements pass every rule, and `KNOWN_FAILURES` stays empty.** The rules found no gap shape in
  the shipped or legacy statements.

### F1 — exposure term and alias ≤ 48 UTF-8 bytes
- `EXPOSURE_TERM_MAX_BYTES = 48` and `D1_LIKE_PATTERN_MAX_BYTES = 50` (`:447–451`). `EXPOSURE_STOCK_RE` is now `{1,48}` (`:452`).
- `exposureParams` checks the **bound** form (normalised, upper-cased) in UTF-8 bytes before the pattern check (`:544`).
  Over the cap → plain 400 "Invalid stock: at most 48 characters (fewer for accented or non-Latin letters)", with no D1 call.
- The alias is resolved **before** the claim (`exposureResolveAlias` `:565`, called at `:799`). A `canonical_name` over
  48 bytes → plain 400, with no claim, no meter row and nothing cached.
- Last guard before binding: a pattern over 50 bytes throws (`:590`). It cannot be reached through the two caps.
- Tests cover ASCII 48/49, 2-byte É 24/25 (and é → É), 3-byte 日 16/17, 4-byte 𝐀 12/13, ß → SS 24/25, mixed 45 + 1 + 2,
  and aliases at 49 bytes, 25 × É and exactly 48 (binds a 50-byte pattern).
- Trade-off: a refused exposure miss (busy or exhausted) now also runs the alias look-up. That is one
  `idx_etf_aliases_alias` seek, ≈ 1 row (MA-DEC-ETF.EXPOSURE report: "SEARCH idx_etf_aliases_alias ≈ 1"); unmeasured on D1.
- `EXPOSURE_CACHE_GEN` stays `x4`: the exposure answer SQL and 200 bodies are unchanged (daae367 golden set
  byte-identical), and the new 400s are never cached.

## 2. Placeholders (set by MA-DEC-DIFF.MEASURE, M-4 — none is a D1 cost figure)
| Constant | Value | Note |
|---|---|---|
| `DIFF_MAX_ROWS` | 20,000 | unchanged |
| `DIFF_MAX_PAIRS` | 40,000 | new (S-4): 2 × DIFF_MAX_ROWS, above every local fixture pair set |
| `DIFF_CLAIM_RESERVE` | 100,000 | was 500,000; budget ÷ 5 so S-2 admits more than one call a day; also the charge on error, no meta, or expiry |
| `DIFF_DAILY_CALL_CAP` | 250 | new (S-1): budget ÷ min charge |
| `DIFF_MIN_CHARGE` | 2,000 | new (S-1), BUILD.REVIEW §4's example |

Fixed, not placeholders: `DIFF_DAILY_ROWS_BUDGET` 500,000, `DIFF_TTL` 24 h, `DIFF_CLAIM_TTL_MS` 120 s, `DIFF_CACHE_GEN` `d2`,
`EXPOSURE_CACHE_GEN` `x4`, `EXPOSURE_TERM_MAX_BYTES` 48 (from D1's 50-byte pattern limit).

## 3. Measurement kit — `App/ETF Refresh/tests/fixtures/measure-d1/` (regenerated from this commit; files only)
`build-kit.mjs` regenerates everything from this commit's SQL. Changes, Overlap and Compare pair rungs now bind
`…, 20001, 20000, 40001, 40000`. **README.md is now generated as well** (index can no longer drift), and
`measure-kit.test.mjs` (11 tests) checks every file byte for byte.
- **G2:** `C4-changes/overlap/compare-fund/compare-pair` are marked unresolved and **not rendered**. AVEM and BNDX
  months are `<served month (step R)>`, with the 1a months kept only as `hint_month`. Their `R-AVEM` / `R-BNDX` look-ups are rendered.
- **G4:** `ladder.json` has `day_cap_rows: 1000000` and `day_cap_rule`.
- **G5:**
  - `exposure-sizing` (which read the whole hit set) is removed;
  - the exposure ladder is E0-ticker → E0-name (index seeks, ≤ 20k each) → `E1p-exposure-one-series` (E1′: the
    shipped statement with `AND s.series_id = ?6` in `lm`, IVV `S000004310`, ≤ 20k) → E1 (≤ 750k) → E2 → E3;
  - the local plans are checked: `SEARCH … idx_holdings_security`, `SEARCH … idx_holdings_security_name (<expr>=?)`,
    `SEARCH s … idx_snapshot_series (series_id=?)`.
- **R0:** `statements/r0-pick.sql` and `rendered/R0.sql` (+ explain), budget 1,600.
- Index — `statements/` (12): `resolve-months`, `r0-pick`, `changes`, `changes-h1-inlined`, `changes-h2-notin`, `overlap`,
  `compare-fund`, `compare-pair`, `exposure-stock`, `exposure-one-series`, `exposure-e0-ticker`, `exposure-e0-name`.
  `rendered/` (50): R0, R-XLE/IVV/VOO/EEM/AVEM/BNDX/AGG/BND; C1-changes (+ h1, h2), C1-overlap, C1-compare-fund,
  C1-compare-pair; C3 ×4; C5 ×4; E0-ticker, E0-name, E1p-exposure-one-series, E1/E2/E3-exposure (each + `.explain.sql`,
  except R-*). Unrendered until step R: C2 ×4, C4 ×4.
- Removed generated files (they no longer exist in the kit, and the deletions are staged by name):
  `statements/exposure-sizing.sql`, `rendered/E1|E2|E3-exposure-sizing(.explain).sql`,
  `rendered/C4-overlap|C4-compare-fund|C4-compare-pair(.explain).sql`.

## 4. Tests (local; no D1)
- **ETF + UIT** (`node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs`): **233/233 pass,
  0 todo, 0 skipped** (baseline at 126d9e6: 208/208).
  - New: `etf-diff-harden.test.mjs` (12);
  - added to `etf-exposure` (F1 ×2, S-3 ×4, replacing the old "stale claims expire" test);
  - added to `d1-limits` (S-6: lint cases, LIKE probe, recorded patterns);
  - added to `measure-kit` (HARDEN, G2, G4, G5, R0).
- **Equality unchanged.**
  - etf-changes "old vs new: byte-identical JSON … (1d58e8f)" and the tie test pass, as does exposure "every golden
    query returns the daae367 body byte for byte".
  - **Full fixture** (`tests/fixtures/etf-changes/measure.mjs`, production-sized, with switches flipped in a scratch copy):
    **13/13 route calls byte-identical to 1d58e8f** (Changes ×5, Overlap ×5, Compare ×3, BND months 17,700/18,396; local, unmeasured on D1).
- **Existing tests changed** because behaviour changed by design. Each change is listed:
  - `etf-diff-cache-meter`:
    - reserve 100k, min charge in the meter sums, `n` in meter values, key prefix `d2/r20000p40000`;
    - too_large moved out of "never cached";
    - busy now ends in a charge, not a release;
    - concurrency admits ≤ 5;
    - fail-closed uses a refused state.
  - `etf-exposure`:
    - the alias look-up precedes the claim (call counts +1 on refusals and fail-closed paths);
    - 64-char term → 48;
    - the stale-claim test is rewritten for S-3.
  - `d1-limits`: "select-list subquery is out of scope" now expects a finding.
  - `measure-kit`: kit params and statement list.
- **Harness:** 56 statements, `KNOWN_FAILURES` empty, no unknown failure.
- **Mutation check against `126d9e6`** (`PROXY_SRC` = its `src/index.js`):
  - etf-diff-harden 11/12 fail. The one that passes is "S-4 at the cap" (equality: 126d9e6 answers the same);
  - etf-exposure 12 fail (F1 ×2, S-3 ×4, abuse guard, call-order ×5);
  - etf-diff-cache-meter 6 fail;
  - d1-limits 3 fail (`EXPOSURE_STOCK_SQL :: like` — no declared maximum —, the recorded-pattern test, the exact-list test);
  - **equality tests pass on both** (etf-changes 7/7, exposure golden).
- **Other suites** (Ops, Corporate Atlas, bonds, factory: 83 files): 413 pass, 26 skipped, **1 expected fail**:
  `ops-a` [REL.GO M-2] docs mirror differs on `ma-etf.js`. That is the pre-existing DIFF.BUILD difference
  (BUILD.REVIEW §5.4); this packet changes neither `App/ma-etf.js` nor `docs/`. The release packet clears it.

## 5. Notes for the reviewer
1. S-2 needed the reserve below the budget. 100,000 is a placeholder chosen for admission, not cost. Until MEASURE, a call
   costing more than 100k could still overrun by up to its excess. Only the SQL caps bound a single call.
2. Expired claims are charged at their reserve (S-3). A crash costs one reserve, not zero. The UI's busy retries
   stay as they were.
3. The meter JSON for diff gains `n`. A row from a 126d9e6-era diff meter (none exist: the switches were never on)
   would fail closed for that day.
4. `meteredCompute` also moves the cache put inside the waitUntil promise. A client that leaves after compute still
   gets its answer cached.
5. F1 moves the alias read before the claim (≈ 1 row per refused exposure miss, unmeasured). The alternative was to
   claim, then release; the Control's "the claim must not be taken" read as this order.
6. Compare with a too-large pair returns a call-level `too_large` and reason (the page shows the notice instead of the
   grid). The fund columns and the other pairs' scores are still in the body.
7. MEASURE must re-measure **this commit's** Changes, Overlap and Compare-pair SQL (the gate now materialises `pairs`
   before the lists when the months fit). Local: the `pairs` CTE stops at 40,001 rows.
