#!/bin/bash
# MA-SEP-003 — soft stop. Creates the pause flag file that
# firds-local-seed.mjs checks as the very first thing it does, before any
# network call or D1 write. The LaunchAgent stays loaded and scheduled;
# each fire while paused is a true no-op (logged as such). Does not touch
# launchctl at all — see firds-seed-uninstall.sh for the hard stop.
#
# MA-DEC-OPS.JOBS (ASSESS.OPS §3 "Pause check"): once FIRDS reports to the Ops ledger (registry
# local.firds-weekly-seed has emitter_id 'firds-local'), a Sunday with no run is a job_missed case
# (sev2, 12 h after 11:00 London). A paused fire sends nothing (pause = no network, by design), so a
# pause that spans a Sunday ALSO needs an ops_job_pause row, which turns those slots into `paused`.
# Run from the repo root (Founder-approved, like any D1 write; ~4 row-writes), with ENDS_AT = the
# planned resume time (ISO UTC) and a reason:
#
#   App/Corporate Atlas/node_modules/.bin/wrangler d1 execute meridian-etf --remote --command "
#     INSERT INTO ops_job_pause (job_id, starts_at, ends_at, reason, created_by)
#       SELECT 'local.firds-weekly-seed', strftime('%Y-%m-%dT%H:%M:%SZ','now'), '<ENDS_AT>', '<reason>', 'ops_lead:wrangler'
#       WHERE NOT EXISTS (SELECT 1 FROM ops_job_pause WHERE job_id = 'local.firds-weekly-seed'
#                         AND ends_at > strftime('%Y-%m-%dT%H:%M:%SZ','now'));
#     INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, payload,
#       actor, actor_source, actor_role, occurred_at, idempotency_key)
#       VALUES ('ops_control', 'local.firds-weekly-seed', 'pause_added', NULL, '<ENDS_AT>',
#               json_object('reason', '<reason>'), 'ops_lead:wrangler', 'system', 'Operations Lead',
#               strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'pause:local.firds-weekly-seed:<ENDS_AT>');"
#
# On resume, end it early: UPDATE ops_job_pause SET ends_at = strftime('%Y-%m-%dT%H:%M:%SZ','now')
#   WHERE job_id = 'local.firds-weekly-seed' AND ends_at > strftime('%Y-%m-%dT%H:%M:%SZ','now')
#   AND starts_at < strftime('%Y-%m-%dT%H:%M:%SZ','now');  (plus a 'pause_ended' ops_case_event row)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CORP_ATLAS_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
FLAG_PATH="$CORP_ATLAS_DIR/.firds-seed-paused"

echo "paused at $(date -u +"%Y-%m-%dT%H:%M:%SZ") by firds-seed-pause.sh" > "$FLAG_PATH"
echo "Paused. Flag file written: $FLAG_PATH"
echo "The LaunchAgent (if installed) stays scheduled — each fire while paused will be a no-op."
echo "Resume with: $SCRIPT_DIR/firds-seed-resume.sh"
echo "If the pause spans a Sunday and FIRDS reports to Ops, also add an ops_job_pause row (see this script's header)."
