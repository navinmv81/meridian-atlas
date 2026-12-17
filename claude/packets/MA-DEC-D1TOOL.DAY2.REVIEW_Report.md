# MA-DEC-D1TOOL.DAY2.REVIEW — Report (Control v1, Task v1)

```text
RUN:       r-20261217T211057Z-df4c · interactive Claude Code via LANE_OPENER_v4 (sha256 fc17f98b…b707) · Thu 17 Dec 2026, from 21:10Z
ROLE:      Independent reviewer (did not build afa1cd1, 1f5e518 or 69014a0)
BASE:      afa1cd17b3a83170303e8773a7cfa62053068bc3 (= HEAD = git ls-remote origin refs/heads/December-2026); parent 1f5e518
VERDICT:   PASS WITH CONDITIONS. day2.json is safe to run on Fri 18 from 07:10Z. Every condition is a run fact: none needs code or a plan edit.
           after_stop has four tool-level holes (H-1…H-4). day2.json cannot reach any of them; they are follow-ups (§6).
           0 D1, 0 HTTP to Cloudflare, 0 deploy, 0 commits. Local only: wrangler --version, npm --version, git ls-remote.
```

## 0. Preconditions
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = `origin/December-2026` = `ls-remote` = `afa1cd17…8bc3`.
- Control v1 `011a14e5…ce3b` ✓ and Task v1 `b16b897d…6cfa` ✓ (= Status file). `dispatch.mjs check`: eligible = [MA-DEC-D1TOOL.DAY2.REVIEW], running = []. `begin` → `BEGIN … run r-20261217T211057Z-df4c`.
- Pins:
  - build report `9ecf53150b60efe9…` ✓;
  - `day2.json` `052d6fb5ace3f0cd5a6c5122a10f7041ccb399c942960d358332071c67313a29` ✓;
  - MEASURE report `edc35bd5a720a607…` ✓;
  - FIX.REVIEW report `b418e97845b52078…` ✓.
- **Main Lane spot checks, re-done:**
  - `git diff d7cf151 afa1cd1 -- "App/ETF Refresh/src" App/ma-etf.js` → 0 bytes. The same diff against the working tree is also 0 bytes.
  - The commit's 25 files all sit under `tools/d1-measure/`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs` or `claude/packets/`.
  - No `--file` anywhere in `d1m.mjs`.
  - The plan is `runnable: true` and names the shared ledger.
- **Real day-1 ledger, read only.** `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger/ledger.jsonl` is **byte-identical** to the fixture `tools/d1-measure/test/fixtures/day1-ledger/ledger.jsonl` (both `ba71ee50…efbe`). `attempts.jsonl` (`b39c2b90…f14d`) holds the same 21 step ids. Both files were unchanged at the end of this run.
- `git status --porcelain` was identical before and after the suites and the break attempts. All break attempts ran in the session scratchpad, on the fake, with scratch ledgers.

## 1. N-1…N-5: code, test, and the FIX review's break attempt re-run

| Item | Code (afa1cd1) | Test | Break attempt re-run | Result |
|---|---|---|---|---|
| **N-1** (F-9) | `d1m.mjs:46` `VERSION_ARGV = ['--no', '--', 'wrangler', '--version']`. `test/fake-wrangler.mjs:11–15` refuses the old argv (exit 1); `:16–21` answers only the new one. | `d1m.test.mjs:816` | **Real, local, offline** in `App/ETF Refresh`: `npx --no -- wrangler --version` → **4.96.0**. The old `npx --no wrangler --version` → 11.11.0. `npm --version` → 11.11.0. The fake refuses the old argv, so a regression would record `unknown`, not npm's number. | **Closed.** The optional "≠ npm --version" check was not added; the item made it optional. |
| **N-2** (R-2) | `render.mjs:86–92` | `:834` | **R-2 exact attacks, all REFUSED:** `?1?2` with ('a','b') and with (1,2); `'x'?1`; `?1x`; `?1'x'`; `X?1` with '41'. Ordinary `?1 + ?2` and `(?1,?2)` still render. | **Closed as worded.** Residual H-5 (§6): a `.` touching a placeholder still fuses numbers — `?1.5` with 3 → `3.5`, and `1.?1` → `1.3`. No kit statement has that adjacency (grep). |
| **N-3** (R-3) | `tree.mjs:58–98` `aliasMap`. A comma is read as a join only inside FROM (`:95`). | `:851` | **R-3 exact attacks, all hit** "SCAN h (h = fund_holdings_monthly …)": `"fund_holdings_monthly" h`, `main.fund_holdings_monthly h`, `FROM t, fund_holdings_monthly h`, `[…] AS h`, `"main"."…" AS "h"`, and a comma after a JOIN with a subquery. Commas in the select list, GROUP BY and ORDER BY are not read as joins. | **Closed as worded.** Residual H-6 (§6): case. `FROM FUND_HOLDINGS_MONTHLY h` maps h → `FUND_HOLDINGS_MONTHLY`, so `SCAN h` passes. SQLite also prints an unaliased upper-case reference as `SCAN FUND_HOLDINGS_MONTHLY` (checked with `node:sqlite`). Every kit statement writes the table in lower case. |
| **N-4** (R-4) | `d1m.mjs:245–254`: a `(dev, ino)` walk from the nearest existing ancestor | `:872` (ran here: the firmlink exists, 0 skipped) | `insideRepo` returns **true** for:<br>• `/System/Volumes/Data/<repo>/x/ledger`<br>• the same path in lower case<br>• `/System/Volumes/Data/<repo>/../<repo>/y`<br>• `<repo>/./tools/../z`<br><br>It returns **false** for:<br>• the shared ledger, in both spellings<br>• the scratchpad<br><br>Nothing was created. | **Closed.** |
| **N-5** (R-5) | `d1m.mjs:435–438`: `blockedWindowAhead(now())` after `await d1Today()` (`:414`) and the gates, immediately before the attempts line and `callWrangler` | `:888` | `blockedWindowAhead`:<br>• 07:09:59 → inside 05:50–07:10<br>• **07:10:00 → null**<br>• 11:36:59 → null<br>• 11:37:00 → 180 s before a blocked window<br>• Sat 23:47 → blocked<br>• Sun 08:00 → Sunday<br><br>The source order is as stated: the re-check sits between `d1Today()` and the spawn. | **Closed.** |

## 2. `after_stop`: the four properties, each attacked
Code:
- **Validation:** `d1m.mjs:163–170`.
- **Rule:** `afterStopProblem`, `:262–274`.
- **Start check, before any call:** `:365–374`.
- **Per-call check:** `:418–419`.
- **Ledger field:** `:449`.
- **Projection:** `:421–429`.

Tests: `:903` and `:935`.

Attacks ran through the real CLI (`d1m.mjs run`) on the fake wrangler, with a scratch copy of the day-1 ledger and the plan's ledger pointed at that scratch copy. Each plan was also dry-run against a scratch copy.

| # | Attack | Run | Dry-run | Verdict |
|---|---|---|---|---|
| B1 | `changes` rung, rows_in 2,475, **no `after_stop`** | REFUSED before any call, exit 2, 0 calls ("…C3-changes, stopped … needs after_stop") | exit 2 (`after_stop: PROBLEM`) | **Holds** |
| B2 | Same `changes` step, but **with `rows_in` left out**, budget 500,000 | **RUNS**: exit 0, 1 call, `after_stop: null`, projection = budget | exit 0, "after_stop: ok" | **Broken: H-1.** `afterStopProblem` returns null when `rows_in` is absent (`:263`). The start check skips such steps (`:368`), and D-6 asks for `rows_in` only when the *plan* has ≥ 2 rungs. |
| B3 | `after_stop: C3-changes` on a **larger** rung: rows_in 20,000, budget 900,000 | **RUNS**: exit 0, 1 call, projection 717,657 (35.8828 × 20,000) | exit 0 | **Broken: H-2.** The tool does not bound an `after_stop` rung's size. Only the 10 × rows_in rule applies (≤ 24,750). |
| B4 | Re-run with step id `C3-changes` + `after_stop` | STOP "step id is already in the ledger", exit 3, 0 calls | exit 2 (collision YES) | **Holds** |
| B5 | Re-run with step id **`c3-CHANGES`** + `after_stop` | **RUNS**: exit 0, 1 call. On this case-insensitive disk it would also overwrite `out/C3-changes.json`. | exit 2 (collision YES: the dry-run ignores case) | **Broken: H-3.** The run's re-run guard compares ids exactly (`:407`), but plan validation and the dry-run ignore case. |
| B6 | `after_stop: C3-changes` on an `overlap` rung | REFUSED, exit 2, 0 calls ("latest overlap rung (C2-overlap) did not stop") | exit 2 | **Holds** |
| B7 | After a successful `after_stop` rung (ratio 10), a second `changes` rung in the same plan | It runs with projection **40,000 = 10 × 4,000**, against 143,532 from the stopped ratio. (It then stops on the 1.5× rise.) | exit 0 | **"Never a lower one" holds for the `after_stop` step only: H-4.** Any later rung projects from the newest ratio again. |

**Recorded in the ledger:** yes. Every new line carries `after_stop`, either the plan's object or `null` (B3, B5 and B7 lines checked).

**Projects from the stopped rung's ratio:** yes, for the step that carries `after_stop`. The basis reads "C3-changes ratio 35.8828 (the stopped rung; after_stop) × rows_in N". The post-call 1.5× check is also made against 35.8828.

**Reach from `day2.json`: none of H-1…H-4.**
- Its only `changes` step, `C3s-changes`, has `rows_in` and `after_stop`. That closes off H-1.
- Its `rows_in` is the R-ONEQ pick, `[1000,1500]` per month, so at most **3,000**. The 150,000 budget would also refuse anything above 4,180. That closes off H-2.
- No plan id matches a ledger or attempts id, even ignoring case (checked against the real files). That closes off H-3.
- There is no later `changes` rung. That closes off H-4.

## 3. `day2.json` (sha256 `052d6fb5…3a29`)
- **Steps:** there are 12, and each one is item 3a, 3b, 3c or 3d of the DAY2 Control, in that order. There is no other step:
  - 3a: `D2-size`;
  - 3b: the six `D2-comp-*` steps — EEM 2026-02/2025-11, S000004308 2026-06/2026-03, XLE 2026-06/2026-03;
  - 3c: `R-ONEQ` and `C3s-changes`;
  - 3d: `C3-overlap`, `C3-compare-fund`, `C3-compare-pair`, with the Control's exact ids.

  There is no C4, C5 or Exposure step. `exposure.json` was not touched by afa1cd1.
- **New statements:**
  - **Read-only:** the dry-run's `checkReadOnlySingle` passes on every rendered step, and so does kit test `:182`.
  - **Lint-clean:** `lintViolations` = [] for all three.
  - **No subquery in any GROUP BY:** I read the SQL. The `GROUP BY` clauses are `s.series_id`, `band` and `nc, k`.
  - **Reads:**
    - `composition` reads `fund_holdings_monthly INDEXED BY idx_holdings_series_month` on (series, month). A missing index is an error, not a scan.
    - `resolve-size` is `resolve-months` (`COMPLETE_MONTHS_SQL`) with only the select list widened, which the test asserts exactly. It reads through the series index.
    - `size-distribution` reads the ≈ 744 headers once, as the Control expects. Day 1's R0 read exactly 744. It adds one covering-index EXISTS probe per header.
- **Budgets against expected reads:**
  - size: 1,600 against ≈ 744 + ≈ 744;
  - composition: 2 × holdings (2,462 / 2,488 / 496 / 494 / 50 / 52), against ≈ 1 read per row through the index;
  - R-ONEQ: 50, where day 1's resolve-months read 4.
  - Planned maximum: **607,692 ≤ 1,000,000** (recomputed).
- **Projections, recomputed from the real ledger's rows_read ÷ rows_in:**
  - C3s: 35.8828 × 2,000…3,000 = **71,766…107,649**;
  - C3-overlap: 22.8848 × 2,475 = **56,641**;
  - C3-compare-fund: 13.1008 × 1,231 = **16,128**;
  - C3-compare-pair: 8.1030 × 2,475 = **20,055**.

  All match. My own dry-run on the fixture (exit 0) is **byte-identical to build report Appendix A**. A dry-run against the **real** ledger, read only, gives "21 record(s); step-id collisions: none; after_stop: ok".
- **Params:**
  - `C3s-changes` takes (series, newer month, older month, 20001, 20000, 40001, 40000), the same shape as day 1's C-rungs.
  - The 3d steps render byte-equal to the kit's `rendered/C3-*.sql`.
  - EEM months 2026-02/2025-11 are the ones C3-changes used.
- **ONEQ (S000006011, UNCONFIRMED):**
  - It is `US Equity` (`seed-data-clean.sql:154`, `ma-etf.js:176`).
  - R-ONEQ resolves **served months only**: `EXISTS … snapshot_status = 'complete'`. The stranded 2026-08 header (1,030) has its 800 rows with `snapshot_status` NULL (`MA-DEC-ASSESS.DATA2_Report.md` table; `MA-DEC-HLD.COST.FIX.REVIEW_Report.md:137`), so it is not picked.
  - `pickSeries` takes the two newest served months and needs **both** in [1,000, 1,500].
    - If fewer than 2 served months exist, a holdings count is NULL, or either month falls outside the range, the run STOPs at R-ONEQ and `C3s-changes` is never called. End-to-end test `:1027` covers this, with 1,030/998.
- **Window:** 07:10:00Z Fri 18 is outside every window, and the 180 s look-ahead passes.

## 4. Suites
- `node --test tools/d1-measure/test/*.test.mjs`: **52/52 pass** (N-4 ran, 0 skipped).
- `App/ETF Refresh/tests` + `uit/tests`: **240/240 pass**.
- Corporate Atlas + Ops + factory (49 files): **440 tests, 413 pass, 26 skipped, 1 fail**. The failure is the known `App/Ops/tests/ops-a.test.mjs` "[REL.GO M-2] docs/ mirror → ["ma-etf.js"]". Same counts as the build report.
- `src/` and `ma-etf.js` are unchanged from `d7cf151`, in both the commit and the working tree.

## 5. Verdict: PASS WITH CONDITIONS
Run facts for MEASURE v5 (none needs code or a plan edit):
- **R-1. Run exactly what was reviewed.**
  - Use commit `afa1cd1` and `tools/d1-measure/plans/day2.json` sha256 `052d6fb5ace3f0cd5a6c5122a10f7041ccb399c942960d358332071c67313a29`, unedited, with no added step. Each hole H-1…H-4 is out of reach only because of this plan's content.
  - Use `--ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`, exactly the plan's string.
  - Export `CLOUDFLARE_ACCOUNT_ID`. Do not set `NODE_ENV` or any `D1M_TEST_*`. The run line must not print `TEST HOOKS`, and the summary must show `"test_hooks": []` and `"node_env": null`.
- **R-2. Wrangler version.** The ledger's `wrangler_version` should now read **4.96.0**. If it reads `11.11.0` or `unknown`, record that, and record the version from a local `npx --no -- wrangler --version` in the report.
- **R-3. Safe early stops that end day 2 before 3c/3d.**
  - **ONEQ outside 1,000–1,500** stops the run at step 8 (R-ONEQ), so 3d is not reached.
  - **The composition chain:**
    - if the first composition ratio is above about 1.98 (more than ≈ 2 reads per row), step 2 STOPs before its call;
    - if a fixed per-call overhead of more than about 15 rows lifts XLE's ratio more than 1.5× over the C2 fund's, the run STOPs after the XLE call.

    Day-1 evidence makes both unlikely: R0 read 1 per header, and compare-fund's intercept is ≈ 8 rows.

  Any of these is a safe stop. Finishing 3c/3d after one needs a **new reviewed plan**, not an in-session edit.
- **R-4. The C3s size.** R-ONEQ may give rows_in from 2,000 to 3,000. A value above EEM's 2,475 is still the "same size" by the Control's 3c definition (1,000–1,500 per month). Record the months and holdings R-ONEQ returns.

**Not conditions on day 2.** Holes H-1…H-4 need code, so they are follow-ups (§6), as F-9 was in FIX.REVIEW. Two of the Control's item-2 properties fail **at tool level**: refusal when `after_stop` is missing, and no larger rung / no re-run of the stopped id. They hold for `day2.json` only. **If the Main Lane reads H-1…H-4 as day-2 conditions, the verdict becomes FAIL for tomorrow.** The fix would be §6 H-1…H-4.

## 6. Follow-ups (code; before any further plan uses `after_stop` or another `changes` rung, and before `exposure.json` becomes runnable)
- **H-1 (B2).** Apply the after_stop rule to **every** query step of a statement whose latest ledger rung stopped, whether or not the step has `rows_in`. Alternatively, require `rows_in` on any query step whose statement already has rungs in the ledger.
- **H-2 (B3).** Refuse an `after_stop` rung whose `rows_in` exceeds the stopped rung's `rows_in` × a plan-declared factor (default 1.25, which covers 3c). Or refuse it outright unless a Main Lane decision id is cited.
- **H-3 (B5).** Make the re-run guard at `d1m.mjs:407` compare ids ignoring case, as `validatePlan` and the dry-run already do (F-10).
- **H-4 (B7).** After a stop, keep the stopped ratio as a floor for later rungs of that statement until a plan field clears it explicitly.
- **H-5 (N-2 residual).** Refuse a placeholder touching `.`, the way it is refused next to an identifier character.
- **H-6 (N-3 residual, older).** Match M-S1 `forbid` entries and alias targets ignoring case.

## 7. Rules kept
- Wrote only this report. No commit, no code or plan edit.
- No D1, no Cloudflare HTTP, no deploy, no secrets or `.env*`, no Status/board/Tower/LANE_OPENER/Main Lane record. No subagents.
- Local only: `wrangler --version` (old and new argv), `npm --version`, `git ls-remote`.
