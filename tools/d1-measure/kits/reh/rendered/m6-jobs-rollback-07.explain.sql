EXPLAIN QUERY PLAN INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#4', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost'
    FROM ops_job_registry WHERE job_id = 'local.entities-enrich-boost' AND json_type(intended_schedule, '$.utc_targets') IS NULL AND json_type(intended_schedule, '$.installed_utc_offset') IS NULL
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost');
