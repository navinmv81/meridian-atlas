EXPLAIN QUERY PLAN UPDATE ops_job_registry SET emitter_id = 'firds-local', intended_schedule = json_set(intended_schedule, '$.observed_since', date('now','-11 hours','+1 day','weekday 0') || 'T10:30:00Z'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'local.firds-weekly-seed' AND json_valid(intended_schedule) AND (emitter_id IS NOT 'firds-local' OR json_type(intended_schedule, '$.observed_since') IS NULL)
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#5:local.firds-weekly-seed');
