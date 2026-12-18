# MA-DEC-D1TOOL.DAY2C.REVIEW — Report (Control v1, Task v1) — independent review of 13d8ff5 (max_ratio_rise, day2c.json) — desk, no D1

```text
RUN:       r-20261218T073700Z-68cb · interactive Claude Code via LANE_OPENER_v4 (sha256 fc17f98b…b707) · Fri 18 Dec 2026
ROLE:      Independent reviewer (did not build 13d8ff5 or any earlier tool commit)
BASE:      13d8ff508c62dfa6ff6d726a50bab7bc4b8ed1ef (= HEAD = origin/December-2026 = git ls-remote origin refs/heads/December-2026); parent c5e2f62
VERDICT:   PASS — no condition needs code or a plan edit. Run facts for MEASURE v8 in §5.
SCOPE:     0 D1, 0 HTTP to Cloudflare, 0 wrangler, 0 deploy, 0 commits. Local only: git ls-remote (GitHub, as in earlier reviews),
           node tests and break attempts on the fake wrangler, read-only sha256 + dry-run of the real ledger.
```

## 1. Preconditions — all ✓
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = ls-remote = `13d8ff50…d1ef`, parent `c5e2f62`.
- `dispatch.mjs check`: eligible = [MA-DEC-D1TOOL.DAY2C.REVIEW], running = []. `begin` → `BEGIN … run r-20261218T073700Z-68cb`.
- Control v1 `4e130f9e…fb4c` ✓ and Task v1 `d874f9ee…16b5` ✓ (= Status file).
- Build report sha256 `38ef26507e31d08a…` ✓ (Control C-1). `plans/day2c.json` sha256 `607c3340609bac2856bec397174200fab6ef7f8bde3a14a2ff07a3765d831d3f` ✓.
- Main Lane spot checks, re-checked:
  - `git diff d7cf151 13d8ff5 -- "App/ETF Refresh/src" App/ma-etf.js` and the same against the working tree: **0 bytes**.
  - The commit's 18 files are tool (`tools/d1-measure/` ×5), kit (`build-kit.mjs`, kit `README.md`, `statements/coverage.sql`), kit test (`measure-kit.test.mjs`) and packet records only.
  - No `--file` anywhere in the transport (the only argv is `npx wrangler d1 execute meridian-etf --remote --json --command <sql>`, shown by the dry-run).
  - The plan is runnable, names the shared ledger, and sets `max_ratio_rise` 3 on the six route steps only (compare-fund ×2, compare-pair, overlap, Changes ×2).
- `git status --porcelain` was identical before and after the suites and every break attempt. All attempts ran in the session scratchpad on the fake wrangler with scratch ledgers.

## 2. Item 1 — `max_ratio_rise` (`tools/d1-measure/d1m.mjs`)
Code read in full (diff `c5e2f62..13d8ff5`): `:36–37` limit and `ratioRiseOf`; `:93` field; `:186–192` validation; `:512` ledger; `:523–524` the stop; `:570` summary; `:643`, `:670` dry-run text. `RATIO_RISE_MAX` is still used unchanged in the `largest` gate (`:494`).

I tried to break it 47 ways (own script, not the build's tests). All held:

| Claim | Attempts | Result |
|---|---|---|
| Range 1.5–3.0 enforced | 1.4999999, 3.0000001, 0, −3, 1, 1e9, −Infinity, null, "3", "2.5", [3], {v:3}, true, a `{"$":…}` reference → all refused; 1.5, 2, 2.999, 3 accepted | ✓ |
| Only on a ladder rung | plan-level field (unknown key), step without rows_in (coverage), explain step, `largest` rung, inside a pick → all refused | ✓ |
| Applies only to the declaring step | a→b(3)→c: b at 2.9× passes, c at 2× stops at **1.5×** (old message, no "declared"); two steps with 3 then one without: no carry-over; another statement after a step declaring 3 keeps 1.5×; exactly 3.0× passes, 3.0001× stops with "(max_ratio_rise declared by the plan)" | ✓ |
| Recorded in the ledger | ledger lines read 1.5 / 3 / 1.5 for the a/b/c run; day2c end to end 1.5×3 then 3×6 (build test) | ✓ |
| rows_read > 2 × budget | 2× ratio (inside 3) with rows_read 2,001 on budget 1,000 → stops | ✓ |
| Errors, writes | D1 error → stops; rows_written 1 → stops | ✓ |
| Projection ≤ budget | projection 1,000 vs budget 999 under max 3 → stops before the call (1 call) | ✓ |
| 10× rows-in rule | rows_in 101 after 10 → stops before the call | ✓ |
| Day cap | cap 1,050 after 100 spent, budget 1,000 → stops before the call | ✓ |
| `after_stop` / H-1…H-4 (on the real-ledger fixture) | a Changes rung with max 3 and no after_stop → refused, 0 calls (H-1); after_stop rung rows_in 2,562 > 1.25 × 2,049 → refused, 0 calls (H-2); after a low rung (ratio 20) the next rung still projects from the 58.17 floor → stops before its call (H-4) | ✓ |
| M-S1 | only explain steps carry it; `max_ratio_rise` is refused on an explain step, and the M-S1 code path is untouched by the diff | ✓ |
| `largest` gate | still `RATIO_RISE_MAX` (1.5) on the history; `max_ratio_rise` refused on a largest rung | ✓ |

## 3. Item 2 — `plans/day2c.json`
- **Steps** = exactly 2a–2f, in order, and nothing else: D2c-coverage (2,500); D2c-R-IVV, D2c-R-VOO (100 each, `resolve-size`, window **[450, 750]**); compare-fund IVV, VOO (30,000 each); compare-pair IVV–VOO (60,000); overlap IVV–VOO (100,000); Changes IVV, VOO (100,000 each). No C4, C5, Exposure, composition or size step. **Budgets sum 422,700.**
- **New statement `coverage`:** read-only, one statement, no placeholder (dry-run render check); kit tests for lint, read-only, no parameters, nh = size-distribution's rule, and the local plan (no `SCAN fund_holdings_monthly`, no CORRELATED) pass. **Sizing:** D2-size read 1,740 rows (ledger), plus one scan of `etf_master` (≈ 264 rows in earlier records; unconfirmed today) ≈ 2,004 ≤ 2,500. It has no rows_in, so its only post-call bound is 2 × budget = 5,000.
- **Changes `after_stop`:** D2c-changes-IVV names `D2b-C3s-changes` (the latest stopped Changes rung, ratio 58.1708, rows_in 2,049). Its maximum rows_in from the pick is 2 × 750 = 1,500 ≤ 1.25 × 2,049 = 2,561 (H-2). D2c-changes-VOO carries no after_stop: it follows a rung of this run, and the tool refuses after_stop there (`startProblems`). It is still bound by the H-4 floor (projection = max(IVV's ratio, 58.17) × rows_in). I agree with the build report §6.1: this meets H-1…H-4 as committed; putting after_stop on both would make the plan unrunnable. Not a condition.
- **`after_stop_max_factor` (FIX.REVIEW O-1):** not declared, so the default 1.25 applies. It allows these rungs (≤ 1,500 rows in) and is not raised. Nothing larger can run: the pick window caps rows_in at 1,500.
- **Dry-run** (exit 0), against the fixture and against the real ledger read-only. Both say `30 record(s); step-id collisions: none; after_stop: ok`. The real ledger's sha256 equals the fixture's: `612d45521ba5aac0fa87466bbcebc726c510c4439676735f6132f7710b176b98`. Its attempts.jsonl has 30 lines and no `D2c-` id. Every projection is ≤ its budget:

| Step | Projection | Budget |
|---|---|---:|
| compare-fund IVV | 13.1008 × 507 = 6,643 | 30,000 |
| compare-fund VOO | IVV's ratio × 519 (6,800 at 13.10) | 30,000 |
| compare-pair | 8.1030 × 1,026 = 8,314 | 60,000 |
| overlap | 22.8848 × 1,026 = 23,480 | 100,000 |
| Changes IVV | 58.1708 × 900…1,500 = 52,354…87,257 | 100,000 |
| Changes VOO | max(IVV's ratio, 58.17) × 900…1,500 | 100,000 |

- **Today's worst case:** 122,782 spent (real ledger, 7 records dated 2026-12-18) + 422,700 = **545,482**. Even if every step read just under 2 × budget without stopping, the total would be 122,782 + 845,400 = **968,182 ≤ 1,000,000**. The day-cap gate also runs before each call.
- **day2c scenarios on the real-ledger fixture (Fri 08:00Z, fake wrangler):**
  - compare-fund IVV at 3.01× C2 → stops after 4 calls.
  - Changes IVV at ratio 100 (< 3 × 58.17) → Changes VOO projects 103,700 > 100,000 and stops before its call.
  - R-VOO second month 449 → stops at R-VOO.
  - Both funds at 750/750 at C2-like cost → completes with every projection ≤ budget. Total 364,590 including today's 122,782.

## 4. Item 3 — suites (Node, local)
- `node --test tools/d1-measure/test/*.test.mjs`: **69/69 pass**, 0 skipped.
- `App/ETF Refresh/tests` + `uit/tests`: **243/243 pass**.
- Corporate Atlas (+ bonds) + Ops + factory (49 files): **440 tests, 413 pass, 26 skipped, 1 fail.** The failure is the known `App/Ops/tests/ops-a.test.mjs` "[REL.GO M-2] docs/ mirror → ["ma-etf.js"]". The counts are the same as the build report and DAY2B.REVIEW.
- `src/` and `ma-etf.js` are unchanged from `d7cf151`, both in the commit and in the working tree.

## 5. Verdict: PASS
Run facts for MEASURE v8 (none needs code or a plan edit):
- **V-1. Run exactly what was reviewed:**
  - commit `13d8ff5`;
  - `tools/d1-measure/plans/day2c.json` sha256 `607c3340…1d3f`, unedited;
  - `--ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`.

  Before the run, the ledger's sha256 should still be `612d4552…b176b98` (30 lines). If it is not, re-run the dry-run against it first.
- **V-2. Window:** today (Fri 18) until 11:30Z (C-5). The tool also refuses calls in 11:40–12:10Z and within 180 s before it.
- **V-3. Recompute four ratios from the R outputs.** compare-fund ×2, compare-pair and overlap use literal rows_in from November (507, 519, 1,026; UNCONFIRMED). Their ledger ratio is rows_read ÷ the literal, not the true per-row cost. Recompute each from the newest month's holdings (the sum for a pair). The skew also uses up ratio headroom. With a true size of 750, the stop trips at a true cost of 3 × 507/750 ≈ 2.03× C2's. That would be a safe stop, not an overspend; record it as such if it happens.
- **V-4. Changes VOO may stop before its call.** It does so if max(IVV's Changes ratio, 58.17) × VOO rows_in > 100,000, i.e. IVV's ratio above ≈ 96 at rows_in ≈ 1,038. This is the designed behaviour, not a failure of the plan.
- **V-5. Coverage read.** Expect about 2,000 rows (1,740 + `etf_master`). Record the actual rows_read. Its only post-call bound is 5,000 (2 × budget).
- **V-6. A stop at R-IVV or R-VOO** (a newest month outside 450–750) ends the run with no tab step. That is the answer for the size question, not a tool fault.

## 6. Observations (no action needed today)
- **O-1.** Control item 2's "the Changes steps carry `after_stop`" is met as H-1…H-4 define it: on the first Changes rung only, with the H-4 floor on the second (§3). Wording only.
- **O-2.** The `coverage` budget relies on an `etf_master` size taken from earlier records. If `etf_master` has grown well past ≈ 760 rows, the step goes over budget but stays under the 2× stop; V-5 records it.
