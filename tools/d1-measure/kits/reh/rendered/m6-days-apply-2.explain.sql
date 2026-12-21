EXPLAIN QUERY PLAN UPDATE ops_job_registry SET intended_schedule = json_set(intended_schedule, '$.exprs', json_array('0 4 * * sun,wed,fri')), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-holdings' AND json_valid(intended_schedule)
   AND json_extract(intended_schedule, '$.exprs') IS NOT '["0 4 * * sun,wed,fri"]'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings');
