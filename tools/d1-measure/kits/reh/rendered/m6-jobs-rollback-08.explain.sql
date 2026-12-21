EXPLAIN QUERY PLAN UPDATE ops_job_registry SET intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'local.entities-enrich-boost' AND json_type(intended_schedule, '$.utc_targets') IS NULL AND json_type(intended_schedule, '$.installed_utc_offset') IS NULL
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#4:local.entities-enrich-boost');
