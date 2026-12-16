# MA-DEC-D1TOOL — Report (Control v1, Task v1)

```text
RUN:       r-20261216T211026Z-90d7 · interactive Claude Code via LANE_OPENER_v4 · Wed 16 Dec 2026, from 21:10Z
ROLE:      Engineering Lead (tooling)
BASE:      d7cf151eb703813338d9cbae12090b66de1b27b5 (= HEAD = ls-remote origin refs/heads/December-2026 at start)
COMMIT:    69014a083fbfdc6854ec63de63c512f769fd20a0 (one commit, parent d7cf151), pushed; ls-remote origin refs/heads/December-2026 = 69014a08…20a0
OUTCOME:   Built and tested. 0 D1 calls, 0 wrangler calls, 0 HTTP calls, no deploy.
```

## 0. Preconditions and process
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `d7cf151…27b5`.
- LANE_OPENER_v4 `fc17f98b…b707` ✓. Control v1 `1da8dc31…5ffc` ✓, Task v1 `f169348c…ecdc` ✓ (= Status file and Start Approval).
  `dispatch.mjs check`: eligible = [MA-DEC-D1TOOL], running = []. `begin` → `BEGIN MA-DEC-D1TOOL run r-20261216T211026Z-90d7`.
- **All 14 pins match** (checked on disk at start and again on the staged blobs before the commit).
- **`git diff d7cf151 -- "App/ETF Refresh/src" App/ma-etf.js`: empty.** `docs/` unchanged.
- The commit holds **43 paths (33 A, 10 M), all inside `allowed_write_paths`**: 17 under `tools/d1-measure/`, 10 under the kit + `measure-kit.test.mjs`, the D1TOOL Control and Task, and the 14 pinned records. Staged by name; no amend/reset/rebase/pull/force/delete; no subagents. Not committed: this report, Status/board/Tower/factory/LANE_OPENER/CLAUDE.md/Decisions Log.
- The only D1 data used is the MEASURE v2 run's recorded EXPLAIN outputs (scratch, from that run; 0 rows), copied as canned test fixtures (`tools/d1-measure/test/fixtures/d1-plans/`, 5 files).

## 1. What was built
| Path | What |
|---|---|
| `tools/d1-measure/d1m.mjs` | CLI: `run <plan.json> --ledger <dir>`, `dry-run <plan.json> [--show-sql]`. Exit 0 complete, 2 refused before any call, 3 stopped. |
| `tools/d1-measure/render.mjs` | **The one renderer**, shared with the kit: tokenizer, `?N` + bare `?`, literals, leftover/unused/named refusal, re-check, read-only single-statement check. |
| `tools/d1-measure/tree.mjs` | D1 EXPLAIN rows → tree text (MEASURE v2 `tree.txt` format, so its sha256 is comparable), M-S1 rules, baseline compare. |
| `tools/d1-measure/plans/day1.json` | Runnable day-1 plan (24 steps). |
| `tools/d1-measure/plans/day2.json`, `exposure.json` | Drafts, `runnable: false`, inputs listed (`value: null`). |
| `tools/d1-measure/test/` | `d1m.test.mjs` (30 tests), `fake-wrangler.mjs` (mode 755), canned D1 plans, a 3-statement edge-case kit. |
| `App/ETF Refresh/tests/fixtures/measure-d1/build-kit.mjs` | `render`/`lit` now re-exported from `tools/d1-measure/render.mjs`; its own `?N`-only copy removed. |
| `App/ETF Refresh/tests/measure-kit.test.mjs` | + 3 tests: no leftover placeholder in any rendered file; R look-ups name their series; one shared renderer. |

## 2. Each enforcement: code line and test
Lines are in `tools/d1-measure/` at `69014a0`; tests are in `tools/d1-measure/test/d1m.test.mjs` unless marked "kit".

| Control item | Code | Test |
|---|---|---|
| Only command `npx wrangler d1 execute meridian-etf --remote --json --command <sql>` | `d1m.mjs:31` (argv), `:198` (sole spawn: `npx`, or the test double) | "transport: the only command is …" (exact argv recorded by the fake) |
| Source contains no import-API flag | — | "transport: no tool source contains the import-API flag …" (d1m/render/tree; one `spawnSync`, no other child-process call) |
| One statement per call (no `;` before the end) | `render.mjs:116` | "transport: one statement per call …" (unit + CLI refusal with 0 calls) |
| Read-only: SELECT / WITH / EXPLAIN QUERY PLAN; write/schema/txn keywords refused | `render.mjs:111–133` (`:123`, `:130`) | "transport: read-only …" (9 bad forms, DELETE/WITH…UPDATE via CLI with 0 calls; `replace()` allowed) |
| Render `?N` and bare `?` (SQLite numbering) | `render.mjs:53` | "render: ?N and bare ? …"; kit "D1TOOL: the R look-ups name their own series …" |
| Quote string literals | `render.mjs:16–27` (`lit`) | "render: ?N and bare ? …" (`O''Neil`, NaN/null/bool refused) |
| Refuse any leftover placeholder (and missing / unused / named) | `render.mjs:78`, `:84`, `:87` | "render: refuses any leftover placeholder …"; kit "D1TOOL: no rendered file has a placeholder left …" (every rendered file, generated and on disk) |
| Re-check rendered = statement with only literals substituted | `render.mjs:94–104` | "render: re-checks …" (3 tamperings caught) |
| Record sha256 | `d1m.mjs:308` (attempt), `:316` (ledger `sha256`, `statement_sha256`) | "transport: the only command …" (ledger sha = sha256 of the sent SQL) |
| Gate: `CLOUDFLARE_ACCOUNT_ID` set | `d1m.mjs:278` | "gate: CLOUDFLARE_ACCOUNT_ID must be set …" |
| Gate: window (Sunday; 04:00–05:00; 05:50–07:10; 11:40–12:10; 17:40–18:10; 23:50–00:10Z) | `d1m.mjs:42–52`, `:279` | "gate: the window …" (24 boundary times + CLI at 06:30Z and on a Sunday, 0 calls) |
| Gate: `d1-today` below the plan's threshold | `d1m.mjs:287–292` + `d1Today()` `:189–194` (also: `ok`, numeric, today's date; per-step lower threshold) | "gate: d1-today must be below …" |
| Gate: spent + budget ≤ day cap | `d1m.mjs:286` | "gate: spent today + budget ≤ day cap" |
| Gate: projection = previous rung ratio × rows_in; first rung = budget; projection ≤ budget | `d1m.mjs:293–300` | "gate: projection = previous rung ratio × rows_in …" |
| Gate: rows_in ≤ 10 × previous rung | `d1m.mjs:298` | "gate: rows_in ≤ 10 × the previous rung" |
| Gate: "largest" rung only after the ratio held on two rungs in a row | `d1m.mjs:301–305` | "gate: a "largest" rung runs only after …" (blocked at 2 rungs; runs after 3 held) |
| Gate: never re-run a step id in the ledger, across runs | `d1m.mjs:280–282` (ledger + `attempts.jsonl`, written before each call at `:308`) | "gate: never re-run a step id …" (second run, and a crash after the attempt line) |
| Stop: wrangler or D1 error | `d1m.mjs:202–213` (`parseResult`), `:324` | "stop: a wrangler error … or a D1 error stops at once" (5 forms; next step never called; failed call is in the ledger) |
| Stop: rows_written > 0 | `d1m.mjs:325` (also `changes`, `changed_db`) | "stop: rows_written > 0 …" |
| Stop: rows_read > 2 × budget | `d1m.mjs:326` | "stop: rows_read > 2 × budget" (incl. explain budget 0) |
| Stop: ratio rises > 1.5× rung to rung | `d1m.mjs:327` | "stop: ratio rising > 1.5× … — linear passes"; "day1.json: an end-to-end run … super-linear C3 stops there" |
| Stop: M-S1 with the plan's allowlist, Bloom ignored | `tree.mjs:47–75` (`:64` Bloom), `d1m.mjs:335–336` | "stop: M-S1 plan rule hit (recorded D1 plan of H1 …)" — the 4 shipped C1 D1 plans pass, H1's `SCAN x -> SCAN prv_c LEFT-JOIN` stops |
| Stop: comparison against baseline trees when given | `d1m.mjs:337` (sha256, amendment 4), `:338–341` + `tree.mjs:29–35` (text, Bloom ignored) | "stop: plan trees — tree text reproduces the MEASURE v2 sha256s …; Bloom-only differences pass" |
| Stop: any plan-file field it does not understand | `d1m.mjs:80`, `:102`, and `MS1`/`PICK`/`INPUT`/reference key checks (`unknownKeys` `:62`, `checkRef` `:65`, `validatePlan` `:78–157`) | "stop: any plan-file field it does not understand …" (6 forms, 0 calls) |
| Exit non-zero at once; never asks, never waits | `d1m.mjs:366–379` (ledger line, then stop; `catch` writes the summary and rethrows), `:462–465` (exit 3) | every stop test asserts exit 3 and that nothing after the stop was called |
| Ledger JSONL per call (time, step, file, sha256, projection, rows_read, rows_written, duration, running total, d1-today) + summary JSON | `d1m.mjs:315–320`, `:367`; summary `:256–263` | "ledger: refused inside the repo …; one JSONL line per call with every field, plus a summary" |
| Ledger directory inside the repo refused | `insideRepo` `d1m.mjs:178–186`, `:248` (real path, symlinks resolved) | same test (nothing created; repo subfolder refused) |
| Dependent steps: R0-style pick; R-style month look-up; feed later rungs; values recorded | `d1m.mjs:215–235` (pick), `:345–364` (pick output, months, expected months) | "pick: …"; "dependent steps: the R0 pick and the month look-ups feed later rungs …; moved months stop" |
| Test hook only with `NODE_ENV=test` | `d1m.mjs:443–447` | "stop: test-only hooks are refused unless NODE_ENV=test …" (fake never invoked) |
| Kit and tool share one renderer | `build-kit.mjs` re-export | kit "D1TOOL: the kit and the tool share one renderer …"; "render: the tool renders the kit's committed rendered files byte for byte" |
| `day1.json` dry-run | `dryRun` `d1m.mjs:394–439` | "day1.json: dry-run renders every static step (= the kit's files) …"; end-to-end on canned answers (24 calls) |
| Drafts not runnable until inputs are filled | `d1m.mjs:244–247` | "day2.json and exposure.json: drafts …" |

**Mutation check (kit):** the new `measure-kit.test.mjs` run against the `d7cf151` kit (scratch copy of `App/ETF Refresh` at `d7cf151` + this test + the tool): **the 3 D1TOOL tests fail, the 11 existing pass.** They pass at `69014a0`.

## 3. Tests (local; no D1)
- `node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs`: **236/236 pass** (233 + 3 new kit tests), 0 skipped.
- `node --test tools/d1-measure/test/*.test.mjs`: **30/30 pass.**
- Other suites (Ops, Corporate Atlas, bonds, factory): **413 pass, 26 skipped, 1 fail** — `ops-a` "[REL.GO M-2] docs/ mirror … → ["ma-etf.js"]". This is the same pre-existing failure HARDEN and HARDEN.REVIEW recorded (`App/ma-etf.js` ≠ `docs/ma-etf.js` since DIFF.BUILD). This packet must keep `App/ma-etf.js` byte-identical to `d7cf151` and may not touch `docs/`, so it cannot change; the counts are identical to HARDEN's.
- **The tool's evidence against real D1 output:** its tree text reproduces all five MEASURE v2 tree sha256s (report `0b7fc8b2…` §6) from the recorded D1 JSON, and its M-S1 check reproduces v2's verdicts (H1 hit; changes, overlap, compare-fund, compare-pair pass on the 5-pair exemption list).

## 4. Kit re-render (shared renderer)
`node "App/ETF Refresh/tests/fixtures/measure-d1/build-kit.mjs"` → 64 files written; **only the 8 `rendered/R-*.sql` changed** (README, ladder, statements and the other 48 rendered files are byte-identical). At `d7cf151` all 8 were sha256 `1192aa92518732ad2c0ef31961ecc3faf4da0c18df935cc627bc888e819d745e` (two bare `?`, no series).

| File | sha256 at `69014a0` |
|---|---|
| `rendered/R-AGG.sql` | `dcb66872e164b4a0d2138c0f7021ac44e1c5d1ee445f5b17cef16fdac01926ab` |
| `rendered/R-AVEM.sql` | `25c59129b2f10f08809ad94e547f7cd7d0380e862aa4f1c1e3f701c0462ff838` |
| `rendered/R-BND.sql` | `8774b201bdcd2141cef6b1ae0e6bd5407df35eb0492c7e11790d7e61af0d851b` |
| `rendered/R-BNDX.sql` | `bd7cd4ae32046a4ea04b870dbc0317f4d413da4ce2597f341e9d2abcba8d7701` |
| `rendered/R-EEM.sql` | `41b3820e4380495d635419b0148a38ab2f05848826ee58cbce01e5ef2b7cf32d` |
| `rendered/R-IVV.sql` | `1618b4ae3a133808c7d71ca799fea8498226d5a78fd141a6ff828cb7f7bbe47d` |
| `rendered/R-VOO.sql` | `7b0a4aed65bee44770f56b8d17d707c113cb902f846a486ead6dc3e5b7613efe` |
| `rendered/R-XLE.sql` | `e6fa748005295eb570256daa939a04dab00336aac86f1a97f52516f2624ca503` |

Each is `statements/resolve-months.sql` with `'<series>'` for the first `?` and `2` for the second (tested).

## 5. Dry-run of `plans/day1.json`
Plan sha256s: `day1.json` `3b5a76a38e63b77025005162a7ece28fd19e700127f2a6876bab19e7cfa73668`, `day2.json` `8699148867ac0f9a038e5fd4162082a5c02fe9e8ca30206e8395c3831cd506e6`, `exposure.json` `b2fbbf9bb6fb6b4dec6e162c7d54dfdfc39bc4e4accade9d1eaf6f8b417612fb`.
Output of `node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/day1.json` (empty environment: no hooks, no account id; sha256 of the output `b3de976c…03da`). The `--show-sql` form (every rendered statement in full, 493 lines, sha256 `f5bebef0…4a33`) is reproducible with the same command. "= kit rendered/…" means the tool's text plus `;\n` is byte-identical to that committed kit file. C1/C3 query rungs are a PREVIEW with the expected months; at run time they render from the look-up result (and the run stops if the months moved). R-c2 and C2 wait for the R0 pick.

```text
d1m dry-run — plan day1 (sha256 3b5a76a38e63b77025005162a7ece28fd19e700127f2a6876bab19e7cfa73668)
kit App/ETF Refresh/tests/fixtures/measure-d1 · day cap 1,000,000 rows · d1-today must be < 2,500,000 · runnable: yes
command per call: npx wrangler d1 execute meridian-etf --remote --json --command <sql>
gates before every call: CLOUDFLARE_ACCOUNT_ID set · window (not Sunday; not 04:00–05:00, 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z) · step id not in the ledger · d1-today below the threshold · spent today + budget ≤ day cap · projection ≤ budget · rows_in ≤ 10 × previous rung · largest rung only after two held rungs
stops after every call: wrangler/D1 error · rows_written > 0 · rows_read > 2 × budget · ratio > 1.5 × previous rung · M-S1 hit (explain; forbid ["SCAN fund_holdings_monthly","CORRELATED"]; inner-SCAN allow ["fits -> x","fits -> sh","fits -> ca","fits -> h","fits -> pr"]; Bloom notes ignored) · baseline tree differs · step stop rules

M0-C1-changes  [explain] changes.sql (sha256 933ce915c0b89b32…)  params ("S000006410", "2026-06", "2026-03", 20001, 20000, 40001, 40000)
    rendered: sha256 4182548806befe70515c955faefffea4827fad73591722d6a4b562c7e259ccb1 · 3186 bytes · no placeholder left · read-only, one statement · = kit rendered/C1-changes.explain.sql (+ ";\n")
    gates: budget 0 · rows_in — · plan tree must equal 0ec4d08af50c285c…
M0-C1-overlap  [explain] overlap.sql (sha256 df01f12a0a39585c…)  params ("S000006410", "2026-06", "S000006410", "2026-03", 20001, 20000, 40001, 40000)
    rendered: sha256 cefb93b2c9514a6c1d6ce2f8883fda253b960ed32db29f5609f3e2198a1d8c6f · 3225 bytes · no placeholder left · read-only, one statement · = kit rendered/C1-overlap.explain.sql (+ ";\n")
    gates: budget 0 · rows_in — · plan tree must equal 32f0403164c3fc7e…
M0-C1-compare-fund  [explain] compare-fund.sql (sha256 4f170d5e295aedc4…)  params ("S000006410", "2026-06", 20001, 20000)
    rendered: sha256 b30b95f0df38e9fccc449b0a573375d34f403a1df929b879772bf7b152e45a90 · 1285 bytes · no placeholder left · read-only, one statement · = kit rendered/C1-compare-fund.explain.sql (+ ";\n")
    gates: budget 0 · rows_in — · plan tree must equal 178b23b4fce8da92…
M0-C1-compare-pair  [explain] compare-pair.sql (sha256 b731bc7947fa09ba…)  params ("S000006410", "2026-06", "S000006410", "2026-03", 20001, 20000, 40001, 40000)
    rendered: sha256 92a06715d8c68c4150eac4fa0294aa876e62c45366aaa9348728dcb61c553f74 · 1631 bytes · no placeholder left · read-only, one statement · = kit rendered/C1-compare-pair.explain.sql (+ ";\n")
    gates: budget 0 · rows_in — · plan tree must equal 5fe900021acf33ed…
M0-C3-changes  [explain] changes.sql (sha256 933ce915c0b89b32…)  params ("S000004266", "2026-02", "2025-11", 20001, 20000, 40001, 40000)
    rendered: sha256 9de85a93968b35754485317c5c8f2f37322a00b4239a556a27a33eed1f580b3d · 3186 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-changes.explain.sql (+ ";\n")
    gates: budget 0 · rows_in — · plan tree must equal 0ec4d08af50c285c…
M0-C3-overlap  [explain] overlap.sql (sha256 df01f12a0a39585c…)  params ("S000004266", "2026-02", "S000004266", "2025-11", 20001, 20000, 40001, 40000)
    rendered: sha256 5d0c08f557a0b842cbf702531d82f6c5d841c1e0eb579f30c943715643c1fe1a · 3225 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-overlap.explain.sql (+ ";\n")
    gates: budget 0 · rows_in — · plan tree must equal 32f0403164c3fc7e…
M0-C3-compare-fund  [explain] compare-fund.sql (sha256 4f170d5e295aedc4…)  params ("S000004266", "2026-02", 20001, 20000)
    rendered: sha256 08155878adab1ab758999f121832178d0598f234143839ff359989b1f1b46870 · 1285 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-compare-fund.explain.sql (+ ";\n")
    gates: budget 0 · rows_in — · plan tree must equal 178b23b4fce8da92…
M0-C3-compare-pair  [explain] compare-pair.sql (sha256 b731bc7947fa09ba…)  params ("S000004266", "2026-02", "S000004266", "2025-11", 20001, 20000, 40001, 40000)
    rendered: sha256 dfecc778e7355a999c141b8dfbe50485170e2fe5b1851c09c7db7c20463928d4 · 1631 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-compare-pair.explain.sql (+ ";\n")
    gates: budget 0 · rows_in — · plan tree must equal 5fe900021acf33ed…
R0  [query] r0-pick.sql (sha256 6dfb8eb054aee8a5…)  params ()
    rendered: sha256 60fcbd1abd9fc580b0a43557b4a008b057deaafa85ba0584815ee9666af00092 · 187 bytes · no placeholder left · read-only, one statement · = kit rendered/R0.sql (+ ";\n")
    gates: budget 1,600 · rows_in — · pick c2: series with two months in [150,250], rows_in ≤ 510, rows_in nearest 500
R-XLE  [query] resolve-months.sql (sha256 5df3eb7ea10d33d8…)  params ("S000006410", 2)
    rendered: sha256 e2473a864685d93934b738fe595647cb6fe99f0014164a78b673246cecd5d7d3 · 298 bytes · no placeholder left · read-only, one statement · = kit rendered/R-XLE.sql (+ ";\n")
    gates: budget 50 · rows_in — · months → XLE (must equal ["2026-06","2026-03"])
R-EEM  [query] resolve-months.sql (sha256 5df3eb7ea10d33d8…)  params ("S000004266", 2)
    rendered: sha256 78cafc5ba251dd8a3bb6abdd9427da1de99d101c7ecee07559ee2a56bd1e81c0 · 298 bytes · no placeholder left · read-only, one statement · = kit rendered/R-EEM.sql (+ ";\n")
    gates: budget 50 · rows_in — · months → EEM (must equal ["2026-02","2025-11"])
R-c2  [query] resolve-months.sql (sha256 5df3eb7ea10d33d8…)  params ({c2.series_id}, 2)
    rendered: DEFERRED — params[0] = {"$":"c2.series_id"} is not known yet; rendered and checked at run time
    gates: budget 50 · rows_in — · months → c2served (must equal {c2.months})
C1-changes  [query] changes.sql (sha256 933ce915c0b89b32…)  params ("S000006410", {XLE.months.0}, {XLE.months.1}, 20001, 20000, 40001, 40000) — PREVIEW with the expected months; rendered again from the look-up result at run time
    rendered: sha256 bbc5474e180788e599ba8120be111094fa160dba5755cbf22c10fbe43e244ef6 · 3167 bytes · no placeholder left · read-only, one statement · = kit rendered/C1-changes.sql (+ ";\n")
    gates: budget 3,000 · rows_in 51 · projection = previous rung ratio × rows_in (first rung: budget) · stop if rows_read ≥ 1301
C1-overlap  [query] overlap.sql (sha256 df01f12a0a39585c…)  params ("S000006410", {XLE.months.0}, "S000006410", {XLE.months.1}, 20001, 20000, 40001, 40000) — PREVIEW with the expected months; rendered again from the look-up result at run time
    rendered: sha256 bd5111ff05c318e8f7e4a1d51d73a1ab952734e0d95ae4da81a6cfd6620dc65a · 3206 bytes · no placeholder left · read-only, one statement · = kit rendered/C1-overlap.sql (+ ";\n")
    gates: budget 3,000 · rows_in 51 · projection = previous rung ratio × rows_in (first rung: budget)
C1-compare-fund  [query] compare-fund.sql (sha256 4f170d5e295aedc4…)  params ("S000006410", {XLE.months.0}, 20001, 20000) — PREVIEW with the expected months; rendered again from the look-up result at run time
    rendered: sha256 f6e87a7911749bc7a61d34de67bdb99969c53ab40f7db16f11f142446b77f5da · 1266 bytes · no placeholder left · read-only, one statement · = kit rendered/C1-compare-fund.sql (+ ";\n")
    gates: budget 3,000 · rows_in 25 · projection = previous rung ratio × rows_in (first rung: budget)
C1-compare-pair  [query] compare-pair.sql (sha256 b731bc7947fa09ba…)  params ("S000006410", {XLE.months.0}, "S000006410", {XLE.months.1}, 20001, 20000, 40001, 40000) — PREVIEW with the expected months; rendered again from the look-up result at run time
    rendered: sha256 43cb2b32fa90cbc51f4931be80c68367dd66c1e9398d5e5c6aac1350967ede3c · 1612 bytes · no placeholder left · read-only, one statement · = kit rendered/C1-compare-pair.sql (+ ";\n")
    gates: budget 3,000 · rows_in 51 · projection = previous rung ratio × rows_in (first rung: budget)
C2-changes  [query] changes.sql (sha256 933ce915c0b89b32…)  params ({c2.series_id}, {c2.months.0}, {c2.months.1}, 20001, 20000, 40001, 40000)
    rendered: DEFERRED — params[0] = {"$":"c2.series_id"} is not known yet; rendered and checked at run time
    gates: budget 30,000 · rows_in {c2.rows_in} · projection = previous rung ratio × rows_in (first rung: budget)
C2-overlap  [query] overlap.sql (sha256 df01f12a0a39585c…)  params ({c2.series_id}, {c2.months.0}, {c2.series_id}, {c2.months.1}, 20001, 20000, 40001, 40000)
    rendered: DEFERRED — params[0] = {"$":"c2.series_id"} is not known yet; rendered and checked at run time
    gates: budget 30,000 · rows_in {c2.rows_in} · projection = previous rung ratio × rows_in (first rung: budget)
C2-compare-fund  [query] compare-fund.sql (sha256 4f170d5e295aedc4…)  params ({c2.series_id}, {c2.months.0}, 20001, 20000)
    rendered: DEFERRED — params[0] = {"$":"c2.series_id"} is not known yet; rendered and checked at run time
    gates: budget 30,000 · rows_in {c2.holdings.0} · projection = previous rung ratio × rows_in (first rung: budget)
C2-compare-pair  [query] compare-pair.sql (sha256 b731bc7947fa09ba…)  params ({c2.series_id}, {c2.months.0}, {c2.series_id}, {c2.months.1}, 20001, 20000, 40001, 40000)
    rendered: DEFERRED — params[0] = {"$":"c2.series_id"} is not known yet; rendered and checked at run time
    gates: budget 30,000 · rows_in {c2.rows_in} · projection = previous rung ratio × rows_in (first rung: budget)
C3-changes  [query] changes.sql (sha256 933ce915c0b89b32…)  params ("S000004266", {EEM.months.0}, {EEM.months.1}, 20001, 20000, 40001, 40000) — PREVIEW with the expected months; rendered again from the look-up result at run time
    rendered: sha256 418181a4488f92feccab9705e04f55c67d57518907b62531853187c4e3c4ada2 · 3167 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-changes.sql (+ ";\n")
    gates: budget 150,000 · rows_in 2475 · projection = previous rung ratio × rows_in (first rung: budget)
C3-overlap  [query] overlap.sql (sha256 df01f12a0a39585c…)  params ("S000004266", {EEM.months.0}, "S000004266", {EEM.months.1}, 20001, 20000, 40001, 40000) — PREVIEW with the expected months; rendered again from the look-up result at run time
    rendered: sha256 73eefdee9697344a36d29eba7a3b88d7efdac10202c80b399de2f3890a83aa8a · 3206 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-overlap.sql (+ ";\n")
    gates: budget 150,000 · rows_in 2475 · projection = previous rung ratio × rows_in (first rung: budget)
C3-compare-fund  [query] compare-fund.sql (sha256 4f170d5e295aedc4…)  params ("S000004266", {EEM.months.0}, 20001, 20000) — PREVIEW with the expected months; rendered again from the look-up result at run time
    rendered: sha256 eb439ec79439fc08db9567734dfaf6d973afed3433ebb6fc1acc8848cdbbebc3 · 1266 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-compare-fund.sql (+ ";\n")
    gates: budget 150,000 · rows_in 1231 · projection = previous rung ratio × rows_in (first rung: budget)
C3-compare-pair  [query] compare-pair.sql (sha256 b731bc7947fa09ba…)  params ("S000004266", {EEM.months.0}, "S000004266", {EEM.months.1}, 20001, 20000, 40001, 40000) — PREVIEW with the expected months; rendered again from the look-up result at run time
    rendered: sha256 36506e2b1fe6a59da4e8b2b57b9727cf09154365f48190069da627501d15d4e8 · 1612 bytes · no placeholder left · read-only, one statement · = kit rendered/C3-compare-pair.sql (+ ";\n")
    gates: budget 150,000 · rows_in 2475 · projection = previous rung ratio × rows_in (first rung: budget)

planned maximum (every step at budget): 733,750 rows ≤ day cap 1,000,000
```

Drafts (`dry-run` second line):
- `day2.json`: runnable NO (draft); unfilled inputs: c4_series, c4_months, c4_month_new, c4_month_old, c4_rows_in, c4_rows_new, c4_budget_changes, c4_budget_overlap, c4_budget_compare_fund, c4_budget_compare_pair, c5_budget.
- `exposure.json`: runnable NO (draft); unfilled inputs: e1_tc, e2_tc, e3_tc, e2_budget, e3_budget.

## 6. Notes for the reviewer (design choices within the Control; none changes shipped SQL)
1. **C2 pick window is [150, 250] per month, rows_in nearest 500, ≤ 510.** This keeps every C2 rung within the 10× rows-in gate from C1 (changes/overlap/pair 51 → ≤ 510; compare-fund 25 → ≤ 250). The pick takes a series' **two newest R0 months** and their `holdings_count`, so rows_in is exact; R-c2 must then return those same two months, or the run stops.
2. **XLE / EEM month look-ups stop if the served months moved** (HARDEN §6 said "re-render"). rows_in for those rungs come from committed records for those specific months; with other months rows_in would be unknown, so the tool stops rather than guess.
3. **rows_in for compare-fund is a (one month read), not a + b.** Ratios are compared within one statement only, so this is consistent per ladder.
4. **M0 baselines are the MEASURE v2 D1 tree sha256s** (Control v3 amendment 4: any change → stop). An exact-sha comparison cannot ignore Bloom notes; the text-baseline form (also built and tested) does. D1-vs-D1 Bloom notes were deterministic in v2 (C1 = C3 trees).
5. **M-2 (EXISTS-probe rows > 4 × the series' header count) is not a separate gate.** The header count is not known before the call; the R steps are bounded by 2 × budget (100 rows), and their rows_read are in the ledger for the M-2 report.
6. **R0 for day 2:** `r0-pick.sql` is `ORDER BY holdings_count LIMIT 40` over both windows, so if more than 40 headers have 150–350 rows it returns **no ≈ 5k rows**. Day 2's C4 inputs may then need another source. Recorded in `day2.json` inputs; the kit SQL is unchanged.
7. **`d1-today` is read before every call** (one anonymous GET to `meridian-ops…/api/ops/cf/d1-today`, 0 D1). Its date must be today (UTC); it lags 25–30 min.
8. **Exposure draft M-S1:** the lm EXISTS probe is allowed via `correlated_allow: ["idx_holdings_status_series_month"]`; gate scans `agg -> hit`, `tcn -> tc`. These are from HARDEN.REVIEW §3 local plans, not yet seen on D1.
9. Explain steps have budget 0, so any rows_read > 0 on an EXPLAIN stops (2 × 0).

## 7. What this run did not do
- No D1 call, no wrangler call, no HTTP (not even `d1-today`), no deploy, no switch flip.
- No change to `App/ETF Refresh/src/`, `App/ma-etf.js` or `docs/`.
- No `.env*`, secrets, Status, board, Tower, factory, LANE_OPENER, `CLAUDE.md` or Decisions Log.
- No subagents.
