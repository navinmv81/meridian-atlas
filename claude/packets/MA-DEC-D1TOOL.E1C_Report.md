# MA-DEC-D1TOOL.E1C — Report (Control v1, Task v1)

```text
RUN:         dispatcher run r-20261218T142831Z-a485 (interactive; LANE_OPENER_v4 sha256 fc17f98b…b707 verified)
EXECUTED BY: Engineering Lead (tooling)
BASE:        December-2026 HEAD = origin = 7f649e78867dc99b1e3260084c744bea2daaee26
COMMIT:      ff3c3ddc9fa734ec9a2a132f1b06bb4c2e56f75e (one commit on 7f649e7), pushed; ls-remote origin refs/heads/December-2026 = ff3c3dd…
D1:          none. No wrangler, no HTTP, no deploy. git diff 7f649e7 HEAD -- "App/ETF Refresh/src" App/ma-etf.js = 0 bytes.
```

## 1. Preconditions — all held
| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD = origin | `7f649e78867dc99b1e3260084c744bea2daaee26` (`git rev-parse` = `git ls-remote`) |
| Control / Task sha256 | `3883b3e9…076b1f` / `e9928cb7…a71033`, both match the Status file |
| 14 pinned records | all 14 sha256 match the Task table (checked again just before staging) |
| `MA-DEC-DIFF.MEASURE_Report.md` | removed in the working tree; committed as the Main Lane's rename to `_v8` (git shows it as a rename, 100 % similar) |
| Real ledger (read only) | sha256 `e1fcf14c2ab171e960f687dd93e07cfeee24a85a826d301c9dae1647536f97a8`, 54 lines |

## 2. What was built (Control items 1–3)

**Item 1: `project_from`** (`tools/d1-measure/d1m.mjs`, sha256 `20a8ef34…7500`)
- `{ "steps": [...], "per_row": <number ≥ 1>, "plus": <int ≥ 0> }`.
- **Projection** = ⌈`per_row` × `rows_in`⌉ + max(rows_read of the named steps) + `plus`. If the projection is over budget, the step stops before its call.
- **Plan validation.** Every named step must be an **earlier query step** of the plan. The step itself must be a query step with `rows_in`, and not a pick or a month look-up. Unknown fields, an empty list, a repeated id, `per_row` < 1 and a non-integer `plus` are all refused.
- **At run time.** Each named step needs a ledger line **of this run** (`run_id`) with no error, no stop and an integer rows_read. If any is missing, the call is refused.
- **The per_row floor.** The plan is refused before any call, in both `run` and `dry-run --ledger`, if `per_row` is below the hit-scan ratio of any zero-hit `exposure-one-series` line in the ledger. The same check runs again right before the call, against the ledger as it then stands. Today the only such line is `E-E1p-NVDA-IVV`: 533 / 507 = **1.0513**.
- **10× rows_in gate.** Only a `project_from` step skips it.
- **Unchanged.** Window, account id, re-run guard, day cap, d1-today, after_stop/floor, projection ≤ budget, and after the call: errors, writes, 2 × budget, the ratio stop against a previous rung, and M-S1.
- **Ledger.** The line records `projection_basis`, plus a `project_from` object: the named steps, per_row, plus, each named step's rows_read, the fixed part and the per-row part.

**Item 2: `require_rows`**
- `[{ "k": "<row kind>", "min": n }]`, query steps only.
- After the call, the ledger line is written first. Then the run stops if the result has fewer than `min` rows of a kind, judged by its `k` column.
- The line records `row_kinds`, the count per kind. This is recorded whenever the result rows carry a text `k` column, and on every step that has `require_rows`.

**Item 3: `plans/e1.json`** (sha256 `26461e3c62a089e2a4cf82f2e1d55ef6ae894c3e4f1459662ae561b20a0d6b7a`)
- Runnable. Uses the shared ledger. New `E1-` ids. M-S1 as `expo.json`. Day cap 1,000,000. d1-today < 2,500,000 for the plan.

| Step | Statement / binds | Budget | rows_in | Gates |
|---|---|---:|---:|---|
| `E1-p-APPLE-IVV` | one-series, `APPLE INC` / `%APPLE INC%`, 50 / 1,000 / 13,000, `S000004310` | 20,000 | 507 | `require_rows` r ≥ 1, t ≥ 1 |
| `E1-p-APPLE-VOO` | the same, `S000002839` | 20,000 | 519 | `require_rows` r ≥ 1, t ≥ 1 |
| `E1-full-APPLE` | shipped `EXPOSURE_STOCK_SQL` as committed (`exposure-stock.sql` sha `2ff39c2e…`), same binds | 780,000 | 362,593 | `project_from` {a, b, 2.0, 5,000}; d1-today < 2,000,000; `require_rows` r ≥ 1 |

- No other step.
- Planned maximum: **820,000**, which is ≤ 1,000,000.

## 3. Item 4: tests
- **`node --test tools/d1-measure/test/*.test.mjs`: 83/83 pass** (73 + 10 new), 0 skipped. The new tests:
  - **Fixture ledger.** `test/fixtures/e1-ledger/ledger.jsonl` is the real ledger byte for byte (sha `e1fcf14c…`, 54 lines). It starts with the expo fixture. `hitScanRatios` finds `E-E1p-NVDA-IVV` 533 / 507, with the denominator taken from `D2c-R-IVV`.
  - **`project_from` validation:** 13 refusal cases.
  - **Projection:**
    - 4,557 / 4,600 projects 734,786 and runs;
    - a max of 49,815 projects 780,001 and stops before c's call (2 calls);
    - a max of 49,814 projects exactly 780,000 and runs;
    - ⌈per_row × rows_in⌉ rounding.
  - **Named-step rule:** another run's line, a stopped line, a failed line or no line are each refused. Through the CLI, naming an id already in the ledger is caught by the re-run guard (0 calls).
  - **per_row floor:**
    - 1.05 < 1.0513 is refused before any call (`run` exits 2 with 0 calls; `dry-run` exits 2 and prints `NO`);
    - 1.06 passes;
    - a zero-hit line with no rows_in and no pick is refused;
    - hit lines are ignored;
    - the re-check before the call stops c when a zero-hit step earlier in the same run reads 3.94 per row.
  - **10× exemption and kept stops:**
    - a previous rung of 1,000 rows runs with `project_from` and stops at 10× without it;
    - the 2 × budget stop (1,560,001), the day cap and the step's d1-today limit all still stop.
  - **`require_rows`:**
    - 8 validation cases;
    - a zero-hit result stops on both r and t, with the line written first and `row_kinds {a:1}`;
    - hits with no trend row stop on t;
    - a hit result passes;
    - a result with no `k` column counts 0;
    - a step without `require_rows` and without `k` records no `row_kinds`.
  - **e1.json shape:** steps, binds, budgets, rows_in, gates, new ids, the C-1 arithmetic and the 820,000 worst case.
  - **e1.json dry-run** against the fixture copy of the real ledger (output below), and the collision case.
  - **Canned runs over the real ledger:**
    - a = 4,557 and b = 4,600 rows_read: c's projection is **734,786 ≤ 780,000**, c runs, and c's SQL is the shipped statement rendered;
    - a with 0 hit rows: **stops at a**, 1 call.
- **`App/ETF Refresh/tests` + `uit/tests`: 258/258 pass.**
- **Corporate Atlas (+ bonds) + Ops + factory: 440 tests, 413 pass, 26 skipped, 1 fail.** The failure is the known `ops-a.test.mjs` "[REL.GO M-2] docs/ mirror → [\"ma-etf.js\"]". The counts are the same as the EXPO report §6.

Dry-run, `node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/e1.json --ledger tools/d1-measure/test/fixtures/e1-ledger`, exit 0:
```text
ledger check (read only): tools/d1-measure/test/fixtures/e1-ledger — 54 record(s); step-id collisions: none; after_stop: ok
E1-p-APPLE-IVV  … projection: budget 20,000 (no previous rung in the ledger)
E1-p-APPLE-VOO  … projection: ratio of E1-p-APPLE-IVV (measured earlier in this run) × rows_in — known at run time; budget 20,000
E1-full-APPLE   … projection: project_from: 2 × rows_in 362,593 = 725,186 + max(rows_read of E1-p-APPLE-IVV, E1-p-APPLE-VOO)
                  (measured earlier in this run — known at run time) + plus 5,000; ≤ budget 780,000 iff that max ≤ 49,814 → runs if so;
                  per_row 2 ≥ hit-scan ratio: E-E1p-NVDA-IVV 533 / 507 = 1.0513 ok; 10× rows_in gate exempt
planned maximum (every step at budget): 820,000 rows ≤ day cap 1,000,000
```

## 4. Choices made inside the Control's words (for the reviewer)
1. **rows_in on a and b (507 / 519).** The Control does not give them. The tool's existing D-6 rule needs `rows_in` on every rung once a statement has two query rungs in a plan, and `validatePlan` refuses `e1.json` without them.
   - The values are the newest served month's holdings from `D2c-R-IVV` and `D2c-R-VOO`.
   - As a result, b is also projected from a's ratio and stops if its ratio rises more than 1.5× a's. That is an existing gate. a and b share the fixed tcn/cand/tr part, so their ratios should be close.
   - The new lines also carry their own rows_in, so later per_row checks use them directly.
2. **How a zero-hit one-series step and its denominator are found.**
   - A one-series result always has one `a` row. `t` rows require hits. So zero hits means no `r` row in `row_kinds`. For lines written before `row_kinds` existed, it means exactly one result row (`E-E1p-NVDA-IVV`: `n_results` 1).
   - Its rows_in is the line's own. If that is null, the tool uses the latest earlier pick output for the same series (`params[5]`), taking `holdings[0]`. `resolve-size` uses `lm`'s served-month rule.
   - If neither exists, the plan is refused. It fails closed.
3. **⌈per_row × rows_in⌉.** The per-row part is rounded up, so the projection is an integer and never under the formula.
4. **`require_rows.min` ≥ 1.** A minimum of 0 could never stop anything, so it is refused.
5. **Re-check before the call.** The per_row floor is checked against the ledger at run start, as the Control's "refuse the plan" requires. It is checked again before the step's call, so a zero-hit line written earlier in the same run also counts.

## 5. Commit `ff3c3ddc9fa734ec9a2a132f1b06bb4c2e56f75e`
- **Tool:** `tools/d1-measure/d1m.mjs`, `README.md`, `plans/e1.json`, `test/d1m.test.mjs`, `test/fixtures/e1-ledger/ledger.jsonl`.
- **Records:**
  - the E1C Control and Task;
  - the 14 pinned records, unedited: E1B Control/Report/Task, E1 Control/Report/Task, EXPO.REVIEW Control/Report/Task, EXPO Report, MEASURE.EXPO Control/Report/Task, MEASURE Report v8;
  - the removal of `MA-DEC-DIFF.MEASURE_Report.md` (a rename to `_v8`).
- **Not committed:** this report, `CLAUDE.md`, the Decisions Log, every `*_Status.json`, `claude/factory/*`, `STATUS_BOARD.md`, `_to_delete/`.
- No kit, `measure-kit.test.mjs`, `src/` or `ma-etf.js` change.

## 6. For MEASURE.E1 (Sat 19, from 07:10Z)
```
node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/e1.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger
```
- **If a or b returns no hit or trend row,** the run stops there. Neither costs more than its own 20,000.
- **c runs only if** max(rows_read of a, b) ≤ 49,814 and d1-today < 2,000,000.
- **After c's call,** the run stops if c reads more than 1,560,000 or returns no `r` row.
