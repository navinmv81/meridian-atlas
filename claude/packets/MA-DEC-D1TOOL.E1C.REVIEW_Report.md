# MA-DEC-D1TOOL.E1C.REVIEW — Report (Control v1, Task v1)

```text
RUN:         dispatcher run r-20261218T151850Z-e843 (interactive; LANE_OPENER_v4 sha256 fc17f98b…b707 verified)
EXECUTED BY: Independent reviewer (did not build ff3c3dd or any earlier tool commit)
BASE:        December-2026 HEAD = origin = ff3c3ddc9fa734ec9a2a132f1b06bb4c2e56f75e
WRITES:      this report only. No code, plan, test or fixture edit. No commit, no push.
             No D1, no wrangler (not even --version), no HTTP except `git ls-remote` (Task step 1). No subagents.
```

## Verdict: **PASS** for Sat 19 from 07:10Z

`plans/e1.json` at `ff3c3dd` meets the Goal:
- it measures the full Exposure search for `APPLE INC`;
- its gates refuse any call whose projection is over budget, and the planned worst case is 820,000 ≤ 1,000,000;
- it stops at a (or b) before the full search if the one-fund step finds no hit row or no trend row.

No condition needs a code or plan edit. §5 lists the run facts for MEASURE.E1.

## 1. Preconditions — all held
| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD = origin | `ff3c3ddc9fa7…6f75e` = `git ls-remote origin refs/heads/December-2026` |
| Parent | `7f649e7` |
| Control / Task sha256 | `5e547174…2057` / `289bacf1…ff2e`, both match the Status file |
| Build report | `MA-DEC-D1TOOL.E1C_Report.md` sha256 `08129ec386509bfc…`, matches |
| E1B report | sha256 `41394a62e989420e…`, matches |
| `plans/e1.json` | sha256 `26461e3c62a089e2a4cf82f2e1d55ef6ae894c3e4f1459662ae561b20a0d6b7a`, matches |
| Fixture ledger vs real ledger | `test/fixtures/e1-ledger/ledger.jsonl` and `~/MeridianAtlas-work/d1-measure/ledger/ledger.jsonl` are both sha256 `e1fcf14c2ab1…97a8`, 54 lines, so they are byte-identical (local read only) |

## 2. Main Lane spot checks, re-done
- `git diff 7f649e7 ff3c3dd -- "App/ETF Refresh/src" App/ma-etf.js` → empty (0 bytes). The working tree has no change under `App/ETF Refresh` or `App/ma-etf.js` either.
- `git show --stat ff3c3dd` touches 21 files: `tools/d1-measure/` (README, `d1m.mjs`, `plans/e1.json`, test, `fixtures/e1-ledger`) plus `claude/packets/` records. One of those records is a rename, `MA-DEC-DIFF.MEASURE_Report.md` → `_Report_v8.md`, unedited. The commit touches no kit file, no `src/`, no `docs/`, no config.
- No `--file`: the only transport is `npx wrangler d1 execute meridian-etf --remote --json --command <sql>` (dry-run header; transport test).

## 3. Item 1 — attacks on `project_from` and `require_rows`
I ran the builder's tests and wrote my own scratch attacks against the exported functions and the real ledger (in the scratchpad, not the repo).

| Attack | Result |
|---|---|
| Named step **missing** (not in the plan, a later step, itself, other case `e1-p-apple-ivv`, an old ledger id `E-E1p-NVDA-IVV`) | refused by `validatePlan` before any call |
| Named step **unrun** in this run (only a's line present) | `projectFrom` → refused before c's call |
| Named step **from another run** (b's line with another run_id) | refused. With an old-run duplicate of a present, only this run's line is used |
| Re-using an id already in the ledger | refused before any call by the re-run guard. This also covers ids that are in `attempts.jsonl` only |
| Named step with `rows_read` null, a string, `error` or `stop` | refused ("no clean rows_read") |
| **per_row below 1.0513** | 1.0, 1.05, 1.0512 → `startProblems` refuses the plan before any call (run exit 2, dry-run exit 2). 1.0513 and 2.0 pass. 533/507 = 1.05128… |
| per_row check made again before the call (a new zero-hit line in this run) | refused (builder test). A **stopped** zero-hit line still counts as a measurement (my check) |
| **Projection over budget** | max(a, b) 49,815 → 780,001 → refused, 2 calls. 49,814 → 780,000 → runs. The per-row part is rounded up |
| **10× exemption leaking** | the exemption sits only in the `project_from` branch. A non-`project_from` rung of the same size is still refused by `rows_in > 10 × previous rung` (builder test; code read at `d1m.mjs` run()) |
| Other gates on c: 2 × budget stop, day cap, per-step d1-today | all still fire (builder tests). Unchanged in code: account id, window ×2, re-run guard, after_stop / clear_floor, largest, rows_written, M-S1/explain stops, after-call ratio stop |
| **Malformed `require_rows`** (`[]`, object, null, `[null]`, min 0 / −1 / 1.5 / "1", k "" / missing / "r s", duplicate k, unknown field, on an explain step) | all refused by `validatePlan` |
| **Zero-hit result** | the line is written first, then the run stops. The real plan with a = 0 hits stops at a after 1 call, so b and c never run. Hits without trend rows stop on `t`. A result with no `k` column records `row_kinds {}` and stops |
| Malformed `project_from` (null, array, missing per_row or plus, string plus, numeric ids, duplicate ids, a pick step, no rows_in) | all refused |

Every other gate and stop is unchanged. I read the `run()` diff in full. The changes are:
- the `perRowProblem` chained into the pre-call check;
- the `project_from` branch placed before the ratio branch;
- `row_kinds` recording;
- the `require_rows` stop.

Nothing else moved.

## 4. Item 2 — the plan against the Goal
- **One-fund steps:** `exposure-one-series.sql` differs from `exposure-stock.sql` only by `AND s.series_id = ?6`, checked with `diff`. The kit test asserts the same.
- **Full step:** `exposure-stock.sql` equals `EXPOSURE_STOCK_SQL` in `src/index.js` once `${EXPOSURE_LM_CTE}` is expanded. Only template whitespace and the final newline differ. Statement sha `2ff39c2e…`.
- **Binds:** the route's binds `50 / 1,000 / 13,000`, the same as `src` (`topN` default 50, `EXPOSURE_TREND_MAX_HITS` 1000, `EXPOSURE_TREND_CUSIP_MAX_ROWS` 13000).
- **Plan trees:** the 18 Dec explains (real ledger `out/`) differ in one line only. The one-series form has `SEARCH s … (series_id=?)` where the full form has `SCAN s USING INDEX idx_snapshot_series`, i.e. lm over about 744 header rows (R0 read 744). M-S1 was clean on both.
- **Formula:** c's projection is 2.0 × 362,593 + max(rows_read a, b) + 5,000, which is the two-part formula (E1B §3).
  - The dry-run shows 725,186 + max + 5,000 ≤ 780,000 if and only if max ≤ 49,814.
  - Canned run: a = 4,557, b = 4,600 gives 734,786 and c runs.
- **Worst case on a fresh day** (planned, every step at budget): 20,000 + 20,000 + 780,000 = **820,000 ≤ 1,000,000**.
  - Expected c: about 1.0513 × 362,593 = 381,198, plus lm (≈ 1,500) and F.
  - Hard-limit check: a and b run only with d1-today < 2,500,000, and c only with d1-today < 2,000,000.
- **Ids:** `E1-p-APPLE-IVV`, `E1-p-APPLE-VOO` and `E1-full-APPLE` have 0 matches in the real `ledger.jsonl`, `attempts.jsonl` and `out/` (case ignored). The dry-run reports no collisions.
- **Dry-run** (`d1m.mjs dry-run plans/e1.json --ledger test/fixtures/e1-ledger`): runnable yes, 54 records, collisions none, after_stop ok, per_row 2 ≥ 1.0513 ok, planned maximum 820,000.

## 5. Run facts for MEASURE.E1 (no edit needed)
- **RF-1 Day.** Sat 19 is a fresh UTC day, and the run starts at 07:10Z or later. The window gate blocks 05:50–07:10, and Sunday is blocked. The tool's day cap is 1,000,000.
- **RF-2 Budgets are pre-call gates.** The only after-call stop is rows_read > 2 × budget. If a projection were badly wrong, the most the run could read before a stop fires is 40,000 + 40,000 + 1,560,000 = 1,640,000.
  - Even then, c starts only with d1-today < 2,000,000, so the account stays below about 3.64M. That is under Cloudflare's 5M hard limit.
  - This is the tool's design from before this commit, not something ff3c3dd introduced.
- **RF-3 `max(a, b)` is not a strict upper bound on the full search's fixed part.** In the full form, `tc` and `tn` collect the cusips and names of every fund's hits (up to the 54 Apple cusips and every name variant), not just one fund's.
  - The fixed part's structural ceiling is about 13,001 (tcn) + 13,000 (z) + the name rows + tr seeks, roughly ≤ 45k.
  - The per-row slack covers it: 2.0 vs the measured 1.0513 is about 344k.
  - When reading c's rows_read, remember that F_full ≥ F_a.
- **RF-4 `rows_in` 362,593 is the upper band, not the exact sum.** It is the top of the D2-size range for 245 series (MEASURE.EXPO §5). c's recorded `ratio` therefore understates its real per-row cost. Set Exposure's reserve from c's **rows_read**, not from its ratio × rows_in.
- **RF-5 No explain step in e1.json** ("no other step"). The plan shape for c relies on the 18 Dec `E-M0-E1` (tree `c08d14c0…`, M-S1 clean).
- **RF-6 A stop uses up the step ids.** Any stop at a, b or c means the re-run guard refuses this plan again, so a retry needs a new plan with new ids.
- **RF-7 b can stop on ratio > 1.5 × a.** If it does, c does not run: safe, but E1 is left unmeasured. This is unlikely, because both funds hold the same single Apple equity line.
- **RF-8 Suites.** One failure, pre-existing: `ops-a.test.mjs` "[REL.GO M-2] docs/ mirror → [\"ma-etf.js\"]".
  - `App/ma-etf.js` last changed in `f8471a7`. `docs/` was last regenerated in `8c363cd`. ff3c3dd touches neither.
  - It belongs to the release docs step, not to this packet.

## 6. Nits (no action for Sat 19)
- **N-1.** `project_from` may name any earlier query step, of any statement. A future plan could name a cheap step and understate the fixed part. e1.json names the right ones.
- **N-2.** On a `project_from` step, the H-4 floor (a stopped rung's ratio) is not applied. The Control intends `project_from` to replace the ratio projection. The ledger has no `exposure-stock` query line, so this does not apply to e1.
- **N-3.** `project_from` together with `largest` is accepted. The largest gate still applies, and it is not used in e1.json.
- **N-4.** The commit renamed `MA-DEC-DIFF.MEASURE_Report.md` to `_v8`, so `dispatch check` now lists MA-DEC-DIFF.MEASURE without a report. That is a Main Lane record matter.

## 7. Item 3 — full suites (fakes only; `CLOUDFLARE_*` unset)
| Suite | Tests | Pass | Fail | Skipped |
|---|---:|---:|---:|---:|
| `tools/d1-measure/test` | 83 | 83 | 0 | 0 |
| `App/ETF Refresh/tests` | 245 | 245 | 0 | 0 |
| `App/ETF Refresh/uit/tests` | 13 | 13 | 0 | 0 |
| `App/Corporate Atlas/bonds/tests` | 149 | 149 | 0 | 0 |
| `App/Corporate Atlas/tests` | 168 | 142 | 0 | 26 |
| `App/Ops/tests` | 45 | 44 | 1 (RF-8, pre-existing) | 0 |
| `tools/factory/test` (temp copies) | 78 | 78 | 0 | 0 |

Corporate Atlas (with bonds), Ops and factory together come to 440 / 413 pass / 26 skipped / 1 fail. That is the same as the build report §6.

`git status --porcelain` was identical before and after every suite. `src/` and `ma-etf.js` are unchanged against `7f649e7`.
