# MA-DEC-EXP.SWITCHON — Report (Control v2, Task v2)

```text
PACKET:    MA-DEC-EXP.SWITCHON · run r-20261219T095828Z-8a1e (interactive, LANE_OPENER_v4)
EXECUTED:  Engineering Lead (ETF domain), 2026-12-19
COMMIT:    b6bec0a636527d45b65a47747a9e357b3b1f1d6c on 2776da8 (one commit), pushed; ls-remote origin December-2026 = b6bec0a…
OUTCOME:   Build done. Exposure stock search on (reserve 780,000); country search on its own switch, shipped off;
           DIFF_MAX_PAIRS 2,000. No D1, no wrangler, no HTTP, no deploy, no docs/, no stamps. ma-etf.js unchanged.
FINDING:   The Control's "7 searches Mon–Sat, 1 on Sun" does not match the shipped exposure admission rule; the
           true figures are 11 and 5 (§4). Nothing was changed for it (no deviation). For the review.
```

## 0. Preconditions
- No `.git/*.lock`. Branch `December-2026`. HEAD = `ls-remote origin refs/heads/December-2026` = `2776da8ed0846d7d3edfe08b03b4b65c5de73c42`. Checked at the start and again just before the commit.
- Control v2 sha256 `a517cc96…2001` and Task v2 sha256 `b7eafb55…29c5` match the Status file.
- Task pin `MA-DEC-D1TOOL.CTRY_Report.md` sha256 `6de62b49…0b25` matches. It is committed unedited.
- Committed: `src/index.js`, 5 test files, Control v2, Task v2 and the pin.
- Not committed: `CLAUDE.md`, the Decisions Log, every `*_Status.json`, `claude/factory/*` and `STATUS_BOARD.md`. Main Lane's working-tree edits to them were left untouched. This report is not committed, because it carries the sha (as in DIFF.SWITCHON).

## 1. Switches and constants (`App/ETF Refresh/src/index.js` at b6bec0a)
| Item | Line | Old → new | Note |
|---|---|---|---|
| `EXPOSURE_ENABLED` | `:34` | `false` → `true` | Route on. It still gates the whole route at `:1423` before anything else. |
| `EXPOSURE_COUNTRY_ENABLED` | `:35` | new, `false` | Gate at `:1428`, right after the Exposure switch and before `handleEtfExposure`. |
| `EXPOSURE_CLAIM_RESERVE` | `:464` | `750000` → `780000` | Comment cites the measured 248,515 and the bound 771,186 (MEASURE.E1D §4). |
| `DIFF_MAX_PAIRS` | `:94` | `1400` → `2000` | Comment cites IVV 1,260 (MEASURE.EXPO §3) and REVIEW F-1. |
| Cache generations | — | unchanged | `DIFF_CACHE_GEN` `d3` and `EXPOSURE_CACHE_GEN` `x4`. The diff key already carries the caps (`r700p2000` now, `diffCacheKey`). The stock statement and its answers are unchanged, so `x4` stays. |

The stale "Exposure is off." at the end of the W-3 comment was removed. No other source change.

**What counts as a country request.** `exposureParams` reads `?stock=` first, so the gate refuses when **`?stock=` is empty after trimming and `?country=` is not**. This matches what `exposureParams` would treat as country.
- The refusal comes before validation, so `?country=ZZZ` also gets the 503. This is the same as the other switches, which refuse invalid requests too.
- `?stock=AAPL&country=US` is a stock search and is answered.
- The answer is `routeUnavailable(…, { ok:false, error:'temporarily unavailable' })`, identical to the Exposure switch: 503, `no-store`, CORS, keys `ok, error, unavailable, reason`.

**`ma-etf.js` needs no change, so this is not a stop.**
- `ma-etf.js:2697` builds the country URL.
- The 503 body has `error: 'temporarily unavailable'`, which is not `'busy'`, so the retry loop breaks at once.
- `:2710` `data.unavailable` then shows `etfDiffNotice(data, 'Exposure search')`: "Exposure search is temporarily unavailable. Please try again later." That is the same sentence the page showed for the whole route until now.
- `etf-exposure-ui.test.mjs` passes unchanged.

## 2. Tests
**Full run.** I ran `node --test` on every tracked `*.test.mjs` (`git ls-files -z | xargs -0`): **802 tests, 775 pass, 26 skipped, 1 fail.**
- The one failure is the known pre-existing `App/Ops/tests/ops-a.test.mjs` check "[REL.GO M-2] docs/ mirror → ["ma-etf.js"]".
- It fails identically at the base 2776da8. The base run gave 795 tests, 768 pass, 26 skipped, 1 fail, run at the start of this packet.
- `docs/` is outside this Control. This is the same expected failure as in DIFF.SWITCHON §5.

**Per area:**
- `App/ETF Refresh/tests/*` (15 files): **258/258 pass.**
- The D1-limits harness, `d1-limits.test.mjs`: **61/61 pass.**

| Required check (Control item 3) | Where / result |
|---|---|
| Full suites | above |
| Stock golden set (daae367) byte-identical | `etf-exposure.test.mjs` "same answers: every golden query returns the daae367 body byte for byte": pass. The loader turns every switch on for the feature suites, so the golden country queries still run through the country path when it is switched on. |
| Country with its switch off: 503 and zero touches | `kill-switch.test.mjs`, "shipped as is" and "EXP.SWITCHON shipped". The shipped source was checked against 6 country requests (`US&meta=fc`, `us`, ` GB `, `ZZZ`, `stock=&country=DE`, blank `stock` plus `country=DE`). `env.DB` and `caches.default` throw on any access and `waitUntil` is recorded; for each request the touched list is `[]` and the answer is 503 with `no-store`, CORS and the 4 keys. |
| Stock with the switch on answers | "EXP.SWITCHON shipped": `stock=NVIDIA`, `stock=APPLE&meta=fc` and `stock=AAPL&country=US` each return 200, `search_type: 'stock'`, and read D1. |
| Switch structure | The off state (every switch off) gives 503 on every route. Exposure off with country on still refuses the whole route, country included (the runbook v5 flip-off rollback covers country). "Each switch independent" treats country as living inside Exposure. With country switched on, a country request reads D1 and answers. |
| Reserve admit/refuse at the Sunday and Mon–Sat boundaries | `etf-exposure.test.mjs` "EXP.SWITCHON reserve boundaries", for SUN 2026-12-06, SAT 2026-12-05 and MON 2026-12-07. Committed at budget − 1 → 200; the claim holds `[780000]`; it reconciles to start + 248,515, ≤ budget + reserve. Committed = budget → 503 `exhausted`, nothing computed. Also "in flight": on Sunday with one live 780,000 claim → admitted; with two → `busy`. Also "arithmetic", §4. Also "the shipped reserve is 780,000": the source line, ≥ 771,186 and ≤ both budgets. |
| Pairs 2,000 vs 2,001 for Changes, Overlap and Compare-pair | `etf-diff-harden.test.mjs`. The S-4 fan-out fixture was re-shaped from 40×35 to 50×40 DERIV rows. The true pairs count is 2,000 for P0 and 2,001 for P1, with every month ≤ 51 rows. **At 2,000:** Changes P0, Overlap P0/P2 both ways and Compare P0,P2 are byte-identical to 1d58e8f. **At 2,001:** Changes P1, Overlap P1/P2 and Compare P1,P2 are `too_large` with `pairs_limit` 2000 and "more than 2,000 pairs". Compare P0,P1,P2 scores P0–P1 (1,600) and P0–P2 (2,000), but not P1–P2 (2,001). The bind is `[2001, 2000]`. S-5: the keys are `…/d3/r700p2000/`, and a 2,100-cap build gets new keys. |
| D1-limits harness | 61/61, above |
| Mutation check against 2776da8 | Run with `PROXY_SRC` set to 2776da8's `index.js`. The updated suites **fail**: kill-switch 7 failed of 8, etf-exposure 7 of 37, etf-diff-harden 4 of 17, etf-diff-cache-meter 1 of 12. Failing at base: the shipped-switch tests (Exposure off; no country switch), country-503 and stock-answers, the 780,000 reserve checks (S-3 ×2, no-meta, reconcile, TTL/failed-compute, boundaries, source line), and the 2,000/2,001 pairs checks (S-4 ×2, S-5, W-2) plus the `r700p2000` key. `etf-changes` and `d1-limits` pass at base: they pin neither value. |

**Suites changed only to the new values or the new switch.** The reason is stated in each file.
- `load-proxy.mjs`: `SWITCHES` gains `EXPOSURE_COUNTRY_ENABLED`, so the feature suites run with every route on, as before.
- `kill-switch.test.mjs`: the new switch, nested in Exposure.
- `etf-exposure.test.mjs`: `RESERVE = 780000` replaces the shipped-reserve literals. Stored claim values set by a test (`qother`, `qdead`) are data and were left as they are. The new boundary and arithmetic tests are added.
- `etf-diff-harden.test.mjs`: `PAIRS_CAP = 2000` and the re-shaped fixture.
- `etf-diff-cache-meter.test.mjs`: the key.

`measure-kit.test.mjs` still checks the kit README's "1,400" and the ladder's 750,000. Those live in `tests/fixtures/measure-d1` and `tools/`, which this Control does not change, and the suite passes.

## 3. No D1 and no deploy
- Nothing reached D1, wrangler, HTTP or a deploy. The only network calls were `git push` and `git ls-remote`.
- `docs/`, the stamps, `App/ma-etf.js`, `tools/`, other Workers and secrets are all unchanged.
- **C-5 / R-5 (runbook v5) applies to the release.** Switch on at a UTC day boundary, or clear that day's `exposure_meter_` key, so that the first day does not carry claims or charges made at the old reserve.

## 4. Admission arithmetic (computed with `node -e`)
**The rule as shipped** (`EXPOSURE_CLAIM_SQL = meterClaimSql(true)`, bound `?6 = budget`, `:852`): a search is admitted iff
- committed + every standing claim (live and expired) < budget, and
- the call count is under 250.

**The new claim's own reserve is not added.** This differs from the diff meter's S-2 bound (`budget − reserve + 1`). No "reserve ≤ budget ÷ 2" rule was added (C-4/C-17). With this rule:
- 780,000 ≤ 1,000,000 (Sun) and ≤ 2,500,000 (Mon–Sat) both hold, but admission does not need them: the first search of any day is admitted at committed 0.
- The day's total stays **< budget + one search's actual rows ≤ budget + reserve**:
  - Sunday: < 1,771,186 ≤ 1,780,000.
  - Mon–Sat: < 3,271,186 ≤ 3,280,000.

```
node -e 'R=780000, M=248515, B=771186 …'
Sun     budget 1000000 | seq admitted  5 end 1242575 | parallel-from-empty admitted 2 | < budget+bound 1771186 ≤ budget+reserve 1780000 | S-2 form would give 1
Mon-Sat budget 2500000 | seq admitted 11 end 2733665 | parallel-from-empty admitted 4 | < budget+bound 3271186 ≤ budget+reserve 3280000 | S-2 form would give 7
```

- **One at a time at the measured 248,515:** Sunday admits **5** uncached searches; the 5th is admitted at committed 994,060. Mon–Sat admits **11**; the 11th is admitted at 2,485,150. After that the answer is `exhausted`. The "arithmetic" test checks this.
- **In parallel from an empty day:** each claim holds 780,000 until it reconciles. Sunday admits 2 (0 and 780,000 < 1M); Mon–Sat admits 4. Both are the same as at 750,000.
- **Finding for the review.** The Control's "7 uncached searches Mon–Sat and 1 on Sun" equals the S-2 form, committed + reserve ≤ budget: ⌊(2.5M − 780k) / 248,515⌋ + 1 = 7, and ⌊(1M − 780k) / 248,515⌋ + 1 = 1. **That is not the exposure rule.** The shipped code admits up to 11 and 5. The bound that keeps the account under D1's 5M-read limit is still budget + one reserve, as before; only the per-day search count differs from the Control's figure. Changing the rule was outside this Control (C-4), so nothing was changed. If the Main Lane wants the 7/1 behaviour, that is a separate reviewed change.
- **Change against 2776da8:** the worst day rises by the reserve increase, 30,000 (Sunday 1,750,000 → 1,780,000; Mon–Sat 3,250,000 → 3,280,000).

## 5. Files
`App/ETF Refresh/src/index.js`, `tests/load-proxy.mjs`, `tests/kill-switch.test.mjs`, `tests/etf-exposure.test.mjs`, `tests/etf-diff-harden.test.mjs`, `tests/etf-diff-cache-meter.test.mjs`; `claude/packets/MA-DEC-EXP.SWITCHON_Control_v2.md`, `_Task_v2.md`, `MA-DEC-D1TOOL.CTRY_Report.md` (pin), all in b6bec0a. This report is uncommitted.
