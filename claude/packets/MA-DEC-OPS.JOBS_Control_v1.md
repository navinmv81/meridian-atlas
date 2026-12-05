# MA-DEC-OPS.JOBS — job health: FIRDS reports to the ledger, FIRDS Sunday counting fixed, registry rows corrected, boost labels, false-case clean-up (C1b D3) — build only — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-05
EXECUTED BY:  Operations Lead (with the Data-Identity view for FIRDS) — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  MA-DEC-OPS.JOBS.REVIEW — independent Architect review
APPROVED BY:  Founder — C1b D3 (DML-1202-1); Start Approval in MA-DEC-OPS.JOBS_Status.json. The new ingest key (secret), the meridian-ops secret update, registry writes and case clean-up happen only in the go-live, each Founder-approved there
PACKET:       MA-DEC-OPS.JOBS · Control v1 · usage class heavy · write owner Operations Lead
```

## Source
`claude/packets/MA-DEC-ASSESS.OPS_Report.md` §2 (inventory), §3 (JOB-01 contract), §5 (registry rows #1–#7, case clean-up), §6 (boost false positives), §8/§11 F3, F4, F6. Branch `December-2026`, HEAD `e719501` = origin. FIRDS runs Sunday 6 Dec on the **old** code — nothing here may affect that run.

## What
1. **FIRDS reports to the ledger (JOB-01, F3).** In `App/Corporate Atlas/scripts/firds-local-seed.mjs`, emit start/end run events to meridian-ops ingest exactly as the boost runner does (`entities-enrich-boost-run.mjs` `runEvent` + `App/Corporate Atlas/lib/ops-outbox.mjs`): emitter id **`firds-local`**, job `local.firds-weekly-seed`, outcome success/error/skipped(paused) with counts (rows written per table, `rows_read`/`rows_written` from D1 `meta` where available). The ingest key is read from a **new local env file** (name it, e.g. `App/Corporate Atlas/.env.firds-ops`), never printed, never committed (`.gitignore` check). If the key is absent, the run continues and logs one warning (reporting must never stop the seed). A paused Sunday writes the `ops_job_pause` row instructions into `firds-seed-pause.sh` docs (§3 "Pause check").
2. **FIRDS Sunday counting (F6).** Replace `getCounts()`'s 10 × `COUNT(*)` (tables up to ≈ 711k rows) with a bounded method: counts of rows written by this run (from the run's own statement `meta`), or `MAX(rowid)`-style seeks where a before/after number is needed. **Measure** the old and new read cost in a local harness (in-memory SQLite with representative row counts) and state the expected production saving; no production D1 query. Output of the seed (log line, ledger detail) keeps its meaning.
3. **Registry rows (JOB-04).** SQL files under `App/Ops/migrations/` following the registry-sync convention (one guarded `UPDATE` per row + an `ops_control` audit row in `ops_case_event`): #1 bootstrap retired; #2 financialfact retired; #3 expbf `observed_since 2026-11-22T05:50:00Z`; #4 boost `utc_targets` removed / `installed_utc_offset` corrected; #5 FIRDS `emitter_id='firds-local'` + `observed_since` = first live slot after go-live; #7 the completed `manual.*` one-offs retired (list them from the registry facts in the ASSESS.OPS report; the Founder confirms the list at go-live). Pre-check, apply, post-check, rollback files. **Not run.**
4. **Boost labels (§6).** Fix the runner's slot labels so a paused/resumed boost does not produce false `job_missed` after clock changes (UTC labels). The boost stays paused (pause row to 15 Jan); this is so a resume is clean.
5. **Case clean-up statements.** A SQL/console procedure that resolves exactly the false-positive cases listed in ASSESS.OPS §5 (73 boost, 24 bootstrap, 7 expbf) with reason "false positive (registry/labelling)", selected by job_id + case type + date range (data-driven, count-checked before apply), plus the individually reviewed cases. **Not run.**
6. **Go-live steps** for this packet written into `claude/packets/MA-DEC-OPS.JOBS_Runbook.md`: key generation by the Founder (Terminal, never shown to Claude), hashed key added to meridian-ops `OPS_INGEST_KEYS` (secret update — record the meridian-ops rollback target), registry apply, case clean-up, first FIRDS Sunday (13 Dec on old code? — no: the new seed code is local and takes effect when the file changes; state exactly when the new FIRDS code first runs and what is checked).

## Constraints
- **The local FIRDS code is live the moment its file changes on disk** (LaunchAgent runs the repo script). Therefore: make the change in a way that is **inactive until the go-live** — e.g. behind a flag file/env var that the go-live sets — or prove the new code is safe to run on Sunday 6 Dec with no key present (reporting skipped, counting cheaper, outputs unchanged). State which, with evidence. If neither can be shown, stop.
- Domain: FIRDS writes entity-domain tables — the counting change must not alter any write.

## Tests
FIRDS: event shape against the ingest contract (`App/Ops/tests/ingest-contract.mjs` fixtures, not the live endpoint); key absent → seed runs, one warning; pause path; counting harness before/after. Registry/case SQL: fake D1 tests (pre-check counts, guarded updates, rollback). Boost labels across a DST change. Ops suites, Corporate Atlas suites, factory suite green (known `ops-a` docs-mirror failure only).

## Commit / prohibited / stop gates
One commit on `e719501`: changed scripts, migrations, tests, the runbook, this Control and Task, pinned Main Lane records; push; no deploy. **Prohibited:** running the FIRDS seed or any LaunchAgent; `launchctl` changes; creating or reading secrets/`.env*` (other than checking the new env file name is git-ignored); any D1 query or write (no EXPLAIN needed; if one is, ≤ 100 rows, not Sunday, not freeze windows); deploys; Status/board/Tower/LANE_OPENER/config/Main Lane records (commit only, as pinned); `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete; subagents. **Stop gates:** lock; HEAD ≠ `e719501` or ≠ origin; pins differ; the FIRDS change cannot be shown inactive-or-safe for Sunday 6 Dec; a FIRDS write would change; any unexpected suite failure. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.
