# MA-DEC-REHEARSAL — Report (pre-rehearsal fixes C1, C2, N-a–N-e, and the offline rehearsal on `39b2c73`)

```text
PACKET:     MA-DEC-REHEARSAL · Control v1 fa0d8438…3170 · Task v1 b4017ab0…dee2 (both match _Status.json)
RUN:        r-20261206T194655Z-59f0 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified) · Sun 6 Dec 2026
EXECUTED:   Engineering Lead (Ops/Tech-Ops view)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD = ls-remote origin = 8c363cd26fd70d0d4025b96030bc2612152f796f
            all 7 Task pins match (Decisions Log 36927d94…, PREP.REVIEW Control c212a42f…, Report c8195036…,
            Status 4388c628…, Task 4e27c33c…, PREP Report 4728ec46…, PREP Status 062d63e8…)
STEP A:     commit 39b2c73d8893d60df48ed717bca045a0de2ce48a (parent 8c363cd), pushed; ls-remote origin = 39b2c73
STEP B:     R1, R2, R4, R5, R7, R11, R12, R13 on 39b2c73 — ALL PASS. No item needs a code change.
VERDICT:    Rehearsal (offline part) PASSED. 11 text corrections proposed for the release packet (§3), none blocking.
```

## 1. Step A — fixes (commit `39b2c73`, pushed)

| Item | Change | Proof |
|---|---|---|
| **C1** | `App/Corporate Atlas/tests/firds-ops-seed.test.mjs`: the review §1.4 text inserted verbatim before `const ra2 = runSeed(a), rb2 = …` (two comment lines + `await new Promise(r => setTimeout(r, 1050 - (Date.now() % 1000)));`). sha256 `51a9ba2a…` | **15 isolated runs, 15 pass, 0 fail** (`node --test` on the file alone, 6–8 s each; "[writes unchanged]" 2.5–3.2 s). Review baseline without the fix was 3/12 fail |
| **C2** | Runbook §1.4: the two `node --test <dir>/` lines replaced by the review §4.2 glob lines; line 148 replaced by the review's text | R1 below runs exactly these lines: 105/105, 127 pass + 26 skip |
| **N-a** | S4.2: "→ **D1R**" → "→ **D1Q**, i.e. `--command`" (now matches the command `D1Q "…delete.sql"`) | text |
| **N-b** | S11 check: whole file is fine with C1; the `--test-name-pattern 'installer path'` form kept as the fallback for a tree without C1 | text |
| **N-c** | S15-lite: added the S0.8 R0 read `D1R "SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset\`'"` so the `offset_*` pass line can be checked | text |
| **N-d** | D-7 reworded: Thu 10 runs on the weekly reset (Wed 9 08:00, DML-1206-6); the reset credit was used Sun 6 (DML-1206-9); **no 22:00 credit deadline**. The 22:00 credit references removed from §0 lane block (S18), S17, the S18 heading and the §8.2 fallback row. (The review allowed keeping 22:00 as a working deadline; the Control said remove it — followed the Control.) The 22:00 London health-check sweep lines (§5.1, §8.2 rows 22/§5.1) are unrelated and unchanged | `grep credit\|before 22:00` → only D-7 and the §8.2 row, both stating "no credit deadline" |
| **N-e** | `App/Ops/tests/registry-days-f2.test.mjs`: two cases — (1) re-apply leaves `updated_at` untouched (sentinel value set after the first apply); (2) rollback restores a **non-canonical** pre-image (`{ "kind": "cf_cron",  …` with spaces/newlines) byte for byte. sha256 `06f47fb5…` | 11/11 pass. Mutations on scratch copies: **A1** caught by case 1; **R2** and **R3** caught by case 2 (each fails exactly the new case; the only other failure in scratch, `registry-sync`, fails identically on an unmutated scratch copy because it needs the repo tree) |

Committed with explicit paths (no `-A`): the 2 test files, the runbook, the REHEARSAL Control/Task, and the 7 pinned Main Lane records unedited. Not committed: `MA-DEC-REHEARSAL_Status.json`, `STATUS_BOARD.md`, `control-tower.html`, `transitions.jsonl` (dispatcher/Main Lane files), `_to_delete/`, `13F Seed/gleif-seed.js`.

## 2. Step B — offline rehearsal on `39b2c73`

All with `WRANGLER_SEND_METRICS=false`; dry-run outdir and harnesses under the session scratchpad (outside the repo). No D1 (remote or `--local`), no Cloudflare call except R11 `whoami`. Working tree after Step B: only the dispatcher's three files modified, as before; no `.wrangler/` change (the three existing ignored `.wrangler/` dirs have no file newer than this run).

| # | Command (as run) | Result | Pass | Time |
|---|---|---|---|---|
| **R1** | §1.4 exactly as now written (Ops loop; ETF+UIT globs; Corporate Atlas glob; `tools/factory/test`; boost with `BOOST_RUNNER`) | Ops loop 24 files, 0 FAIL — `ops-a` **41/41**, `ops-secure` 89/89, `patch-rel` 8/8, `registry-days-f2` 11/11, `preflight-f1` 6, `preflight2-n4` 5, `jobs-registry-cases` 16, rest ALL PASSED. ETF+UIT **105/105** (`uit-build` 13/13 alone; `holdings-days`, `holdings-cursor` inside). Corporate Atlas 153: **127 pass, 26 skip, 0 fail** (`fi-009-worker` 133/133 in the repo tree; `firds-ops-seed` green, prints `installed FIRDS agent runs: firds-local-seed.mjs (old path)` — correct before S11). Factory **63/63**. Boost **207 passed, ALL PASSED** | PASS | ≈ 2.5 min (Ops loop 63 s, ETF 2 s, CA 6 s, factory 19 s, boost 58 s) |
| **R2** | `"$W" deploy --dry-run --outdir <scratch>/dry/<worker> -c <toml>` × 5; then `grep -A1 '^\[triggers\]'` / `'^\[observability\]'` | proxy 97.08 KiB (gz 21.07): `env.DB`. entities-api 81.97 KiB (gz 21.60): `env.DB`. ops 161.51 KiB (gz 42.17): `env.DB` + 14 vars, no routes. enrich 35.89 KiB (gz 9.91): `env.DB`, **`env.OPS (meridian-ops)`**, `OPS_INGEST_URL`, `OPS_EMITTER`, `OPS_D1_TODAY_URL`. holdings 36.29 KiB (gz 10.54): `env.DB`, `OPS_INGEST_URL`, `OPS_EMITTER`. Toml: enrich `crons = ["0 6 * * *", "50 6 * * *"]`, `[observability] enabled = true`; holdings `crons = ["0 4 * * sun,wed,fri"]`, `[observability] enabled = true`. Every run ended `--dry-run: exiting now.` | PASS | ≈ 2 s |
| **R4** | `node generate-docs.mjs --dry-run`; `cmp` each of the 11 files vs `App/` and `docs/`; `diff -rq <dry> docs`; stamp count | 11/11 byte-identical to `App/` and to `docs/`; `diff -rq` only `Only in docs: .nojekyll`; `App/index.html` 9 × `rel-20261210`, 0 × `rel-20261127`; no `docs/`/`App/` change | PASS | < 1 s |
| **R5** | `node --test` `hld-cost-migration`, `hld-uit-link`, `jobs-registry-cases`, `registry-days-f2` | **39/39**. Coverage map: every S4 (`ma-dec-hld-cost-0…3`, rollback), S7 (`ma-dec-hld-uit-link-1…3`, rollback), S8 (`registry-2026-12-jobs-*`, `-holdings-days-*`) and S12 (`cases-2026-12-cleanup-*`; apply rendered by `tools/case-cleanup.mjs`) file is loaded by one of the four tests. The `wrangler d1 execute --local` variant not used (the runbook prefers node:sqlite) | PASS | 1 s |
| **R7** | `bash -n` both installers; `plutil -p` both plists; zone; 002b map existence | both `bash -n` OK. FIRDS plist: `"/usr/local/bin/node" firds-local-seed.mjs` (old path), Weekday 0 Hour 11 Minute 0, no `OPS_TRIGGER` (old installer). Boost plist: `"/usr/local/bin/node" entities-enrich-boost-run.mjs` (old path), `OPS_TRIGGER => launchd`, hours 11 and 17 at :50. `/etc/localtime` → `Europe/London` (GMT). Boost pause flag present. `ops-ingest-keys.canonical-map.002b.json` **exists** — not opened (Control); the **7-entry count is the Founder's check** | PASS (Founder count open) | < 1 s |
| **R11** | `"$W" whoami`; `jq --version`; `curl --version`; push rights | OAuth login; scopes include `workers_scripts (write)`, `d1 (write)`, `account (read)`, `pages (write)`. wrangler 4.96.0. jq 1.7.1, curl 8.7.1. Push rights proven by the Step A push (`8c363cd..39b2c73`) | PASS | 3 s |
| **R12** | Records check | Runbook reviewed by MA-DEC-GOLIVE.PLAN.REVIEW (CLOSED) and the fold-in checked by MA-DEC-GOLIVE.PREP.REVIEW (CLOSED, DML-1206-10); its conditions C1/C2 and notes N-a–N-e are now in (`39b2c73`) | PASS | — |
| **R13** | Scratch harness (node:sqlite, lane form: S4 checks one statement per D1R; S7/S8/S12 checks as D1Q = full-line comments stripped, one result set per statement; output in wrangler `--json` shape) | S4.1 1a/1b/1c: 6/6/6 rows (`series_id, report_month`; full header; `key, value`). S4.2 delete as one `--command`: `changes` 6. S4.3 3a n 0, **3b (rendered from 1a)** n 0, 3c 6 keys = 1c. S7.1 P1 `n 4, nulls 4`; P2 4 rows DIA/MDY/QQQ/SPY `series_id` NULL with `entity_id, source, created_at`; P3 n 4; P4 n 0; P5 `name, sql` (autoindex only). S7.3 apply `changes` 4. S7.4 Q1 n 4; Q2 row-for-row with keys; Q3 4 rows n 1; Q4 result set present. S8.1 JOBS pre: 18 rows with `needs_change`, `applied_events`; `firds_observed_since_if_applied_now` = `2026-12-13T10:30:00Z`. S8.5 JOBS post: 18 rows all `done 1, events 1`; DAYS F2 post: `exprs ["0 4 * * sun,wed,fri"], done 1, events 1, rollback_events 0`. S12 pre: `grp, expected_1dec, n, case_refs` + `case_ref, dedupe_key, status`; post: `grp, status, resolution, n` | PASS — every EXPECT visible | < 1 s |

Not run here (as the Control says): **R3, R6, R9, R10** (Cloudflare API / remote D1 reads; Mon 7 – Wed 9, Main Lane/lane, not Sunday) and **R8** (Founder walk-through, timed).

## 3. Deviations from the runbook text, with proposed corrections (for the release packet; runbook not edited in Step B)

| # | Where | Deviation | Proposed correction |
|---|---|---|---|
| X1 | §0 M1 rule, line 50 | Still says the gated single-statement applies (S4.2 delete, S7.3 link apply, S7 link rollback) run as **D1R "$(…)"**; their commands are `D1Q "<file>"`. Same class as N-a; M1 itself holds (both are `--command`) | "runs as **D1Q <file>** (one statement, `--command`)" |
| X2 | S4.3 / file `ma-dec-hld-cost-3-postcheck.sql` | 3b is a commented-out template: the file is 2 statements. Correct under the runbook's "one D1R per statement" with 3b rendered by hand; under D1Q of the file it would be **silently absent** | Give the rendered 3b command in S4.3: `D1R "SELECT COUNT(*) AS n FROM fund_snapshot_monthly WHERE (series_id, report_month) IN (VALUES <6 pairs from 1a>)"` and add "never D1Q this file" |
| X3 | R2 pass list | enrich shows a third var, `OPS_D1_TODAY_URL` (PREFLIGHT F3), not named; ops' 14 vars not listed | Name enrich's three vars; for ops "`env.DB` + the 14 `OPS_*`/`CF_*` vars, no routes" |
| X4 | R2 | `--outdir "$GL/dry/<worker>"`: used a scratch dir per the Control; same effect | none (either location is outside the repo) |
| X5 | R4 | "`diff -r` against `App/`'s 11 files" — a literal `diff -r <dry> App` lists every `App/` subfolder | "`for f in <dry>/*; do cmp "$f" "App/${f##*/}" && cmp "$f" "docs/${f##*/}"; done`; `diff -rq <dry> docs` → only `.nojekyll`" |
| X6 | R1 / §1.4 | The Ops loop already runs `boost-heartbeat-resilience.mjs` (without `BOOST_RUNNER`; ALL PASSED); the separate `BOOST_RUNNER=…` line runs it again (58 s) | Skip it in the loop (`*boost-heartbeat-resilience.mjs) continue;;`) so it runs once, with `BOOST_RUNNER` |
| X7 | R1 expectations | `firds-ops-seed` prints `(old path)` before S11 — correct, but the §1.4 expectation line does not say which path to expect at S0.3 | Add "S0.3: `(old path)`; after S11: `(new path)`" |
| X8 | R7 | The 002b map's 7-entry count needs the file opened — the Founder's check, not done | Keep as a Founder item; add to R8's list |
| X9 | S7.1 P5 | Reads `sqlite_master`; locally only the autoindex is listed. Whether remote D1 shows the same set (and allows the read) can only be seen remotely | Run P5 once in R6 (read-only, Mon–Wed) |
| X10 | N-d vs review | Review said "the 22:00 target can stay as a working deadline"; the Control said remove it — removed | Main Lane to confirm; if a working deadline is wanted, add one without the credit wording |
| X11 | §1.4 line 148 (C2 text) | "Until then, re-run the file alone" now refers to a tree without C1 only | Optional: drop the sentence once `39b2c73` is the release HEAD |

## 4. What remains for Mon 7 – Wed 9

- **R3** — `"$W" deployments list` for the 6 Workers vs S0.4 targets (Cloudflare API read).
- **R6** — EXPLAIN E1–E3 once (remote D1, 0 rows read); add S7.1 P5 (X9).
- **R9** — budget inputs (D1 metrics last 7 days by weekday; expbf heartbeats Tue 8 / Wed 9; Thursday `W0`/`R0`).
- **R10** — Sun 6 holdings run (old code) recorded as the baseline, read-only D1 on Mon 7.
- **R8** — Founder walk-through of §2 in the §0 order, timed (≤ 3 h from 07:15Z), plus the 002b map 7-entry count (X8).
- Release packet (Wed 9): fold in X1–X3, X5–X7 (text only); rehearsal HEAD for S0.1 is `39b2c73` unless the release packet adds a commit.

## 5. Non-actions

- No remote or `--local` D1; no deploy (dry runs only); no deployments/tail/secret; `whoami` only as R11.
- No `.env*` read; the 002b map checked for existence only; `13F Seed/gleif-seed.js` and `_to_delete/` not opened.
- No LaunchAgent install/uninstall (R7 was `bash -n` and `plutil -p` only); no Pages settings; no source-code change.
- No Status / board / Tower / LANE_OPENER / config edit; Main Lane records committed unedited as pinned. No amend, reset, rebase, pull, force, delete; no subagents.
- Scratch: C1 TAPs, mutation copies, dry-run bundles, R13 harness under the session scratchpad.
