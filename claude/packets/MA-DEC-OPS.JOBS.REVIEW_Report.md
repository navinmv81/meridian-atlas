# MA-DEC-OPS.JOBS.REVIEW — Report (independent review of the job-health build)

```text
PACKET:     MA-DEC-OPS.JOBS.REVIEW · Control v1 (5bd97fb8…3fab) · Task v1 (4f791a2e…d847) — both match _Status.json
RUN:        r-20261205T145409Z-d0fb · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   Architect (REVIEW-A), Sat 5 Dec 2026, from 14:54Z. Session 84cb4551… (not the build's 03652485…)
REVIEWED:   git diff e719501 9281c50 (30 files), MA-DEC-OPS.JOBS_Control_v1.md, build report 0c3f0091…df42c2 (sha verified),
            MA-DEC-OPS.JOBS_Runbook.md, MA-DEC-ASSESS.OPS_Report.md §3/§5/§6 (as cited by the build), DML-1204-5, DML-1205-5
VERDICT:    PASS_WITH_NOTES. No finding blocks the code. Two runbook/test items must be handled in the go-live packet (F1, F2).
```

## 0. Preconditions

| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch · HEAD · origin | `December-2026` · `9281c504544d…` = `origin/December-2026`; contains `9281c50` |
| Session | `84cb4551…` ≠ `03652485…` (the build) |
| `dispatch check` / `begin` | eligible = [MA-DEC-OPS.JOBS.REVIEW], running = [] · `BEGIN … run r-20261205T145409Z-d0fb` |
| Control / Task sha256 = Status | ✔ / ✔ |
| Working tree for the live files | `git status -- App` clean; `_to_delete/` ignored as instructed |

Method: two temp trees from `git archive 9281c50` and `git archive e719501` (scratchpad, `node_modules` symlinked read-only).
No D1, no wrangler, no live HTTP, no `.env*` read, no script run against production, no install/`launchctl` change.

## 1. Q1 — Sunday 6 Dec safety (decisive): SAFE

**Installed agents (read-only `plutil -p`, `launchctl print`):**

| Agent | ProgramArguments[2] | Env | Schedule |
|---|---|---|---|
| `com.meridianatlas.firds-weekly-seed` | `cd ".../App/Corporate Atlas" && "/usr/local/bin/node" firds-local-seed.mjs` | PATH only (no `OPS_TRIGGER`) | Weekday 0, 11:00 |
| `com.meridianatlas.entities-enrich-boost` | `cd ".../App/Corporate Atlas" && "/usr/local/bin/node" entities-enrich-boost-run.mjs` | PATH, `OPS_TRIGGER=launchd` | 11:50, 17:50 |

- Both run the **root** files by fixed relative name. `git diff --name-status e719501 9281c50` touches neither root file.
  Hashes on disk: `firds-local-seed.mjs` `9e8ac430…d6e3cda2`, `entities-enrich-boost-run.mjs` `bde87a7e…2fc9c708` (same as the build report).
- Modules the old seed imports (`src/firds.js`, `src/firds-parse.js`, `src/entities-seed.js`, `lib/ops-outbox.mjs`) are not in the diff.
  The new `lib/local-slot.mjs` is imported only by the two new `scripts/` files.
- No registry/D1 change was made, so FIRDS's 6 Dec slot stays `unobserved`. Boost pause flag present (2 Dec 19:36); FIRDS pause flag absent (runs normally).
- The install scripts changed but were not run (plists predate the commit; content matches the old script output).

**Nothing in the commit changes what runs on Sun 6 Dec 11:00 London.** Confirmed.

**Go-live switch.** Re-running `scripts/firds-seed-install.sh` / `scripts/entities-enrich-boost-install.sh` rewrites the plist to
`node scripts/<file>.mjs` (default `SEED_SCRIPT_REL` / `RUN_SCRIPT_REL`) and reloads it. **Reversible:** re-run with
`SEED_SCRIPT_REL=firds-local-seed.mjs` / `RUN_SCRIPT_REL=entities-enrich-boost-run.mjs`. The rollback plist keeps
`OPS_TRIGGER=launchd`, which the old FIRDS file ignores and the old boost file already uses. The boost installer refuses unless
`/etc/localtime` is `Europe/London` and never touches the pause flag.

**First run of the new FIRDS code.** Under the single go-live on Thu 17 Dec (DML-1204-5), the first new-code run is
**Sun 20 Dec 11:00Z**, inside the freeze. **The runbook is not consistent with this** (→ F1): §0 and §9 say "Sun 13 Dec if the
go-live is by Sat 12 Dec". The registry #5 SQL itself is right for 17 Dec. I evaluated `date(now,'-11 hours','+1 day','weekday 0')`:

| Apply time (UTC) | `observed_since` |
|---|---|
| Thu 17 Dec 14:00 | 2026-12-20T10:30:00Z |
| Sat 19 Dec 23:59 | 2026-12-20T10:30:00Z |
| Sun 20 Dec 10:59 | 2026-12-20T10:30:00Z |
| Sun 20 Dec 11:00 or later | 2026-12-27T10:30:00Z |

## 2. Q2 — FIRDS ledger: CORRECT

- **Event shape.** `start` / `success` / `failed`, contract v1, through the unchanged `lib/ops-outbox.mjs` (`eventBody` adds `v:1`, bounds
  and redacts `error`). Job `local.firds-weekly-seed`, emitter `firds-local` (a key file naming another emitter → treated as no key).
  The suite posts these to the **real** `App/Ops/src/ops-api.js` ingest route with the real migrations + the #5 apply: 201 for
  `start`/`success`, 403 before #5 (dropped, not spooled). I re-ran it: 9/9.
- **Key file.** `~/.meridian-secrets/firds-ops-ingest.env`, outside the repo (ML-1011-2). It is read only by `loadOpsConfig()` and goes only into the
  `X-Ops-Ingest-Key` header. It is never logged; heartbeat text carries only the file's basename. `git check-ignore`: a repo copy of `*.env`
  or `.env.*` is ignored. `git ls-files -ci --exclude-standard`: the new `*.env` line hides no tracked file.
- **Key absent.** The seed runs, one `WARNING: Ops reporting off …` line plus one heartbeat line, and makes no network call to Ops (test `[key absent]`, same writes).
- **Pause path.** The flag check still comes first; `opsBegin()` is after it, so a paused run does nothing (no D1, no ESMA, no event).
  My mutation (moving `opsBegin()` before the pause check) fails `[pause]`. The pause script only adds documentation and a reminder line; its behaviour is unchanged.
  The documented `ops_job_pause` SQL is not run by anything.
- **Slot claiming.** A slot is set only when `OPS_TRIGGER=launchd`. A manual run has `trigger: manual` and no `detail.slot`.
  My mutation (always claim) fails `[writes unchanged]`.
- **FIRDS writes unchanged.** Line diff of old vs new: `Stmt`, `D1.batch`, `ingestRecords` call, batch sizes and every SQL write are identical.
  The only additions are `addMeta()` (sums `meta` after parse) and the counting functions (reads). `[writes unchanged]` compares every write statement and the final rows of old vs new: equal.
- **Failure path.** `failed` is awaited before `process.exit(1)`; class from `CF_API_<code>` / coarse classes. Mutation (not awaited) fails 2 tests.

## 3. Q3 — Counting: CORRECT; meaning unchanged in practice (note N1)

- `takeMarks()` = `SELECT MAX(rowid)` per table (one seek). `newRowsSince()` = `COUNT(*) WHERE rowid > mark` (a rowid range, so it reads only the new rows).
  WITHOUT ROWID tables fall back to `COUNT(*)`.
- **AUTOINCREMENT gaps:** the range count is exact. A plain `MAX` difference would overcount; the build's harness shows 558 vs a true 58.
  Mutation `rowid >` → `rowid >=` fails 2 tests.
- **Deletes:** FIRDS never deletes or `REPLACE`s these tables (`src/firds.js`: INSERT OR IGNORE ×3, an entity_master upsert, and an
  UPDATE on `firds_instrument_reference`; an upsert keeps the rowid). Schemas: `firds_instrument_reference` (TEXT PK), `instrument_master` (TEXT PK),
  `entity_isin_map` (composite PK) and `entity_master` (AUTOINCREMENT) all take auto rowids above the max, so the count is exact.
- **The ≈401k → ≈212 method** is sound for D1 billing (a `COUNT(*)` scans the table or its smallest index; a rowid seek or range reads 1 row
  or only the rows in range). It uses the 29 Nov run-log BEFORE sizes; I re-ran `[cost]`. The real figure arrives as `rows_read` on the
  first new-code Sunday (runbook §9.3).
- **Meaning.** Same log-line format; same "rows added this run" for FIRDS's own inserts. See N1 for the two edge cases.

## 4. Q4 — Registry and case SQL: CORRECT, guarded, reversible

**Registry (#1–#5, #7):**
- Each change is an `INSERT OR IGNORE` audit event (`ops_control` / `registry_updated`, pre-image in `from_value`, idempotency key
  `registry:MA-DEC-OPS.JOBS:#n:<job>`), then a guarded `UPDATE`. The UPDATE needs that event **and** a row that still needs the change.
  JSON edits use `json_set` / `json_remove`.
- **Data-driven / count-checked:** the pre-check lists the 18 rows with `needs_change` / `applied_events`; the post-check shows `done` and `events`.
- **Rollback is exact:** the pre-image is stored as a JSON string and `json_extract` returns the original text. It only touches rows that still hold this packet's values.
  I re-ran the suite: 16/16, including "restores exactly; a later change is never clobbered" and idempotent re-apply.
- `registry-sync.mjs` was changed to agree with the apply. "Never un-retire" and "carry `observed_since` forward" are sensible. Its test runs the real tool on the post-apply registry.

**Case clean-up (`tools/case-cleanup.mjs`):**
- **G1 boost:** `job_missed`, slot ≥ 25 Oct, **and** a boost run in [slot, slot+3 h) labelled slot−1 h. This is positive proof the fire happened under the stale label.
- **G2 bootstrap:** slot ≥ 27 Nov 20:00Z with no run near it.
- **G3 expbf:** slot in [15 Nov, 22 Nov 05:50Z).
- **Can it touch real cases?** No.
  - The 3 October boost misses are < 25 Oct, so outside G1. They are I4 and change only with `--with I4` and an exact count of 3.
  - Real post-DST boost misses have no run at all, so they are excluded and listed by the pre-check's second query.
  - The individual reviews I1–I4 are named by `case_ref` or explicit dedupe keys; I1/I2 also wait for registry #1.
- **Count check:** each group's event INSERT needs the live open count to equal the Founder-confirmed `n`. Mutation (guard off) fails.
- **Semantics:** status/event/resolution match the console's `dismiss` / `resolve` (`src/cases.js`). Rollback reopens to the exact prior status (`open` or `acknowledged`) with a `reopened` event.
- Mutation (G1 without the label proof) is caught only by the "committed files = tool output" test, because real misses have no run in the window anyway. The label condition is defence in depth (N4).

## 5. Q5 — Boost labels: CORRECT across DST in both directions

- `latestLocalSlot()` uses the same `tzOffsetMs` / `zonedToUtc` as `lateness.js`. It was copied rather than imported, which keeps the domain boundary; a test checks they agree across a year.
- Old runner vs new runner differ only in paths and the slot function (diff read).
- The tests label every fire across 25 Oct 2026 and 28 Mar 2027 and compare with lateness: new labels → `on_time`, stale labels → `missed`.
  Mutation (offset forced to 0) fails 3 tests.
- Resilience suite 207/207 against both runners (re-run).
- **Resume after 15 Jan:** it is GMT until 28 Mar, the flag is untouched by the installer, and fires carry London labels. The resume is clean **provided registry #4 and runbook step 6 are done before the flag is removed** (go-live condition G6).

## 6. Q6 — Tests

| Run (temp copy of `9281c50`) | Result |
|---|---|
| `firds-ops-seed.test.mjs` | 9/9 |
| `jobs-registry-cases.test.mjs` | 16/16 |
| `boost-heartbeat-resilience.mjs` (live runner / `BOOST_RUNNER=scripts/…`) | 207/207 · 207/207 |
| All 37 `*.test.mjs` (App/* + `tools/factory/test`) | 35 green. `ops-a` M-2 docs mirror (`ma-etf.js`) fails, identical on `e719501`. `fi-009-worker` fails only because a `git archive` tree has no `.git` (identical on `e719501`); it passes in the repo tree (133/133) |
| New suites on `e719501` | FIRDS 8/9 fail; jobs suite fails at load. These are new-behaviour tests |
| Contract scripts that call live endpoints (`ingest-contract.mjs` etc.) | not run (prohibited) |

**Mutation checks (mine; temp copy restored after each):**

| Mutation | Result |
|---|---|
| M1 `rowid >` → `>=` | 2 fail |
| M2 manual run claims a slot | 1 fail |
| M3 `failed` not awaited | 2 fail |
| M4 Ops event before the pause check | 1 fail |
| M5 tz offset 0 | 3 fail |
| M6 G1 without label proof | 1 fail (static-file check only) |
| M7 rollback #1 without the "still holds our value" guard | **0 fail** (N4) |
| M8 apply #1 UPDATE without the event guard | **0 fail** (N4) |
| M9 case count guard off | 1 fail |

**Nothing weakened:** the only removed line in an existing test file is a comment (`boost-heartbeat-resilience.mjs` usage text).

**`[safe for Sun 6 Dec]` being environment-specific:** acceptable as a build-time guard. It reads the installed plist only if present and
otherwise checks the installer default. **But it becomes wrong after the go-live** (→ F2): once runbook step 5 points the agent at
`scripts/firds-local-seed.mjs`, the test asserts the opposite of the intended state and the suite goes red on this Mac.

## 7. Findings

| # | Kind | Blocks go-live? | Finding |
|---|---|---|---|
| F1 | must-fix (runbook) | yes, until fixed in the go-live packet | Runbook §0/§9 say the new FIRDS code first runs "Sun 13 Dec if the go-live is by Sat 12 Dec". Under DML-1204-5 it is **Sun 20 Dec 11:00Z, inside the freeze**, and the same Sunday as the first scheduled new-code holdings run. The go-live packet must state 20 Dec, name who checks §9 that day (sev2 `job_missed` would open after 23:00Z), and keep runbook steps 3 (#5) and 5 in the same session, before Sun 20 Dec 11:00Z. |
| F2 | must-fix (test) | no (code), yes for the go-live's own suite gate | `[safe for Sun 6 Dec]` asserts the installed FIRDS agent runs the **old** file. After step 5 it fails. The go-live packet must flip or retire it (assert `scripts/firds-local-seed.mjs` after the switch), or the release suite gate will report an unexpected failure. |
| N1 | note | no | Counting edge cases. (a) `entity_enrichment_queue` uses `entity_id INTEGER PRIMARY KEY` with **explicit** ids, so rows added with an id below the mark would not be counted. FIRDS never writes this table; its only inserter (`entities-seed.js`) runs Mondays, so the delta is +0 either way. (b) The old method was a net delta (inserts − deletes by anyone during the run); the new one counts new rows only. A concurrent delete (e.g. a duplicate clean-up on `entity_master` during a Sunday run) would now not reduce the figure. Neither changes the meaning for FIRDS's own writes; worth one line in the seed header. |
| N2 | note | no | Two copies of each runner until the follow-up deletion (runbook §10). Do not edit the root `firds-local-seed.mjs` / `entities-enrich-boost-run.mjs` before the go-live, or the staged copies drift. `[boost runner] differs only …` guards the boost; `[writes unchanged]` guards FIRDS writes. Accept the staged-copy approach (build D1). |
| N3 | note | no | The boost runner picks `CORP_DIR` by checking for `lib/ops-outbox.mjs` next to itself, a branch that exists for the test sandbox. It is harmless in production (`scripts/lib/` does not exist) but must stay that way. |
| N4 | note | no | Test gaps found by mutation: the registry rollback's "never clobber" guard is tested on one #7 row only (M7 survives on #1), and the apply's "event must exist" UPDATE guard is untested (M8). The SQL is correct by reading. Optional hardening in a later packet. |
| N5 | note | no | After apply → rollback → re-apply, the re-apply writes no new audit event (the original event's key already exists). The trail still shows apply + rollback; the second apply is visible only via `updated_at`. Accept, or add a suffix if a re-apply is ever planned. |
| N6 | note | no | `registry-sync` now never un-retires a row. Reviving a retired job needs a hand-written guarded UPDATE. Accept; record in the sync header (already stated). |
| N7 | note | no | The #5 `observed_since` arithmetic (`-11 hours … 10:30Z`) is valid only in GMT (before 28 Mar 2027), as the file says. Re-derive if the apply ever slips past that date. |

Build decisions D1–D6 accepted. D3 (pause = no network plus an `ops_job_pause` row) matches ASSESS.OPS §3. D4 (remove rather than reset `installed_utc_offset`) is correct for London-local hours.

## 8. Go-live conditions (Q7)

- **G1 Order:**
  1. Founder generates the key in Terminal (never shown to Claude).
  2. Record the meridian-ops version **before** the put. It is the rollback target and also re-bases the holdings-release rollback target (FROZEN.REVIEW N7). Inside the single 17 Dec release, record it at the point in the combined order where the put happens.
  3. One `OPS_INGEST_KEYS` put = 002b map + `firds-local`, with the K-1..K-5 checks. `auth` and `validation` probes only.
  4. Registry pre-check → Founder confirms #7 → apply → post-check.
  5. FIRDS agent switch (step 5).
  6. Boost agent switch (step 6, flag stays).
  7. Case pre-check → Founder confirms counts → render → apply → post-check.

  None of this on a Sunday or in a freeze window.
- **G2 Same session:** registry #5 and the FIRDS agent switch happen together, after the key hash is live and before Sun 20 Dec 10:30Z. Otherwise 20 Dec is either unreported (403) or a false `job_missed`.
- **G3 Case counts:** G1 and G2 will exceed ASSESS's 73/24. Apply only the counts confirmed from the same-day pre-check; real boost misses stay open.
- **G4 Suite gate:** fix F2 before running the go-live's suite gate. Expected failures are then only `ops-a` M-2 (clears when `docs/` is regenerated in the release).
- **G5 First new-code Sunday (20 Dec):** runbook §9 checks.
  - one `success` log line;
  - `start` / `success` HTTP 201 in the heartbeat log, outbox empty;
  - slot `2026-12-20T11:00Z` `on_time`;
  - record `rows_read` (first real cost; compare with the ≈401k old counting cost).

  Owner named despite the freeze.
- **G6 Boost resume (by 15 Jan):** only after registry #4 and step 6. Remove the flag and end the `ops_job_pause` row; the next fires must show `on_time` at 11:50Z / 17:50Z.
- **G7 Rollbacks ready:**
  - `wrangler rollback <pre-put meridian-ops version>`, or re-put the 002b map;
  - `registry-2026-12-jobs-rollback.sql`;
  - `SEED_SCRIPT_REL=firds-local-seed.mjs …/firds-seed-install.sh`;
  - `RUN_SCRIPT_REL=entities-enrich-boost-run.mjs …/entities-enrich-boost-install.sh`;
  - `cases-2026-12-cleanup-rollback.sql`.

  Rolling back #5 requires rolling back the FIRDS switch too.
- **G8 Follow-ups (not go-live):** delete the root copies after a clean run; repoint `firds-wrangler-cause.test.mjs` and the resilience default; update registry `source_path` / manifest. ASSESS.OPS F1/F2 stay open.

**Verdict: PASS_WITH_NOTES.** The build meets Control items 1–6 and its constraints. Sunday 6 Dec is unaffected. F1 and F2 must be handled in the go-live packet. This PASS is not permission to run any SQL, install script or secret change.

## 9. Non-actions

- No D1, wrangler, Cloudflare API, live HTTP, or `.env*` / secret reads.
- No seed, LaunchAgent or install/pause script run; no `launchctl` change (`print` only); plists read with `plutil -p` only.
- No deploys, commits, pushes or subagents.
- Files written: this report only. All experiments ran in `/private/tmp/claude-501/s/735101160819/scratchpad/rev/` and each mutated file was restored after its test.
