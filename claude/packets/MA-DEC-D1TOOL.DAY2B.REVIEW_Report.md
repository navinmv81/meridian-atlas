# MA-DEC-D1TOOL.DAY2B.REVIEW — Report (Control v1, Task v1)

```text
RUN:       r-20261218T063003Z-2f8e · interactive Claude Code via LANE_OPENER_v4 (sha256 fc17f98b…b707) · Fri 18 Dec 2026, from 06:30Z
ROLE:      Independent reviewer (did not build c5e2f62 or any earlier tool commit)
BASE:      c5e2f62a45fb9849f6f7f7b1d4473e62c08cd422 (= HEAD = origin/December-2026 = git ls-remote origin refs/heads/December-2026); parent afa1cd1
VERDICT:   PASS. H-1…H-6 each refuse or stop the DAY2 review's break attempt. day2b.json holds only the unrun day-2 steps, with the
           asked budgets; every projection ≤ its budget on the measured ratios. No condition needs code or a plan edit.
           MEASURE v7 may run day2b.json on Fri 18 from 07:10Z (run facts §5).
           0 D1, 0 HTTP to Cloudflare, 0 deploy, 0 commits. Local only: git ls-remote (GitHub), node tests on the fake wrangler.
```

## 0. Preconditions (Task step 1)
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = ls-remote = `c5e2f62a…d422`.
- Control v1 `de9b29e2…7b12` ✓ and Task v1 `fbda1abb…1415` ✓ (= Status file). `dispatch.mjs check`: eligible = [MA-DEC-D1TOOL.DAY2B.REVIEW], running = []. `begin` → `BEGIN … run r-20261218T063003Z-2f8e`.
- Pins, all ✓:
  - build report `11297f78a3e1b5e8…`;
  - `day2b.json` `182a8dfb7e1572add01298ec28226063da9d76d81e485a867f9f895b5e4edf8c`;
  - DAY2.REVIEW report `bb2b46d0f2c5976d…`;
  - v6 stop report `a768cea900d83a67…`.
- **Main Lane spot checks, re-done:**
  - `git diff d7cf151 c5e2f62 -- "App/ETF Refresh/src" App/ma-etf.js` → 0 bytes. Against the working tree → also 0 bytes.
  - The commit's 19 files are `tools/d1-measure/` (README, d1m, render, tree, test, fixture, `plans/day2b.json`) and `claude/packets/` records. There is no kit change. `day2.json` and `exposure.json` are unchanged.
  - `--file` does not appear in `d1m.mjs`.
- `git status --porcelain` was identical before and after the suites and every break attempt. All attempts ran in the session scratchpad, on the fake wrangler, with scratch ledgers.

## 1. H-1…H-6: code, test, and the DAY2 review's break attempt re-run
I re-ran each attempt through the real CLI (`d1m.mjs run`, then `dry-run`) on a scratch copy of the day-2 ledger. I did not reuse the commit's tests for this.

| Item | Code (c5e2f62) | Test | Break attempt re-run | Result |
|---|---|---|---|---|
| **H-1** (B2) | `d1m.mjs:279` `if (step.kind !== 'query') return null;` The old `\|\| step.rows_in === undefined` skip is gone. `startProblems` (`:580`) checks every query step. | `:1067` | **B2 exactly:** a `changes` step with no `rows_in`, budget 500,000 → **REFUSED before any call**, exit 2, 0 calls ("…C3-changes, stopped … needs after_stop"). Dry-run exit 2, `after_stop: PROBLEM`.<br>**Variant:** the same bare step placed second in the plan, after an `overlap` rung → also refused, 0 calls. | **Closed** |
| **H-2** (B3) | `:93` `AFTER_STOP_FACTOR_DEFAULT = 1.25`; `:121` plan field validated; `:288` `if (maxRowsIn > stopped.rows_in * factor) return …`. `maxRowsInOf` bounds a pick-fed rung at 2 × window high. An unbounded rows_in is refused. | `:1088` | **B3 exactly:** rows_in 20,000, budget 900,000 → **REFUSED**, exit 2, 0 calls ("…20000 > 1.25 × … 2475 (3093)").<br>**Edge:** 3,094 refused; 3,093 allowed (test).<br>`1.2122 × 2475 = 3000.195`: 3,000 runs, 3,001 is refused. | **Closed.** Note O-1: the factor has no upper bound. |
| **H-3** (B5) | `:452` `prior.find((r) => String(r.step).toLowerCase() === step.id.toLowerCase())` over ledger + attempts | `:1125` | **B5 exactly:** `c3-CHANGES` + `after_stop` → **STOP before the call**, exit 3, 0 calls ("…already in the ledger as C3-changes (ids are compared ignoring case)"). The planted `out/C3-changes.json` still reads its original text.<br>**Variant:** `d2B-comp-eem-2025-11` against an attempts line `D2b-comp-EEM-2025-11` → STOP, 0 calls. | **Closed** |
| **H-4** (B7) | `floorOf` `:308`; used at run `:472` (`useFloor = fl && fl.ratio > hist.prev.ratio`) and in the preview `:701`. `clear_floor` is validated, and `clearFloorProblem` requires a stopped rung with a ratio. | `:1144` | **B7 exactly:** the after_stop rung measures ratio 10, then a 4,000 `changes` rung with budget 100,000 → **STOP before the 2nd call** ("projection 143532 (floor: C3-changes ratio 35.8828 …)"). 1 call.<br>**Variant:** `clear_floor` naming `c3-changes` (wrong case) → REFUSED, 0 calls. | **Closed** |
| **H-5** (N-2 residual) | `render.mjs:95–96`: a placeholder after code ending in `.`, or before code starting with `.`, is refused | `:1182` | **REFUSED:** `?1.5`, `1.?1`, `t.?1`, `?1.x`, `1.5+?1.0`.<br>**Still render:** `?1 + ?2`, `-?1`, and `?1 .5` → `3 .5`. That last one is not a fusion: SQLite rejects it (`near ".5": syntax error`, checked with `node:sqlite`). No kit statement has a `.` next to a placeholder (test). | **Closed as worded** |
| **H-6** (N-3 residual) | `tree.mjs:76` stores alias keys in lower case; `:118` `has = (text, f) => text.toLowerCase().includes(f.toLowerCase())` is used for forbid and alias targets | `:1195` | **Each hits once:**<br>• `FROM FUND_HOLDINGS_MONTHLY h` with `SCAN h` (the review's case)<br>• unaliased `SCAN FUND_HOLDINGS_MONTHLY`<br>• `SCAN H` over alias `h`<br>• `"Fund_Holdings_Monthly" AS "H"`<br>• `main.FUND_holdings_monthly x`<br>• a forbid entry written in upper case<br>**No hit:** `SCAN etf_master`. | **Closed** |

## 2. `plans/day2b.json` (sha256 `182a8dfb…c8edf8c`)
- **Steps.** `day2.json` has 12 steps. Two ran (D2-size, D2-comp-EEM-2026-02; v6 stop report §2.2). The other **10** are exactly the 10 steps of `day2b.json`, in the same order:
  - 5 composition (the 3b remainder);
  - R-ONEQ;
  - C3s-changes;
  - C3 × 3.

  Compared field by field, each step differs from its `day2.json` original only in:
  - `id`: the same id with a `D2b-` prefix, unique ignoring case, and colliding with no ledger or attempts id;
  - `budget` and `note`: on the 5 composition steps and R-ONEQ only.

  C3s-changes keeps `after_stop` and its reason unchanged. The C3 steps differ only in id.

  There is no size, explain, C4, C5 or Exposure step. The statements are composition, resolve-size, changes, overlap, compare-fund and compare-pair.
  - *Count note (O-4):* the review Control says "the 9 unrun steps". Its own list (3b remainder + R-ONEQ + C3s + C3 × 3) and the build Control ("the 5 that did not run") add up to 10. The plan matches the enumerated list.
- **Budgets:**
  - **Composition = 2 × holdings + 50** on all 5: 2,538 / 546 / 544 / 100 / 102 (computed per step).
  - **R-ONEQ = 100**, with the pick window [1,000, 1,500] unchanged.
  - Planned maximum: **603,930** ≤ 1,000,000.
- **Cross-fund ratio rule.** The tool keeps one chain per statement, so composition is one chain in step order. The plan note states this.
  - With k rows of overhead per call, the XLE-after-C2 check trips only if 2 + k/25 > 1.5 × (2 + k/247), i.e. **k > 29.5**. I verified this end to end on the fake (§3): k = 29 completes; k = 30 stops after the XLE 2026-06 call ("ratio 3.2000 rose > 1.5× from … 2.1215"), which is a safe stop.
  - Day 2 measured k = 1. **XLE's 25 rows cannot trip it falsely** at the measured overhead.
- **H-2 factor 1.2122.** floor(1.2122 × 2,475) = 3,000, which is the pick's maximum (2 × 1,500).
  - 3,000 is allowed and 3,001 is refused (`3000.195`).
  - The C3s rung is allowed, and **nothing larger**.
  - The dry-run shows "after_stop size: rows_in ≤ 1.2122 × 2475 = 3000 ok".

## 3. Projections vs budgets: dry-run and end to end
- **Fixture.** `test/fixtures/day2-ledger/ledger.jsonl` is line-for-line, in order, the 21 JSON lines of v4 stop report Appendix B followed by the 2 lines of v6 stop report §2.2. I extracted and diffed them myself.
  - Its sha256 is `0903791915cb8343…4d11`. That equals the real shared ledger, which I read only; it is unchanged before and after this run.
  - The real `attempts.jsonl` holds 23 lines, `6f062231…7d63`, also unchanged.
- **Dry-run on the fixture:** `d1m.mjs dry-run plans/day2b.json --ledger test/fixtures/day2-ledger` → **exit 0**, "23 record(s); step-id collisions: none; after_stop: ok". Against the real ledger (read only), the result is the same.
- **End to end on the fake**, over a copy of the day-2 ledger, with composition at 2 reads per row + 1 (the measured cost) → **complete, 10 calls, exit 0**. The projections the tool printed:

| Step | Basis (ratio × rows_in) | Projection | Budget | |
|---|---|---|---|---|
| D2b-comp-EEM-2025-11 | D2-comp-EEM-2026-02 2.0008 × 1,244 | 2,490 | 2,538 | ≤ |
| D2b-comp-c2-2026-06 | EEM-2025-11 2.0008 × 248 | 497 | 546 | ≤ |
| D2b-comp-c2-2026-03 | c2-2026-06 2.0040 × 247 | 495 | 544 | ≤ |
| D2b-comp-XLE-2026-06 | c2-2026-03 2.0040 × 25 | 51 | 100 | ≤ |
| D2b-comp-XLE-2026-03 | XLE-2026-06 2.0400 × 26 | 54 | 102 | ≤ |
| D2b-R-ONEQ | budget (no rung) | 100 | 100 | ≤ |
| D2b-C3s-changes | C3-changes 35.8828 (after_stop) × 2,000…3,000 | 71,766…107,649 | 150,000 | ≤ |
| D2b-C3-overlap | C2-overlap 22.8848 × 2,475 | 56,641 | 150,000 | ≤ |
| D2b-C3-compare-fund | C2-compare-fund 13.1008 × 1,231 | 16,128 | 150,000 | ≤ |
| D2b-C3-compare-pair | C2-compare-pair 8.1030 × 2,475 | 20,055 | 150,000 | ≤ |

- **Other runs on the fake:**
  - With ONEQ at 1,500 + 1,500, C3s projects 107,649 and completes.
  - With ONEQ at 1,030 / 998, the run **stops at R-ONEQ** with no Changes call.

## 4. Suites
- `node --test tools/d1-measure/test/*.test.mjs`: **62/62 pass**, 0 skipped.
- `App/ETF Refresh/tests` + `uit/tests`: **240/240 pass**.
- Corporate Atlas + bonds + Ops + factory: **440 tests, 413 pass, 26 skipped, 1 fail**. The failure is the known `ops-a.test.mjs` "[REL.GO M-2] docs/ mirror → ["ma-etf.js"]". These are the same counts as the build report and DAY2.REVIEW.
- `src/` and `ma-etf.js` are unchanged from `d7cf151`, in the commit and in the working tree.

## 5. Verdict: PASS
Run facts for MEASURE v7 (none needs code or a plan edit):
- **V-1. Run exactly what was reviewed.**
  - Use commit `c5e2f62` and `tools/d1-measure/plans/day2b.json` sha256 `182a8dfb7e1572add01298ec28226063da9d76d81e485a867f9f895b5e4edf8c`, unedited.
  - Use `--ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`.
  - At start, the ledger should still be `0903791915cb8343…` (23 records) and attempts `6f062231…` (23 lines). If either differs, stop and report.
  - Export `CLOUDFLARE_ACCOUNT_ID`. Leave `NODE_ENV` and `D1M_TEST_*` unset. The summary must show `"test_hooks": []` and `"node_env": null`.
- **V-2. Window.** From 07:10:00Z Fri 18, outside every blocked window. The tool's day total starts at 0 for 2026-12-18. Planned maximum: 603,930.
- **V-3. Safe early stops** (any of these ends the run; finishing after one needs a new reviewed plan):
  - a composition overhead above ≈ 29 rows per call stops after the XLE 2026-06 call (1.5× rule);
  - ONEQ's two newest served months outside [1,000, 1,500] stop at R-ONEQ, before any Changes call;
  - a C3s ratio above 53.8 (1.5 × 35.88), or rows_read above 300,000, stops after that call.
- **V-4. Record** R-ONEQ's months and holdings, and C3s's rows_in, which may be 2,000–3,000.

**Observations (no action for Fri 18):**
- **O-1.** `after_stop_max_factor` is bounded only as "positive". On the fake, a plan declaring 100 lets B3's 20,000-row rung through: 1 call, projection 717,657 ≤ budget 900,000. This is as H-2 worded it: the factor is plan-declared, so plan review is the guard. `day2b.json` declares 1.2122. A future plan's factor should be checked in its review.
- **O-2.** The dry-run preview of composition steps 2–5 assumes that the earlier rung of the plan measures the ledger's 2.0008. The run itself projects from the actual previous rung: 2.0040 → 2.0400 at k = 1 (§3 table). Every value stays under budget either way.
- **O-3.** The test file's header (from `69014a0`) says `node --test … tools/d1-measure/test/`. On Node 24.14.1 that directory form fails; the `*.test.mjs` form works. This is a documentation nit only.
- **O-4.** The review Control's "9 unrun steps" is a miscount of its own list, which adds up to 10 (§2).

## 6. Rules kept
- Wrote only this report. No commit, and no code or plan edit.
- No D1 and no Cloudflare HTTP: wrangler was neither run nor spawned. No deploy, no secrets or `.env*`, no Status/board/Tower/LANE_OPENER/Main Lane record, no subagents.
- The real ledger was only read (sha256 before and after equal).
