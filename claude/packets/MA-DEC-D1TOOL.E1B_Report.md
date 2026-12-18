STOPPED AT GATE: Control items 1 and 3 conflict — under item 1's formula E1-full-APPLE projects ≥ 1,150,944 > budget 780,000 whenever E1-p-APPLE-IVV meets its own require_rows, so plans/e1.json would always refuse step c; nothing built, nothing committed

# MA-DEC-D1TOOL.E1B — Report (Control v1, Task v1)

```text
RUN:         dispatcher run r-20261218T134219Z-9059 (interactive; LANE_OPENER_v4 sha256 fc17f98b…b707 verified)
EXECUTED BY: Engineering Lead (tooling)
BASE:        December-2026 HEAD = origin = 7f649e78867dc99b1e3260084c744bea2daaee26
WRITES:      this report only. No code, test, fixture or plan change. No commit, no push.
             No D1, no wrangler, no HTTP. git diff 7f649e7 -- "App/ETF Refresh/src" App/ma-etf.js is empty (nothing touched).
```

## 1. Preconditions — all held
| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD = origin | `7f649e78867dc99b1e3260084c744bea2daaee26` (`git rev-parse HEAD` = `git ls-remote origin refs/heads/December-2026`) |
| Control / Task sha256 | Control `04c1a68325c8573e66912383e9f7577e9ea67e09fe66b37c8236c41b53f9da5c`, Task `912332a166764efac4a9a1aa54ad8b0f2f438416406d1b21804d34f3a73daf09` — both match the Status file |
| 11 pinned records | all 11 sha256 match the Task table |
| `MA-DEC-DIFF.MEASURE_Report.md` | removed in the working tree, as the Task says |
| Real ledger (read only) | sha256 `e1fcf14c2ab171e960f687dd93e07cfeee24a85a826d301c9dae1647536f97a8`, 54 lines |

## 2. Why this stops
Control item 1 fixes the projection for a `project_from` step:
`max(rows_read ÷ rows_in)` over the named steps × the step's `rows_in` + `plus`. If that is over budget, the call is refused.

Control item 3 then names the inputs:
- `E1-full-APPLE`: `rows_in` 362,593, `plus` 46,000, budget 780,000.
- It projects from `E1-p-APPLE-IVV` (IVV, newest served month 507 rows) and `E1-p-APPLE-VOO` (519 rows).
- Each of those steps must have `require_rows` showing that tcn/cand/tr **read something**.

These two items cannot both hold.

**What the one-series rows_read contains.** `exposure-one-series` = `EXPOSURE_STOCK_SQL` with `lm` limited to one series. Its rows_read has two parts:
- **The hit scan:** about 1.05 reads per holding row. Evidence: `E-E1p-NVDA-IVV` had zero hits and read 533 for 507 rows.
- **A fixed, series-independent part F,** from tcn, cand and tr. F reads every APPLE INC row in **all funds and months**:
  - `tn` → `cand`: one name-index seek per `UPPER(TRIM(security_name)) = 'APPLE INC'` row, which is **1,012 rows** (measured by `E-E0-name-APPLE`: n 1,012, 54 cusips, 1,013 reads);
  - `tr`: one rowid seek per cand row, another ≥ 1,012;
  - `tc` → `tcn` / `z`: the cusip branch, about the same again (not measured).

**Item 1's formula scales F by about 715×.** It divides F by 507 and multiplies by 362,593.

**The arithmetic.** Break-even per-row ratio = (780,000 − 46,000) ÷ 362,593 = **2.0243**. Step c runs only if IVV reads ≤ **1,026** (VOO ≤ 1,050).

| E1-p-APPLE-IVV rows_read (507 rows_in) | ratio | E1-full-APPLE projection | vs 780,000 |
|---|---:|---:|---|
| 533 — hit scan only (requires tcn/cand/tr to read nothing, which a's `require_rows` forbids) | 1.0513 | 427,188 | runs |
| ≥ 1,545 — + the tn→cand seek (1,012, the minimum once `t` rows exist) | ≥ 3.0473 | ≥ **1,150,944** | **refused** |
| ≥ 2,557 — + tr's rowid seeks (1,012) | ≥ 5.0434 | ≥ 1,874,699 | refused |
| ≈ 4,557 — + the cusip branch (≈ 2 × 1,000, estimate) | ≈ 8.99 | ≈ 3,305,046 | refused |

So when step a passes its own assertion, step c is **always** refused before its call. On Sat 19 the run would measure a and b, then stop at c, and E1 would not be measured. Control C-5 says that result is what sets Exposure's reserve and the 31 Dec on/off decision.

Choosing different `rows_in` values for a or b to get under 2.0243 would misstate the ratio. That is a deviation, and "No in-session deviations" rules it out. So I stop here, before writing any code, rather than ship a plan that is known to refuse its main step.

## 3. What a re-issued Control could say (for the Main Lane; not done here)
Items 1–2 are buildable as written. Only the projection basis needs to change. Here is one option that stays conservative. It separates the per-row part from the fixed part:

```json
"project_from": { "steps": ["E1-p-APPLE-IVV", "E1-p-APPLE-VOO"], "per_row": 2.0, "plus": 5000 }
```

**Projection** = `per_row` × the step's `rows_in` + max(rows_read of the named steps) + `plus`.
- `per_row` is a plan literal. It must be ≥ the measured hit-scan ratio: 2.0 is the EXPO conservative figure, and the measured value is 1.05.
- **max(rows_read)** bounds F, the tcn/cand/tr cost. It over-counts by one fund's hit scan, which keeps it conservative.
- `plus` is the lm allowance.

With the estimate above: 2.0 × 362,593 + ≈ 4,557 + 5,000 ≈ **734,743**, which is ≤ 780,000.

The other rules stay as Control item 1 has them:
- a named step must have run in this run and be in the ledger;
- the 10× rows_in gate is exempt for this step only;
- the basis is recorded in the ledger;
- the 2 × budget stop after the call stays.

Optionally, refuse the call if any named step's rows_read ÷ its rows_in falls below `per_row`. That would be evidence the literal is wrong. Strictly it is the other way round: the literal only has to be ≥ the hit-scan ratio, and that is checked by `E-E1p-NVDA-IVV` 533/507, already in the ledger.

`require_rows` (item 2) stands as written. For a and b, the row kinds are:
- `r` (hit) ≥ 1;
- `t` (tr) ≥ 1. A `t` row exists only if cand was non-empty and tr read it.

tcn has no output row of its own. Item 3c is unchanged apart from `project_from`, with `r` ≥ 1.

Worst case on a fresh day: 20,000 + 20,000 + 780,000 = 820,000, which is ≤ 1,000,000.

## 4. Not done (because of the stop)
- No `project_from` or `require_rows` code. No tests. No `plans/e1.json`. No dry-run.
- No commit and no push. The 11 pinned records and the removed `MA-DEC-DIFF.MEASURE_Report.md` stay uncommitted, as found.
