EXPLAIN QUERY PLAN UPDATE ops_job_registry SET intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-entities-enrich.expbf' AND json_extract(intended_schedule, '$.observed_since') = '2026-11-22T05:50:00Z'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#3:cf.meridian-entities-enrich.expbf');
