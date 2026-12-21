EXPLAIN QUERY PLAN UPDATE ops_job_registry
   SET intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'),
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-holdings'
   AND intended_schedule = (SELECT json_extract(to_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings');
