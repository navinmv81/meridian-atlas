EXPLAIN QUERY PLAN INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf'),
         json_object('packet', 'MA-DEC-OPS.JOBS', 'item', '#3', 'action', 'rollback'), 'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-entities-enrich.expbf' AND json_extract(intended_schedule, '$.observed_since') = '2026-11-22T05:50:00Z'
     AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf');
