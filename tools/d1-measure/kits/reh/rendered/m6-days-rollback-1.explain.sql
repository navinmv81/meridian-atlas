EXPLAIN QUERY PLAN INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'),
         json_object('packet', 'MA-DEC-GOLIVE', 'item', 'DAYS-F2', 'action', 'rollback'),
         'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-holdings'
     AND intended_schedule = (SELECT json_extract(to_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings');
