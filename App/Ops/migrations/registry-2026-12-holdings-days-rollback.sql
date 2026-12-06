-- MA-DEC-GOLIVE (DAYS F2) — rollback. Built by MA-DEC-GOLIVE.PREP (P7c). NOT RUN by the build packet.
-- Run only in the go-live (runbook S8 rollback / §6.2 #5), from the repo root:
--   "App/Corporate Atlas/node_modules/.bin/wrangler" d1 execute meridian-etf --remote --yes --file App/Ops/migrations/registry-2026-12-holdings-days-rollback.sql
-- then the post-check with --command: EXPECT exprs = ["0 4 * * sun"], done = 0, events = 1, rollback_events = 1.
-- Restores intended_schedule from the pre-image the apply's own event recorded (from_value) — the exact text.
-- Two fixes to the runbook v1 Appendix A text (MA-DEC-GOLIVE.PLAN.REVIEW §6 P7c):
--   (1) the guard is the WHOLE value: it acts only while intended_schedule still equals exactly what the apply wrote
--       (the apply event's to_value), so a later change to any key (grace_s, tz, …) is never clobbered;
--   (2) a rollback audit event goes first (registry-2026-12-jobs-rollback.sql style), and the UPDATE needs it.
-- Idempotent: a re-run changes nothing.

INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'ops_control', job_id, 'registry_updated', json_object('intended_schedule', intended_schedule),
         (SELECT from_value FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'),
         json_object('packet', 'MA-DEC-GOLIVE', 'item', 'DAYS-F2', 'action', 'rollback'),
         'ops_lead:wrangler', 'system', 'Operations Lead', strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'
    FROM ops_job_registry WHERE job_id = 'cf.meridian-holdings'
     AND intended_schedule = (SELECT json_extract(to_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings');
UPDATE ops_job_registry
   SET intended_schedule = (SELECT json_extract(from_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings'),
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE job_id = 'cf.meridian-holdings'
   AND intended_schedule = (SELECT json_extract(to_value, '$.intended_schedule') FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings')
   AND EXISTS (SELECT 1 FROM ops_case_event WHERE idempotency_key = 'registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings');
