# MA-DEC-OPS.JOBS — Report (job health: FIRDS ledger + counting, registry rows, boost labels, case clean-up — build only)

```text
PACKET:     MA-DEC-OPS.JOBS · Control v1 (2c64041b…5c04051) · Task v1 (dc74f077…dade1) — both match _Status.json
RUN:        r-20261205T134846Z-2a86 · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified)
EXECUTED:   Operations Lead (Data-Identity view for FIRDS), Sat 5 Dec 2026, 13:48Z → ≈ 14:35Z
COMMIT:     9281c504544db9bae2c39891f7e4beb5e8b735a3 (parent e7195015ed2b…) = origin/December-2026 (ls-remote after push)
OUTCOME:    complete. Items 1–6 built and tested. Nothing deployed, nothing run against D1, no LaunchAgent touched.
            Sun 6 Dec FIRDS runs the unchanged live file.
```

## 1. Summary

- **FIRDS reports to the Ops ledger (JOB-01, F3).** The next seed sends `start`/`success`/`failed` as emitter `firds-local`, job `local.firds-weekly-seed`. It uses the boost runner's outbox, so 5xx and timeouts are spooled and replayed. Without a key file it runs as before and prints one warning. A `failed` event is awaited before exit.
- **FIRDS counting is bounded (F6).** The old count read about 401k rows a Sunday at 29 Nov sizes. The new one reads about 212 (one `MAX(rowid)` seek per table, then only the rows the run added). It stays exact with AUTOINCREMENT gaps. The run-log line is byte-identical in format and meaning.
- **Registry rows #1–#5 and #7:** pre-check, apply, post-check and rollback files. The apply writes an audit event with the row's pre-image first, and the rollback restores from that event. Not run.
- **Boost labels (§6):** runs are now labelled with the London 11:50/17:50 slot. This removes the cause of the 73 false `job_missed` cases. Tested across both 2026–27 clock changes with the real `lateness.js`.
- **Case clean-up:** selection comes from the data, apply is count-checked, and rollback exists. Not run.
- **Runbook** for the go-live: `claude/packets/MA-DEC-OPS.JOBS_Runbook.md` (`d2ab9e23…93a29484`).
- **Suites:** 58 of 59 green. The one failure is the known `ops-a` docs-mirror case (`ma-etf.js`), same as the baseline. 2 new suites; the boost resilience suite passes 207/207 against both runners.

## 2. Preconditions (all ✔)

| Check | Result |
|---|---|
| `.git/*.lock` | none (start and before commit) |
| Branch · HEAD · origin | `December-2026` · `e7195015ed2b77679ada63c3a1b9bb7aa22d1bd8` = `ls-remote` |
| Lane opener | sha256 ✔ · `dispatch check`: eligible = [MA-DEC-OPS.JOBS], running = [] · `BEGIN MA-DEC-OPS.JOBS run r-20261205T134846Z-2a86` |
| Control / Task sha256 = Status | ✔ |
| 7 Main Lane pins (Task table) | all match at start and again before commit; committed unedited |
| Baseline suites (before any edit) | 56 green, 1 known failure (`ops-a` M-2 docs mirror) |

## 3. Decisions taken in this run (for the reviewer)

**D1 — the new code lives in `scripts/`, and the live files are untouched (scope and Sunday safety).**
- The Control names `App/Corporate Atlas/scripts/firds-local-seed.mjs`. The live seed is actually at `App/Corporate Atlas/firds-local-seed.mjs`, and the boost runner at `App/Corporate Atlas/entities-enrich-boost-run.mjs`. Both are outside `allowed_write_paths`; `scripts/` and `lib/` are inside.
- I built the next versions at `scripts/firds-local-seed.mjs` and `scripts/entities-enrich-boost-run.mjs`, the path the Control names.
- They resolve `CORP_DIR = App/Corporate Atlas`, so they use the same pause flags, logs, outbox and pinned wrangler as the live files.
- Each LaunchAgent runs a fixed relative name (`cd "App/Corporate Atlas" && node firds-local-seed.mjs`; read-only `plutil -p` of both installed plists). The new code is therefore **inactive until the install script is re-run at the go-live**. This is the Control's "inactive until the go-live" option, with the plist path as the flag.
- This follows the MA-OCT-002a precedent of staging the next runner as a separate file. It leaves two copies for a short time; the runbook (§10) lists their deletion as a follow-up.
- CLAUDE.md already says the seed belongs under `scripts/`.

**D2 — the key file is outside the repo.**
- The key file is `~/.meridian-secrets/firds-ops-ingest.env` (`OPS_INGEST_URL`, `OPS_EMITTER=firds-local`, `OPS_INGEST_KEY`), the ML-1011-2 convention that ASSESS.OPS §3 also names. The Control's `App/Corporate Atlas/.env.firds-ops` was an example.
- `.gitignore` check: `.env.*` already ignores that example name at any depth (`git check-ignore -v`). `*.env` was not ignored, so a copy of `firds-ops-ingest.env` placed inside the repo would have been committable. I added a `*.env` line. No tracked file matches it.

**D3 — a pause stays a true no-op (no network).**
- The Control lists "skipped(paused)", and ingest plus lateness do accept `skipped`/`pause`.
- I kept MA-SEP-003 Spec Requirement 6 instead: the pause check comes before any network call. The boost runner does the same, and ASSESS.OPS §3 ("Pause check: no network, same as the boost") says so too.
- A paused Sunday is covered by an `ops_job_pause` row. `firds-seed-pause.sh` now documents that row (insert and end, with case events) and prints a reminder. The pause path itself is unchanged.
- Test `[registry → lateness]` shows a pause row turns the slot `paused`.

**D4 — registry #4 removes `installed_utc_offset` instead of resetting it.**
- After item 4 the boost schedule is London-local, like FIRDS and health-check, which carry no offset.
- A fixed offset would make `intendedDrift` raise a false `dst_shift` every BST season.
- `utc_targets` is removed as the Control asks.

**D5 — `registry-sync.mjs` is kept in step**, so a later sync does not undo this packet. Changes:
- `firds-local` emitter.
- Bootstrap and financialfact are `retired` (mode `retired`, schedule `none`).
- The boost UTC fields are no longer generated. The old code would also have produced `NaN` once `FIRE_HOURS_UTC` left the install script.
- An `observed_since` already on the live row is carried forward. Before this, a sync would also have dropped the `observed_since` that 002b M3 set on five cf jobs.
- A live `retired` row is never un-retired, which covers #7 whatever list the Founder confirms.
- Test `[registry-sync]` runs the real tool against the post-apply registry and the installed plists: it proposes no change to any row this packet set.

**D6 — #7 list.**
- 13 completed one-offs, in a separate apply file. I took them from ASSESS.OPS §5 #7 (examples `manual.gleif-seed-4a`, `gate1-*`, `seed-ops-tables`) and §9, plus the manifest notes ("Historical", "One-off").
- The file header names the 18 manual rows not proposed (still used or not clearly finished, e.g. `manual.generate-docs`; `manual.gleif-seed.13f-seed` because of the leave-alone rule).
- The Founder confirms the list at the go-live; deleting one block keeps that job.

## 4. Sunday 6 Dec safety — evidence

| Evidence | Result |
|---|---|
| Live files at commit | `App/Corporate Atlas/firds-local-seed.mjs` `9e8ac430…d6e3cda2` and `entities-enrich-boost-run.mjs` `bde87a7e…2fc9c708`, byte-identical to `e719501` |
| What the installed agent runs | plist `ProgramArguments` = `cd "…/App/Corporate Atlas" && "/usr/local/bin/node" firds-local-seed.mjs`. The test `[safe for Sun 6 Dec]` asserts this on this Mac |
| Shared modules the old seed loads | `src/firds.js`, `src/firds-parse.js`, `src/entities-seed.js` and `lib/ops-outbox.mjs` are unchanged. New `lib/local-slot.mjs` is not imported by the old file |
| Registry | unchanged (no D1 write), so FIRDS keeps no emitter and its 6 Dec slot stays `unobserved` |
| Install scripts | changed, but not run. Only the go-live runs them (runbook §5, §6) |
| If the new seed ran anyway (e.g. a manual run with no key) | the same writes, same rows and same log line as the old one (test `[key absent]`), plus one warning |

**When the new FIRDS code first runs:** at the first Sunday 11:00 London after runbook step 5. If the go-live is done by Sat 12 Dec, that is **Sun 13 Dec 11:00Z**. The checks are in runbook §9.

## 5. Item 1 — FIRDS → ledger (`scripts/firds-local-seed.mjs` `6a5a2387…bcfd7dcc`)

**Event flow:**
- Pause check first, unchanged.
- `opsBegin()` comes next: `run_id`, `trigger` (`launchd` when the plist sets `OPS_TRIGGER=launchd`, else `manual`), and `slot`.
- `slot` is set only for a launchd fire: the latest Sunday 11:00 London at or before the fire, in lateness `slotKey` form. A manual run claims no slot, so a test run cannot close a real Sunday's miss.
- `start` is then sent concurrently (2 s ceiling, never awaited).
- After `appendRunLog('success', …)`: `success` with:
  - `rows_read`/`rows_written`: the sum of every `wrangler --json` result's `meta`;
  - `items_attempted` = records after the CFI-C filter;
  - `items_progressed` = new reference rows + refreshed rows (above 0 every real week, so F4 does not misfire);
  - `detail` = `{slot?, fired_at, publication_date, parts, deltas{5 tables}, firds_ref_refreshed, counting}`.
- Then replay, spool rules identical to the boost.

**Failure path:** `main().catch` writes the run-log `error` line, then **awaits** `failed` before `process.exit(1)` (the old file exited synchronously). `error.class` values:
- `CF_API_<code>` from `wranglerCause()`;
- `wrangler_failed`;
- `esma_fetch`;
- `parse_incomplete`;
- `fatal`.

**Key handling:** the key is read only from the key file and is never printed. Heartbeat output goes only to `logs/firds-seed-heartbeat.log`. With no key file: one `WARNING: Ops reporting off …` line, one heartbeat-log line, no network to Ops. Reporting code is wrapped so it can never stop the seed.

**Install script:**
- Runs `scripts/firds-local-seed.mjs` by default (rollback: `SEED_SCRIPT_REL=firds-local-seed.mjs`).
- Sets `OPS_TRIGGER=launchd` and checks the lib files.
- Reports whether the key file exists, without reading it.

## 6. Item 2 — FIRDS counting

**Before:** `getCounts()` runs 5 × `SELECT COUNT(*)` before the run and 5 after.

**After:**
- `takeMarks()` runs `SELECT MAX(rowid)` per table. A table with no rowid (WITHOUT ROWID) falls back to `COUNT(*)` for that table only.
- `newRowsSince()` runs `SELECT COUNT(*) … WHERE rowid > <mark>`.

**Why it is exact:**
- FIRDS only inserts: INSERT OR IGNORE and `ON CONFLICT DO UPDATE`. It never deletes (`src/firds.js`; no `DELETE`/`REPLACE` on these tables in the repo).
- A new row always gets a rowid above the current maximum.
- With AUTOINCREMENT, ignored inserts leave gaps (shown: ids `1,7`), so a plain `MAX(rowid)` difference would **overcount**. The range count does not.

**Measurement** (test `[cost]`, in-memory SQLite):
- Row counts are the 29 Nov BEFORE snapshot: 18,904 / 37,490 / 73,299 / 27,703 / 43,130. The week's ingest adds the 29 Nov deltas, with ignored inserts and upserts.

| | Plan | Rows read (D1 model) |
|---|---|---|
| Old: 10 × `COUNT(*)` | `SCAN <table>` | **401,259** (2 × 200,526 + the 207 new rows) |
| New: 5 × `MAX(rowid)` + 5 × rowid range | `SEARCH <table>` · `SEARCH … USING INTEGER PRIMARY KEY (rowid>?)` | **212** (5 seeks + 207 new rows) |

- The new counts equal the old deltas on every table. `entity_isin_map`'s `MAX(rowid)` difference is 558 against a real delta of 58, which is the gap case.
- The D1 model (a SCAN reads every row, a rowid seek reads 1) is the one D1 itself showed: ASSESS.OPS R02/R06 `MAX(id)`/`MAX(rowid)` read 1 row each, and SEC O2's 4 × `COUNT(*)` read ≈ 171k.
- **Expected production saving:** about 400k D1 rows read every Sunday, about 8% of the 5M daily cap, on the day holdings also runs.
- ASSESS.OPS's 1.5–3M upper bound used max ids, not row counts. The real counts from the run log put the old cost at about 401k.
- The rest of the run's reads (the `firds.js` refresh pass and lookups) are unchanged. The first real `rows_read` arrives with the first new-code Sunday (runbook §9.3).

## 7. Item 3 — registry rows (`App/Ops/migrations/registry-2026-12-jobs-*.sql`)

**Each change is an event, then the UPDATE:**
- The `INSERT OR IGNORE INTO ops_case_event` (`subject_type ops_control`, `registry_updated`) carries a `from_value` = JSON pre-image of the fields it changes, and the idempotency key `registry:MA-DEC-OPS.JOBS:#n:<job_id>`.
- The guarded `UPDATE` applies only if that event exists and the row still needs the change.
- JSON edits use `json_set`/`json_remove` on the live value, so the other schedule fields (entries, grace, 002b `observed_since`) are never retyped.

| # | Row | Change |
|---|---|---|
| 1 | `cf.meridian-bootstrap` | status, mode `retired`; schedule `{"kind":"none"}` |
| 2 | `local.financialfact-backfill` | same |
| 3 | `cf.meridian-entities-enrich.expbf` | `observed_since 2026-11-22T05:50:00Z` |
| 4 | `local.entities-enrich-boost` | remove `utc_targets`, `installed_utc_offset` (D4) |
| 5 | `local.firds-weekly-seed` | `emitter_id 'firds-local'`; `observed_since` = next Sunday `T10:30:00Z`, computed at apply by `date('now','-11 hours','+1 day','weekday 0')` (GMT; valid before 28 Mar 2027) |
| 6 | phase1 | no change (as ASSESS.OPS) |
| 7 | 13 `manual.*` one-offs (D6) | status, mode `retired` (separate file) |

- Files: `precheck` `afb5aa51…02365738`, `apply` `d8aee486…e9584b6c`, `apply-manual` `b6c2d835…7f439b21`, `postcheck` `02252642…86fa6a78`, `rollback` `5441521b…80de17d2`.
- Rollback restores each field from the apply event's pre-image, only on rows still holding this packet's values.
- Estimated cost at go-live: about 90 row-writes and about 200 reads.

## 8. Item 4 — boost labels (`scripts/entities-enrich-boost-run.mjs` `e87605e4…e8042f45`, `lib/local-slot.mjs` `455d4059…2ed12156`)

**Runner:**
- `scheduledSlot()` now returns `latestLocalSlot(now, {tz: Europe/London, entries 11:50, 17:50})`. That is the same DST-correct conversion as `lateness.js` `zonedToUtc`, copied and not imported, which keeps the domain boundary.
- The rest of the runner is identical to the live one apart from path resolution (test `[boost runner] … differs … only`).

**Install script:**
- `FIRE_LOCAL_HOURS=(11 17)` replaces UTC targets converted with the install-day offset. These are the same local hours the agent has today.
- It refuses unless `/etc/localtime` is `Europe/London` (this Mac: ✔).
- Rollback: `RUN_SCRIPT_REL=entities-enrich-boost-run.mjs`.
- The boost stays paused: the flag is untouched, and the pause row runs to 15 Jan.

## 9. Item 5 — case clean-up (`App/Ops/tools/case-cleanup.mjs` `ad2da01f…ee0677dd`)

**Groups (selection by data):**
- **G1 boost:** `job_missed` with slot ≥ 25 Oct **and** a boost run in [slot, slot+3 h) whose `detail.slot` = slot − 1 h, i.e. proof it fired under the stale label. A genuinely missed fire has no such run and stays open; the pre-check lists those.
- **G2 bootstrap:** slot ≥ 27 Nov 20:00Z, with no run near the slot.
- **G3 expbf:** slot in [15 Nov, 22 Nov 05:50Z).

G1–G3 are dismissed `false_positive`, with the note "false positive (registry/labelling): …". This is the console's own `dismiss` semantics (`src/cases.js`): the event goes first with `payload.before`, then the guarded UPDATE, `resolved_by ops_lead:wrangler`.

**Individually reviewed cases (applied only with `--with`):**
- I1 `EXC-S-763F2D4EEA43` → `fixed`
- I2 `EXC-S-AD855D22978A` → `superseded`
- I3 bootstrap 6 Nov misses → `transient`
- I4 October boost misses → `transient`

I1 and I2 apply only after registry #1.

**Count check:** the apply SQL is rendered from the counts the Founder confirms from the pre-check. Each group's event INSERT requires the live count to equal that number. G1 and G2 will be higher than ASSESS's 73/24 (runbook §7).

**Files:** `precheck` `03ab687b…aaa2763e`, `postcheck` `e86595e5…e3927df8`, `rollback` `1530df61…f7b5147b`; these are generated, and a test checks the committed files equal the tool's output. Rollback reopens to the prior status with a `reopened` event.

## 10. Tests

| Suite | Result |
|---|---|
| `App/Corporate Atlas/tests/firds-ops-seed.test.mjs` (new) | **9/9** — see list below |
| `App/Ops/tests/jobs-registry-cases.test.mjs` (new) | **16/16** — see list below |
| `App/Ops/tests/boost-heartbeat-resilience.mjs` | **207/207** against the live runner and **207/207** against the next runner (`BOOST_RUNNER=…scripts/…`). The sandbox now also copies `lib/local-slot.mjs` |
| All other tracked suites (59 total incl. factory `tools/factory/test/*`) | green, except **`App/Ops/tests/ops-a.test.mjs` 1 failure = `[REL.GO M-2] docs/ mirror → ["ma-etf.js"]`** (known, same as baseline). `ingest-contract.mjs` not run (live) |

`firds-ops-seed.test.mjs` tests. They use a fake `wrangler` on SQLite, a stubbed ESMA zip, and the real meridian-ops ingest route with this packet's registry apply.
- `[safe for Sun 6 Dec]`
- `[writes unchanged]`: old and new seeds issue **identical write statements**, leave identical rows and log the same line (+21/+25/+21/+0/+6, refreshed 5). They do the same on a re-run (+0). Ingest accepts `start` and `success` (201) with the expected items, deltas and `rows_read`.
- `[launchd]`: the slot is the Sunday 11:00 London key.
- `[key absent]`: one warning, same writes.
- `[pause]`: 0 D1, 0 network, 0 events.
- `[failure]` ESMA: `failed`/`esma_fetch` delivered before exit.
- `[failure]` wrangler 10000: class `CF_API_10000`, account id redacted. With Ops on 503 the pair is spooled, then replayed by the next run with the same `run_id`.
- `[registry]`: before #5 → 403, not spooled.
- `[cost]`.

`jobs-registry-cases.test.mjs` tests:
- Registry: pre-check 18/18; apply values and audit pre-image, post-check, idempotent; a struck #7 block; rollback exact, never clobbering a later change.
- Registry → lateness: bootstrap has no slots; expbf unobserved before go-live; FIRDS unobserved → missed / on_time / paused.
- Boost labels: every fire across 25 Oct 2026 and 28 Mar 2027 gets the slot lateness expects, and agrees with `lateness.js` across a year. With the real lateness, stale labels → all `missed` and new labels → all `on_time`.
- Next runner vs live runner: GMT fire 11:50Z vs 10:50Z, with the same `/run`, exit code and run-log; static diff limited to paths and the slot function.
- Cases: committed files equal the tool's output; the pre-check counts G1 73, G2 24, G3 7, I1–I4 1/1/2/3 and lists the 2 real misses; a wrong count writes nothing; exactly 104 dismissed and the real misses untouched; idempotent; I1/I2 wait for #1; post-check; rollback reopens all 111 to their prior status; bad input refused.
- `[registry-sync]`: no change proposed to the rows this packet set.

**Mutation checks** (temporary edits, file restored byte-identical; hash checked):
- New seed counting `rowid >` → `rowid >=`: **2 tests fail**.
- `failed` not awaited before exit: **2 tests fail**.

## 11. Non-actions and prohibited items

- No D1 query or write, no `--file`, no EXPLAIN against production. Query plans came from local SQLite.
- No deploy, secret change, Cloudflare API call or `wrangler` call beyond the local fake.
- No FIRDS seed run, LaunchAgent run, `launchctl` change or install/pause/resume script run. Plists were read with `plutil -p` only.
- No `.env*` or secrets file read; the only check was the `.gitignore` one (`git check-ignore`). The test key is a fixed test string.
- No subagents. Status files, board, Tower, `claude/factory/`, LANE_OPENER and config files were not edited; the dispatcher's own modified files were not committed.
- Pins were committed unedited.
- Files outside the allowed paths: none. The live root runners were deliberately not edited (D1).
- Git: explicit-path `git add`; one commit; push; no amend, reset, rebase, pull or force.

## 12. Open points for the go-live / reviewer

1. **Scope reading (D1).** The reviewer should confirm the staged-copy approach. The alternative is a Control v2 that allows editing the root files in place behind a flag.
2. **`OPS_INGEST_KEYS`:** the runbook rebuilds the map from the MA-OCT-002b canonical map (7 hashes) plus `firds-local`, by the K-1..K-5 method. No later put is on record.
   - This secret put creates a new meridian-ops version, so the **holdings-release rollback target `d9c3c386…` must be re-recorded** (FROZEN.REVIEW N7).
3. **Counts at the go-live** will differ from ASSESS's 1 Dec counts (G1, G2). The tool will not apply a group whose count was not confirmed.
4. **Follow-ups:**
   - Delete the root copies once the new code has run clean, and update the registry `source_path`/manifest.
   - ASSESS.OPS F1/F2 (the sweep self-unloads on 31 Dec; nothing watches the watcher) are not in this packet and remain open.
