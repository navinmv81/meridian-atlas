-- MA-DEC-OPS.JOBS (C1b D3; ASSESS.OPS §5 JOB-04) — registry rollback (#1–#5 and #7). NOT RUN by the build packet.
-- Run only in the go-live, Founder-approved, from the repo root (runbook claude/packets/MA-DEC-OPS.JOBS_Runbook.md):
--   "App/Corporate Atlas/node_modules/.bin/wrangler" d1 execute meridian-etf --remote --file App/Ops/migrations/registry-2026-12-jobs-rollback.sql
-- Restores each changed field from the pre-image recorded by the apply's own event (from_value), only on a row
-- that still holds this packet's values (a later change is never clobbered), with a rollback event first.
-- Rolling back #5 makes the ingest refuse firds-local (403): reinstall the FIRDS agent on the old file too (runbook).
-- Convention (registry-sync / 003 procedure): one guarded UPDATE per row plus an ops_case_event row
-- (subject_type 'ops_control', event_type 'registry_updated'). The event goes FIRST and records the row's
-- pre-image (from_value); the UPDATE applies only if that event exists and the row still needs the change.
-- Idempotent: a re-run changes nothing (guards; INSERT OR IGNORE on the UNIQUE idempotency_key).

-- #1 cf.meridian-bootstrap
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode, 'intended_schedule', intended_schedule),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#1', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-bootstrap' AND status = 'retired' AND execution_mode = 'retired' AND intended_schedule = '{"kind":"none"}'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap'), intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-bootstrap' AND status = 'retired' AND execution_mode = 'retired' AND intended_schedule = '{"kind":"none"}'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap');

-- #2 local.financialfact-backfill
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode, 'intended_schedule', intended_schedule),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#2', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill'
    FROM ops_job_registry WHERE job_id = 'local.financialfact-backfill' AND status = 'retired' AND execution_mode = 'retired' AND intended_schedule = '{"kind":"none"}'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill'), intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'local.financialfact-backfill' AND status = 'retired' AND execution_mode = 'retired' AND intended_schedule = '{"kind":"none"}'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill');

-- #3 cf.meridian-entities-enrich.expbf
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#3', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-entities-enrich.expbf' AND json_extract(intended_schedule, '$.observed_since') = '2026-11-22T05:50:00Z'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf');
UPDATE ops_job_registry SET intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-entities-enrich.expbf' AND json_extract(intended_schedule, '$.observed_since') = '2026-11-22T05:50:00Z'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf');

-- #4 local.entities-enrich-boost
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#4', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost'
    FROM ops_job_registry WHERE job_id = 'local.entities-enrich-boost' AND json_type(intended_schedule, '$.utc_targets') IS NULL AND json_type(intended_schedule, '$.installed_utc_offset') IS NULL
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost');
UPDATE ops_job_registry SET intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'local.entities-enrich-boost' AND json_type(intended_schedule, '$.utc_targets') IS NULL AND json_type(intended_schedule, '$.installed_utc_offset') IS NULL
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost');

-- #5 local.firds-weekly-seed
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('emitter_id', emitter_id, 'intended_schedule', intended_schedule),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#5', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed'
    FROM ops_job_registry WHERE job_id = 'local.firds-weekly-seed' AND emitter_id = 'firds-local' AND json_type(intended_schedule, '$.observed_since') IS NOT NULL
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed');
UPDATE ops_job_registry SET emitter_id = (SELECT json_extract(from_value, '$.emitter_id') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed'), intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'local.firds-weekly-seed' AND emitter_id = 'firds-local' AND json_type(intended_schedule, '$.observed_since') IS NOT NULL
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed');

-- #7 manual.backfill-bridgewater-13f-holdings
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings'
    FROM ops_job_registry WHERE job_id = 'manual.backfill-bridgewater-13f-holdings' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.backfill-bridgewater-13f-holdings' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings');

-- #7 manual.backfill-bridgewater-q4-surgical
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-q4-surgical'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-q4-surgical'
    FROM ops_job_registry WHERE job_id = 'manual.backfill-bridgewater-q4-surgical' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-q4-surgical');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-q4-surgical'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-q4-surgical'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.backfill-bridgewater-q4-surgical' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-q4-surgical')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-q4-surgical');

-- #7 manual.debug-d1-raw-shape
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.debug-d1-raw-shape'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.debug-d1-raw-shape'
    FROM ops_job_registry WHERE job_id = 'manual.debug-d1-raw-shape' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.debug-d1-raw-shape');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.debug-d1-raw-shape'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.debug-d1-raw-shape'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.debug-d1-raw-shape' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.debug-d1-raw-shape')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.debug-d1-raw-shape');

-- #7 manual.gate1-instrument-seed
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-seed'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-seed'
    FROM ops_job_registry WHERE job_id = 'manual.gate1-instrument-seed' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-seed');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-seed'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-seed'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gate1-instrument-seed' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-seed')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-seed');

-- #7 manual.gate1-instrument-resume
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume'
    FROM ops_job_registry WHERE job_id = 'manual.gate1-instrument-resume' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gate1-instrument-resume' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume');

-- #7 manual.gate2-instrument-entity-map
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate2-instrument-entity-map'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gate2-instrument-entity-map'
    FROM ops_job_registry WHERE job_id = 'manual.gate2-instrument-entity-map' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate2-instrument-entity-map');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate2-instrument-entity-map'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate2-instrument-entity-map'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gate2-instrument-entity-map' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate2-instrument-entity-map')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gate2-instrument-entity-map');

-- #7 manual.gleif-schema-migrate
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-schema-migrate'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gleif-schema-migrate'
    FROM ops_job_registry WHERE job_id = 'manual.gleif-schema-migrate' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-schema-migrate');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-schema-migrate'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-schema-migrate'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gleif-schema-migrate' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-schema-migrate')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gleif-schema-migrate');

-- #7 manual.gleif-seed
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gleif-seed'
    FROM ops_job_registry WHERE job_id = 'manual.gleif-seed' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gleif-seed' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gleif-seed');

-- #7 manual.gleif-seed-4a
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4a'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4a'
    FROM ops_job_registry WHERE job_id = 'manual.gleif-seed-4a' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4a');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4a'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4a'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gleif-seed-4a' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4a')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4a');

-- #7 manual.gleif-seed-4d-fix
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4d-fix'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4d-fix'
    FROM ops_job_registry WHERE job_id = 'manual.gleif-seed-4d-fix' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4d-fix');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4d-fix'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4d-fix'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gleif-seed-4d-fix' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4d-fix')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4d-fix');

-- #7 manual.isin-backfill
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.isin-backfill'
    FROM ops_job_registry WHERE job_id = 'manual.isin-backfill' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.isin-backfill' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.isin-backfill');

-- #7 manual.isin-backfill-step4
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill-step4'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.isin-backfill-step4'
    FROM ops_job_registry WHERE job_id = 'manual.isin-backfill-step4' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill-step4');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill-step4'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill-step4'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.isin-backfill-step4' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill-step4')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.isin-backfill-step4');

-- #7 manual.seed-ops-tables
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables'
    FROM ops_job_registry WHERE job_id = 'manual.seed-ops-tables' AND status = 'retired' AND execution_mode = 'retired'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables');
UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.seed-ops-tables' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables');
