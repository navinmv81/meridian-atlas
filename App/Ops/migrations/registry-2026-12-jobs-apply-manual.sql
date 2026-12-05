-- MA-DEC-OPS.JOBS (C1b D3; ASSESS.OPS §5 JOB-04) — registry #7: completed manual.* one-offs retired (apply). NOT RUN by the build packet.
-- Run only in the go-live, Founder-approved, from the repo root (runbook claude/packets/MA-DEC-OPS.JOBS_Runbook.md):
--   "App/Corporate Atlas/node_modules/.bin/wrangler" d1 execute meridian-etf --remote --file App/Ops/migrations/registry-2026-12-jobs-apply-manual.sql
-- Convention (registry-sync / 003 procedure): one guarded UPDATE per row plus an ops_case_event row
-- (subject_type 'ops_control', event_type 'registry_updated'). The event goes FIRST and records the row's
-- pre-image (from_value); the UPDATE applies only if that event exists and the row still needs the change.
-- Idempotent: a re-run changes nothing (guards; INSERT OR IGNORE on the UNIQUE idempotency_key).
-- The Founder confirms this list at the go-live. To keep a job active, delete its two statements (one block each).
-- Proposed from ASSESS.OPS §5 #7 (examples: manual.gleif-seed-4a, gate1-*, seed-ops-tables), §9 and the manifest notes
-- (claude/MA-OCT-000_job_manifest.json: "Historical", "One-off"). NOT proposed (still in use or not clearly finished):
-- manual.generate-docs (release tool, every release), manual.catchup-script, manual.gleif-reconcile-011,
-- manual.gleif-seed.13f-seed (the untracked file the standing rule says to leave alone), manual.gleif-build-local,
-- manual.gleif-resolve, manual.gate2-refresh, manual.gate3-exposure, manual.gate4-flags,
-- manual.task_6a_instrument_normalization, manual.seed-entity-cik, manual.seed-etf-master and the 13F seeds
-- (manual.seed-filing13f, -holdings, -issuereventstream, -issuerfilingmaster, -issuerperiodsummary, -managermaster,
-- -managerpositions). Guard: only a row that is still execution_mode 'manual' and status 'active' changes.
-- Writes: ≤ 13 rows + 13 events (+ indexes) ≈ 65. No alerting effect (manual jobs have no schedule).

-- #7 manual.backfill-bridgewater-13f-holdings: completed one-off; manifest note: One-off backfill
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: One-off backfill'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings'
    FROM ops_job_registry WHERE job_id = 'manual.backfill-bridgewater-13f-holdings' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.backfill-bridgewater-13f-holdings' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings');

-- #7 manual.backfill-bridgewater-q4-surgical: completed one-off; manifest note: One-off
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: One-off'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-q4-surgical'
    FROM ops_job_registry WHERE job_id = 'manual.backfill-bridgewater-q4-surgical' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.backfill-bridgewater-q4-surgical' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-q4-surgical');

-- #7 manual.debug-d1-raw-shape: completed one-off; manifest note: debug script with write statements (flagged)
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: debug script with write statements (flagged)'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.debug-d1-raw-shape'
    FROM ops_job_registry WHERE job_id = 'manual.debug-d1-raw-shape' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.debug-d1-raw-shape' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.debug-d1-raw-shape');

-- #7 manual.gate1-instrument-seed: completed one-off; manifest note: Historical
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: Historical'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-seed'
    FROM ops_job_registry WHERE job_id = 'manual.gate1-instrument-seed' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gate1-instrument-seed' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-seed');

-- #7 manual.gate1-instrument-resume: completed one-off; manifest note: Historical
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: Historical'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume'
    FROM ops_job_registry WHERE job_id = 'manual.gate1-instrument-resume' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gate1-instrument-resume' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume');

-- #7 manual.gate2-instrument-entity-map: completed one-off; manifest note: Historical
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: Historical'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.gate2-instrument-entity-map'
    FROM ops_job_registry WHERE job_id = 'manual.gate2-instrument-entity-map' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gate2-instrument-entity-map' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate2-instrument-entity-map');

-- #7 manual.gleif-schema-migrate: completed one-off; manifest note: Historical migration
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: Historical migration'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-schema-migrate'
    FROM ops_job_registry WHERE job_id = 'manual.gleif-schema-migrate' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gleif-schema-migrate' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-schema-migrate');

-- #7 manual.gleif-seed: completed one-off; manifest note: Historical GLEIF Phase 4 loader
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: Historical GLEIF Phase 4 loader'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed'
    FROM ops_job_registry WHERE job_id = 'manual.gleif-seed' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gleif-seed' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed');

-- #7 manual.gleif-seed-4a: completed one-off; manifest note: Historical (ASSESS.OPS §5 #7 example)
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: Historical (ASSESS.OPS §5 #7 example)'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4a'
    FROM ops_job_registry WHERE job_id = 'manual.gleif-seed-4a' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gleif-seed-4a' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4a');

-- #7 manual.gleif-seed-4d-fix: completed one-off; manifest note: Historical
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: Historical'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4d-fix'
    FROM ops_job_registry WHERE job_id = 'manual.gleif-seed-4d-fix' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gleif-seed-4d-fix' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gleif-seed-4d-fix');

-- #7 manual.isin-backfill: completed one-off; manifest note: Historical
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: Historical'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill'
    FROM ops_job_registry WHERE job_id = 'manual.isin-backfill' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.isin-backfill' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill');

-- #7 manual.isin-backfill-step4: completed one-off; manifest note: Historical
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: Historical'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill-step4'
    FROM ops_job_registry WHERE job_id = 'manual.isin-backfill-step4' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.isin-backfill-step4' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.isin-backfill-step4');

-- #7 manual.seed-ops-tables: completed one-off; ASSESS.OPS §9: writes to retired tables; its POST paths return 401
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; ASSESS.OPS §9: writes to retired tables; its POST paths return 401'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables'
    FROM ops_job_registry WHERE job_id = 'manual.seed-ops-tables' AND execution_mode = 'manual' AND status = 'active';
UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.seed-ops-tables' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables');
