# MA-DEC-DIFF.SWITCHON — Report (Control v1, Task v1)

```text
PACKET:    MA-DEC-DIFF.SWITCHON · run r-20261218T080112Z-e457 (interactive, LANE_OPENER_v4)
EXECUTED:  Engineering Lead (ETF domain), 2026-12-18
COMMIT:    f8471a73121955a1431679233608574e6cb1db7a on 13d8ff5 (one commit), pushed; ls-remote origin December-2026 = f8471a7…
OUTCOME:   Build done. Changes / Overlap / Compare on in code at 700 holdings per fund-month; Exposure off. W-1…W-4 done.
           No D1, no wrangler, no HTTP, no deploy, no docs/, no stamps.
```

## 0. Preconditions
- No `.git/*.lock`. Branch `December-2026`. HEAD = `ls-remote origin refs/heads/December-2026` = `13d8ff508c62dfa6ff6d726a50bab7bc4b8ed1ef`, checked at the start and again just before the commit.
- Control v1 sha256 `6d249897…f6fe` and Task v1 sha256 `cc49f510…89d4` match the Status file.
- All 7 Task pins match. They are committed unedited.
- Not committed: `CLAUDE.md`, the Decisions Log, every `*_Status.json`, `claude/factory/*` and `STATUS_BOARD.md`. Main Lane's working-tree edits to them were left untouched. This report is not committed (it carries the sha).

## 1. Constants: old → new, source and arithmetic
All in `App/ETF Refresh/src/index.js`. The arithmetic was computed with `node -e` (§6). Ratios come from `MA-DEC-DIFF.MEASURE_Report.md` v8 §5–§6 and `…_Report_v7stop.md` §6.

| Constant | Line | Old → new | Source and check |
|---|---|---|---|
| `DIFF_MAX_ROWS` | :76 | 20000 → **700** | Founder "Let us go 700" (DML-1218-7). It covers 179 of 245 series (MEASURE §6). Worst case per call: rows in × the highest measured ratio. Changes 1,400 × 58.17 = **81,438**. Overlap 1,400 × 22.88 = 32,032. Compare pair 1,400 × 8.10 = 11,340. Compare one fund 700 × 13.40 = 9,380. A 3-fund Compare call: 3 × 9,380 + 3 × 11,340 = 62,160. Changes is the worst call. |
| `DIFF_MAX_PAIRS` | :85 | 40000 → **1400** | 2 × the limit (one-to-one matching of two full months). See §1.1. |
| `DIFF_CLAIM_RESERVE` | :267 | 100000 → **165000** | ≥ 2 × 81,438 = 162,876 ✓. ≤ 500,000 ÷ 2 = 250,000 ✓ (MC-4). Since W-2 the too_large path of Compare pair no longer builds `pr`. Before W-2 its bound was a + b + cap + 1 = 2,801 rows, also far below. |
| `DIFF_DAILY_ROWS_BUDGET` | :262 | 500,000 (kept) | Re-check: 500,000 = 10 % of the 5M reads/day account limit. Calls that fit from an empty day: one reserve at a time, so at most ⌊500,000 ÷ 165,000⌋ = 3 in parallel. Sequentially that is ≈ 16 IVV-sized Changes calls (22,287 rows) or ≥ 5 worst-case calls. |
| `DIFF_DAILY_CALL_CAP` | :272 | 250 (kept) | Re-check: 250 × 2,000 = 500,000 = budget. Meter writes ≤ 2 × 250 + 1 = 501 a day (0.5 % of 100k). With the new reserve, small calls stop on rows at min(250, (500,000 − 165,000) ÷ 2,000 + 1) = **168**. |
| `DIFF_MIN_CHARGE` | :276 | 2,000 (kept) | Re-check: the smallest measured call was Changes on XLE (51 rows in), which read 1,002 rows (day 1, C1). Every IVV/VOO call read 6,622–22,287. So 2,000 is at or above the smallest measured call. |
| `DIFF_CACHE_GEN` | :260 | `'d2'` → **`'d3'`** | The SQL (Compare pair) and the bodies (reason text) changed. Cache keys are now `…/d3/r700p1400/…`. |

Every "PLACEHOLDER" marker on these constants is gone, each replaced by its measured source (comments at :70–85 and :263–276). The measurement kit README no longer marks any constant PLACEHOLDER.

### 1.1 `DIFF_MAX_PAIRS` = 1,400 — does any measured fund ≤ 700 hit it? (committed evidence only)
- **It still refuses EEM-type fan-out.** EEM has one CUSIP on 917 / 929 rows, ≈ 850,000 pairs (v7stop §5–§6). EEM is also over 700 rows, so it is refused at the row gate first.
- **C2 fund S000004308** (248/247 rows): composition in v7stop §5 shows 0 no-CUSIP rows, 2 duplicate keys and largest groups of 13 and 14. By the rearrangement bound, |pairs| ≤ 13·14 + 3·3 + 232 = **423** < 1,400.
- **XLE** (25/26 rows): ≤ 3·3 + 1 + 21 = **31**.
- **IVV / VOO** (507 / 519): **not shown by committed evidence.** No composition step ran on them, and their D2c rungs bound the old 40,000 cap, so a pass there says nothing about 1,400. A fund ≤ 700 rows would hit 1,400 only with a repeated-key group of about √1,400 ≈ 37 or more rows in both months, or several large groups.
  - If one does, it gets the existing plain `too_large` pairs message. That is fail-safe, not a cost risk.
  - Runbook v5's smallest-first production check would show it.
- ONEQ (2,049 rows, unmeasured groups) is over 700, so it does not apply.

## 2. Switches (`:26–29`)
- `CHANGES_ENABLED`, `OVERLAP_ENABLED` and `COMPARE_ENABLED` change **false → true**.
- `EXPOSURE_ENABLED` stays **false** (DML-1215-6).
- `tests/kill-switch.test.mjs`:
  - `:40` pins the shipped state.
  - `:75`: Exposure as shipped answers 503 with **0 D1 calls, cache or meter touches**, and the three that are on read D1.
  - `:69` covers every route turned off (the runbook-v5 flip-off rollback).
  - `:89`: each switch is independent.
- `tests/load-proxy.mjs` gains an `off` option, so the suites can turn shipped-on switches off.

## 3. W-1…W-4 (HARDEN.REVIEW §8)

| Item | Code | Tests |
|---|---|---|
| **W-1** (B) | `meterClaimSql` (`:706–711`): the INSERT path is now `INSERT … SELECT … WHERE 0 < ?6 [AND 0 < ?7] ON CONFLICT …`. The day's first claim honours the admission bound and the call cap; a refusal writes 0 rows. Module-load assertion at `:279`: `0 < DIFF_CLAIM_RESERVE ≤ DIFF_DAILY_ROWS_BUDGET ÷ 2`, otherwise the module throws. | `etf-diff-harden.test.mjs`. `:336`: SQL level — bound ≤ 0 or cap ≤ 0 means no row and 0 written; (1, 1) admits. `:354`: route level — a build with cap 0 refuses the day's **first** call: exhausted, nothing written, nothing computed. `:373`: assertion — 250,000 loads; 250,001 and 0 throw. |
| **W-2** (A) | Compare pair (`:224–227`): the sum moved into the plain CTE `po` over `pr`, read only as `fits CROSS JOIN po WHERE fits.ok`. That is the same shape as Changes' `wc` and Overlap's `sh`. Measured locally: at 13d8ff5 a 1,100-row month built `pr` (`SCAN x … rows=701`, name join `loops=688`); now `SCAN x rows=0`, and `hb` is not read. | `etf-diff-harden.test.mjs`. `:391`: `.scanstats` for **Changes, Overlap and Compare pair** on a 1,100-row month — every pair-join scan and every `pairs`/`pr`/`po` scan has rows=0, and each month read is ≤ 701. `:418`: Compare-pair `n1`/`n2` are equal to the 13d8ff5 form on 6 pairs (fixture plus fan-out at, below and over the cap). The equality suites below also hold. |
| **W-3** (C) | The exposure meter is now a calls meter. `EXPOSURE_CLAIM_SQL = meterClaimSql(true)` (`:744`) binds `?7 = EXPOSURE_DAILY_CALL_CAP` (`:840`). `EXPOSURE_DAILY_CALL_CAP = DIFF_DAILY_CALL_CAP` (250) and `EXPOSURE_MIN_CHARGE = DIFF_MIN_CHARGE` (2,000) are at `:454–455`. The refusal is classified exhausted on the cap (`:855`). Reconcile charges `max(rows, 2,000)` (`:866`). Exposure stays off. | `etf-exposure.test.mjs`. `:790`: the 250th search is admitted and the 251st is exhausted with rows left, 0 written. `:807`: from an empty day, 250 admitted at 2,000 each, ≤ 2 × 250 + 1 writes. `:826`: a value without `n` fails closed. 6 existing tests now expect `n` and the 2,000 minimum (reason stated in the suite header). |
| **W-4** (D) | **It was not present.** The harness lint looked only at the SELECT list, ORDER BY and HAVING. A `GROUP BY` check existed only inside `measure-kit.test.mjs`, and only for the kit's day-2 statements. `tests/d1-limits.mjs:264` adds `GROUP`, with the same joined one-row CTE exemption. No shipped statement has one: all shipped statements still lint clean. | `d1-limits.test.mjs:155`: scalar subquery and IN (SELECT …) in GROUP BY are flagged, a second GROUP BY term is flagged, a plain GROUP BY passes, and a joined one-row CTE is exempt. |

## 4. Front end (item 4)
- The proxy reason (`index.js:118`) now reads: "BIG has more than 700 holdings in a month. Funds with more than 700 holdings in a month can't be compared yet."
- `App/ma-etf.js:1748`: without a reason, the page uses `data.limit` to give the same plain sentence, and the generic line only when no limit is present.
- `etf-diff-ui.test.mjs:102` covers this; the reason is still escaped.
- No other UI change. The pairs message (`diffTooManyPairs`) is unchanged; it already names 1,400 pairs.

## 5. Tests
**Full run** (`node --test`, every tracked `*.test.mjs`): **764 tests, 737 pass, 26 skipped, 1 fail.**
- The one failure is the known pre-existing `App/Ops/tests/ops-a.test.mjs` check "[REL.GO M-2] docs/ mirror → ["ma-etf.js"]".
- It fails identically at the base 13d8ff5: 752 tests, 725 pass, 1 fail, in the baseline run at the start of this packet.
- `docs/` is outside this Control (C-5: release only). The release packet regenerates `docs/`. This is the same expected failure as DIFF.BUILD §4, HARDEN and DAY2C.

**Per area:**
- `App/ETF Refresh/tests/*` (15 files): **242/242 pass.**
- `tools/d1-measure/test/*`: **69/69 pass.**

| Required check (Control item 5) | Where |
|---|---|
| Full suites | above |
| Equality with 1d58e8f for every fixture call within the limit | `etf-changes.test.mjs:52`: all 12 route calls on the IN fixture (scale 0.035, every month ≤ 700), byte for byte. `:65`: the mixed fixture (scale 0.04, BND 731/759 over; plus BIG) — every call within = 1d58e8f, byte for byte; for Compare calls with an over-limit fund, every within-limit fund column and pair = 1d58e8f. `:113`: tie order. `:222`: exactly 700 rows = 1d58e8f. Also `etf-diff-harden.test.mjs` "S-4 at the cap" (fan-out at exactly 1,400 pairs) = 1d58e8f. |
| `too_large` for every call above the limit, with zero heavy statements | `etf-changes.test.mjs:65` covers all 11 calls touching a month over 700. Each is `too_large` with its fields empty. The over-limit statement returns **only its size row**, and every month read stops at 701. `:222`: 701 rows → `too_large`. W-2 `:391` scan stats: 0 rows in every pair or list scan. **Note on "zero heavy statements":** a `too_large` call still sends its one bounded statement, because the size gate lives inside it. Its heavy parts (pairs and lists) do 0 work, and a repeat is a cache hit with 0 statements (S-5 test). Sending no statement at all would need a pre-check outside Control items 1–4, so this was not done (no deviation). |
| Switches: three on, Exposure off with 0 D1 | `kill-switch.test.mjs:40`, `:75` |
| Reserve assertion | `etf-diff-harden.test.mjs:373` |
| W-items | §3 |
| Kit regenerated? | **Yes.** `statements/compare-pair.sql` changed (W-2), and its 6 rendered files (C1/C3/C5 `.sql` and `.explain.sql`) and the README changed with it. The other 15 of the kit's 16 statements are byte-identical. The rungs keep binding the caps MEASURE ran with (20,001/20,000/40,001/40,000): `tools/d1-measure`'s day1/day2 tests check each executed plan step against the kit's rendered file. The README states the shipped 700 / 1,400 and the measured meter values. `tools/d1-measure/` is unchanged. |
| Mutation check against 13d8ff5 | With `PROXY_SRC` set to 13d8ff5's `index.js` (`ETF_SRC` for the UI), the updated suites **fail**: kill-switch 3 failed, etf-changes 3, cache-meter 4, harden 10, exposure 10, ui 1. W-1 INSERT and W-1 route fail on 13d8ff5's behaviour (finding B reproduced: the first call is admitted at cap 0), as do W-3 ×3. W-2 scan stats fails there; the same probe measured 13d8ff5's Compare pair building `pr` (`SCAN x rows=701`). |

Suites changed only to the new values, each with its reason stated in the file:
- `kill-switch`, `etf-changes`, `etf-diff-cache-meter`, `d1-limits`, `measure-kit` (C-2);
- also `etf-diff-harden`, `etf-exposure` (W-3) and `etf-diff-ui` (item 4).

**Cache-meter note.** In the busy/S-3 case, two expired 165,000 reserves plus a new one no longer fit 500,000. That refusal is S-2 working as intended. The test now keeps one expired claim to show it is charged.

## 6. Arithmetic (command and output)
```
node -e '…L=700, ratios 58.17/22.88/8.10/13.40, B=500000, RES=165000, CAP=250, MIN=2000…'
changes  81438 · overlap 32032 · pair 11340 · fund 9380 · compare3 62160
2*worst 162876 · reserve 165000 ≥ ✓ · budget/2 250000 ≥ reserve ✓ · pairs 1400
cap*min 500000 = budget · writes/day 501 · admit/day at min charge 168 · parallel from empty 3
IVV changes calls/day ≈ 16 · worst changes calls/day 5 · too_large compare-pair bound before W-2 2801
C2 fund pairs bound 423 · XLE 31
```

## 7. Notes for the review and the release
1. **The Compare pair statement changed after MEASURE.** The D1 cost of the `po` form is not measured. Locally, rows read per call are ≤ 2 × the month rows + 100 (`etf-changes.test.mjs:170`), and it does strictly less work when the month is too large.
   - `tools/d1-measure`'s M0 baseline tree for C1-compare-pair would now differ, so a re-run stops on "baseline tree differs" (correct).
   - Its inner-SCAN allow list names `fits -> pr`; the new tree's is `fits -> po`.
   - Any future D1 measurement of Compare pair needs a new reviewed plan. Runbook v5's smallest-first production check is the first D1 sight of it.
2. **The W-3 meter shape changed (adds `n`).** An `exposure_meter_` row written the same UTC day by an older build (no `n`) would make this build's exposure fail closed for the rest of that day. Exposure is off in this build, so it applies only to the later Exposure switch-on deploy: prefer a day the old build has not written, or DELETE that day's key (the existing manual reset).
3. **`diff_meter_` rows** already carried `n` since HARDEN, so there is no transition issue for the three routes.
4. **`docs/` is not regenerated.** Release-packet work: stamp, `generate-docs.mjs`, which also clears `ops-a` M-2.
