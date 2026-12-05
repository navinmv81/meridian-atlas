-- MA-DEC-OPS.JOBS (C1b D3; ASSESS.OPS §5 JOB-04) — registry pre-check (read-only). NOT RUN by the build packet.
-- Run only in the go-live, Founder-approved, from the repo root (runbook claude/packets/MA-DEC-OPS.JOBS_Runbook.md):
--   "App/Corporate Atlas/node_modules/.bin/wrangler" d1 execute meridian-etf --remote --file App/Ops/migrations/registry-2026-12-jobs-precheck.sql
-- Read-only. Expected before apply (ASSESS.OPS R01, 1 Dec):
--   #1 bootstrap: status active, execution_mode cron, intended {"kind":"cf_cron","exprs":["0 */4 * * *"],...}
--   #2 financialfact: status held, execution_mode local_schedule
--   #3 expbf: no observed_since
--   #4 boost: utc_targets ["10:50","16:50"], installed_utc_offset "+01:00"
--   #5 FIRDS: emitter_id NULL, no observed_since
--   #7: each listed manual.* row execution_mode manual, status active
--   needs_change = 1 for each row this go-live will change; applied_events = 0.
-- Convention (registry-sync / 003 procedure): one guarded UPDATE per row plus an ops_case_event row
-- (subject_type 'ops_control', event_type 'registry_updated'). The event goes FIRST and records the row's
-- pre-image (from_value); the UPDATE applies only if that event exists and the row still needs the change.
-- Idempotent: a re-run changes nothing (guards; INSERT OR IGNORE on the UNIQUE idempotency_key).

SELECT job_id, status, execution_mode, emitter_id, intended_schedule,
       CASE
         WHEN job_id = 'cf.meridian-bootstrap' THEN ((status IS NOT 'retired' OR execution_mode IS NOT 'retired' OR intended_schedule IS NOT '{"kind":"none"}'))
         WHEN job_id = 'local.financialfact-backfill' THEN ((status IS NOT 'retired' OR execution_mode IS NOT 'retired' OR intended_schedule IS NOT '{"kind":"none"}'))
         WHEN job_id = 'cf.meridian-entities-enrich.expbf' THEN (json_valid(intended_schedule) AND json_extract(intended_schedule, '$.observed_since') IS NOT '2026-11-22T05:50:00Z')
         WHEN job_id = 'local.entities-enrich-boost' THEN (json_valid(intended_schedule) AND (json_type(intended_schedule, '$.utc_targets') IS NOT NULL OR json_type(intended_schedule, '$.installed_utc_offset') IS NOT NULL))
         WHEN job_id = 'local.firds-weekly-seed' THEN (json_valid(intended_schedule) AND (emitter_id IS NOT 'firds-local' OR json_type(intended_schedule, '$.observed_since') IS NULL))
         ELSE (execution_mode = 'manual' AND status = 'active')
       END AS needs_change,
       (SELECT COUNT(*) FROM ops_case_event e WHERE e.idempotency_key = 'registry:MA-DEC-OPS.JOBS:' ||
          CASE WHEN ops_job_registry.job_id = 'cf.meridian-bootstrap' THEN '#1:' WHEN ops_job_registry.job_id = 'local.financialfact-backfill' THEN '#2:' WHEN ops_job_registry.job_id = 'cf.meridian-entities-enrich.expbf' THEN '#3:' WHEN ops_job_registry.job_id = 'local.entities-enrich-boost' THEN '#4:' WHEN ops_job_registry.job_id = 'local.firds-weekly-seed' THEN '#5:' ELSE '#7:' END || ops_job_registry.job_id) AS applied_events
  FROM ops_job_registry
 WHERE job_id IN ('cf.meridian-bootstrap', 'local.financialfact-backfill', 'cf.meridian-entities-enrich.expbf', 'local.entities-enrich-boost', 'local.firds-weekly-seed', 'manual.backfill-bridgewater-13f-holdings', 'manual.backfill-bridgewater-q4-surgical', 'manual.debug-d1-raw-shape', 'manual.gate1-instrument-seed', 'manual.gate1-instrument-resume', 'manual.gate2-instrument-entity-map', 'manual.gleif-schema-migrate', 'manual.gleif-seed', 'manual.gleif-seed-4a', 'manual.gleif-seed-4d-fix', 'manual.isin-backfill', 'manual.isin-backfill-step4', 'manual.seed-ops-tables')
 ORDER BY job_id;
-- Expected 18 rows (5 + 13). The FIRDS observed_since this apply would set:
SELECT date('now','-11 hours','+1 day','weekday 0') || 'T10:30:00Z' AS firds_observed_since_if_applied_now;
