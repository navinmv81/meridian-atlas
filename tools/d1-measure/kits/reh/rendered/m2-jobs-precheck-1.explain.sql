EXPLAIN QUERY PLAN SELECT job_id, status, execution_mode, emitter_id, intended_schedule,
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
