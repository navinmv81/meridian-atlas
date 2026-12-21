EXPLAIN QUERY PLAN INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; ASSESS.OPS §9: writes to retired tables; its POST paths return 401'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.seed-ops-tables'
    FROM ops_job_registry WHERE job_id = 'manual.seed-ops-tables' AND execution_mode = 'manual' AND status = 'active';
