EXPLAIN QUERY PLAN UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', intended_schedule = '{"kind":"none"}', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'local.financialfact-backfill' AND (status IS NOT 'retired' OR execution_mode IS NOT 'retired' OR intended_schedule IS NOT '{"kind":"none"}')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#2:local.financialfact-backfill');
