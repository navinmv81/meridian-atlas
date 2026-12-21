UPDATE ops_job_registry SET status = (SELECT json_extract(from_value, '$.status') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume'), execution_mode = (SELECT json_extract(from_value, '$.execution_mode') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.gate1-instrument-resume' AND status = 'retired' AND execution_mode = 'retired'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-OPS.JOBS:#7:manual.gate1-instrument-resume')
