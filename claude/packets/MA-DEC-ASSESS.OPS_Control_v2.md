# MA-DEC-ASSESS.OPS — read-only job health, cost and resilience assessment — Control v2

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-11-29; read rule amended before issue 2026-12-01 (DML-1201-1)
EXECUTED BY:  Operations Lead — interactive Claude Code via LANE_OPENER_v4.md
REVIEWED BY:  Main Lane verification; ranked at C1b
APPROVED BY:  Founder — run spec Workstreams D, F (DML-1128-2); Start Approval in MA-DEC-ASSESS.OPS_Status.json
PACKET:       MA-DEC-ASSESS.OPS · Control v2 (supersedes v1 `098e1f5c…`: read-rule item 5 floor, DML-1201-2) · usage class medium · write owner Operations Lead — report only
```

## Read rules (tightened after MA-DEC-ASSESS.DATA, DML-1130-5)
The read rule of `MA-DEC-ASSESS.DATA2_Control_v1.md` applies in full: estimate every query's rows before running it (a plan with no SCAN is not enough), **hard cap 50,000 rows per query**, no correlated per-fund subqueries over the large tables, actual > 2× estimate **and** > 1,000 rows, or actual > 50k → stop (floor added after DATA2 stopped on a 38-row query, DML-1201-2). **Packet budget 150,000 rows; stop at 120,000.** `ops_*` tables may be scanned only if < 50k rows, otherwise by `idx_ops_job_run_received` ranges. Same day/time windows. No writes, no replays against production.

## Work
- **JOB-02 inventory:** every scheduled job (4 Cloudflare crons; local LaunchAgents incl. FIRDS weekly seed, health-check sweep, any other `com.meridianatlas.*` — `launchctl list`/`print` read-only and the plists, no changes) against `ops_job_registry`: schedule, emitter, expected duration, alert path. Mark any job that can fail **without** an `ops_job_run` event or a case.
- **JOB-01 input:** exactly how the FIRDS weekly seed would report to the Ops ledger (ingest key, event contract, where in `firds-local-seed.mjs`), and what case the sweep raises when it fails.
- **JOB-03:** why the enrich phases show no progress for several days (`ops_job_run` for `cf.meridian-entities-enrich.*`, `entity_enrichment_queue` indexed counts, `entity_pipeline_state`); recommend fix / pause / retire with cost.
- **JOB-04:** registry rows that no longer match November reality (bootstrap cron removed, financial-facts agent retired, exposure back-fill added) — list the exact row changes needed (no writes).
- **JOB-05 plan:** for each monitored job class, how to prove the sweep raises a case on failure **without** touching production (local test harness `App/Ops/tests/sweep*` or a replay against a local D1); run the local tests that exist; list gaps.
- **Boost `job_missed` false positives** (MA-NOV-CARRY observations 8–9 Nov): cause from `lateness.js`/`schedules.js` and the runs.
- **AUD-02 cost:** largest read/write consumers per route and job with the back-fill running (Cloudflare analytics via the existing read-only routes is **not** allowed — use `ops_job_run` details, `cf/d1-today` history if stored, and code); worst-case polling pattern of the console.
- **AUD-03 dead code:** backend routes and front-end paths now unused (incl. meridian-ops `MOVED_GET_PATHS`, console CSP allowances, the legacy `sprintboarditems`/`releaseledger` tables and seeders), each with a remove / keep recommendation.
- **AUD-05 resilience:** for D1 (Time Travel availability on the free plan, any export) and each Worker: is a restore or rollback test documented and has it been run? Evidence vs not evidenced.

## Allowed / prohibited
Allowed: read rules; read repo files; `launchctl list|print` and reading plists (read-only); run local test suites in temp copies; write `claude/packets/MA-DEC-ASSESS.OPS_Report.md`; `dispatch.mjs end`. Prohibited: any D1 write, LaunchAgent/cron/registry change, deploy, Cloudflare API or analytics calls, secrets, `.env*`, git writes, subagents.

## Stop gates
Lock; HEAD ≠ origin; read-rule breach; 120k rows read; time window. Stop reports: first line exactly `STOPPED AT GATE: <reason>`.

## Output
Job inventory table with "can fail silently?" column; JOB-01/03/04/05 findings; boost cause; AUD-02/03/05 tables; ranked findings (severity, owner, fix now / schedule / accept); query ledger; non-actions. Then `end`.
