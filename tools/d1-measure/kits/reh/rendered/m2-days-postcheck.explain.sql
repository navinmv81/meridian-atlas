EXPLAIN QUERY PLAN SELECT job_id, json_extract(intended_schedule, '$.exprs') AS exprs,
       (json_extract(intended_schedule, '$.exprs') = '["0 4 * * sun,wed,fri"]') AS done,
       (SELECT COUNT(*) FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings') AS events,
       (SELECT COUNT(*) FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings') AS rollback_events
  FROM ops_job_registry WHERE job_id = 'cf.meridian-holdings';;
