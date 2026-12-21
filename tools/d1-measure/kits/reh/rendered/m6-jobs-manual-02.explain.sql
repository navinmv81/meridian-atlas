EXPLAIN QUERY PLAN UPDATE ops_job_registry SET status = 'retired', execution_mode = 'retired', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'manual.backfill-bridgewater-13f-holdings' AND execution_mode = 'manual' AND status = 'active'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#7:manual.backfill-bridgewater-13f-holdings');
