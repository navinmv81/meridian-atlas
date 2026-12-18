# MA-DEC-DIFF.SWITCHON.REVIEW — Report (Control v1, Task v1)

```text
RUN:       r-20261218T115157Z-69d7 · interactive Claude Code via LANE_OPENER_v4 · Fri 18 Dec 2026, from 11:51Z
ROLE:      Independent reviewer (did not build f8471a7, d7cf151, 126d9e6 or b89317a)
BASE:      f8471a73121955a1431679233608574e6cb1db7a (= HEAD = origin/December-2026 = ls-remote origin refs/heads/December-2026)
VERDICT:   PASS WITH CONDITIONS — no condition needs code; R-1…R-5 (§8) go to runbook v5 as release facts
```

## 0. Preconditions and what this run did not do
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `f8471a7…db7a`; parent `13d8ff5`.
- LANE_OPENER_v4 sha256 `fc17f98b…b707` ✓. Control v1 `bbb0dd8b…4f61` ✓, Task v1 `ab3df002…fa32d` ✓ (Status file).
- `dispatch.mjs check`: eligible = [MA-DEC-DIFF.SWITCHON.REVIEW], running = []. `begin` printed `BEGIN MA-DEC-DIFF.SWITCHON.REVIEW run r-20261218T115157Z-69d7`.
- C-1 inputs:
  - build report sha `fb74e76e6cc73c93…` ✓;
  - MEASURE v8 `f5f824378ccc4e04…`;
  - v7stop `a06e94d5dae2000b…`;
  - HARDEN.REVIEW `594b4eeb9f4ed6ff…` ✓.
- **0 D1, 0 wrangler, 0 HTTP to any route or Cloudflare API, no deploy.** The only network call was the Task's own `git ls-remote origin`.
- No repo file was written except this report. No commit, no subagent, no `.env*`.
- Scratch work (probe scripts, probe DBs, a mirrored kit tree, 13d8ff5/d7cf151 source copies) is in the session scratchpad, outside the repo.
- **Every "local" figure below is node:sqlite / sqlite3 3.51 `.scanstats` and is not a D1 measurement.**

## 1. Constants (item 1) — re-checked at f8471a7, arithmetic recomputed
The constants are in `App/ETF Refresh/src/index.js`. Quoted lines:

| Line | Quoted | Source / check |
|---|---|---|
| `:76` | `const DIFF_MAX_ROWS = 700;` | DML-1218-7. MEASURE v8 §6 coverage: 179 of 245 series |
| `:85` | `const DIFF_MAX_PAIRS = 1400;` | 2 × 700 (see §3) |
| `:260` | `const DIFF_CACHE_GEN = 'd3';` | The SQL (compare-pair) and the reason text changed. The key is `…/d3/r700p1400/…` (`:287–288`) |
| `:262` | `const DIFF_DAILY_ROWS_BUDGET = 500000;` | Kept |
| `:267` | `const DIFF_CLAIM_RESERVE = 165000;` | See the check below |
| `:272` | `const DIFF_DAILY_CALL_CAP = 250;` | Kept |
| `:276` | `const DIFF_MIN_CHARGE = 2000;` | Kept |
| `:279–281` | `if (!(DIFF_CLAIM_RESERVE > 0 && DIFF_CLAIM_RESERVE <= DIFF_DAILY_ROWS_BUDGET / 2)) { throw … }` | W-1 assertion |

There are no `PLACEHOLDER` markers left on these constants. Each comment names its MEASURE source.

**Recomputed with `node -e` (output verbatim):**
```
worst per call (measured ratios): {"changes":81438,"overlap":32032,"pair":11340,"fund":9380} compare3 62160 max 81438
reserve 165000 >= 2*worst 162876 true | <= budget/2 250000 true | ratio needed to exceed reserve at 1,400 rows in: 117.9
cap*min 500000 = budget true | writes/day diff <= 501 exposure <= 501 both 1002 = 1.00% of 100k
calls admitted/day at min charge: 168 (c reaches 336000 )
parallel claims from empty: 3 | sequential worst calls: 5 | IVV changes calls: 16
local adversarial at limit: {"changes":26763,"overlap":32578,"pair":12353,"fund":9118} compare3 64413 max 64413 2x 128826 <= reserve true
```
- **Reserve.** 165,000 ≥ 2 × 81,438 = 162,876 ✓ and ≤ 500,000 ÷ 2 = 250,000 ✓. Compare is limited to 3 funds (`:1281 .slice(0, 3)`), so its worst call is 62,160.
- **Call cap and minimum charge.**
  - 250 × 2,000 = 500,000 = budget.
  - The smallest measured call (XLE Changes, 1,002 rows, v7stop §6) is below 2,000, so the minimum charge never under-charges a measured call.
  - Measured IVV/VOO calls are 6,622–22,287 rows, so rows bind before the cap.
  - At the minimum charge, admission stops at 168 calls a day.
- **Assertion fires (probe).** Scratch copies with the reserve at 600,000, 250,001, 0, −1 or NaN throw at import. 250,000 loads. The budget lowered to 300,000 (reserve 165,000) also throws. So the rule is checked from both sides.

## 2. Switches (item 2) ✓
- `:26–28` `CHANGES_ENABLED = true`, `OVERLAP_ENABLED = true`, `COMPARE_ENABLED = true`; `:29` `EXPOSURE_ENABLED = false`.
- **Exposure is 503 before any D1, cache or meter touch.**
  - `:1410–1411`: the guard is the first statement of the `/api/etf-exposure` branch.
  - Probe: the shipped worker was called with a `DB` Proxy and a `caches` getter that both throw and count on any access. Three requests (`?stock=AAPL`, `…&meta=fc`, no params) each returned 503 `{"ok":false,"error":"temporarily unavailable",…}` with **0 touches**.
  - `kill-switch.test.mjs` is green (5/5).
- **No other route changed behaviour.** The code changes from 13d8ff5 to f8471a7, comments excluded, are:
  - the 3 switch lines;
  - the 2 caps;
  - `diffTooLarge` wording;
  - the compare-pair `po`;
  - the cache gen;
  - the reserve and its assertion;
  - `meterClaimSql`'s INSERT…SELECT…WHERE;
  - exposure meter call cap, minimum charge and classification;
  - the `meterReconcile` selector.

  All of them are inside the three routes or the exposure route, which is off. The diff and exposure reconcile SQL are now the same text, `meterReconcileSql(true)`.
- **Paths.** All 30 paths are inside the SWITCHON allowed set: `src/index.js`, `App/ma-etf.js`, `tests/`, the kit fixtures, and `claude/packets/` pinned records. `tools/d1-measure/` is unchanged.

## 3. Limit behaviour (item 3)
- **Equality with 1d58e8f within 700.**
  - The suite (`etf-changes.test.mjs`: full IN fixture, mixed fixture, tie order, exactly 700) is green.
  - **Independent probe on adversarial at-limit months.** Two funds were built 700/700, with Changes, Overlap and Compare calls in both orders, with and without `meta=fc` (7 calls per case). Results:
    - unique CUSIPs: 7/7 byte-identical;
    - one CUSIP group 26×26: 7/7;
    - NULL-CUSIP same name 26×26: 7/7;
    - `''` and `000000000` CUSIPs with negative weights (700/699): 7/7;
    - a group of 27 (27² + 673 = 1,402 pairs): Changes answers `too_large` ×3, as intended (Changes counts every pair). Overlap and Compare drop non-positive weights, so they fit, and all 4 are byte-identical.
- **`too_large` above 700 with zero heavy work.** A 701-row month gives every pair-join scan, list scan and `pr`/`po`/`pairs` scan at `rows=0` in all three statements.
  - The one gated statement is still sent, because the size gate lives inside it (the build report §5 says this openly).
  - Locally it costs 1,404–4,907 rows (1.0–3.5 × rows in): the two month reads plus the materialised months. That is ≤ 2.5 % of the reserve, it is cached 24 h, and it is charged the 2,000 minimum.
  - **No code needed.** Recorded as R-4.
- **`DIFF_MAX_PAIRS` 1,400 still refuses EEM-type fan-out.** At 700 rows, a 40×40 group (1,600 + 660 pairs) answers `fits.ok = 0` on all three statements. EEM itself (917 × 929) is refused at the row gate first.
- **Plain message names the limit.**
  - `:118` reads "X has more than 700 holdings in a month. Funds with more than 700 holdings in a month can't be compared yet."
  - `ma-etf.js:1748` falls back to `data.limit`.
  - The pairs message names 1,400. `etf-diff-ui` is 6/6.
- **An at-limit call (700 + 700) cannot exceed the reserve, on the highest measured ratio.**
  - Changes 81,438 < 165,000. To exceed the reserve at 1,400 rows in, a call would need a ratio of **117.9**.
  - **Independent local evidence that 58.17 is conservative at 700:**
    - Local `.scanstats` totals (persistent + temp) reproduce D1's measured ratios for ordinary shapes: compare-fund 13.03 local vs 13.06 on D1; overlap 19.4–23.3 vs 20.5–22.9; compare-pair 5.6–8.8 vs 7.4–8.1; Changes 13.5–19.1 vs 16.0–22.0.
    - On an ONEQ-like 1,025/1,024 month at the old caps, Changes cost rises linearly with matched pairs, ≈ **6.96 rows per pair**. Pairs of 4.6k → 10.9k → 20.5k → 33.2k give ratios 27 → 49 → 82 → 125. So ONEQ's 58.17 is pair fan-out of roughly 10–12k pairs. The 1,400 pairs cap now forbids that at 700.
    - The worst adversarial shapes allowed at 700/1,400 gave these local costs:

      | Call | Local cost (rows) | Ratio |
      |---|---:|---:|
      | Changes | 26,763 | 19.1 |
      | Overlap | 32,578 | 23.3 |
      | Compare pair | 12,353 | 8.8 |
      | Compare fund | 9,118 | 13.0 |
      | 3-fund Compare | 64,413 | — |

      2 × 64,413 = 128,826 ≤ 165,000.
  - Overlap (23.3) and Compare pair (8.8) slightly exceed their measured maxima (22.88, 8.10), by 2–9 %. The release worst cases are still ≤ 65k ≪ the reserve. Recorded as R-3.

## 4. W-1…W-4 (item 4)

| Item | Code (quoted) | Test | Independent probe |
|---|---|---|---|
| **W-1** | `:708–710` `SELECT ?1, json_object('c', 0, 'n', 1, 'f', …) … WHERE 0 < ?6 AND 0 < ?7` before `ON CONFLICT(key) DO UPDATE`. Assertion at `:279`. | `etf-diff-harden.test.mjs` W-1 SQL, W-1 route (cap 0 refuses the day's first call, nothing written), W-1 assertion | **Probe 8 re-run** (reserve 600k, budget 500k, first claim of the day): **f8471a7 refused, 0 rows**; 13d8ff5 **ADMITTED**, 1 row. The assertion also blocks such a build from loading (§1). |
| **W-2** | `:224` `po AS (SELECT SUM(MIN(xw, yw)) OVER (…) AS s FROM pr)`; `:227` `(SELECT s FROM fits CROSS JOIN po WHERE fits.ok LIMIT 1) AS n1` | W-2 scan stats (Changes, Overlap, Compare pair on a 1,100-row month); W-2 n1/n2 equal to the 13d8ff5 form on 6 pairs | **Probe A, like for like** (13d8ff5 with its caps set to 700/1,400; 701-row all-NULL-CUSIP month): 13d8ff5 builds `pr` (`SCAN x loops=1 rows=701`, name join `rows=1401`); **f8471a7 `SCAN x loops=0 rows=0`, `SCAN pr`/`SCAN po` rows=0**. Months that fit with pairs over the cap: both build `pr` to 1,401 (needed for the count), and `po` is not read. |
| **W-3** | `:454–455` `EXPOSURE_DAILY_CALL_CAP = DIFF_DAILY_CALL_CAP; EXPOSURE_MIN_CHARGE = DIFF_MIN_CHARGE;` `:744` `meterClaimSql(true)`; `:840` binds `?7`; `:855` cap → exhausted; `:866` `Math.max(rows, EXPOSURE_MIN_CHARGE)` | `etf-exposure.test.mjs` (250th admitted / 251st exhausted; 250 × 2,000; no `n` fails closed) | Exposure writes ≤ 2 × 250 + 1 = 501/day. Exposure stays off (§2). Transition caveat: R-5. |
| **W-4** | `tests/d1-limits.mjs:264` `['SELECT', 'ORDER', 'HAVING', 'GROUP']` | `d1-limits.test.mjs` W-4 test | **Mutation:** 13d8ff5's `d1-limits.mjs` with the new test → 1 fail (the W-4 test). Lint probe: `GROUP BY (SELECT …)` flagged; `GROUP BY a, CASE WHEN a > (SELECT …)` flagged; plain GROUP BY / HAVING not flagged; joined one-row CTE exempt. `KNOWN_FAILURES = new Set([])` (`d1-limits.test.mjs:35`). |

## 5. Meter (item 5) ✓
- **Day's worst case ≤ 500k.**
  - Admission needs committed + every standing claim + 165,000 ≤ 500,000 (`?6 = budget − reserve + 1`).
  - Every call's actual cost is below the reserve: needs a ratio of 117.9; measured max 58.17; local adversarial max 23.3.
  - So committed rows cannot pass 500,000.
  - Probe: 10 simultaneous claims on an empty day → **3 admitted** (3 × 165,000 = 495,000).
  - Sequentially that is ≈ 16 IVV-sized Changes calls, or ≥ 5 worst-case calls. Rows bind before the 250 call cap: at most 168 calls, even at the minimum charge.
- **Unmetered reads.** The pre-cache served-month look-ups (≈ 5 rows per request) and the refusal's classify read are unchanged since HARDEN.REVIEW §4.
- **Meter writes/day:** diff ≤ 501, exposure ≤ 501 (off). ≤ 1,002 = 1.0 % of 100k.
- **Fail-closed and concurrency unchanged.**
  - `diffServe` (`:310–356`) differs from 13d8ff5 only in the reconcile selector argument.
  - `meteredCompute`, `meterState`, `diffRefuse` and `diffMeterDownUntil` are unchanged.
  - `etf-diff-cache-meter` (12/12) and `etf-diff-harden` (17/17) are green. The cache-meter S-3 edit (one expired claim, not two) follows from the larger reserve, as the build report §5 says.

## 6. Suites, mutation, harness, kit (item 6)
- **Full run** (`node --test`, every tracked `*.test.mjs`): **764 tests, 737 pass, 26 skipped, 1 fail.**
  - The fail is `App/Ops/tests/ops-a.test.mjs` "[REL.GO M-2] docs/ mirror … → ["ma-etf.js"]". It is the known, expected `docs/` difference, and it clears when the release packet regenerates `docs/`.
  - This equals the build report.
- **By area:** `App/ETF Refresh/tests/*` **242/242**; `tools/d1-measure/test/*` **69/69**.
- **Mutation against 13d8ff5** (`PROXY_SRC` / `ETF_SRC` = 13d8ff5 copies; failed / total):

  | Suite | Fail / total |
  |---|---|
  | kill-switch | 3/5 |
  | etf-changes | 3/8 |
  | etf-diff-cache-meter | 4/12 |
  | etf-diff-harden | 10/17 |
  | etf-exposure | 10/33 |
  | etf-diff-ui | 1/6 |
  | W-4 harness, as above | 1 |

  These equal the build report.
- **D1-limits harness:** 61/61, `KNOWN_FAILURES` empty, all shipped statements lint clean.
- **Kit:** regenerated from f8471a7 in a mirrored scratch tree (`build-kit.mjs`: "68 files written"). `diff -r` against the committed `measure-d1/` is **byte-identical** (50 rendered files).
  - Only `statements/compare-pair.sql` and its C1/C3/C5 renders changed from 13d8ff5.
  - Its D1 cost is unmeasured (build report §7.1). Recorded as R-2.

## 7. Process
- f8471a7 = 30 paths, one parent (`13d8ff5`), origin = HEAD.
- 0 paths under `.env`, `gleif`, `docs/`, `_Status.json`, `STATUS_BOARD`, `factory/`, `LANE_OPENER`, `CLAUDE.md`, `Decisions_Log`, `wrangler`, `holdings-pipeline`.
- `App/` and `tools/` working trees are clean.

## 8. Findings and verdict
No finding needs code. None blocks the release.

| # | Severity | Finding |
|---|---|---|
| F-1 | Note (release risk, fail-safe) | **IVV Changes may be near the 1,400-pairs cap.** Calibrating local cost to D1, IVV's measured Changes cost (22,287 rows at 1,014 rows in) matches a local 507/507 month with ≈ 1,350–1,400 matched pairs (dup group 30×30 → 21,641). VOO's 16,547 matches ≈ 600 pairs. Changes counts `''`-CUSIP and zero-weight rows as matchable, and Overlap/Compare do not, so those tabs sit lower (≈ 600–900). This is an estimate, not committed evidence. If IVV Changes is over 1,400, it answers the plain pairs `too_large` message: fail-safe, no cost risk. The local slope (≈ 7 rows per pair) says a later pairs cap of 2,800 would cost ≈ 1,400 × 15.5 + 2,800 × 7 ≈ 41k per call, still ≪ the reserve. |
| F-2 | Note | Overlap and Compare pair local adversarial ratios (23.3, 8.8) slightly exceed the measured maxima (22.88, 8.10). The release worst-case figures in the code comments are measured-ratio projections, not upper bounds. The worst call stays ≤ 65k ≪ 165k. |
| F-3 | Note | `too_large` still sends one bounded statement (§3). Its heavy work is 0. |

**Verdict: PASS WITH CONDITIONS.** f8471a7 may ship Changes, Overlap and Compare on at 700 / 1,400 with Exposure off. The Main Lane may move on to Exposure's measurement and then runbook v5.

**Release facts for runbook v5 (no code):**
- **R-1 (F-1).** The smallest-first production check includes IVV and VOO on Changes, Overlap and Compare.
  - Record each answer, and whether any is `too_large` with `pairs_limit`, plus its `x-diff-budget`.
  - An IVV pairs refusal is an expected, fail-safe outcome. Raising `DIFF_MAX_PAIRS` would be a new build-and-review packet, with the reserve re-checked.
- **R-2.** Compare pair's `po` form is unmeasured on D1. The first D1 sight of it is the production check. Read the `x-diff-budget` delta of the first uncached IVV/VOO Compare. Stop rule: per pair statement > 2 × 11,340 rows → flip Compare off.
- **R-3.** Worst-call budget for the runbook: ≤ 81,438 rows per call (Changes, measured-ratio bound) and ≤ 65k on local adversarial shapes. At most 3 calls in flight; at most 500,000 metered rows a day; ≤ 1,002 meter writes a day.
- **R-4.** A `too_large` miss is charged the 2,000 minimum, then cached for 24 h under `…/d3/r700p1400/…`. Repeats cost 0.
- **R-5 (Exposure switch-on, later).** The exposure meter now requires `n`. An `exposure_meter_<day>` row written by an older build that same UTC day fails closed until 00:00 UTC.
  - Switch Exposure on at a day boundary, or DELETE that day's key (the existing manual reset).
  - `docs/` regeneration and the stamp belong to the release packet (ops-a M-2).
