# MA-DEC-D1TOOL.FIX — Report (Control v1, Task v1)

```text
RUN:       r-20261216T221832Z-132e · interactive Claude Code via LANE_OPENER_v4 · Wed 16 Dec 2026, from 22:18Z
ROLE:      Engineering Lead (tooling)
BASE:      69014a083fbfdc6854ec63de63c512f769fd20a0 (= HEAD = ls-remote origin refs/heads/December-2026 at start)
COMMIT:    1f5e51843d452adc94b14b9e4be0b0b7854065c2 (one commit on 69014a0; pushed; ls-remote origin refs/heads/December-2026 = 1f5e518…)
OUTCOME:   D-1…D-8, F-9 and F-10 implemented, each with a test. 0 D1, 0 HTTP, 0 deploy. One local, offline `wrangler --version`.
```

## 0. Preconditions
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `69014a08…20a0`.
- LANE_OPENER_v4 `fc17f98b…b707` ✓. Control v1 `7a4e749d…ed47` ✓, Task v1 `5ad165b6…773d` ✓ (= Status file and Start Approval).
- `dispatch.mjs check`: eligible = [MA-DEC-D1TOOL.FIX], running = []. `begin` → `BEGIN MA-DEC-D1TOOL.FIX run r-20261216T221832Z-132e`.
- Pins (checked before work and again before commit, committed unedited):
  REVIEW_Control `b9f616d4…3157` ✓ · REVIEW_Report `2ea926bc…84b1` ✓ · REVIEW_Task `b9eb4e40…9908` ✓ · D1TOOL_Report `c801f626…ceb4` ✓.
- No subagents.

## 1. D-items — code line (at `1f5e518`) and test
Code paths are under `tools/d1-measure/`. Tests are in `tools/d1-measure/test/d1m.test.mjs` unless named otherwise.

| Item | Code | Test |
|---|---|---|
| **D-1** hooks all-or-none; `test_hooks` + `node_env` recorded | `d1m.mjs:295` `testHooks()` (all-or-none check `:298`), called first in `run()`; ledger record `:381`; summary fields in `run()` | `D-1: the test hooks are all set or none …` — clock + d1-today without the wrangler hook (and 3 other partial sets) → REFUSED, exit 2; a PATH `npx` shim is never spawned; no `--version`; no ledger written. `D-1: every ledger line and the summary record test_hooks and node_env` |
| **D-2** `realpathSync.native` | `d1m.mjs:222` (`insideRepo`, nearest existing ancestor and the repo both via `.native`) | `D-2: a case-variant path inside the repo is refused and not created` — three case variants of the repo path (repo folder upper- and lower-case, `TOOLS`) → refused, not created, 0 calls; a plan whose `ledger` is a case variant is refused too |
| **D-3** plan field `ledger`; `run` refuses another `--ledger` | `d1m.mjs:110` (validation: absolute, outside the repo); `:312` (`--ledger` must equal the plan's); `:34` `LEDGER_DIR`; `plans/day1.json`, `day2.json`, `exposure.json` all carry `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger` | `D-3: the plan names one ledger …` — a different `--ledger` → refused, 0 calls, folder not created; the same folder with a trailing `/` is accepted and created; the review's F-3 attack (re-run the step through a fresh `--ledger`) is refused; all three plans name the Main Lane path |
| **D-4** R0 every header; two newest months overall | `App/ETF Refresh/tests/fixtures/measure-d1/build-kit.mjs:123` (`r0-pick` = `SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly`); `d1m.mjs:278` (`pickSeries` filters on the two newest months overall) | `D-4: pick uses each series' two newest months overall …` — the review's case (2026-06 = 260, 2026-03 = 200, 2025-12 = 210) is not picked; through the CLI it stops at R0 before R-c2. Kit: `measure-kit.test.mjs:140` `R0: … every header (no WHERE, no LIMIT), budget 1,600`. Kit re-rendered (`build-kit.mjs`: only `statements/r0-pick.sql`, `rendered/R0.sql`, `rendered/R0.explain.sql` and `README.md` changed). The no-leftover test stays green |
| **D-5** no negative literal; no placeholder after an identifier character | `render.mjs:22` (`lit`), `render.mjs:85` (`render`) | `D-5: lit refuses negative numbers; render refuses …` — `-?1` with `-1` refused, `X?1` with `'41'` refused, `a?1` / `1?1` / `_?` / `$?1` refused; `(?1)`, `= ?1`, `f(?1)`, `'x'\|\|?1` fine; a plan with a negative parameter is refused before any call. Every kit statement still renders (kit suite green) |
| **D-6** `rows_in` on every multi-rung query step; 180 s window look-ahead | `d1m.mjs:179` (validatePlan; a *rung* is a query step that is not a `pick` or a `months_as` month look-up — the R steps are look-ups, as in HARDEN.REVIEW §6 and the review's §5); `d1m.mjs:63` `blockedWindowAhead`, used at `:345` | `D-6: a call may not start within 180 s …` — 05:46:59 runs, 05:47:00 / 05:49:59 / 03:58 / 23:47:30 refused; a run at 05:48:00 stops with 0 calls. `D-6: every query rung of a statement with more than one rung must have rows_in …` — the review's F-6 20× case is now refused before any call; a single rung and look-ups need none; day1/day2/exposure validate |
| **D-7** aliased holdings scans in Exposure M-S1 | `tree.mjs:48` `aliasMap(sql)` (every `FROM\|JOIN <name> [AS] <alias>`, literals/comments skipped, look-ahead so `FROM a JOIN b x` is read); `tree.mjs:91` (forbid entries also checked on the alias's table); `d1m.mjs:400` passes the rendered statement | `D-7: Exposure M-S1 catches aliased fund_holdings_monthly scans …` — on the **local exposure plan** (`exposure-stock`, live index set) 0 hits; with the holdings indexes dropped and automatic indexes off, SQLite prints `SCAN h`, `SCAN c`, `SCAN z`, `SCAN f EXISTS`: the 69014a0 check finds no forbid hit, the new one finds all four; an outer-only `SCAN h` is caught; the CLI stops on M-S1; the day-1 statements alias only CTEs (no change on day 1) |
| **D-8** `baseline_tree` text on M0; `wrangler --version` once per run | `plans/day1.json` (all 8 M0 steps, first at line 39; text = `treeText` of the canned v2 plans; C3 = C1); `d1m.mjs:411` (sha stop says "Bloom-only" or "not Bloom-only"; `bloom_only` in the ledger); `d1m.mjs:40` `VERSION_ARGV = ['--no','wrangler','--version']`, `:245` `wranglerVersion()` (same single spawn site; `npm_config_offline=true`; 30 s; "unknown" on any failure) | `D-8: a sha stop says whether it was Bloom-only …` — one extra BLOOM FILTER note → sha stop marked Bloom-only, `baseline_diffs` 0; a loop change → "not Bloom-only" + the first differing line; every day1 M0 `baseline_tree` hashes to its `baseline_tree_sha256`. `D-8 / F-9: the ledger and the summary record wrangler --version …` — called once per run, offline, not counted as a D1 call; "unknown" when it fails. The transport test still finds exactly one `spawnSync(` and only the two argv shapes |
| **F-10** case-insensitive step ids | `d1m.mjs:131` | `F-10: step ids that differ only in case are refused` |

Live check of the version path (allowed by the Control, local only): `npm_config_offline=true npx --no wrangler --version` from `App/ETF Refresh` → `11.11.0`, exit 0.

## 2. Suites
- `node --test tools/d1-measure/test/*.test.mjs`: **42/42 pass** (30 before + 12 new).
- `node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs`: **236/236 pass** (measure-kit 14/14).
- Corporate Atlas + bonds + Ops + factory (49 files): **440 tests, 413 pass, 26 skipped, 1 fail**. The failure is `App/Ops/tests/ops-a.test.mjs` "[REL.GO M-2] docs/ mirror … → ["ma-etf.js"]", the same known failure that the build report, HARDEN and D1TOOL.REVIEW recorded. `App/ma-etf.js` and `docs/` are unchanged, so the counts are identical.
- `git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js`: **empty** (0 bytes). `docs/` is untouched.
- Committed paths: `tools/d1-measure/` (9 files), `App/ETF Refresh/tests/fixtures/measure-d1/` (5), `App/ETF Refresh/tests/measure-kit.test.mjs`, the FIX Control and Task, and the 4 pinned records. 21 files.

## 3. Dry-run of day1.json (`node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/day1.json`, exit 0)
```text
d1m dry-run — plan day1 (sha256 e210d82f5c16974bf23f7dbc68ae655bdb1efcceddf8784d868eff2811037c56)
ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger (run refuses any other --ledger)
kit App/ETF Refresh/tests/fixtures/measure-d1 · day cap 1,000,000 rows · d1-today must be < 2,500,000 · runnable: yes
command per call: npx wrangler d1 execute meridian-etf --remote --json --command <sql>
gates before every call: … window (…; not within 180 s before one) · step id not in the ledger · d1-today below the threshold · …
once per run: wrangler --version (local; "unknown" if it cannot be read) · test hooks all or none, recorded with NODE_ENV in every ledger line
stops after every call: … M-S1 hit (explain; forbid ["SCAN fund_holdings_monthly","CORRELATED"], aliases resolved from the statement; …) · baseline tree differs · step stop rules
M0-C1-changes … M0-C3-compare-pair: rendered = kit rendered/<C1|C3>-*.explain.sql · plan tree must equal <v2 sha> · plan tree compared with baseline text (Bloom ignored)
R0  [query] r0-pick.sql (sha256 a3adc61c1c98ced0…)  params ()
    rendered: sha256 911c5d64957c59a995489961c3f66bee56448babb3fa6c09b621cdbe6627c8f0 · 73 bytes · … = kit rendered/R0.sql (+ ";\n")
    gates: budget 1,600 · rows_in — · pick c2: series whose two newest months are both in [150,250], rows_in ≤ 510, rows_in nearest 500
R-XLE, R-EEM: = kit rendered/R-XLE.sql, R-EEM.sql · R-c2 and the four C2 rungs: DEFERRED (wait for the R0 pick)
C1-*, C3-*: PREVIEW = kit rendered/C1-*.sql, C3-*.sql; budgets 3,000 / 150,000; C1-changes stop if rows_read ≥ 1301
planned maximum (every step at budget): 733,750 rows ≤ day cap 1,000,000
```
(Abridged. Full output is reproducible with the command above. Steps, order, budgets and rendered sha256s of every static step are unchanged from 69014a0 except R0, which is now the every-header statement.)

## 4. Plan sha256 (at `1f5e518`)
| Plan | sha256 |
|---|---|
| `tools/d1-measure/plans/day1.json` | `e210d82f5c16974bf23f7dbc68ae655bdb1efcceddf8784d868eff2811037c56` |
| `tools/d1-measure/plans/day2.json` | `1d40dabde17f1697ae9d6058b2aab21a99d8440b32479461e0f178c4ddceca89` |
| `tools/d1-measure/plans/exposure.json` | `52022f2259e3438c7f84e420d6fe442127e65210b52f07cadbe07ab3e3580405` |

day2 and exposure stay drafts (`runnable: false`, inputs unfilled). Only `ledger` was added to them. D-7's D1 baselines come from an Exposure-day M0 and are not in this build.

## 5. Notes for the FIX review
1. **D-6 "rung" definition.** The rule counts query steps that are not a `pick` (R0) or a `months_as` look-up (R-*). Counted literally, `resolve-months` (R-XLE, R-EEM, R-c2) would need `rows_in`, and would then get ratio checks against each other. They are look-ups bounded by their budgets of 50, not ladder rungs (review §5 note 5).
2. **D-3.** The ledger folder does not exist yet. `run` creates it on first use. No test writes there. The day-1 end-to-end tests run the shipped plan with only `ledger` pointed at a sandbox.
3. **D-7 limits.** Comma joins (`FROM a x, b y`) are not read. No kit statement uses one. An alias bound to two names (for example `x` = `cur`/`prv` in Changes) is checked as each of them.
4. **D-8 version.** `--no` stops npx from installing, and `npm_config_offline` keeps npm off the registry. Wrangler's own `--version` prints and exits. If the version cannot be read locally, the ledger says "unknown".
5. For MEASURE v4: commit `1f5e518`, `plans/day1.json` sha256 `e210d82f…7c56`, ledger `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`. Export `CLOUDFLARE_ACCOUNT_ID`, and set no `NODE_ENV` or `D1M_TEST_*`.
