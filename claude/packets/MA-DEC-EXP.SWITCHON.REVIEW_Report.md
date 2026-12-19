# MA-DEC-EXP.SWITCHON.REVIEW — independent review of b6bec0a — Report

```text
PACKET:    MA-DEC-EXP.SWITCHON.REVIEW · Control v2 (sha256 abaa1e80…0ffc, verified) · Task v2 (sha256 c7569237…ffba, verified)
RUN:       r-20261219T125135Z-8fd5 (dispatch begin) · LANE_OPENER_v4.md sha256 fc17f98b…b707 (verified)
REVIEWER:  Independent reviewer — fresh Claude Code session; did not build b6bec0a, f8471a7 or earlier proxy commits
SCOPE:     Desk only. No D1, no wrangler, no deploy, no HTTP except `git ls-remote origin refs/heads/December-2026`.
           No repo code edits; temporary copies only under the session scratchpad (outside the repo). No commit.
VERDICT:   PASS WITH CONDITIONS — no code condition; four release facts for runbook v5 (§6)
```

## 0. Preconditions
- No `.git/*.lock` ("no matches found"). Branch `December-2026`.
- `git rev-parse HEAD` = `b6bec0a636527d45b65a47747a9e357b3b1f1d6c` = `git ls-remote origin refs/heads/December-2026`. Parent `2776da8`.
- Build report `MA-DEC-EXP.SWITCHON_Report.md` sha256 `2ec77c273e9530194e644a8236517cf46262585c5ceca161d40dfbfcfdf26a93` (prefix `2ec77c273e953019` matches C-1).
- Dispatcher: `running` empty; `eligible` = `["MA-DEC-EXP.SWITCHON.REVIEW"]` only.
- Uncommitted Main Lane records were present at start and were left alone.

## 1. Main Lane spot checks, re-checked (from `git show b6bec0a:"App/ETF Refresh/src/index.js"`)
| Line | Text | Status |
|---|---|---|
| `:31–33` | `CHANGES_ENABLED = true`, `OVERLAP_ENABLED = true`, `COMPARE_ENABLED = true` | still on ✔ |
| `:34` | `const EXPOSURE_ENABLED = true;    // /api/etf-exposure — on (stock measured; country gated below)` | ✔ |
| `:35` | `const EXPOSURE_COUNTRY_ENABLED = false;   // /api/etf-exposure?country= — off (unmeasured)` | ✔ |
| `:94` | `const DIFF_MAX_PAIRS = 2000;` | ✔ |
| `:269` | `const DIFF_CACHE_GEN = 'd3';` | unchanged ✔ |
| `:455` | `const EXPOSURE_CACHE_GEN = 'x4';` | unchanged ✔ |
| `:464` | `const EXPOSURE_CLAIM_RESERVE = 780000;` | ✔ |
| `:1428` | `if (!EXPOSURE_COUNTRY_ENABLED && !(params.get('stock') \|\| '').trim() && (params.get('country') \|\| '').trim()) {` | ✔ |

**Nothing else changed.** The diff `2776da8..b6bec0a` touches 9 files: `src/index.js`, 5 files under `App/ETF Refresh/tests/`, and 3 packet records. `App/ma-etf.js`, `App/index.html`, `docs/` and `tools/` have an empty diff. In `src/index.js`, the only non-comment lines that change are these:
```
-const EXPOSURE_ENABLED = false;   …          +const EXPOSURE_ENABLED = true;    …
                                             +const EXPOSURE_COUNTRY_ENABLED = false;   …
-const DIFF_MAX_PAIRS = 1400;                 +const DIFF_MAX_PAIRS = 2000;
-const EXPOSURE_CLAIM_RESERVE = 750000; …     +const EXPOSURE_CLAIM_RESERVE = 780000;
+        if (!EXPOSURE_COUNTRY_ENABLED && !(params.get('stock') || '').trim() && (params.get('country') || '').trim()) {
+          return routeUnavailable(corsHeaders, { ok: false, error: ROUTE_UNAVAILABLE_REASON });
+        }
```
`tests/load-proxy.mjs` changes only by adding `EXPOSURE_COUNTRY_ENABLED` to `SWITCHES`. The loader flips a switch by an exact `^const X = true|false;` match, so the shipped file is untouched.

## 2. Country gate — can any request reach `EXPOSURE_COUNTRY_SQL`? **No.**

### 2.1 The only path to the country statement (quoted)
- `EXPOSURE_COUNTRY_SQL` appears twice: its definition at `:550` and its one use at `:656`, `env.DB.prepare(EXPOSURE_COUNTRY_SQL)`.
- `:656` is in `exposureBuild`, after the `if (q.kind === 'stock') { … return … }` block, so it runs only when `q.kind === 'country'`.
- `exposureBuild` is called once, at `:878` (`compute: () => exposureBuild(env, q, alias)`), inside `handleEtfExposure`.
- `handleEtfExposure` is called once, at `:1431`. That is directly after the gate at `:1428`, inside `if (url.pathname === '/api/etf-exposure')` (`:1422`).
- There is no other caller: no scheduled handler, no other route, no pre-warm.
- The gate and the handler read the same `params` object (`:907` `const params = url.searchParams;`). Nothing between them mutates it.

### 2.2 The gate and the parser agree (proof)
`exposureParams` (`:574` ff.) returns `kind: 'country'` only on this path:
```
const stock = (params.get('stock') || '').replace(/[\u2018\u2019\u02BC]/g, "'").trim().replace(/\s+/g, ' ').toUpperCase();
if (stock) { … return { kind: 'stock', … } }
const country = (params.get('country') || '').trim().toUpperCase();
if (country) { if (!EXPOSURE_COUNTRY_RE.test(country)) return { error: … }; return { kind: 'country', … } }
```
- **Stock side.** The parser's `stock` is empty exactly when `(params.get('stock') || '').trim()` is empty.
  - The apostrophe replace maps three non-whitespace characters to `'`, which is also non-whitespace.
  - `.replace(/\s+/g,' ')` runs after `.trim()`, and `toUpperCase()` never shortens a string to empty.
  - Both sides read the same first value through `URLSearchParams.get`.
- **Country side.** The parser's `country` is non-empty exactly when `(params.get('country') || '').trim()` is non-empty.
- **Result.** "Parser says country" implies the gate's condition is true, which means a 503 before `handleEtfExposure`.
- **Over-blocking.** The gate is slightly wider than "parser says country". It also refuses an empty stock with an **invalid** country (for example `ZZZ`, `U`, `US;stock=NVDA`) with 503 instead of 400. That fails closed and is harmless.

### 2.3 Break attempts, run (reviewer's harness; the shipped source with no switch flipped)
- **Harness.** `scratchpad/gate-fuzz.mjs` (sha256 prefix `b96d38b31633839e`).
- **Two runs per request:**
  - The first run uses `env.DB`, `caches.default` and `ctx.waitUntil` as **traps that throw on any access**.
  - A request is only "gated" if it returns 503 `{unavailable:true, reason:'temporarily unavailable'}` with **zero touches**.
  - Any other request is re-run end to end on the node:sqlite exposure fixture, which records every prepared SQL.
- **Curated set.** 55 query strings × 7 paths, 385 requests:
  - Paths: `/api/etf-exposure`, a trailing `/`, upper case, `%2F`, `//`, `/./`, and `;x`.
  - Query strings:
    - every parameter combination: stock + country, empty, blank and `+` stock + country, `?stock&country=US`, `?country=US&stock`;
    - Unicode spaces: NBSP, BOM, U+3000, U+2028, which `trim` removes;
    - characters `trim` keeps: ZWSP, NUL, U+180E;
    - smart apostrophes;
    - repeated parameters in both orders for both keys;
    - case variants `STOCK` / `Stock` / `COUNTRY` / `Country`, percent-encoded keys, `;` separators, `%26`-smuggled pairs, `country[]`;
    - `meta=fc`, `limit` = 0, −5 and `abc`;
    - the 6 golden country queries.
- **Random fuzz.** 20,000 requests mixing 21 whitespace / control characters and 17 tokens (valid and invalid codes, tickers, apostrophes, `%`, `_`, non-Latin) across 1–5 random keys, in random order and with repeats.
  - The parser classed 654 of them as `country`.
  - All 654 were gated with 0 touches, and 4,287 were gated in total.
  - 402 non-gated requests ran end to end.
- **Result: `VIOLATIONS: 0`.** No request reached the country statement, and none had the parser say country while the gate was open. Selected rows:
```
503 gate (0 touches)   parser=country  ?stock=%C2%A0&country=US      (NBSP stock)
503 gate (0 touches)   parser=country  ?stock=&stock=NVDA&country=US (first stock empty)
200 stock-SQL          parser=stock    ?stock=NVDA&stock=&country=US
400                    parser=error    ?stock=%E2%80%8B&country=US   (ZWSP: not trimmed → stock → regex 400)
400                    parser=error    ?country=&country=US          (first country empty → "Provide …")
503 gate (0 touches)   parser=country  ?STOCK=NVDA&country=US        (keys are case-sensitive in both)
200 stock-SQL          parser=stock    ?stock=NVIDIA&country=GB&meta=fc
```
- **Detector control.** On a copy with `EXPOSURE_COUNTRY_ENABLED` turned on, `?country=US` returns 200 and the country SQL **is** prepared, so the harness can see the statement.
- **Mutants of the gate,** each a copy outside the repo:

| Mutant | Reviewer's fuzz | Build's `kill-switch.test.mjs` |
|---|---|---|
| M1 gate removed | 742 violations | 3 of 8 fail |
| M2 no `.trim()` on stock (`!params.get('stock')`) | 71 violations | 2 of 8 fail |
| M3 `!params.has('stock') && params.has('country')` | 190 violations | 2 of 8 fail |

  Both detectors catch all three mutants.

## 3. Stock path
- **Golden set.**
  - **Shipped source, no switch flipped:** all **16** golden stock queries return the daae367 body byte for byte (`JSON.stringify(stable(body))`) with the golden status. The **6** golden country queries return 503 unavailable.
  - **All switches on** (the build's `etf-exposure.test.mjs`): all 22 golden queries pass.
- **Reserve admission, recomputed** (`scratchpad/stock-pairs.mjs`, prefix `242236ed5dead90d`). It runs the real `EXPOSURE_CLAIM_SQL` on sqlite with `Date.now` pinned. Admission is `c + Σ claims < budget` (`:743–744`, `… < ?6`, `?6 = budget` at `:853`):

| Case | Result |
|---|---|
| Sun c = 999,999 | 200 |
| Sun c = 1,000,000 | exhausted |
| Sun c = 219,999 + live 780,000 (Σ 999,999) | 200 |
| Sun c = 220,000 + live 780,000 (Σ 1,000,000) | busy |
| Sun c = 0 + 2 live (1,560,000) | busy |
| Mon c = 2,499,999 | 200 |
| Mon c = 2,500,000 | exhausted |
| Mon c = 0 + 3 live (2,340,000) | 200 |
| Mon c = 159,999 + 3 live (Σ 2,499,999) | 200 |
| Mon c = 160,000 + 3 live (Σ 2,500,000) | busy |
| Sat 23:59:59.999Z c = 2,499,999 | 200 (Mon–Sat budget) |
| Sun 00:00:00.000Z c = 999,999 | 200 (Sunday budget) |
| Sun 00:00:00.000Z c = 1,000,000 | exhausted |
| Sun 23:59:59.999Z c = 1,000,000 | exhausted |
| Mon 00:00:00.000Z c = 1,000,000 | 200 (new day, Mon–Sat budget) |

  Concurrent admissions from an empty day:
  - **Sunday:** 2 (⌈1,000,000 / 780,000⌉), reserved 1,560,000 ≤ budget + reserve 1,780,000. At the bound of 771,186 each: 1,542,372.
  - **Mon–Sat:** 4, reserved 3,120,000 ≤ 3,280,000. At the bound: 3,084,744.
  - The `:461–463` comment is right: admission does not add the new reserve, so the reserve does not have to fit under either budget.
- **No-meta fallback.** The stock statement's `.all()` returns no `meta`, so the response is 200. The meter then reads `c = 780,000` and `f = {}` (the claim was removed). `exposureRowsRead` at `:596` returns `EXPOSURE_CLAIM_RESERVE`.
- **Failed compute.** When the stock statement throws, the response is 500 and the meter reads `c = 780,000` (`failCharge: EXPOSURE_CLAIM_RESERVE`, `:880`).
- **Module-load assertions.**
  - The only one is `:288` `if (!(DIFF_CLAIM_RESERVE > 0 && DIFF_CLAIM_RESERVE <= DIFF_DAILY_ROWS_BUDGET / 2)) throw …`. It still holds (165,000 ≤ 250,000), and the module imports cleanly in every run above.
  - b6bec0a adds or removes none. No exposure-reserve assertion existed at the base either.

## 4. Pairs cap 2,000
- **Boundaries on the reviewer's own fixture.** The shape differs from the build's harden fixture: repeated NULL-CUSIP name `SWAP LEG`, plus one CUSIP row where noted. A cap sweep on copies (`capsanity.mjs`, prefix `20a408f0bb562695`) proves the exact counts:
  - **cap 1,998:** RC, RA and RB are all refused.
  - **cap 1,999:** RC is compared; RA and RB are refused.
  - **cap 2,000:** RC and RA are compared; RB is refused.
  - **cap 2,001:** all three are compared.

  So RC = **1,999**, RA = **2,000**, RB = **2,001** pairs. On the shipped source:

| Route | 1,999 | 2,000 | 2,001 |
|---|---|---|---|
| Changes (`symbol=RC / RA / RB`) | compared | compared | `too_large`, `pairs_limit` 2000, "RB has too many matching holdings (more than 2,000 pairs) — too many to compare here." |
| Overlap (`RC&RF / RA&RD / RB&RE`) | compared | compared | `too_large`, `pairs_limit` 2000, "RB and RE have too many matching holdings (more than 2,000 pairs) …" |
| Compare-pair (`RC,RF / RA,RD / RB,RE`) | scored | scored | `overlap_scores: []`, `too_large`, `pairs_limit` 2000 |

- **Cache key.**
  - `diffCacheKey` (`:296–297`) builds `…/etf-diff/${DIFF_CACHE_GEN}/r${DIFF_MAX_ROWS}p${DIFF_MAX_PAIRS}/…`. All 9 keys written fall under `/etf-diff/d3/r700p2000/`.
  - Answers cached under the previous cap (`r700p1400`) are not served by this build, so no generation bump is needed.
  - The build's S-5 test also shows that a cap of 2,100 produces a new key.
- **Worst call vs the 165,000 diff reserve, from measured figures.** These are estimates built from measured figures, not new D1 evidence.
  - **Slope model** (from the SWITCHON.REVIEW F-1 note): 1,400 rows in × 15.5 + 2,001 pairs × 6.96 ≈ **35,627** rows, 21.6 % of 165,000.
  - **IVV measured:** 7,559 rows_read at 1,260 pairs (MEASURE.EXPO §3, `E-changes-pairs-IVV`). If every row is charged to pairs, that is 6.0 rows per pair, so 2,001 pairs ≈ 12,004.
  - **Upper reference:** the reserve itself was set to 2 × the measured worst call of 81,438 rows, which was ONEQ with about 10–12k pairs at 1,024 rows. The caps now forbid that fan-out (700 rows, 2,001 pairs).
  - The worst call stays inside 165,000 with about 2× margin even against 81,438.
  - Every call is still charged its actual `rows_read`.

## 5. Suites, mutation check, D1-limits harness
- **All tracked suites,** run in the repo on b6bec0a (`git status --porcelain` hash was the same before and after):
  - `App/ETF Refresh/tests/*.test.mjs`: **258/258 pass.**
  - `d1-limits.test.mjs`: **61/61 pass.**
  - Every tracked `*.test.mjs` (66 files): **802 tests, 773 pass, 26 skipped, 3 fail.** These ran on `git archive` copies of b6bec0a and 2776da8 placed in the scratchpad. The base gives 795 / 766 / 26 / 3 with the **same three failures**.
- **The three failures:**
  - Two are artefacts of running from a copy and pass in the repo: `fi-009-worker` needs untracked repo-local files, and the factory `D-2` case-variant path check depends on where the copy sits.
  - The third is `App/Ops/tests/ops-a.test.mjs` `[REL.GO M-2] docs/ mirror … → ["ma-etf.js"]`. It fails in the repo and at the base alike, so it predates this commit and b6bec0a does not touch it (see RF-1).
- **Mutation check against 2776da8** (`PROXY_SRC` = 2776da8's `index.js`, which is byte-identical to the archive copy):
  - kill-switch: **7 of 8 fail.**
  - etf-exposure: **7 of 37 fail.**
  - etf-diff-harden: **4 of 17 fail.**
  - etf-diff-cache-meter: **1 of 12 fail.**
  - etf-changes 0/8, d1-limits 0/61, etf-exposure-ui 0/9 and etf-diff-ui 0/6 do not fail. They pin none of the changed values.

  These counts are identical to the build report. The suites see every change.

## 6. Verdict — **PASS WITH CONDITIONS**
All four goals hold:
- the stock search is on with reserve 780,000;
- no parameter combination reaches the unmeasured country query while `EXPOSURE_COUNTRY_ENABLED` is false, and the refusal touches nothing;
- the pairs guard is 2,000;
- nothing else changed.

No condition needs code. These are release facts for runbook v5:
- **RF-1 (docs mirror).** `docs/ma-etf.js` is not a mirror of `App/ma-etf.js`: the `ops-a` M-2 check fails at the base too. The release path (`?v=` stamp bump → `node generate-docs.mjs` → commit `docs/`) must run before go-live. Until then, the served page shows a country search as the raw `data.error` text "temporarily unavailable". The `App/` page shows "Exposure search is temporarily unavailable. Please try again later." (`ma-etf.js:1744`, `:2710`).
- **RF-2 (country stays offered in the UI).** The ETF tab still offers country search, and every country search answers 503 unavailable. Turning it on needs measurement plus a reviewed build that flips `:35`. Rollback for the whole route is still `EXPOSURE_ENABLED = false` (`:34`), which also refuses country searches.
- **RF-3 (day ceilings).** These are worst cases, not expected load; the measured full search is 248,515 rows.
  - **Exposure meter charge ceiling:** Sunday 1,780,000; Mon–Sat 3,280,000. That is +30,000 against the 750,000 reserve.
  - **Including the diff meter** (500,000 + 165,000), the metered routes can reach 2,445,000 on Sunday and 3,945,000 Mon–Sat, against the 5M account read limit.
  - **Sunday margin** also depends on the unmeasured FIRDS `getCounts()` load (1.5–3M rows, ASSESS.OPS F6). The runbook should watch Sunday's account `d1-today`.
- **RF-4 (deploy).** Nothing was deployed. The Worker deploy and the Pages release are separate steps, and both must be tracked.

**Nits** (no action needed for release):
- The `:269` comment still says "caps 700 / 1,400". The key is right, because the cap is in the key.
- The `:24–26` comment still says "Exposure stays OFF". The following `:26–30` comment supersedes it.
- The gate refuses an empty stock with an invalid country as 503 instead of 400 (§2.2), which fails closed.

## 7. Files and actions
- **Written:** this report only.
- **Not written:** no commit, no repo code edit, nothing under Status, board, Tower, LANE_OPENER or the Main Lane records.
- **Scratchpad files** (session-local, outside the repo): `gate-fuzz.mjs`, `stock-pairs.mjs`, `capsanity.mjs`, mutants `m1–m3.js`, the archive copies `head/` and `base/`, and the run logs.
- **Network:** only `git ls-remote origin refs/heads/December-2026`. No D1, no wrangler, no deploy, no secrets or `.env*` read, no subagents.
