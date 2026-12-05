-- MA-DEC-OPS.JOBS (C1b D3; ASSESS.OPS §5 JOB-04) — registry post-check (read-only). NOT RUN by the build packet.
-- Run only in the go-live, Founder-approved, from the repo root (runbook claude/packets/MA-DEC-OPS.JOBS_Runbook.md):
--   "App/Corporate Atlas/node_modules/.bin/wrangler" d1 execute meridian-etf --remote --file App/Ops/migrations/registry-2026-12-jobs-postcheck.sql
-- Read-only. Expected after apply: done = 1 on every row of the applied file(s), one event per changed row.
-- Convention (registry-sync / 003 procedure): one guarded UPDATE per row plus an ops_case_event row
-- (subject_type 'ops_control', event_type 'registry_updated'). The event goes FIRST and records the row's
-- pre-image (from_value); the UPDATE applies only if that event exists and the row still needs the change.
-- Idempotent: a re-run changes nothing (guards; INSERT OR IGNORE on the UNIQUE idempotency_key).

SELECT job_id, status, execution_mode, emitter_id, intended_schedule,
       CASE
         WHEN job_id = 'cf.meridian-bootstrap' THEN (status = 'retired' AND execution_mode = 'retired' AND intended_schedule = '{"kind":"none"}')
         WHEN job_id = 'local.financialfact-backfill' THEN (status = 'retired' AND execution_mode = 'retired' AND intended_schedule = '{"kind":"none"}')
         WHEN job_id = 'cf.meridian-entities-enrich.expbf' THEN (json_extract(intended_schedule, '$.observed_since') = '2026-11-22T05:50:00Z')
         WHEN job_id = 'local.entities-enrich-boost' THEN (json_type(intended_schedule, '$.utc_targets') IS NULL AND json_type(intended_schedule, '$.installed_utc_offset') IS NULL)
         WHEN job_id = 'local.firds-weekly-seed' THEN (emitter_id = 'firds-local' AND json_type(intended_schedule, '$.observed_since') IS NOT NULL)
         ELSE (status = 'retired' AND execution_mode = 'retired')
       END AS done,
       (SELECT COUNT(*) FROM ops_case_event e WHERE e.idempotency_key = 'registry:MA-DEC-OPS.JOBS:' ||
          CASE WHEN ops_job_registry.job_id = 'cf.meridian-bootstrap' THEN '#1:' WHEN ops_job_registry.job_id = 'local.financialfact-backfill' THEN '#2:' WHEN ops_job_registry.job_id = 'cf.meridian-entities-enrich.expbf' THEN '#3:' WHEN ops_job_registry.job_id = 'local.entities-enrich-boost' THEN '#4:' WHEN ops_job_registry.job_id = 'local.firds-weekly-seed' THEN '#5:' ELSE '#7:' END || ops_job_registry.job_id) AS events
  FROM ops_job_registry
 WHERE job_id IN ('cf.meridian-bootstrap', 'local.financialfact-backfill', 'cf.meridian-entities-enrich.expbf', 'local.entities-enrich-boost', 'local.firds-weekly-seed', 'manual.backfill-bridgewater-13f-holdings', 'manual.backfill-bridgewater-q4-surgical', 'manual.debug-d1-raw-shape', 'manual.gate1-instrument-seed', 'manual.gate1-instrument-resume', 'manual.gate2-instrument-entity-map', 'manual.gleif-schema-migrate', 'manual.gleif-seed', 'manual.gleif-seed-4a', 'manual.gleif-seed-4d-fix', 'manual.isin-backfill', 'manual.isin-backfill-step4', 'manual.seed-ops-tables')
 ORDER BY job_id;
