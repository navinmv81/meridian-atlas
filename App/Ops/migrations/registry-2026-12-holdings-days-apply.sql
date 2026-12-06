-- MA-DEC-GOLIVE (DAYS F2; MA-DEC-HLD.DAYS F2, runbook Appendix A) — registry: cf.meridian-holdings intended_schedule.exprs
-- → ["0 4 * * sun,wed,fri"]. Built by MA-DEC-GOLIVE.PREP (P7a). NOT RUN by the build packet.
-- Run only in the go-live (runbook S8.4), Founder-approved, from the repo root, after registry-2026-12-jobs-apply.sql:
--   "App/Corporate Atlas/node_modules/.bin/wrangler" d1 execute meridian-etf --remote --yes --file App/Ops/migrations/registry-2026-12-holdings-days-apply.sql
-- Its gate is the post-check (registry-2026-12-holdings-days-postcheck.sql, run with --command), never the file total.
-- Convention (registry-2026-12-jobs-apply.sql): the audit event goes FIRST and records the row's pre-image
-- (from_value); the UPDATE applies only if that event exists and the row still needs the change. Every other field
-- of the row, and every other key of intended_schedule, is left as it is.
-- Idempotent: a re-run changes nothing (guards; INSERT OR IGNORE on the UNIQUE idempotency_key). ≈ 2–4 row writes.

INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule),
         json_object('intended_schedule', json_set(intended_schedule, '$.exprs', json_array('0 4 * * sun,wed,fri'))),
         json_object('packet', 'MA-DEC-GOLIVE', 'item', 'DAYS-F2', 'reason', 'holdings cron 0 4 * * sun,wed,fri (MA-DEC-HLD.DAYS F2)'),
         'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-holdings' AND json_valid(intended_schedule)
     AND json_extract(intended_schedule, '$.exprs') IS NOT '["0 4 * * sun,wed,fri"]';
UPDATE ops_job_registry SET intended_schedule = json_set(intended_schedule, '$.exprs', json_array('0 4 * * sun,wed,fri')), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-holdings' AND json_valid(intended_schedule)
   AND json_extract(intended_schedule, '$.exprs') IS NOT '["0 4 * * sun,wed,fri"]'
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings');
