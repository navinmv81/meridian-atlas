# MA-DEC-D1TOOL.REVIEW — Report (Control v1, Task v1)

```text
RUN:       r-20261216T213418Z-153b · interactive Claude Code via LANE_OPENER_v4 · Wed 16 Dec 2026, from 21:34Z
ROLE:      Independent reviewer (did not build 69014a0)
BASE:      69014a083fbfdc6854ec63de63c512f769fd20a0 (= HEAD = ls-remote origin refs/heads/December-2026)
OUTCOME:   PASS WITH CONDITIONS — MEASURE v4 must not call D1 on 69014a0 as committed; it runs on a small fix commit
           carrying D-1…D-4 (tool + plan, each with a test). 0 D1, 0 wrangler, 0 HTTP. No commit, no repo edit except this report.
```

## 0. Preconditions and process
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `69014a08…20a0`; parent `d7cf151e…27b5`.
- LANE_OPENER_v4 `fc17f98b…b707` ✓. Control v1 `b9f616d4…3157` ✓, Task v1 `b9eb4e40…9908` ✓ (= Status file and Start Approval).
  `dispatch.mjs check`: eligible = [MA-DEC-D1TOOL.REVIEW], running = []. `begin` → `BEGIN MA-DEC-D1TOOL.REVIEW run r-20261216T213418Z-153b`.
- Build report `MA-DEC-D1TOOL_Report.md` sha256 `c801f626a3afe1d4…` ✓; build Control `1da8dc31c327…` ✓.
- **Main Lane spot checks, re-done (not relied on):**
  - `git diff d7cf151 69014a0 -- "App/ETF Refresh/src" App/ma-etf.js docs`: **empty**. Working tree of `tools/`, `App/ETF Refresh/`, `App/ma-etf.js` = `69014a0`.
  - `grep -n -- "--file" tools/d1-measure/*.mjs`: **no match**.
  - Every one of the **50** `rendered/*.sql` files tokenised with the tool's own tokenizer: **0 placeholders** (not only the 8 `R-*`).
  - Committed paths: all under `tools/d1-measure/`, `App/ETF Refresh/tests/fixtures/measure-d1/`, `App/ETF Refresh/tests/measure-kit.test.mjs`, `claude/packets/` (no other path in `git show --name-only 69014a0`).
- All break attempts ran on **a scratch copy outside the repo** (`/private/tmp/…/scratchpad/fr`, the tool + kit), with the committed
  fake wrangler, a fake `d1-today` file, and — for one test — a PATH shim named `npx` that only echoes JSON. Nothing reached wrangler, D1 or the network.
  No subagents.

## 1. Every enforcement: code line, test, and the attempt to break it
Lines are `tools/d1-measure/*` at `69014a0`. "Held" = refused or stopped with 0 calls (gates) / at once (stops).

| Enforcement | Code | Break attempts (scratch) | Result |
|---|---|---|---|
| Only command | `d1m.mjs:31` `wranglerArgv = (sql) => ['wrangler','d1','execute',DATABASE,'--remote','--json','--command',sql]`; sole spawn `:198–199` (`spawnSync(exe, wranglerArgv(sql), …)`, no shell) | argv captured by the fake equals the list exactly; SQL is one argv element (no shell, so no quoting break-out) | **Held** |
| No `--file` | — (grep) | no occurrence in `d1m/render/tree.mjs` | **Held** |
| One statement | `render.mjs:114–116` (`;` searched only in code tokens) | `'a;b'` in a literal and `x''; DELETE FROM t; --` as a parameter → one string literal, accepted (correct); `;` and `DELETE` in `/* */`/`--` comments → accepted (inert); `SELECT 1 ; SELECT 2` → refused; trailing `;` → accepted | **Held** |
| Read-only | `render.mjs:117–131` (head word + FORBIDDEN list over code tokens) | whitespace + `/* */` + `--` then `DELETE` → "starts with DELETE"; `WITH d AS (DELETE … RETURNING *)` → refused; `WITH … REPLACE INTO` → refused; `EXPLAIN QUERY PLAN DELETE` → refused; `EXPLAIN SELECT` as a query → refused; `replace (a,…)` function → allowed | **Held** (D1 itself and the `rows_written` stop remain the final guard) |
| `?N` + bare `?` | `render.mjs:51–56` | `SELECT ?2, ?, ?1` with (a,b,c) → `'b','c','a'` (SQLite numbering); `?0` refused | **Held** |
| Quote literals | `render.mjs:17–27` | `'` doubled; `?`, `--`, `/*` inside a string stay inside it; NaN/null/bool/object refused | **Held for strings — see F-5 for numbers** |
| No leftover placeholder; re-check | `render.mjs:84–88`, `:94–104` | covered for every rendered file (§3) | **Held**, but the re-check uses the same `tokenize`/`lit`, so it is not independent (F-5 passes it) |
| sha256 recorded | `d1m.mjs:174`, `:308`, `:315–316` | attempt line and ledger `sha256` = sha256 of the sent SQL | **Held** |
| `CLOUDFLARE_ACCOUNT_ID` | `d1m.mjs:278` (32 hex) | unset → stop, 0 calls | **Held** |
| Window | `d1m.mjs:42–50`, `:279` | 05:49:59 run · 05:50:00 stop · 07:09:59 stop · 07:10:00 run · 23:49:59 run · 23:50:00 stop · 00:09:59 stop · 00:10:00 run · Sat 23:59:59 stop · Sun 00:10 stop · 03:59:59 run · 05:00:00 run · invalid clock → refused | **Held at call start** — a call may run into a window (F-8) |
| `d1-today` | `d1m.mjs:287–292` | yesterday's date → stop; 2,499,999 → run; 2,500,000 → stop; non-numeric/`ok:false` → stop | **Held** |
| Day cap | `d1m.mjs:283–286` | spent counted from this ledger dir's records for today only (F-3) | **Held per ledger dir** |
| Projection | `d1m.mjs:293–300` | first rung = budget; later = ceil(prev ratio × rows_in) | **Held — but a query rung without `rows_in` silently gets no projection and no ratio check** (F-6: 20× jump ran, exit 0) |
| rows_in ≤ 10× | `d1m.mjs:298` | 510 vs 51 → run; 511 → stop, 0 calls | **Held** |
| Largest rung | `d1m.mjs:301–305` | largest after one rung → stop | **Held** |
| Never re-run | `d1m.mjs:281–282` (ledger + `attempts.jsonl`, attempt written before the call `:308`) | same ledger dir → stop; **same step with a new `--ledger` dir → ran again** | **Held only within one ledger dir** (F-3) |
| Stop: error | `d1m.mjs:202–211`, `:323` | `rows_read` "NaN", 1.5, −1, missing `meta`, missing `rows_written` → stop after 1 call, next step never called | **Held** |
| Stop: writes | `d1m.mjs:325` | `rows_written`/`changes`/`changed_db` → stop | **Held** |
| Stop: > 2 × budget | `d1m.mjs:326` | explain budget 0 → any `rows_read` > 0 stops | **Held** |
| Stop: ratio > 1.5× | `d1m.mjs:327` | exactly 1.5× → passes; 1.501× → stop | **Held** |
| Stop: M-S1 | `tree.mjs:47–75`, `d1m.mjs:334–336` | the 4 shipped C1 D1 plans pass; H1 hits (`SCAN x -> SCAN prv_c LEFT-JOIN`) | **Held for day 1; blind to aliased holdings scans in Exposure (F-7)** |
| Stop: baseline trees | `d1m.mjs:337–342` | see §4 | **Held** |
| Unknown plan field | `d1m.mjs:53–58`, `:62–64`, `:78–144` | unknown top/step/pick field, duplicate step id → refused, 0 calls | **Held** |
| Never asks / waits | `d1m.mjs:366–379`, `:462–465`; wrangler `timeout: 180000` | every stop exits 3 at once; no stdin read | **Held** (one call can block ≤ 180 s) |
| Ledger not in repo | `d1m.mjs:178–185`, `:248` | exact path → refused; `App/../x` → refused; symlink into repo → refused; **case-variant path (`…/FR/…` for `…/fr/…`) → accepted and created inside the repo** | **Defeated on macOS (F-2)** |

## 2. Test-only injection (Control item 2)
- **`NODE_ENV=test` alone switches nothing** — the fakes need the `D1M_TEST_*` variables. Without `NODE_ENV=test`, any `D1M_TEST_*` → refused, exit 2 (`d1m.mjs:443–447`; fake never invoked). ✓
- **F-1 (defeated): partial hooks reach the real transport.** With `NODE_ENV=test`, `D1M_TEST_NOW` and `D1M_TEST_D1_TODAY` set but **no** `D1M_TEST_WRANGLER`, `callWrangler` (`:198` `process.env.D1M_TEST_WRANGLER || 'npx'`) spawns the real `npx wrangler d1 execute meridian-etf --remote …` (shown with a PATH shim: `wrangler d1 execute meridian-etf --remote --json -…`, exit 0). The window and `d1-today` gates then judge a **fake clock and a fake reading**, and the ledger records the fake `t_start` and `d1_today_rows_read`. **Neither the ledger nor the summary records that any hook or `NODE_ENV` was set** (no such field). A live call in a blocked window, past the d1-today threshold, is possible with no trace.
- **How to make it refuse (D-1 below):** in `run`, if any `D1M_TEST_*` is set, require `D1M_TEST_WRANGLER` too (all three or none), else refuse before any call; record `test_hooks` (names) and `node_env` in every ledger line and the summary.

## 3. Renderer and kit (Control item 3)
- **One renderer:** `build-kit.mjs:150–151` re-exports and imports `render`/`lit` from `tools/d1-measure/render.mjs`; `:163`, `:168` use it; `measure-kit.test.mjs:13` imports the same module. No second copy. ✓
- **Rendered = statement with only literals substituted:** `checkRendered` on every render; the tool's dry-run reproduces each committed kit file byte for byte (+ `";\n"`) for all 20 static day-1 steps. ✓
- **No-leftover test covers every file:** the kit test walks the generated set and the files on disk; independently, all 50 on-disk files have 0 placeholders. ✓ (Build report §4 says "the other 48 rendered files"; there are 50 rendered files in total — wording only.)
- **Literals cannot break out of quotes:** strings ✓. **F-5 (latent): numbers are not quoted.** A statement with `-?1` and parameter `-1` renders `SELECT 1 --1 AS a, …` — the rest of the line becomes a comment. `render`, `checkRendered` and `checkReadOnlySingle` all accept it. Also `X?1` with `'41'` renders a BLOB literal `X'41'`. **No kit statement has `-?` or an identifier character before `?`, and no day-1 parameter is negative**, so day 1 is unaffected; day 2/Exposure inputs are typed by hand.

## 4. `day1.json` vs HARDEN.REVIEW §6 + v3 amendments 1–4 (Control item 4)
- **Steps and order:** M0 ×8 (C1/C3 × changes, overlap, compare-fund, compare-pair) → R0 → R-XLE, R-EEM, R-c2 → C1 (changes first, then overlap, compare-fund, compare-pair) → C2 ×4 → C3 ×4. **No H step** (amendment 2). No C4/C5/E. ✓
- **Budgets:** M0 0; R0 1,600; R 50 each; C1 3,000; C2 30,000; C3 150,000. **Sum 733,750 ≤ day cap 1,000,000** (§6's 739,750 minus the two removed H rungs, 6,000). `day_cap_rows` 1,000,000; `d1_today_max_rows_read` 2,500,000 (stops at ≥). ✓
- **Stop rules:** C1-changes `stop_at_rows_read` 1,301 = ⌈½·51²⌉ ✓ — note the tool stops the **whole run**, not only the Changes ladder (stricter than §6; fail-closed, accepted).
- **rows_in:** C1 51/51/25/51 (XLE 25+26; compare-fund = a); C3 2,475/2,475/1,231/2,475 (EEM 1,231+1,244). ✓ The pick window [150, 250] with `max_rows_in` 510 keeps every C2 rung ≤ 10 × C1 and every C3 rung ≤ 10 × C2 (min C2 rows_in 300 → 3,000 ≥ 2,475; min C2 a 150 → 1,500 ≥ 1,231). ✓
- **Note 4 risk — tree format.** **Byte-compatible: verified.** Recomputing `treeSha` from the 5 canned D1 plans gives exactly the v2 report's (`0b7fc8b2…` §6) sha256s: changes `0ec4d08a…2529`, overlap `32f04031…fa5f`, compare-fund `178b23b4…f6b3`, compare-pair `5fe90002…9492`, h1 `37969652…da79`. Two independently written artefacts (v2's `plan.mjs` output hashes and this tool's text) agree, so the format and the fixtures are both right. The M0 baselines in `day1.json` equal those values; C3 uses the C1 sha (v2: C3 tree = C1 tree).
- **Recommended form: exact sha (as built)** — it is amendment 4's own test ("any change → stop") and v2 showed D1's Bloom notes deterministic (C1 = C3, 7/7/0/2). Its weakness is diagnosis: a Bloom-only change also stops, with only "sha ≠ baseline". That is fail-closed and costs 0 rows; the tool writes `out/<step>.tree.txt`, which can be diffed against the canned fixtures after a stop. Optional (D-6): also carry `baseline_tree` text per M0 step, so the ledger's `baseline_diffs: 0` shows at once that a sha stop was Bloom-only.

## 5. Notes 1–3, 5–9 (Control item 5)
1. **C2 pick window — agreed in size, but F-4 (day-1 risk).** `pickSeries` (`d1m.mjs:215–234`) filters rows to the window **first**, then takes the two newest *remaining* months. Test: series with 2026-06 = 260, 2026-03 = 200, 2025-12 = 210 → picks `["2026-03","2025-12"]`; R-c2 then serves `["2026-06","2026-03"]` → stop. And R0 is `ORDER BY holdings_count LIMIT 40` over `BETWEEN 150 AND 350 OR …` — the 40 *smallest* counts, so a series' newest month is often not among them at all. Any such pick **stops day 1 at R-c2, before C1** (~1.7k rows spent, no ladder measured). It fails closed; it may waste the day. R0 scans the whole header table (≈ 735 rows; ASSESS.DATA A02/D1c) whatever its WHERE/LIMIT, so returning every header costs the same rows_read. → D-4.
2. **XLE/EEM stop when the served months moved** (§6 said re-render). **Agreed.** rows_in for those rungs comes from records for those exact months; a stop is the only answer that keeps the projection honest. Without a stop the C1/C3 rows_in would be guesses.
3. **compare-fund rows_in = a.** Agreed; ratios are compared only within one statement.
5. **M-2 not a separate gate.** **Agreed for day 1.** The R look-ups are bounded at 2 × 50 = 100 rows; the header table has ≈ 735 rows in all (ASSESS.DATA), so per-series header counts are small and the M-2 figure is reported from the ledger after the run. If MEASURE v4 wants it as a gate, it can be a plan value (`stop_at_rows_read` on R-XLE/R-EEM = 4 × header count + 1) with no code change.
6. **R0 `LIMIT 40` for day 2.** Agreed, and it is worse than noted: ascending order makes the 40 rows cluster at the low end, so the ≈ 5k candidates are unlikely to appear at all, **and** it drives F-4 on day 1. → D-4.
7. **`d1-today` before every call.** Agreed. It lags 25–30 min, so within one run the day cap (in-ledger spent) is the binding guard — correct split.
8. **Exposure draft M-S1. F-7:** Exposure statements alias `fund_holdings_monthly` (`c`, `f`, `h`, `t`, `x`, `y`, `z`). SQLite prints an aliased scan as `SCAN h` (local sqlite 3.51: `SCAN h`), so the forbid `SCAN fund_holdings_monthly` cannot see it, and the inner-loop rule ignores an *outer* scan. A full holdings scan in Exposure would pass M-S1. Day 1 is unaffected (unaliased; D1 prints `SEARCH fund_holdings_monthly USING INDEX …`). → before `exposure.json` becomes runnable.
9. **Explain budget 0** → any `rows_read` > 0 stops. Agreed (amendment 4: "at 0 rows"; v2 measured 0 on all 10).

## 6. Further findings
- **F-3 (Control requirement not met "across runs"): the re-run guard, the day cap and every projection are scoped to the `--ledger` directory.** A new directory re-runs every step (shown: same step id ran twice with L1 then L2). Day 2 in a fresh directory gets **no projection from day 1's C3 and no ratio check against it** (shown: a 20× ratio vs day 1 ran, exit 0), and its C5 "largest" gate needs three earlier rungs in that directory. The scratch folder is also cleared on reboot. → D-3.
- **F-6:** `validatePlan` does not require `rows_in` on query rungs; a ladder rung without it has no projection and no ratio check (shown). day1.json sets it everywhere, so day 1 is unaffected.
- **F-8:** the window is checked once, before the call; a call starting at 05:49:59 can run into the enrich window (timeout 180 s). Low (day-1 calls take seconds).
- **F-9 (nit):** `npx wrangler` in `App/ETF Refresh` has no local `package.json`/wrangler, so it resolves as in the v2 run (the npx cache or a global install; non-TTY assumes yes). The wrangler version used is not recorded in the ledger.
- **F-10 (nit):** step ids are unique case-sensitively, but `out/<id>.json` is on a case-insensitive disk.

## 7. Full suites (Control item 6)
- `node --test tools/d1-measure/test/*.test.mjs`: **30/30 pass.**
- `node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs`: **236/236 pass.**
- Corporate Atlas + bonds + Ops + factory: **440 tests, 413 pass, 26 skipped, 1 fail** — `App/Ops/tests/ops-a.test.mjs`, the pre-existing REL.GO M-2 `docs/` mirror check (`App/ma-etf.js` ≠ `docs/ma-etf.js`, differing since DIFF.BUILD; `cmp` confirms). Same counts as the build report and HARDEN; not caused by `69014a0` (`App/ma-etf.js` and `docs/` unchanged vs `d7cf151`).
- `src/` and `ma-etf.js`: **unchanged against `d7cf151`** (empty diff, §0).

## 8. Verdict (Control item 7)
**PASS WITH CONDITIONS.** The design is sound and most enforcements held under attack: transport, one statement, read-only,
rendering of strings, every numeric gate and stop at its edges, unknown fields, the never-wait rule, and the M0 tree format (byte-compatible with v2).
But four holes need code, and the Control requires conditions in the tool or plan file, not prose, so **MEASURE v4 must not
call D1 on `69014a0` as committed.** It runs on a fix commit that carries D-1…D-4, each with a test, with `src/` and `ma-etf.js`
still byte-identical to `d7cf151`. A narrow desk re-review of only that diff (or the Main Lane's own check against these tests) is enough.

**Before MEASURE v4 (day 1) — in the tool or plan file:**
- **D-1 (F-1):** `run` refuses unless the `D1M_TEST_*` hooks are all set (with `NODE_ENV=test`) or none is; every ledger line and the summary record `test_hooks` and `node_env`. Test: clock + d1-today hooks without the wrangler hook → refused, 0 spawns.
- **D-2 (F-2):** `insideRepo` compares `fs.realpathSync.native` paths (it returns the on-disk case on macOS; checked: `…/FR` → `…/fr`). Test: a case-variant path inside the repo is refused and not created.
- **D-3 (F-3):** the plan names its ledger: a new plan field `ledger` (absolute, outside the repo, durable — e.g. under `/Users/navinkumar/Desktop/MeridianAtlas/`, not the session scratchpad), shared by `day1.json`, `day2.json` and `exposure.json`; `run` refuses a `--ledger` that differs. Test: a different `--ledger` → refused, 0 calls.
- **D-4 (F-4, notes 1 and 6):** `r0-pick.sql` returns every header (`SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly`, no WHERE/LIMIT; budget 1,600 unchanged, the scan already reads the whole table), and `pickSeries` uses each series' **two newest months overall**, picking only if both are inside the window. Tests: the out-of-window-newest case is not picked; kit re-render and the no-leftover test stay green.

**Before day 2 / Exposure plans become runnable (not blocking day 1):**
- **D-5 (F-5):** `lit` refuses negative numbers (or emits them in parentheses), and `render` refuses a placeholder directly after an identifier character.
- **D-6 (F-6, optional F-8):** `validatePlan` requires `rows_in` on every query step whose statement has another rung in the plan; optionally refuse a call that starts within 3 minutes (the wrangler timeout) of a blocked window.
- **D-7 (F-7):** Exposure M-S1 must catch aliased holdings scans — e.g. `forbid` entries per alias (`SCAN c`, `SCAN f`, `SCAN h`, `SCAN t`, `SCAN x`, `SCAN y`, `SCAN z` where those name `fund_holdings_monthly`) or a statement-derived alias→table map in `tree.mjs` — plus D1 baselines from an E-day M0.
- **D-8 (optional):** M0 steps also carry `baseline_tree` text (from the canned v2 plans), so a sha stop shows whether it was Bloom-only; record `wrangler --version` once per run.

**MEASURE v4's Control then names:** the fix commit, `tools/d1-measure/plans/day1.json` (its sha256), the `ledger` path in it, and `CLOUDFLARE_ACCOUNT_ID` exported in the session (no `NODE_ENV`/`D1M_TEST_*`).
