# MA-DEC-D1TOOL.DAY2B — Report (Control v1, Task v1)

```text
RUN:       r-20261217T215124Z-4fb0 · interactive Claude Code via LANE_OPENER_v4 (sha256 fc17f98b…b707) · Thu 17 Dec 2026, from 21:51Z
ROLE:      Engineering Lead (tooling)
BASE:      afa1cd17b3a83170303e8773a7cfa62053068bc3 (= HEAD = git ls-remote origin refs/heads/December-2026 at start)
COMMIT:    c5e2f62a45fb9849f6f7f7b1d4473e62c08cd422 — pushed; git ls-remote origin refs/heads/December-2026 = c5e2f62a…d422
OUTCOME:   H-1…H-6 built, each with its test. plans/day2b.json runnable, sha256 182a8dfb7e1572add01298ec28226063da9d76d81e485a867f9f895b5e4edf8c.
           0 D1, 0 wrangler, 0 HTTP, 0 deploy.
```

## 1. Preconditions
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `afa1cd1…8bc3`.
- `dispatch.mjs check`: eligible = [MA-DEC-D1TOOL.DAY2B], running = []. `begin` printed `BEGIN MA-DEC-D1TOOL.DAY2B run r-20261217T215124Z-4fb0`.
- Control v1 `d259f402…e284` ✓ and Task v1 `2f3d0958…ba9b` ✓, both equal to the Status file.
- All 10 pins matched the Task table. They were checked again just before staging and committed unedited.
- The removal of `claude/packets/MA-DEC-DIFF.MEASURE_Report.md` was staged by name. Git records it as a 100% rename to `…_Report_v4stop.md`.

## 2. H-1…H-6 (DAY2.REVIEW §6), each as worded, with its test
All line numbers refer to `c5e2f62`. Tests are in `tools/d1-measure/test/d1m.test.mjs`.

| Item | Code | Test | What the test proves |
|---|---|---|---|
| **H-1** (B2) | `d1m.mjs:274–279`: `afterStopProblem` now returns early only for non-query steps; the `rows_in` condition is gone. `startProblems` (`:580`) checks every query step, and both `run` and the dry-run (`:620`) use it. | `:1067` | B2 exactly: a `changes` step with no `rows_in` and budget 500,000, on the day-1 ledger. **Run: exit 2, 0 calls.** Dry-run: exit 2, `after_stop: PROBLEM`. Such a step cannot carry `after_stop` (the existing validation), so after a stop it can never run. Overlap (not stopped) and size-distribution (no rungs) are unaffected. |
| **H-2** (B3) | `:93` sets the default `AFTER_STOP_FACTOR_DEFAULT = 1.25`. `:121` adds the plan field `after_stop_max_factor` (a positive number). `:288` refuses `rows_in > stopped.rows_in × factor`. `:294` `maxRowsInOf` returns a literal `rows_in`, or a pick's bound (2 × window high, or `max_rows_in`); an unbounded `rows_in` is refused. It is checked before any call (`startProblems`) and again at the call with the resolved `rows_in` (`:465`). | `:1088` | B3 exactly: rows_in 20,000, budget 900,000. **Run: exit 2, 0 calls** ("> 1.25 × … 2475 (3093)"). Edges: 3,093 ok and 3,094 refused (default); 3,000 ok and 3,001 refused (1.2122). A pick window up to 2,000 (bound 4,000) is refused before any call. A pick of 1,500/1,500 under 1.2122 runs (rows_in 3,000). Bad factor values are refused. |
| **H-3** (B5) | `:451–453`: the re-run guard compares ids in lower case across the ledger and the attempts file. The message names the stored id. | `:1125` | B5 exactly: `c3-CHANGES` + `after_stop` after `C3-changes`. **Run: exit 3, 0 calls**, "already in the ledger as C3-changes". `out/C3-changes.json` is not overwritten. A case-variant id in `attempts.jsonl` is also caught. |
| **H-4** (B7) | `floorOf` (`:308`): the floor is the highest ratio among the statement's stopped rungs in the ledger that this step does not clear. At the call (`:468–478`) the projection uses max(previous ratio, floor), and the basis text says "floor: …". The only way to clear the floor is a step field, `clear_floor: {step, reason}`. It is validated at `:174`, and `clearFloorProblem` (`:319`) requires it to name a stopped rung with a ratio. The 1.5× and 10× rules still compare against the actual previous rung (the stricter choice). | `:1144` | B7 exactly: after an `after_stop` rung measures ratio 10, a second rung of 4,000 projects **143,532** (35.8828 × 4,000), not 40,000. It stops before its call. The floor carries over to a later plan through the ledger. `clear_floor` naming C3-changes gives 40,000. A `clear_floor` naming a non-stopped rung is refused (exit 2, 0 calls). |
| **H-5** (N-2 residual) | `render.mjs:93–96`: a placeholder is refused if the code before it ends with `.` or the code after it starts with `.`. | `:1182` | `?1.5`, `1.?1`, `t.?1`, `?1.x` and `?1.` are refused. `?1 . 5`, `t.a, ?1` and `'1.' \|\| ?1` still render. No kit statement has the adjacency (tokenised check). The kit's own test still passes. |
| **H-6** (N-3 residual) | `tree.mjs:72–79`: alias keys are stored in lower case, and an alias equal to its table in any case is not an alias. `:117–127`: forbid entries match nodes, and nodes read through an alias, ignoring case. `CORRELATED` is matched in any case. | `:1195` | The review's case `FROM FUND_HOLDINGS_MONTHLY h` + `SCAN h` is a hit. So are unaliased `SCAN FUND_HOLDINGS_MONTHLY`, `SCAN H` against `h`, `AS H` against `SCAN h`, and a forbid entry written in mixed case. `etf_master` still passes. |

**Choices made inside the worded items (none goes beyond them):**
- **H-1:** I took the review's first option, the rule for every query step, not "require rows_in".
- **H-4:** "a plan field" is the per-step `clear_floor`, the same shape as `after_stop`.

## 3. `plans/day2b.json` — sha256 `182a8dfb7e1572add01298ec28226063da9d76d81e485a867f9f895b5e4edf8c`
- `runnable: true`, `inputs: {}`, shared ledger `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`, `day_cap_rows` 1,000,000.
- The kit, `m_s1` and the d1-today threshold are the same as in `day2.json`. `day2.json` is unchanged (`052d6fb5…3a29`).
- **Steps** (ids `D2b-…`, none reused from day 1 or day 2, checked ignoring case):
  1. Composition:
     - **EEM 2025-11** (1,244, budget 2,538);
     - **C2 fund S000004308 2026-06** (248, 546) and **2026-03** (247, 544);
     - **XLE 2026-06** (25, 100) and **2026-03** (26, 102).

     Statement, params and rows_in are as in `day2.json`. Each budget is **2 × holdings + 50**.
  2. **D2b-R-ONEQ:** as `day2.json`, budget **50 → 100**, with the same [1,000, 1,500] pick.
  3. **D2b-C3s-changes:** identical to `day2.json` apart from the id, including `after_stop` on C3-changes.
  4. **D2b-C3-overlap, -compare-fund, -compare-pair:** identical apart from the id.

  There is no size step and no C4, C5 or Exposure step.
- **Ratio check across funds (Control item 2).** The tool keys chains by statement, so composition is one chain, in step order. The plan note states how the 1.5× rule applies:
  - With a fixed overhead of k rows per call, the ratio is 2 + k/holdings.
  - At the XLE-after-C2 step, the rule trips only if k > 29.5. EEM → C2 needs k > 334.
  - Day 2 measured k = 1.
  - The 2h + 50 budgets hold every projection for any k ≤ 48.
  - A real rise of 1.5× or more still stops the run.
- **H-2 factor: `after_stop_max_factor` 1.2122.** floor(1.2122 × 2,475) = **3,000**, which is exactly the most the R-ONEQ pick can give (2 × 1,500).
  - The default of 1.25 would allow 3,093. The Control says the factor must allow this rung "and nothing larger", so the plan declares the tight value.
  - Tested: a window that could give 3,001 is refused.

## 4. Dry-run against a fixture copy of the real ledger
- **Fixture:** `tools/d1-measure/test/fixtures/day2-ledger/ledger.jsonl` has 23 lines:
  - the 21 day-1 lines, extracted from the v4 stop report Appendix B and byte-equal to the existing day-1 fixture;
  - the 2 day-2 lines from the v6 stop report §2.2.

  It is **byte-identical to the real ledger** (read only), both `0903791915cb8343…4d11`.
- The test `:1213` re-proves that both report sources are verbatim.
- `node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/day2b.json --ledger tools/d1-measure/test/fixtures/day2-ledger` gave **exit 0**: "23 record(s); step-id collisions: none; after_stop: ok". The full output is in Appendix A.
- **New in the preview:** a rung that follows an earlier rung of the same plan now also shows its projection if that rung measures the latest ratio. The H-2 size bound is shown too.

**Projection vs budget.** "Dry-run" is the dry-run's figure. "At measured law" means 2 reads per row + 1 per call, each rung projected from the one before it, as `run` computes it (test `:1260`).

| Step | rows_in | Projection (dry-run) | At measured law | Budget | OK |
|---|---:|---:|---:|---:|---|
| D2b-comp-EEM-2025-11 | 1,244 | 2,490 (D2-comp-EEM-2026-02 2.0008) | 2,490 | 2,538 | ✓ |
| D2b-comp-c2-2026-06 | 248 | 497 | 497 | 546 | ✓ |
| D2b-comp-c2-2026-03 | 247 | 495 | 495 | 544 | ✓ |
| D2b-comp-XLE-2026-06 | 25 | 51 | 51 | 100 | ✓ |
| D2b-comp-XLE-2026-03 | 26 | 53 | 54 | 102 | ✓ |
| D2b-R-ONEQ | — (pick) | budget 100 (no rung; day-1 resolve-months read 4) | — | 100 | ✓ |
| D2b-C3s-changes | 2,000…3,000 | 71,766…107,649 (C3-changes 35.8828, stopped); size ≤ 3,000 ok | same | 150,000 | ✓ |
| D2b-C3-overlap | 2,475 | 56,641 (C2 22.8848) | same | 150,000 | ✓ |
| D2b-C3-compare-fund | 1,231 | 16,128 (C2 13.1008) | same | 150,000 | ✓ |
| D2b-C3-compare-pair | 2,475 | 20,055 (C2 8.1030) | same | 150,000 | ✓ |

- **Planned maximum** (every step at budget): **603,930 ≤ 1,000,000**.
- If run on the same UTC day as day 2, the worst case is 125,581 + 603,930 = **729,511**.
- **End to end** on canned answers over the day-2 fixture (test `:1300`): all 10 calls, every projection ≤ budget, no stop, status complete.
  - ONEQ at 1,030/998 stops at D2b-R-ONEQ after 6 calls, with no Changes call.

## 5. Suites
- `node --test tools/d1-measure/test/*.test.mjs`: **62/62 pass**. The 52 existing tests plus 10 new; N-4 ran, 0 skipped.
  - One existing assertion (day2.json dry-run, `:997`) was widened to include the new H-2 size text. Its numbers are unchanged.
- `App/ETF Refresh/tests` + `uit/tests`: **240/240 pass**. This includes `measure-kit.test.mjs`, which renders through `render.mjs`.
- Corporate Atlas (+ bonds) + Ops + factory: **440 tests, 413 pass, 26 skipped, 1 fail**. The failure is the known `App/Ops/tests/ops-a.test.mjs` "[REL.GO M-2] docs/ mirror → ["ma-etf.js"]", with the same counts as the DAY2 review.
- `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js`: **0 bytes**.

## 6. Commit `c5e2f62` (19 files, staged by name)
- **Tool:**
  - `tools/d1-measure/d1m.mjs`, `render.mjs`, `tree.mjs`, `README.md`
  - `test/d1m.test.mjs`
  - `plans/day2b.json`
  - `test/fixtures/day2-ledger/ledger.jsonl`
- **Records:** DAY2B Control v1 and Task v1, and the 10 pinned records, unedited:
  - DAY2.REVIEW Control/Report/Task
  - DAY2 Report
  - MEASURE Control v5/v6, Task v5/v6
  - Report_v4stop and Report_v6stop
- **Removal:** `MA-DEC-DIFF.MEASURE_Report.md`.
- **Not committed:** this report (it carries the commit sha), `CLAUDE.md`, the Decisions Log, every `*_Status.json`, `claude/factory/*` and `STATUS_BOARD.md`.

## 7. Rules kept
- No D1, no wrangler (not even `--version`), no HTTP, no deploy.
- The real ledger was **read only**, for the byte comparison.
- No `src/`, `ma-etf.js`, `docs/`, secrets, `.env*`, Status/board/Tower/LANE_OPENER/config/CLAUDE.md/Decisions Log edits.
- No amend, reset, rebase, pull, force or delete. No subagents.

## Appendix A — dry-run output (verbatim)
```
d1m dry-run — plan day2b (sha256 182a8dfb7e1572add01298ec28226063da9d76d81e485a867f9f895b5e4edf8c)
ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger (run refuses any other --ledger)
kit App/ETF Refresh/tests/fixtures/measure-d1 · day cap 1,000,000 rows · d1-today must be < 2,500,000 · runnable: yes
command per call: npx wrangler d1 execute meridian-etf --remote --json --command <sql>
gates before every call: CLOUDFLARE_ACCOUNT_ID set · window (not Sunday; not 04:00–05:00, 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z; not within 180 s before one) · step id not in the ledger · d1-today below the threshold · spent today + budget ≤ day cap · projection ≤ budget · rows_in ≤ 10 × previous rung · largest rung only after two held rungs
once per run: wrangler --version (npx --no -- wrangler --version, local; "unknown" if it cannot be read) · test hooks all or none, recorded with NODE_ENV in every ledger line
ledger check (read only): tools/d1-measure/test/fixtures/day2-ledger — 23 record(s); step-id collisions: none; after_stop: ok
stops after every call: wrangler/D1 error · rows_written > 0 · rows_read > 2 × budget · ratio > 1.5 × previous rung · M-S1 hit (explain; forbid ["SCAN fund_holdings_monthly","CORRELATED"], aliases resolved from the statement; inner-SCAN allow ["fits -> x","fits -> sh","fits -> ca","fits -> h","fits -> pr"]; Bloom notes ignored) · baseline tree differs · step stop rules

D2b-comp-EEM-2025-11  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000004266", "2025-11")
    rendered: sha256 5d66dc52bbff7acb1e53c6ff8231f48ec84466cfdd67ed45b0d9d0f44feaec71 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 2,538 · rows_in 1244 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: D2-comp-EEM-2026-02 ratio 2.0008 × rows_in 1244 = 2,490 ≤ budget 2,538; rows_in ≤ 10 × 1231 ok → runs
D2b-comp-c2-2026-06  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000004308", "2026-06")
    rendered: sha256 cde184e499f70b6b6c4fdde1a37775484dceae42aa2c180123771357d7a7e8a7 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 546 · rows_in 248 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: ratio of D2b-comp-EEM-2025-11 (measured earlier in this run) × rows_in — known at run time; if it equals D2-comp-EEM-2026-02's 2.0008: × rows_in 248 = 497 ≤ budget 546 → runs
D2b-comp-c2-2026-03  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000004308", "2026-03")
    rendered: sha256 4974fc58cab8dc40c3e8a46314a401e84413981ad84232d8ab5695336b68dbd5 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 544 · rows_in 247 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: ratio of D2b-comp-c2-2026-06 (measured earlier in this run) × rows_in — known at run time; if it equals D2-comp-EEM-2026-02's 2.0008: × rows_in 247 = 495 ≤ budget 544 → runs
D2b-comp-XLE-2026-06  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000006410", "2026-06")
    rendered: sha256 c63dcee1e28b3708656c42fbadd694fd69fcf49397a0b235b02e0c5d048d0821 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 100 · rows_in 25 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: ratio of D2b-comp-c2-2026-03 (measured earlier in this run) × rows_in — known at run time; if it equals D2-comp-EEM-2026-02's 2.0008: × rows_in 25 = 51 ≤ budget 100 → runs
D2b-comp-XLE-2026-03  [query] composition.sql (sha256 541b797362d9b625…)  params ("S000006410", "2026-03")
    rendered: sha256 e308a0301924571e38e60cae72486dae91e2687d421783d9a6448ff1337777d7 · 1274 bytes · no placeholder left · read-only, one statement
    gates: budget 102 · rows_in 26 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: ratio of D2b-comp-XLE-2026-06 (measured earlier in this run) × rows_in — known at run time; if it equals D2-comp-EEM-2026-02's 2.0008: × rows_in 26 = 53 ≤ budget 102 → runs
D2b-R-ONEQ  [query] resolve-size.sql (sha256 bbca6c6d54ed3dae…)  params ("S000006011", 2)
    rendered: sha256 715366e52fc3c2bcdaff7c902edc29cd4a5eaadf1c3b34838745a4eb26afa6b6 · 329 bytes · no placeholder left · read-only, one statement
    gates: budget 100 · rows_in — · pick same: series whose two newest months are both in [1000,1500], rows_in nearest 2500
D2b-C3s-changes  [query] changes.sql (sha256 933ce915c0b89b32…)  params ({same.series_id}, {same.months.0}, {same.months.1}, 20001, 20000, 40001, 40000)
    rendered: DEFERRED — params[0] = {"$":"same.series_id"} is not known yet; rendered and checked at run time
    gates: budget 150,000 · rows_in {same.rows_in} · projection = previous rung ratio × rows_in (first rung: budget) · after_stop C3-changes ("DML-1217-4 / DAY2 Control item 3c: one same-size Changes rung (1,000–1,500 holdings per month, as EEM) to tell a data-driven from a size-driven ratio rise; projection from the stopped rung’s ratio 35.88")
    projection: C3-changes ratio 35.8828 (stopped rung) × rows_in 2000…3000 = 71,766…107,649 ≤ budget 150,000; rows_in ≤ 10 × 2475 ok; after_stop size: rows_in ≤ 1.2122 × 2475 = 3000 ok → runs
D2b-C3-overlap  [query] overlap.sql (sha256 df01f12a0a39585c…)  params ("S000004266", "2026-02", "S000004266", "2025-11", 20001, 20000, 40001, 40000)
    rendered: sha256 73eefdee9697344a36d29eba7a3b88d7efdac10202c80b399de2f3890a83aa8a · 3206 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-overlap.sql (+ ";\n")
    gates: budget 150,000 · rows_in 2475 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: C2-overlap ratio 22.8848 × rows_in 2475 = 56,641 ≤ budget 150,000; rows_in ≤ 10 × 495 ok → runs
D2b-C3-compare-fund  [query] compare-fund.sql (sha256 4f170d5e295aedc4…)  params ("S000004266", "2026-02", 20001, 20000)
    rendered: sha256 eb439ec79439fc08db9567734dfaf6d973afed3433ebb6fc1acc8848cdbbebc3 · 1266 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-compare-fund.sql (+ ";\n")
    gates: budget 150,000 · rows_in 1231 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: C2-compare-fund ratio 13.1008 × rows_in 1231 = 16,128 ≤ budget 150,000; rows_in ≤ 10 × 248 ok → runs
D2b-C3-compare-pair  [query] compare-pair.sql (sha256 b731bc7947fa09ba…)  params ("S000004266", "2026-02", "S000004266", "2025-11", 20001, 20000, 40001, 40000)
    rendered: sha256 36506e2b1fe6a59da4e8b2b57b9727cf09154365f48190069da627501d15d4e8 · 1612 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-compare-pair.sql (+ ";\n")
    gates: budget 150,000 · rows_in 2475 · projection = previous rung ratio × rows_in (first rung: budget)
    projection: C2-compare-pair ratio 8.1030 × rows_in 2475 = 20,055 ≤ budget 150,000; rows_in ≤ 10 × 495 ok → runs

planned maximum (every step at budget): 603,930 rows ≤ day cap 1,000,000
```
