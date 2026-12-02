# MA-DEC-OPS.ALARM — keep the alarm alive past 31 Dec; pause the idle boost — Control v1

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-02
EXECUTED BY:  Operations Lead — interactive Claude Code via LANE_OPENER_v4.md (fixed line)
REVIEWED BY:  Main Lane verification (small, reversible change; the dead-man check comes later with its own review)
APPROVED BY:  Founder — C1b D2, D3 (DML-1202-1); this packet's Start Approval also approves the one-row production D1 write in Part B
PACKET:       MA-DEC-OPS.ALARM · Control v1 · usage class light · write owner Operations Lead
```

## Evidence
`claude/packets/MA-DEC-ASSESS.OPS_Report.md` §2, §4, §11 F1, F5. Folder `/Users/navinkumar/Desktop/MeridianAtlas/Meridian Atlas Clean (v11)`; branch `December-2026`, HEAD `0681d2f` = origin.

## Part A — health-check checkpoint (F1)
1. `13F Seed/check-pipeline-health.js`: `CHECKPOINT_DATE` `2026-12-31T00:00:00Z` → **`2027-06-30T00:00:00Z`**; update the line-11 header comment and the line-51 comment to cite "Founder C1b D2, 2 Dec 2026 (DML-1202-1)". No other change.
2. `App/Ops/scripts/health-check-install.sh`: the guard `grep -q 'CHECKPOINT_DATE = new Date(.2026-12-31'` and its error message → `2027-06-30`. No other change.
3. `App/Ops/tests/health-check.test.mjs`: the static check (lines ~122–125) expects `2027-06-30`. Run that suite and all other `App/Ops/tests` suites (skip `ingest-contract.mjs`, needs a live endpoint); all green.
4. The LaunchAgent runs the repo script in place (`RUN_SCRIPT="$SEED_DIR/check-pipeline-health.js"`), so **no reinstall**: confirm by reading the installed plist `~/Library/LaunchAgents/com.meridianatlas.health-check.plist` (`ProgramArguments`) read-only, and `launchctl print gui/$(id -u)/com.meridianatlas.health-check` (read-only) shows it loaded. If the plist points elsewhere, stop and report.

## Part B — pause the boost (F5)
5. Run `App/Corporate Atlas/scripts/entities-enrich-boost-pause.sh` (writes the local pause flag; no launchctl). Confirm the flag file exists and that it is git-ignored or untracked; **do not commit it**.
6. One production D1 write so the sweep does not raise `job_missed` for the paused slots: find the `ops_job_pause` schema in `App/Ops/migrations/` and the boost's `job_id` in `ops_job_registry` (one indexed read). Insert **one** row with `INSERT OR IGNORE`: that `job_id`, `starts_at` = now (UTC), `ends_at` = `2027-01-15T00:00:00Z`, reason "C1b D3 (DML-1202-1): boost paused — phases 2/3 idle since 9 Nov, phase 1 stalled; review after the enrich fix", plus any required columns with the values the schema/other pause rows use (copy the shape of the existing back-fill pause row; one indexed read). Then read it back (one indexed read). Record `rows_read`/`rows_written`. Rollback SQL (do not run): `DELETE FROM ops_job_pause WHERE job_id = '<id>' AND starts_at = '<starts_at>'`; and `entities-enrich-boost-resume.sh`.

## Part C — commit
7. One commit: the three Part A files plus `claude/packets/MA-DEC-OPS.ALARM_Control_v1.md`, `_Task_v1.md`, and the Main Lane records pinned in the Task (unedited). Message `MA-DEC-OPS.ALARM: health-check checkpoint to 2027-06-30; boost paused (C1b D2/D3)`. Push `December-2026`.

## Allowed
Edits above; tests; read-only `launchctl print`, reading the plist; the pause script; `wrangler d1 execute meridian-etf --remote` for the reads in step 6 and the one INSERT; git add of explicit paths, one commit, push; write `claude/packets/MA-DEC-OPS.ALARM_Report.md`; `dispatch.mjs end`.

## Prohibited
Any other D1 write; `launchctl bootout|bootstrap|load|unload`; changes to other LaunchAgents, plists, Workers, tomls, crons, secrets; `.env*`; registry row changes (those are a later packet); committing the pause flag or untracked files not listed; `git add -A|.|<dir>`, amend, reset, rebase, pull, force, delete; subagents.

## Stop gates
Lock; HEAD ≠ origin; any suite failing; the LaunchAgent does not run the repo script in place; schema or job_id unclear; the INSERT would change more than 1 row; a pinned record differs; staged list ≠ commit list. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Success
Checkpoint 2027-06-30 committed and tests green; LaunchAgent confirmed running the edited script; boost flag set and one pause row written and read back; report with rollback; `end`.
