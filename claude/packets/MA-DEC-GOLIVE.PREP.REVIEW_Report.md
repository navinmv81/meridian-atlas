# MA-DEC-GOLIVE.PREP.REVIEW — Report (independent review of `8c363cd`: release prep, runbook v2, FIRDS test decision)

```text
PACKET:     MA-DEC-GOLIVE.PREP.REVIEW · Control v1 c212a42f…7010 · Task v1 4e27c33c…e70e (both match _Status.json)
RUN:        r-20261206T163730Z-adaa · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified) · Sun 6 Dec 2026
EXECUTED:   Independent reviewer (Ops/Tech-Ops + Entities PL view; did not build MA-DEC-GOLIVE.PREP)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD = origin/December-2026 = 8c363cd26fd70d0d4025b96030bc2612152f796f
            pins: Decisions Log c7bd98e8…923f, PREP report 4728ec46…833c, PREP Status b6d4a9a4…dbd — all match
VERDICT:    PASS_WITH_NOTES — Thu 10 is not blocked. Two conditions before the rehearsal (C1, C2), both text/test only.
```

## 0. Summary

| Q | Topic | Result |
|---|---|---|
| 4 | `firds-ops-seed` "[writes unchanged]" | **Test defect, not a seed defect. Does not block Thu 10.** Same-second re-run; proven both ways (§1). Fix: one line in the test (C1) |
| 1 | P1–P8 | **PASS** — every item matches PLAN.REVIEW §6; stamps consistent; mirror exact; toml diff only `[observability]`; pipeline sha unchanged |
| 2 | DAYS F2 SQL (P7) | **PASS_WITH_NOTES** — SQL correct, both P7c fixes present, post-check one statement, rollback exact (also for a non-canonical pre-image). Test is real (4/8 reviewer mutations caught); the 4 survivors are equivalent on today's data — two test gaps (N-e) |
| 3 | Runbook v2 | **PASS_WITH_NOTES** — M1, M2, M3, N1–N7, the 31 date lines and the Founder-first order are in; 14 steps sampled end to end. §1.4 Node 24 fix text given (C2); 4 small text notes |
| 5 | Rehearsal readiness | R1 **fails as written** on this Mac (Node 24 dir args, C2) and is ≈ 25 % flaky on `firds-ops-seed` (C1). Nothing else found that fails R1–R13 on `8c363cd` |

**Go-live conditions (all before R1 of the rehearsal):**
- **C1 — FIRDS test fix** (§1.4 below): land the one-line wait in `App/Corporate Atlas/tests/firds-ops-seed.test.mjs` (a test-only change; no seed, Worker or front-end file). If it is not landed, S0.3 ("any red → STOP") and S11 can stop the go-live on a ≈ 25 % false red; the fallback is to run S11's check with `--test-name-pattern 'installer path'` and accept one re-run at R1/S0.3.
- **C2 — runbook §1.4 text** for Node 24 (§3.2 below), and the line-148 wording that blames the old "2 s cold-server timing".

## 1. Q4 — `firds-ops-seed` "[writes unchanged]": decided — test defect

**Reproduced on an unchanged `git archive 8c363cd` tree (scratchpad), test run alone:** 12 runs, **3 failed**, all at `firds-ops-seed.test.mjs:259` with
`actual 'success | … firds_ref_refreshed:5'` (the **new** seed's re-run, `rb2`) vs `expected '… firds_ref_refreshed:0'` (the old seed's re-run, `ra2`).

**Cause — `src/firds.js:284–295` (shared by both seeds):**
- The refresh count is a run-boundary query: `refreshRunStartedAt = SELECT datetime('now')` (`:284–285`) taken before the UPDATE pass, then `COUNT(*) … WHERE last_updated_at >= refreshRunStartedAt AND first_seen_at != last_updated_at` (`:291–295`). The UPDATE sets `last_updated_at = datetime('now')` (`:257`).
- `datetime('now')` has **one-second** resolution. A run whose marker falls in the **same wall-clock second** as the previous run's UPDATE re-counts that run's 5 refreshed rows.
- In the test, sandbox `b`'s first run (`rb`) refreshes 5 rows at second *S*; then the old seed's re-run `ra2` (a short `spawnSync`) and `rb2`'s start-up follow. When both finish before *S* ends, `rb2`'s marker is also *S* → `:5`. The old side never hits it, because `rb` (slower: the Ops ingest) always separates `ra` from `ra2` by more than a second. This is why failures cluster at ≈ 2.0–2.1 s total duration, and why the rate depends on machine speed (PF2.R saw 0/29; PREP ≈ 50 %; here 25 %).

**Proof, both directions (scratch copies of the 8c363cd tree):**

| Variant | Runs | Result |
|---|---|---|
| Fix: wait to the next wall-clock second before the re-runs | 12 | **12 pass, 0 fail** (and the full Corporate Atlas suite: only `fi-009-worker` fails, which needs `.git` — expected outside the repo, [PF2.R] Q5) |
| Mutation: re-run the new seed straight after its first run (`rb2` before `ra2`) | 12 | **7 fail**, every one `actual …firds_ref_refreshed:5` |

**Production impact: none for the Sunday job; not a blocker for Thu 10.**
- A false count needs a previous refresh UPDATE in the same second as this run's marker. The weekly job runs once a week. Within one multi-part run, pass *n*'s marker is preceded by pass *n−1*'s entity, ISIN-map and instrument batches and by the next file's download and scan — many `wrangler` calls of ≈ 1.7 s each (`scripts/firds-local-seed.mjs:367–371` comment) — so the same second cannot recur.
- The count is reporting only (run-log line, Ops `items_progressed`, `detail.firds_ref_refreshed`). It never changes data. An overcount could only make `job_frozen` less likely, never raise a false case.
- Record only (no change before go-live): the count's one-second resolution is a known limit of `src/firds.js:284–295`.

### 1.4 The test fix (C1) — exact text
In `App/Corporate Atlas/tests/firds-ops-seed.test.mjs`, insert before line 257 (`const ra2 = runSeed(a), rb2 = …`):
```js
  // The refresh count is `last_updated_at >= <run-start second>` (src/firds.js:284-295): a re-run that starts in the
  // same wall-clock second as the previous run's UPDATE re-counts its rows. Cross a second boundary first.
  await new Promise(r => setTimeout(r, 1050 - (Date.now() % 1000)));
```
One wait is enough: both first runs (`ra`, `rb`) have finished before it, and the fake wrangler's `datetime('now')` uses the same clock as `Date.now()`. Cost ≤ 1.05 s per run.

## 2. Q1 — P1–P8 against PLAN.REVIEW §6

| # | Check (from git objects at `8c363cd`) | Result |
|---|---|---|
| P1 | `App/index.html`: 9 `?v=rel-20261210"`, 0 `rel-20261127`; the diff changes only those 9 lines | PASS |
| P2/P3 | `console-page.js` `CONSOLE_RELEASE_STAMP = 'rel-20261210'`; `patch-rel.test.mjs` pin `rel-20261210` — the only lines changed | PASS |
| P4 | `docs/`: 11 files byte-identical to `App/` (sha256 each); `git ls-tree 8c363cd docs/` = 12; `docs/.nojekyll` = empty blob `e69de29b`; working tree clean for `App/` and `docs/` | PASS |
| P5 | `wrangler-holdings.toml` diff = the 4-line `[observability] enabled = true` block (+ comment), placed after `[triggers]`, before `[[d1_databases]]` (valid TOML; table order 51/55/58/65). `src/holdings-pipeline.js` unchanged since `bc4ab7b`; sha256 `a66883a4…ca24` = `PREFLIGHT2_PIPELINE_SHA` (`uit-build.test.mjs:67`) | PASS |
| P6 | `[installer path]` checks `firds-seed-install.sh:46` default; its regex accepts both the current plist (`… "node" firds-local-seed.mjs`, read with `plutil`) and the installer's new form (`… "${NODE_BIN}" ${SEED_SCRIPT_REL}`, `:125`) | PASS |
| P7 | see Q2 | PASS_WITH_NOTES |
| P8 | see Q3 | PASS_WITH_NOTES |

## 3. Q2 — DAYS F2 SQL (P7)

**Read and checked:**
- **Apply** (`registry-2026-12-holdings-days-apply.sql`): audit event first with the pre-image as a JSON **string** (`json_object('intended_schedule', intended_schedule)` of a TEXT column → exact text), `to_value` as the nested object; UPDATE guarded by `json_valid`, `exprs IS NOT` target, and the event's existence. Idempotent.
- **Post-check:** one statement (the single `;` is the terminator); comment lines have no `;`, so `--command "$(cat …)"` is safe. Returns `exprs`, `done`, `events`, `rollback_events`.
- **Rollback — both P7c fixes present:** (1) whole-value guard `intended_schedule = json_extract(<apply event>.to_value, '$.intended_schedule')` on both the event INSERT and the UPDATE; (2) rollback event (`registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings`) first, and the UPDATE requires it. Restores `json_extract(from_value, …)` = the exact pre-image text. With no apply, every subquery is NULL and nothing happens.
- **Exact pre-image, beyond the test:** with a **non-canonical** pre-image (`{ "kind": "cf_cron", "exprs": [...] … }`, spaces), the real rollback restored it byte for byte; the reconstructed-value (R2) and `json()`-normalised (R3) variants did not (scratch node:sqlite).

**Mutations against `registry-days-f2.test.mjs` (scratch tree; baseline 9/9):**

| Mutation | Caught? |
|---|---|
| A2 apply drops `json_valid` | yes (1 fail) |
| A4 apply stores the pre-image as an object (not text) | yes (2 fail) |
| R1 rollback guard back to v1 (`exprs` only) | yes (1 fail — the "unrelated field changed" case) |
| R4 rollback writes no audit event | yes (1 fail) |
| A1 apply UPDATE drops the `exprs IS NOT` guard | no — only `updated_at` differs on a re-apply |
| A3 apply event INSERT drops its guard | no — equivalent unless the row was already at the target before the first apply |
| R2 rollback rebuilds the value (`json_set … '0 4 * * sun'`) | no — equivalent on today's canonical pre-image |
| R3 rollback restores `json(from_value…)` | no — same |

**Verdict:** the SQL is correct and safe; the test is real for the guard (P7c fix 1), the audit event (fix 2) and JSON validity. **N-e (test gaps, not blocking):** add one case with a non-canonical pre-image (catches R2/R3, i.e. proves "exact pre-image text"), and assert `updated_at` unchanged on a re-apply (catches A1). **N-f (record only):** after a rollback, re-running the apply file re-applies with no new audit event (the apply event already exists) — the same pattern as `registry-2026-12-jobs-apply.sql`; the runbook never re-applies after a rollback, so no change.

## 4. Q3 — Runbook v2

### 4.1 Sample (14 steps, end to end: command, form, expectation, stop, rollback)
S0.4, S0.6, S0.7, S1, S2, S4 (1–3), S5, S7 (1–4 + rollback), S8 (1–5 + rollback), S9, S10, S11, S15 (lite + Fri 11 table), §6.2 #2–#5.

| Item | Result |
|---|---|
| **M1** | PASS. Macros: `D1R` / `D1Q` use `--command` (`D1Q` strips full-line comments); `D1F` has `--remote --yes --file` and is used only for multi-statement applies (S8 #3/#4, S12, rollbacks) whose gate is a `D1R`/`D1Q` post-check. Every pre/post-check sampled is `D1R`/`D1Q`; S4.2 delete, S7.3 apply and the S7 rollback run as `--command` with `meta.changes` gated |
| **M2** | PASS. S15-lite (Thu 10) reads state keys only and says an empty `ops_job_run` after a manual `/run` is expected; the full table runs at the Fri 11 04:00Z cron (`started_at >= '2026-12-11T03:55Z'`, `write_limit` 55000) |
| **M3** | PASS. R2 sets `WRANGLER_SEND_METRICS=false` and checks crons/observability with `grep -A1` on the toml |
| **N1–N7** | PASS — N1 (S5 rollback, §6.2 #6, D-9 "1.9–4M"), N2 (S9 stop rule + S10 gate), N3 (S10 check 2), N4 (S5.3 / check 7 / R-gate), N5 (S12.3 `--I3/--I4`), N6 (S0.4 full UUIDs), N7 (S0.6 after 07:10Z) |
| **31 date lines** | PASS. Spot-checked rows 2, 4–7, 9–20, 23, 27, 29, 31 at their v2 locations. Sweep of §0–§7 for `17 Dec / Wed 16 / Fri 18 / Sat 19 / Sun 20 / Mon 21 / 2026-12-17 / 2026-12-20 / 20261217`: only the header FALLBACK, the freeze date (row 29, Main Lane decision) and S16's Thu 17 option remain — all intended. §8.2 lists the fallback values |
| **Founder-first order** | PASS. §0: S0 → S1 → S2 → S3 → S8 → S9 → S11 → S13 (Founder block), then S4 → S5 → S6 → S7 → S10 → S15-lite → S17 → S18; S12/S14 deferred to Mon 14/Tue 15; S16 dropped. Every pairwise order still holds (S2 → S5/S10; S3 → S8 → S11; S8 → S9 → S10; S4 → S5/S6 → S7 → S10) |

### 4.2 §1.4 Node 24 fix (C2) — exact text for the rehearsal
Confirmed on Node v24.14.1: `node --test "App/ETF Refresh/tests/"` fails (`✖ App/ETF Refresh/tests … 'test failed'`). `node --test tools/factory/test` **works** (the folder's `package.json` `main` → 63/63) and stays as written.
Replace §1.4 lines 141–142 with:
```bash
node --test "App/ETF Refresh/tests/"*.test.mjs "App/ETF Refresh/uit/tests/"*.test.mjs
node --test "App/Corporate Atlas/tests/"*.test.mjs
```
(105/105 and 126 pass + 26 skip in a scratch tree; `fi-009-worker` passes only in the repo tree, as §1.4 already says.)
Replace line 148 with: *If `firds-ops-seed` "[writes unchanged]" fails with `firds_ref_refreshed:5` vs `:0`, it is the test's same-second re-run (PREP.REVIEW Q4), not a seed fault; it cannot happen once the C1 fix is in. Until then, re-run the file alone and keep the TAP.*

### 4.3 Notes (text, not blocking)
- **N-a — S4.2** says "→ **D1R**" but the command is `D1Q "…delete.sql"`. Both are `--command`, so M1 holds; make the word match the command.
- **N-b — S11 check** runs the whole `firds-ops-seed` file. Without C1 use `node --test --test-name-pattern 'installer path' "App/Corporate Atlas/tests/firds-ops-seed.test.mjs"`; with C1 the whole file is fine.
- **N-c — S15-lite** passes on "`etf_offset` and the six `offset_*` keys as at S0.8", but its query does not select the `offset_*` keys. Add the S0.8 R0 read (`key >= 'offset_' AND key < 'offset\``) to S15-lite.
- **N-d — D-7 / S17 / S18** say the reset credit "expires Thu 10 22:00 GMT". DML-1206-9 records the reset credit as **used today (Sun 6 Dec)**. Main Lane to confirm what usage the Founder has on Thu 10 (weekly reset Wed 08:00) and reword D-7; the 22:00 target can stay as a working deadline.

## 5. Q5 — Rehearsal readiness on `8c363cd`

Run here (scratch `git archive 8c363cd`, no repo writes): Ops loop **24/24** + boost **ALL PASSED**; ETF + UIT **105/105** (glob form); Corporate Atlas 126 pass / 26 skip / 1 fail (`fi-009-worker`, needs `.git`, passes in the repo per PREP); factory **63/63**; `registry-days-f2` 9/9; `generate-docs.mjs --dry-run` exists (`:64`).

What would make the rehearsal fail as written:
1. **R1 / S0.3 — §1.4 lines 141–142** fail on Node 24 (certain) → C2.
2. **R1 / S0.3 / S11 — `firds-ops-seed` "[writes unchanged]"** false red ≈ 25 % per run here (test defect) → C1, or the workaround in N-b and one re-run.
3. Nothing else found. R3, R6, R9 and R10 are not offline (as the runbook says); R7's 002b map file and R8 timing are Founder checks I did not perform; R13 is a manual check with no tooling yet (it can reuse the `registry-days-f2` / `jobs-registry-cases` node:sqlite set-up).

## 6. Verdict and go-live conditions

**PASS_WITH_NOTES.** `8c363cd` is fit for the rehearsal and for a Thu 10 go-live once:
- **C1** the one-line test fix (§1.4) is committed by a builder before R1 — or the Main Lane accepts the N-b workaround with one re-run allowed at R1/S0.3;
- **C2** runbook §1.4 lines 141–142 and 148 carry the §4.2 text.
Carry forward unchanged: PREFLIGHT C1/C2, D-10, row 29 (freeze date, Main Lane). Notes N-a–N-f are optional.

## 7. Non-actions

- No D1, no `wrangler` command, no deploy, no Cloudflare, GitHub or other API call, no live HTTP.
- No secret or `.env*` read; `13F Seed/gleif-seed.js` and `_to_delete/` not opened. The installed FIRDS plist was read with `plutil` (read-only).
- No edit in the repo except this report. No commit, no push, no Status / board / Tower / LANE_OPENER / Main Lane edit, no subagent.
- All experiments ran in the session scratchpad (`git archive 8c363cd` tree, the fixed and mutated copies, TAP files under `…/scratchpad/prev/tap/`).
