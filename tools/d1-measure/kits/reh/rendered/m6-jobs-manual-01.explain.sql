EXPLAIN QUERY PLAN INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('status', status, 'execution_mode', execution_mode), json_object('status', 'retired', 'execution_mode', 'retired'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#7', 'reason', 'completed one-off; manifest note: One-off backfill'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings'
    FROM ops_job_registry WHERE job_id = 'manual.backfill-bridgewater-13f-holdings' AND execution_mode = 'manual' AND status = 'active';
