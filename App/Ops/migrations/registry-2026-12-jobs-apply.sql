-- MA-DEC-OPS.JOBS (C1b D3; ASSESS.OPS §5 JOB-04) — registry rows #1–#5 (apply). NOT RUN by the build packet.
-- Run only in the go-live, Founder-approved, from the repo root (runbook claude/packets/MA-DEC-OPS.JOBS_Runbook.md):
--   "App/Corporate Atlas/node_modules/.bin/wrangler" d1 execute meridian-etf --remote --file App/Ops/migrations/registry-2026-12-jobs-apply.sql
-- Convention (registry-sync / 003 procedure): one guarded UPDATE per row plus an ops_case_event row
-- (subject_type 'ops_control', event_type 'registry_updated'). The event goes FIRST and records the row's
-- pre-image (from_value); the UPDATE applies only if that event exists and the row still needs the change.
-- Idempotent: a re-run changes nothing (guards; INSERT OR IGNORE on the UNIQUE idempotency_key).
-- Order inside the go-live: AFTER the firds-local key hash is in OPS_INGEST_KEYS and BEFORE the FIRDS agent is
-- reinstalled on the new seed (#5 makes the ingest accept emitter firds-local; until then its events get 403).
-- #6 (cf.meridian-entities-enrich.phase1) has no change. #7 is a separate file (registry-2026-12-jobs-apply-manual.sql).
-- Reads: 5 PK lookups per statement pair (+ the UNIQUE idempotency index). Writes: ≤ 5 rows + 5 events (+ indexes) ≈ 25.

-- #1 cf.meridian-bootstrap: cron removed 2026-11-27 (MA-NOV-PATCH.REL, crons = []); ends 6 false job_missed a day and the schedule_drift case
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode, 'intended_schedule', intended_schedule), json_object('status', 'retired', 'execution_mode', 'retired', 'intended_schedule', '{"kind":"none"}'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#1', 'reason', 'cron removed 2026-11-27 (MA-NOV-PATCH.REL, crons = []); ends 6 false job_missed a day and the schedule_drift case'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-bootstrap' AND (status IS NOT 'retired' OR execution_mode IS NOT 'retired' OR intended_schedule IS NOT '{"kind":"none"}');
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', intended_schedule = '{"kind":"none"}', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-bootstrap' AND (status IS NOT 'retired' OR execution_mode IS NOT 'retired' OR intended_schedule IS NOT '{"kind":"none"}')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#1:cf.meridian-bootstrap');

-- #2 local.financialfact-backfill: plist moved to ~/Library/LaunchAgents/_retired-meridian/ on 2026-11-27; not loaded
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode, 'intended_schedule', intended_schedule), json_object('status', 'retired', 'execution_mode', 'retired', 'intended_schedule', '{"kind":"none"}'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#2', 'reason', 'plist moved to ~/Library/LaunchAgents/_retired-meridian/ on 2026-11-27; not loaded'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill'
    FROM ops_job_registry WHERE job_id = 'local.financialfact-backfill' AND (status IS NOT 'retired' OR execution_mode IS NOT 'retired' OR intended_schedule IS NOT '{"kind":"none"}');
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', intended_schedule = '{"kind":"none"}', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'local.financialfact-backfill' AND (status IS NOT 'retired' OR execution_mode IS NOT 'retired' OR intended_schedule IS NOT '{"kind":"none"}')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill');

-- #3 cf.meridian-entities-enrich.expbf: slots before go-live (switch-on 2026-11-22) are unobserved, not missed (7 false cases 15-21 Nov)
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule), json_object('intended_schedule', json_set(intended_schedule, '$.observed_since', '2026-11-22T05:50:00Z')),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#3', 'reason', 'slots before go-live (switch-on 2026-11-22) are unobserved, not missed (7 false cases 15-21 Nov)'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-entities-enrich.expbf' AND json_valid(intended_schedule) AND json_extract(intended_schedule, '$.observed_since') IS NOT '2026-11-22T05:50:00Z';
UPDATE ops_job_registry SET intended_schedule = json_set(intended_schedule, '$.observed_since', '2026-11-22T05:50:00Z'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-entities-enrich.expbf' AND json_valid(intended_schedule) AND json_extract(intended_schedule, '$.observed_since') IS NOT '2026-11-22T05:50:00Z'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf');

-- #4 local.entities-enrich-boost: boost hours are London-local (11:50/17:50) and the runner labels London slots (MA-DEC-OPS.JOBS item 4); stale utc_targets removed; a fixed installed_utc_offset would raise a false dst_shift every BST season
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule), json_object('intended_schedule', json_remove(intended_schedule, '$.utc_targets', '$.installed_utc_offset')),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#4', 'reason', 'boost hours are London-local (11:50/17:50) and the runner labels London slots (MA-DEC-OPS.JOBS item 4); stale utc_targets removed; a fixed installed_utc_offset would raise a false dst_shift every BST season'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost'
    FROM ops_job_registry WHERE job_id = 'local.entities-enrich-boost' AND json_valid(intended_schedule) AND (json_type(intended_schedule, '$.utc_targets') IS NOT NULL OR json_type(intended_schedule, '$.installed_utc_offset') IS NOT NULL);
UPDATE ops_job_registry SET intended_schedule = json_remove(intended_schedule, '$.utc_targets', '$.installed_utc_offset'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'local.entities-enrich-boost' AND json_valid(intended_schedule) AND (json_type(intended_schedule, '$.utc_targets') IS NOT NULL OR json_type(intended_schedule, '$.installed_utc_offset') IS NOT NULL)
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost');

-- #5 local.firds-weekly-seed: JOB-01: FIRDS reports as emitter firds-local; observed from the first Sunday 11:00 slot after this apply (10:30Z; valid for an apply before 2027-03-28, GMT)
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('emitter_id', emitter_id, 'intended_schedule', intended_schedule), json_object('emitter_id', 'firds-local', 'intended_schedule', json_set(intended_schedule, '$.observed_since', date('now','-11 hours','+1 day','weekday 0') || 'T10:30:00Z')),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#5', 'reason', 'JOB-01: FIRDS reports as emitter firds-local; observed from the first Sunday 11:00 slot after this apply (10:30Z; valid for an apply before 2027-03-28, GMT)'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed'
    FROM ops_job_registry WHERE job_id = 'local.firds-weekly-seed' AND json_valid(intended_schedule) AND (emitter_id IS NOT 'firds-local' OR json_type(intended_schedule, '$.observed_since') IS NULL);
UPDATE ops_job_registry SET emitter_id = 'firds-local', intended_schedule = json_set(intended_schedule, '$.observed_since', date('now','-11 hours','+1 day','weekday 0') || 'T10:30:00Z'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'local.firds-weekly-seed' AND json_valid(intended_schedule) AND (emitter_id IS NOT 'firds-local' OR json_type(intended_schedule, '$.observed_since') IS NULL)
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed');
