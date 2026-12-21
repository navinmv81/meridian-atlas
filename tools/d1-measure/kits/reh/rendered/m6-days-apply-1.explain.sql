EXPLAIN QUERY PLAN INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule),
         json_object('intended_schedule', json_set(intended_schedule, '$.exprs', json_array('0 4 * * sun,wed,fri'))),
         json_object('packet', 'MA-DEC-GOLIVE', 'item', 'DAYS-F2', 'reason', 'holdings cron 0 4 * * sun,wed,fri (MA-DEC-HLD.DAYS F2)'),
         'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-holdings' AND json_valid(intended_schedule)
     AND json_extract(intended_schedule, '$.exprs') IS NOT '["0 4 * * sun,wed,fri"]';
