-- MA-DEC-GOLIVE (DAYS F2) — post-check. ONE read-only statement, run with --command (runbook M1: --file returns no rows):
--   "App/Corporate Atlas/node_modules/.bin/wrangler" d1 execute meridian-etf --remote --json --command "$(cat App/Ops/migrations/registry-2026-12-holdings-days-postcheck.sql)"
-- EXPECT one row: exprs = ["0 4 * * sun,wed,fri"], done = 1, events = 1 (rollback_events = 0). ≈ 3 rows read (PK + UNIQUE index).
SELECT job_id, json_extract(intended_schedule, '$.exprs') AS exprs,
       (json_extract(intended_schedule, '$.exprs') = '["0 4 * * sun,wed,fri"]') AS done,
       (SELECT COUNT(*) FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings') AS events,
       (SELECT COUNT(*) FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings') AS rollback_events
  FROM ops_job_registry WHERE job_id = 'cf.meridian-holdings';
