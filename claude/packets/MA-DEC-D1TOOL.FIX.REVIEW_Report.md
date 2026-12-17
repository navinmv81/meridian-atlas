# MA-DEC-D1TOOL.FIX.REVIEW — Report (Control v1, Task v1)

```text
RUN:       r-20261217T064045Z-17e6 · interactive Claude Code via LANE_OPENER_v4 · Thu 17 Dec 2026, from 06:40Z
ROLE:      Independent reviewer (did not build 1f5e518 or 69014a0)
BASE:      1f5e51843d452adc94b14b9e4be0b0b7854065c2 (= HEAD = ls-remote origin refs/heads/December-2026)
OUTCOME:   PASS WITH CONDITIONS — the conditions need no code. They are Control facts for MEASURE v4 (§5).
           D-1…D-7, D-8 (Bloom part) and F-10 hold. F-9 (the wrangler version) is NOT closed: the ledger records npm's version.
           That gates nothing. 0 D1, 0 HTTP to Cloudflare, 0 deploy. Two local offline `--version` reads. No commit, no repo edit except this report.
```

## 0. Preconditions and process
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = `git ls-remote origin refs/heads/December-2026` = `1f5e5184…65c2`; parent `69014a0`.
- LANE_OPENER_v4 `fc17f98b…b707` ✓. Control v1 `39b955a5…6f29` ✓, Task v1 `e72a562f…e70c` ✓ (= Status file and Start Approval).
  `dispatch.mjs check`: eligible = [MA-DEC-D1TOOL.FIX.REVIEW], running = []. `begin` → `BEGIN MA-DEC-D1TOOL.FIX.REVIEW run r-20261217T064045Z-17e6`.
- Fix report `MA-DEC-D1TOOL.FIX_Report.md` sha256 `c500144b12b4590b…` ✓. Conditions report `MA-DEC-D1TOOL.REVIEW_Report.md` `2ea926bc699fd5b7…` ✓.
- **Main Lane spot checks, re-done (not relied on):**
  - `git diff d7cf151 1f5e518 -- "App/ETF Refresh/src" App/ma-etf.js docs`: **0 bytes**.
  - Committed paths: 9 under `tools/d1-measure/`, 5 under `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, and 6 under `claude/packets/`. Nothing else.
  - `grep -- --file tools/d1-measure/*.mjs`: no match.
  - All three plans have `"ledger": "/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger"` (line 6). That folder does not exist yet (`/Users/navinkumar/MeridianAtlas-work` exists and is a plain folder).
  - The working tree of `tools/`, `App/ETF Refresh/`, `App/ma-etf.js` and `docs/` is clean.
- **Where the break attempts ran.** They ran on a scratch copy outside the repo (`/private/tmp/claude-501/s/282715136112/scratchpad/fr`, the tool plus the kit), with the committed fake wrangler and a fake `d1-today` file. One attempt also used a PATH shim named `npx` that only echoes JSON. Nothing reached wrangler's D1 path, D1 or Cloudflare.
- **Local reads.** Two offline version reads were made, which the Control allows: `npx --no wrangler --version`, the tool's own argv, and `npx --no -- wrangler --version`. No subagents were used.

## 1. D-1…D-8, F-9, F-10: code line, test, and the first review's break attempt re-run
Line numbers refer to `tools/d1-measure/*` at `1f5e518`. Tests are in `tools/d1-measure/test/d1m.test.mjs`.

| Item | Code | Test | Break attempt re-run (scratch) | Result |
|---|---|---|---|---|
| **D-1** (F-1) | `d1m.mjs:295–301` `testHooks()`: all-or-none `:298`, empty refused `:299`; called first in `run()` `:304`. Recorded in the summary `:322` and in every ledger line `:381` (`test_hooks`, `node_env`) | `:554` "D-1: the test hooks are all set or none …", `:575` "D-1: every ledger line and the summary record …" | **F-1 exact attack:** `NODE_ENV=test` + `D1M_TEST_NOW` + `D1M_TEST_D1_TODAY`, no `D1M_TEST_WRANGLER`, PATH shim `npx` → **REFUSED, exit 2, shim spawned 0 times (not even `--version`), no ledger created.** Each other partial set (`WRANGLER` only, `NOW` only, `D1_TODAY` only, `WRANGLER+NOW`) → exit 2, 0 spawns. Hooks without `NODE_ENV=test` → exit 2. An empty hook → exit 2 | **Closed** (see R-1 for the remaining misuse) |
| **D-2** (F-2) | `d1m.mjs:216–225` `insideRepo`: nearest existing ancestor and the repo both through `fs.realpathSync.native`. Applied to `plan.ledger` `:110` and to `--ledger` `:311` | `:618` "D-2: a case-variant path inside the repo is refused and not created" | **F-2 exact attack:** a case-variant path (`…/FR/ledger-x` for repo `…/fr`) as the plan ledger and `--ledger` → **REFUSED, exit 2, not created, 0 calls.** `…/fr/TOOLS/x` → inside; `…/fr/../fr/x` → inside; a symlink into the repo → inside | **Closed** (see R-4 for the firmlink alias) |
| **D-3** (F-3) | `d1m.mjs:34` `LEDGER_DIR`. The plan must name an absolute `ledger` outside the repo `:109–110`. `run` refuses any other `--ledger` `:312` (`path.resolve` comparison) | `:635` "D-3: the plan names one ledger; run refuses a different --ledger …" | **F-3 exact attack:** run step `C1-changes`, then run the same plan with a fresh `--ledger L2` → **REFUSED, exit 2, L2 not created, 1 call in total.** Same ledger again → STOP "never re-run", 0 calls. `ledger/` and `ledger/../ledger` → same folder, re-run STOP. A relative or missing `ledger` → refused. **Across runs:** a second plan in the same ledger used run 1's ratio (`basis "C1-changes ratio 1.0000 × rows_in 500"`) and stopped at 4× > 1.5×. A third plan with rows_in 5,001 > 10 × 500 stopped before the call | **Closed** |
| **D-4** (F-4) | Kit `build-kit.mjs:123` / `statements/r0-pick.sql` = `SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly` (no WHERE, no LIMIT). `d1m.mjs:265–285` `pickSeries`: each series' two newest months overall `:276`, both must be in the window `:278` | `:663` "D-4: pick uses each series' two newest months overall …"; kit `measure-kit.test.mjs:140` | **F-4 exact case** (2026-06 = 260, 2026-03 = 200, 2025-12 = 210, window [150, 250]) → **`null` (not picked).** Both newest in the window → picked with `["2026-06","2026-03"]`. A duplicate newest month → not picked | **Closed** |
| **D-5** (F-5) | `render.mjs:22` (`lit` refuses a negative number); `render.mjs:84–85` (`render` refuses a placeholder right after `[A-Za-z0-9_$]`) | `:153` "D-5: lit refuses negative numbers; render refuses …" | **F-5 exact attacks:** `SELECT 1 -?1 …` with `-1` → **REFUSED.** `X?1` with `'41'` → **REFUSED.** `a?1`, `_?1`, `$?1` → REFUSED. `-?1` with `1` → `SELECT 1 -1` (correct) | **Closed as specified** (see R-2 for other adjacent tokens) |
| **D-6** (F-6, F-8) | `d1m.mjs:169–180` (every query rung of a statement with ≥ 2 rungs needs `rows_in`; a `pick` or `months_as` step is not a rung). `d1m.mjs:63–72` `blockedWindowAhead`, used at `:345` | `:234` "D-6: every query rung …", `:217` "D-6: a call may not start within 180 s …" | **F-6 exact attack** (second `changes` rung with no `rows_in`) → **REFUSED before any call, exit 2.** **Window:** 05:46:59 → runs; 05:47:00 → STOP, 0 calls; 03:57:00, 11:37:00, Sat 23:47:00 → STOP; 23:49:59 → STOP; 07:10:00 → runs | **Closed** (see R-5 for the up to 15 s of slack) |
| **D-7** (F-7) | `tree.mjs:46–61` `aliasMap(sql)`; `tree.mjs:70–76`, `:90–91` (a forbid entry is also checked on the aliased table). `d1m.mjs:400` passes the rendered SQL | `:429` "D-7: Exposure M-S1 catches aliased fund_holdings_monthly scans …" | **F-7 exact attack:** `SCAN h` with `FROM fund_holdings_monthly h` → **hit** ("h = fund_holdings_monthly in the statement"). `JOIN … AS z` and `FROM … c` → hit. An alias inside a comment is not mapped | **Closed for every kit statement** (see R-3 for forms the kit does not use) |
| **D-8** (Bloom text) | `plans/day1.json`: all 8 M0 steps carry `baseline_tree` (each hashes to its `baseline_tree_sha256`, checked: 8/8). `d1m.mjs:403–413` (`bloom_only`, stop text) | `:473` "D-8: a sha stop says whether it was Bloom-only …" | End to end on scratch with the canned v2 D1 plan for `M0-C1-changes`. Unchanged → passes, `baseline_diffs 0`. **One added `BLOOM FILTER` note → STOP "… (Bloom-only …)", `bloom_only: true`, `baseline_diffs 0`.** A `SEARCH` turned into a `SCAN` → STOP with M-S1 + "not Bloom-only", `baseline_diffs 1` | **Closed** |
| **D-8 / F-9** (version) | `d1m.mjs:40` `VERSION_ARGV = ['--no','wrangler','--version']`, `:245–249` `wranglerVersion()` (first `x.y.z` in stdout) | `:505` "D-8 / F-9: … record `wrangler --version` …". The fake (`test/fake-wrangler.mjs:9–14`) answers that exact argv with `⛅️ wrangler 9.99.0-test` | **Defect.** On this Mac, `npm_config_offline=true npx --no wrangler --version` from `App/ETF Refresh` prints **`11.11.0`**, which is **npm's** version (`npm --version` = `npx --version` = 11.11.0). npx's own parser takes `--version` when `--no` comes before the package name. `npx --no -- wrangler --version` and `npx wrangler --version` both print **`4.96.0`** (= `/usr/local/lib/node_modules/wrangler/package.json`). So every ledger line and summary will say `wrangler_version: "11.11.0"`. The fix report's "→ `11.11.0`" was this npm number. The fake hides it because it answers the tool's argv, not what npx does | **NOT closed.** Nit, no safety effect (§5 C-2; follow-up N-1) |
| **F-10** | `d1m.mjs:130–132` (ids compared ignoring case) | `:250` "F-10: step ids that differ only in case are refused" | `C1-changes` + `c1-CHANGES` → **REFUSED**, exit 2 | **Closed** |

**This bug does not affect the transport.** The measurement argv is `npx wrangler d1 execute … --json --command <sql>`, with no `--no`, and `wrangler` is the first word after `npx`. `npx wrangler --version`, with the same shape, reached wrangler (4.96.0). This agrees with MEASURE v2, which got JSON through this command.

## 2. New holes? Other break attempts from the first review, re-run on 1f5e518
| Attempt | Result |
|---|---|
| **Transport.** Exact argv `wrangler d1 execute meridian-etf --remote --json --command <sql>`, SQL as one argv element. One `spawnSync(` in `d1m.mjs` (`:240`), reached by the measurement argv or `VERSION_ARGV` only. No `--file` | **Held** |
| **One statement.** `SELECT 1; SELECT 2` | REFUSED |
| **One statement.** A trailing `;`, a `;` inside a literal, a `;` inside a comment | Accepted, correctly |
| **Read-only.** Comments followed by `DELETE`; `WITH … DELETE … RETURNING`; `WITH … REPLACE INTO`; `EXPLAIN QUERY PLAN DELETE` | All REFUSED |
| **Read-only.** `replace()` used as a function | Allowed |
| **Parameter injection.** `x''; DELETE FROM t; --` | Renders as one string literal |
| **Re-run guard.** Same ledger → STOP. Fresh `--ledger` → REFUSED (D-3) | **Held** |
| **Day cap.** 600,000 spent + budget 400,001 > 1,000,000 → STOP before call 2. 600,000 + 400,000 = 1,000,000 → runs (the cap is inclusive, as built) | **Held** |
| **d1-today.** 2,500,000 → STOP, 0 calls | **Held** |
| **No `CLOUDFLARE_ACCOUNT_ID`** | STOP, 0 calls |
| **Stops after a call.** `rows_written 1` → STOP, next step never called. Ratio 1.0 → 3.0 → STOP. rows_in 511 > 10 × 51 → STOP before the call | **Held** |

No hole was found in what the fix built. The fix's own changes (R0 statement, `pickSeries`, `aliasMap`, `blockedWindowAhead`, `validatePlan` rungs, `testHooks`, `insideRepo`) do not weaken any gate above.

**Remaining items.** None gates a day-1 call:
- **R-1 (D-1 misuse).** If all three hooks are set and `NODE_ENV=test`, with `D1M_TEST_WRANGLER` pointing at a real `npx`, a fake clock and a fake d1-today reading gate a real-transport call. Shown with the shim: the run completed. This now needs deliberate misuse, and it leaves a trace (`test_hooks` in every ledger line and the summary), which is what D-1 asked for. → §5 C-1 (no code).
- **R-2 (D-5 adjacency).** A placeholder next to a string, an identifier or another placeholder fuses into a different literal, and `checkRendered` accepts it:
  - `?1?2` with `'a','b'` → `'a''b'` (one string `a'b`);
  - `'x'?1` → `'x''y'`;
  - `?1'x'` → `'y''x'`;
  - `?1?2` with `1,2` → `12`.

  Only the statement text decides this, not the parameters. **No kit statement has any such adjacency** (all statements tokenised: none). → N-2.
- **R-3 (D-7 forms).** A quoted name (`"fund_holdings_monthly" h`), a schema-qualified name (`main.fund_holdings_monthly h`) or a comma join (`FROM t, fund_holdings_monthly h`) is not mapped, so `SCAN h` would pass. **No kit statement uses any of these forms** for `fund_holdings_monthly` (checked). The fix report already noted the comma-join limit. → N-3, before `exposure.json` becomes runnable.
- **R-4 (D-2 firmlink).**
  - On macOS, `/System/Volumes/Data/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)` is the same folder as the repo, but `realpathSync.native` keeps that prefix. `insideRepo('/System/Volumes/Data' + REPO + '/tools/x-ledger')` → **false** (checked with the committed module).
  - This cannot be reached without editing the plan. `--ledger` must equal the plan's `ledger` string (D-3), and `day1.json` is pinned by sha256 with a ledger outside the repo.
  - → N-4.
- **R-5 (window slack).** The look-ahead check (`:345`) runs before the d1-today read (`:355`, timeout 15 s), so a call can start up to about 15 s after the check and run that far into a window. This is low risk: day-1 calls take seconds, and the 180 s margin assumes the worst-case timeout. → N-5.

## 3. Suites
- `node --test tools/d1-measure/test/*.test.mjs`: **42/42 pass.**
- `node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs`: **236/236 pass.**
- Corporate Atlas, Ops and factory (49 `*.test.mjs` files): **440 tests, 413 pass, 26 skipped, 1 fail.**
  - The failure is `App/Ops/tests/ops-a.test.mjs` "[REL.GO M-2] docs/ mirror … → ["ma-etf.js"]", the known pre-existing one. `cmp App/ma-etf.js docs/ma-etf.js` differs at line 1734.
  - Neither file changed in `1f5e518`.
  - These counts equal the build, HARDEN, D1TOOL.REVIEW and FIX reports.
- `App/ETF Refresh/src` and `App/ma-etf.js` are byte-identical to `d7cf151` (§0).

## 4. Dry-run of `plans/day1.json` (`node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/day1.json`, exit 0)
- **sha256 `e210d82f5c16974bf23f7dbc68ae655bdb1efcceddf8784d868eff2811037c56`.** This equals the file's sha and the fix report. day2 is `1d40dabd…ca89` and exposure is `52022f22…0405`; both are drafts.
- **Diff against `69014a0`:** `ledger` added, `baseline_tree` added on the 8 M0 steps, and the R0 note reworded. Nothing else changed.
- **Steps and order:**
  - M0 ×8 (C1 then C3 × changes, overlap, compare-fund, compare-pair), then R0, then R-XLE, R-EEM, R-c2.
  - Then C1, C2 and C3, each in the order changes, overlap, compare-fund, compare-pair.
  - **No H step** (amendment 2), and no C4, C5 or E steps.
- **Budgets:**

  | Steps | Budget each |
  |---|---|
  | M0 | 0 |
  | R0 | 1,600 |
  | R | 50 |
  | C1 | 3,000 |
  | C2 | 30,000 |
  | C3 | 150,000 |

  Planned maximum **733,750 ≤ day cap 1,000,000**. `d1_today_max_rows_read` is 2,500,000.
- **Stop rules:** C1-changes `stop_at_rows_read` is 1,301.
- **rows_in:**
  - C1: 51/51/25/51.
  - C2: `{c2.rows_in}` for changes, overlap and compare-pair; `{c2.holdings.0}` for compare-fund.
  - C3: 2,475/2,475/1,231/2,475.
- **Pick:** two newest months both in [150, 250], rows_in ≤ 510, nearest 500.
- **Expected months:** XLE `["2026-06","2026-03"]`, EEM `["2026-02","2025-11"]`, c2 = `{c2.months}`.
- **M0 baselines:** `0ec4d08a…`, `32f04031…`, `178b23b4…` and `5fe90002…`, with C3 = C1.
- **Every static step's rendered text** equals the kit's committed `rendered/*.sql`.
- **Verdict on the dry-run:** this **matches HARDEN.REVIEW §6 + v3 amendments 1–4** as the first review checked it (its §4). The only change is that R0 now reads every header row, which D-4 required. Its budget of 1,600 is unchanged, and the scan already read the whole table of about 735 rows.

## 5. Verdict
**PASS WITH CONDITIONS.** Every hole that gates a call is closed, and each first-review attack now refuses or stops: D-1 to D-7, D-8 (Bloom diagnosis) and F-10. The fix opened no new hole: transport, read-only, one statement, the re-run guard, the day cap, d1-today and the post-call stops all held.

**F-9 is not closed**: `wrangler_version` records npm's version (11.11.0), not wrangler's (4.96.0).

**Why this is not a FAIL.** The Control's rule is that a condition needing code means FAIL for today. This defect needs code to fix, but it is not a condition on today's run:
- it is a nit that changes no gate or stop;
- for today it is fully handled by a Control fact (C-2).

The code fix is listed as a follow-up (N-1), not as a condition. **If the Main Lane reads F-9 as a day-1 condition, the verdict becomes FAIL for today, and N-1 is the whole fix.**

**Conditions for MEASURE v4.** None needs code; write them as Control facts:
- **C-1 (D-1, R-1).** Run commit `1f5e518`, `tools/d1-measure/plans/day1.json` sha256 `e210d82f5c16974bf23f7dbc68ae655bdb1efcceddf8784d868eff2811037c56`. Export `CLOUDFLARE_ACCOUNT_ID`. Do not set `NODE_ENV` or any `D1M_TEST_*`. The run line must not print `TEST HOOKS`, and after the run the summary must show `"test_hooks": []` and `"node_env": null`. If not, every reading from that run is void.
- **C-2 (F-9).** The `wrangler_version` field in the ledger and summary will read `11.11.0`, which is **npm's** version. MEASURE v4 records the wrangler used in its own report, from `npm_config_offline=true npx --no -- wrangler --version` run in `App/ETF Refresh` (4.96.0, read 17 Dec before 06:46Z). It does not cite the ledger field as wrangler's version.
- **C-3 (D-3, R-4).** Use `--ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`, exactly the plan's string: no alias, no `/System/Volumes/Data` form, no symlink. The run creates the folder; do not pre-create it inside the repo or link it there.

**Follow-ups (code, one small FIX packet before day 2 or the Exposure plan becomes runnable; none blocks day 1):**
- **N-1 (F-9).** `VERSION_ARGV = ['--no', '--', 'wrangler', '--version']`. The fake should answer exactly that argv and **fail on the old one**, so the test copies npx's real behaviour. Optionally, check that the read version ≠ `npm --version`.
- **N-2 (R-2).** `render` should refuse a placeholder whose neighbour token is a string, identifier or placeholder, or whose next code character is a quote or an identifier character.
- **N-3 (R-3).** `aliasMap` should handle quoted names, `schema.table` and comma joins, or `mS1` should refuse a statement that uses them.
- **N-4 (R-4).** `insideRepo` should strip a leading `/System/Volumes/Data` from both sides, or compare `dev`/`ino` of the repo against each ancestor of the ledger.
- **N-5 (R-5).** Re-check `blockedWindowAhead(now())` right before the spawn, after the d1-today read.
