#!/usr/bin/env node
// case-cleanup.mjs — MA-DEC-OPS.JOBS item 5 (ASSESS.OPS §5 "Case clean-up", §6, F4). Generates SQL; never runs it.
//
// The false job_missed cases come from three registry/labelling faults. They are selected by DATA, not by a
// hand list: job_id + exception_type + the slot in the dedupe key (job_missed:<job>:<YYYY-MM-DDTHH:MMZ>), plus
// for the boost the proof that a run DID fire for that slot under the stale pre-DST label:
//   G1 boost     — slot ≥ 2026-10-25 AND a boost run started in [slot, slot+3 h) whose detail.slot is slot − 1 h
//                  (the runner's fixed-UTC label). A genuinely missed fire has no such run and stays open.
//   G2 bootstrap — slot ≥ 2026-11-27T20:00Z (cron removed 27 Nov; last run 16:00Z) and no run near the slot.
//   G3 expbf     — slot in [2026-11-15, 2026-11-22T05:50Z) (before its go-live).
// They are dismissed as false_positive with the note "false positive (registry/labelling): …" — the console's
// own `dismiss` action (src/cases.js): event row first (pre-image in the payload), then the guarded UPDATE.
// Individually reviewed cases (ASSESS.OPS §5), each only if named with --with:
//   I1 EXC-S-763F2D4EEA43 schedule_drift (bootstrap) → resolved/fixed, only once registry #1 is applied
//   I2 EXC-S-AD855D22978A job_frozen (bootstrap)     → resolved/superseded, only once registry #1 is applied
//   I3 bootstrap job_missed 2026-11-06T00:00Z, 04:00Z (around its redeploy; real) → resolved/transient
//   I4 boost job_missed before 2026-10-25 (7, 8, 12 Oct; real misses)            → resolved/transient
//
// Count-checked: the apply SQL carries the count the Founder confirmed from the pre-check for every group;
// a group whose live count differs at apply time writes nothing (each event INSERT is guarded by it).
//
// Usage:
//   node App/Ops/tools/case-cleanup.mjs --static            rewrite the committed precheck / postcheck / rollback
//   node App/Ops/tools/case-cleanup.mjs --apply --G1 76 --G2 48 --G3 7 [--with I1,I2,I3,I4] [--I3 2 --I4 3] --out <file.sql>
//     (the counts are the pre-check's `n` per group; a group left out is not applied)

import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MIG = path.resolve(HERE, '../migrations');
export const ACTOR = 'ops_lead:wrangler';
export const KEY_PREFIX = 'cleanup:MA-DEC-OPS.JOBS:';
export const RB_PREFIX = 'cleanup-rollback:MA-DEC-OPS.JOBS:';
const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";
const q = s => `'${String(s).replace(/'/g, "''")}'`;
const BOOST = 'local.entities-enrich-boost', BOOT = 'cf.meridian-bootstrap', EXPBF = 'cf.meridian-entities-enrich.expbf';
const slotOf = (a, job) => `substr(${a}.dedupe_key, ${`job_missed:${job}:`.length + 1})`;     // 'YYYY-MM-DDTHH:MMZ'
const missed = (a, job) => `${a}.job_id = ${q(job)} AND ${a}.exception_type = 'job_missed' AND ${a}.dedupe_key LIKE ${q(`job_missed:${job}:%`)}`;

// sel(a) = the group's selection on alias a, status-free (the caller adds the status it needs).
export const GROUPS = {
  G1: { job: BOOST, action: 'dismiss', resolution: 'false_positive', expected_1dec: 73,
        note: 'false positive (registry/labelling): the boost fired for this slot, but its runner labelled the run with the pre-25-Oct UTC slot (slot - 1 h), so the run matched no expected slot. Fixed in MA-DEC-OPS.JOBS item 4.',
        sel: a => `${missed(a, BOOST)} AND ${a}.dedupe_key >= ${q(`job_missed:${BOOST}:2026-10-25T`)}
         AND EXISTS (SELECT 1 FROM ops_job_run r WHERE r.job_id = ${q(BOOST)}
                       AND r.started_at >= substr(${slotOf(a, BOOST)}, 1, 16)
                       AND r.started_at < strftime('%Y-%m-%dT%H:%M', substr(${slotOf(a, BOOST)}, 1, 16), '+3 hours')
                       AND json_extract(r.detail, '$.slot') = strftime('%Y-%m-%dT%H:%M', substr(${slotOf(a, BOOST)}, 1, 16), '-1 hour') || 'Z')` },
  G2: { job: BOOT, action: 'dismiss', resolution: 'false_positive', expected_1dec: 24,
        note: 'false positive (registry/labelling): meridian-bootstrap has had no cron since 2026-11-27 (MA-NOV-PATCH.REL) but the registry still expected it every 4 h. Registry row retired by MA-DEC-OPS.JOBS #1.',
        sel: a => `${missed(a, BOOT)} AND ${a}.dedupe_key >= ${q(`job_missed:${BOOT}:2026-11-27T20:00Z`)}
         AND NOT EXISTS (SELECT 1 FROM ops_job_run r WHERE r.job_id = ${q(BOOT)}
                           AND r.started_at >= strftime('%Y-%m-%dT%H:%M', substr(${slotOf(a, BOOT)}, 1, 16), '-5 minutes')
                           AND r.started_at < strftime('%Y-%m-%dT%H:%M', substr(${slotOf(a, BOOT)}, 1, 16), '+1 hour'))` },
  G3: { job: EXPBF, action: 'dismiss', resolution: 'false_positive', expected_1dec: 7,
        note: 'false positive (registry/labelling): slot before the exposure back-fill went live (switch-on 2026-11-22); the registry had no observed_since. Set by MA-DEC-OPS.JOBS #3.',
        sel: a => `${missed(a, EXPBF)} AND ${a}.dedupe_key >= ${q(`job_missed:${EXPBF}:2026-11-15T`)} AND ${a}.dedupe_key < ${q(`job_missed:${EXPBF}:2026-11-22T05:50Z`)}` },
  I1: { job: BOOT, action: 'resolve', resolution: 'fixed', expected_1dec: 1, individual: true, needsRegistry1: true,
        note: 'Reviewed (MA-DEC-OPS.JOBS): the schedule drift was real — the registry still expected a cron removed on 2026-11-27. Fixed by retiring the registry row (#1).',
        sel: a => `${a}.case_ref = 'EXC-S-763F2D4EEA43' AND ${a}.exception_type = 'schedule_drift'` },
  I2: { job: BOOT, action: 'resolve', resolution: 'superseded', expected_1dec: 1, individual: true, needsRegistry1: true,
        note: 'Reviewed (MA-DEC-OPS.JOBS): true — bootstrap did no work (complete since 2026-06-11). Superseded: the job is retired (#1).',
        sel: a => `${a}.case_ref = 'EXC-S-AD855D22978A' AND ${a}.exception_type = 'job_frozen'` },
  I3: { job: BOOT, action: 'resolve', resolution: 'transient', expected_1dec: 2, individual: true,
        note: 'Reviewed (MA-DEC-OPS.JOBS): real misses around the bootstrap redeploy on 2026-11-06; the job is now retired. No action.',
        sel: a => `${missed(a, BOOT)} AND ${a}.dedupe_key IN (${q(`job_missed:${BOOT}:2026-11-06T00:00Z`)}, ${q(`job_missed:${BOOT}:2026-11-06T04:00Z`)})` },
  I4: { job: BOOST, action: 'resolve', resolution: 'transient', expected_1dec: 3, individual: true,
        note: 'Reviewed (MA-DEC-OPS.JOBS): real missed boost fires before the 25 Oct clock change (no run for the slot). Historic; the boost is paused. No action.',
        sel: a => `${missed(a, BOOST)} AND ${a}.dedupe_key >= ${q(`job_missed:${BOOST}:2026-10-01T`)} AND ${a}.dedupe_key < ${q(`job_missed:${BOOST}:2026-10-25T`)}` }
};
const OPEN = a => `${a}.status IN ('open', 'acknowledged')`;
const TO = g => (g.action === 'dismiss' ? 'dismissed' : 'resolved');
const REG1 = `EXISTS (SELECT 1 FROM ops_job_registry WHERE job_id = ${q(BOOT)} AND status = 'retired')`;
const PRE_IMAGE = a => `json_object('status', ${a}.status, 'severity', ${a}.severity, 'owner_role', ${a}.owner_role, 'assignee', ${a}.assignee,
                                    'resolution', ${a}.resolution, 'resolved_by', ${a}.resolved_by, 'resolved_at', ${a}.resolved_at)`;

const header = (what, file) => `-- ${file} — MA-DEC-OPS.JOBS item 5 (ASSESS.OPS §5 case clean-up) — ${what}.
-- GENERATED by App/Ops/tools/case-cleanup.mjs — do not edit by hand. NOT RUN by the build packet.
-- Run from the repo root in the go-live (runbook claude/packets/MA-DEC-OPS.JOBS_Runbook.md):
--   "App/Corporate Atlas/node_modules/.bin/wrangler" d1 execute meridian-etf --remote --file App/Ops/migrations/${file}
`;

export function precheckSql() {
  const parts = Object.entries(GROUPS).map(([id, g]) =>
    `SELECT ${q(id)} AS grp, ${g.expected_1dec} AS expected_1dec, COUNT(*) AS n, group_concat(x.case_ref, ' ') AS case_refs
  FROM ops_exception x WHERE ${OPEN('x')} AND ${g.sel('x')}`);
  return header('pre-check (read-only)', 'cases-2026-12-cleanup-precheck.sql') + `-- One row per group: n = open/acknowledged cases the apply would close. Give these n to --apply (the Founder confirms
-- them). expected_1dec is ASSESS.OPS's count on 1 Dec 18:49Z: G1 and G2 may be higher now (boost slots of 1 Dec 17:50Z
-- and 2 Dec before its pause; bootstrap 6 a day until registry #1). The second query lists the boost job_missed
-- cases since 25 Oct that are NOT selected (no stale-label run: real misses) — they stay open.
-- Reads: index idx_ops_exception_job_cond / dedupe range per group, plus ≤ 2 ops_job_run index rows per boost case (≈ 1k).
${parts.join('\nUNION ALL\n')};
SELECT x.case_ref, x.dedupe_key, x.status FROM ops_exception x
 WHERE ${OPEN('x')} AND ${missed('x', BOOST)} AND x.dedupe_key >= ${q(`job_missed:${BOOST}:2026-10-25T`)} AND NOT (${GROUPS.G1.sel('x')});
`;
}

export function postcheckSql() {
  const parts = Object.entries(GROUPS).map(([id, g]) =>
    `SELECT ${q(id)} AS grp, x.status, x.resolution, COUNT(*) AS n
  FROM ops_exception x WHERE ${g.sel('x')} AND EXISTS (SELECT 1 FROM ops_case_event e WHERE e.idempotency_key = ${q(KEY_PREFIX)} || x.case_ref)
 GROUP BY x.status, x.resolution`);
  return header('post-check (read-only)', 'cases-2026-12-cleanup-postcheck.sql') + `-- Per group: the cases this clean-up closed (event key ${KEY_PREFIX}<case_ref>), by status — expect only
-- dismissed/false_positive (G1–G3) and resolved/<code> (I1–I4 that were applied), with n = the confirmed count.
${parts.join('\nUNION ALL\n')};
`;
}

export function applySql(counts, { generatedAt = new Date().toISOString() } = {}) {
  const ids = Object.keys(counts);
  if (!ids.length) throw new Error('no group to apply: give --G1/--G2/--G3 and/or --with I1,…');
  for (const id of ids) {
    if (!GROUPS[id]) throw new Error(`unknown group ${id}`);
    if (!Number.isInteger(counts[id]) || counts[id] < 0) throw new Error(`count for ${id} must be a non-negative integer (the pre-check's n)`);
  }
  const blocks = ids.map(id => {
    const g = GROUPS[id], n = counts[id], to = TO(g);
    const guard = `(SELECT COUNT(*) FROM ops_exception y WHERE ${OPEN('y')} AND ${g.sel('y')}) = ${n}` + (g.needsRegistry1 ? `\n     AND ${REG1}` : '');
    return `-- ${id} (${g.job}): ${g.action} → ${to}/${g.resolution}; confirmed count ${n}
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, body, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'exception', CAST(x.exception_id AS TEXT), ${q(to)}, x.status, ${q(to)}, ${q(g.note)},
         json_object('before', ${PRE_IMAGE('x')}, 'request', json_object('action', ${q(g.action)}, 'resolution', ${q(g.resolution)}, 'packet', 'MA-DEC-OPS.JOBS', 'group', ${q(id)})),
         ${q(ACTOR)}, 'system', 'Operations Lead', ${NOW}, ${q(KEY_PREFIX)} || x.case_ref
    FROM ops_exception x
   WHERE ${OPEN('x')} AND ${g.sel('x')}
     AND ${guard};
UPDATE ops_exception SET status = ${q(to)}, resolution = ${q(g.resolution)}, resolved_by = ${q(ACTOR)}, resolved_at = ${NOW}, updated_at = ${NOW}
 WHERE ${OPEN('ops_exception')} AND ${g.sel('ops_exception')}
   AND EXISTS (SELECT 1 FROM ops_case_event e WHERE e.idempotency_key = ${q(KEY_PREFIX)} || ops_exception.case_ref
                 AND e.subject_type = 'exception' AND e.subject_id = CAST(ops_exception.exception_id AS TEXT));
`;
  });
  const file = 'cases-2026-12-cleanup-apply.sql';
  return header(`apply (${ids.map(id => `${id}=${counts[id]}`).join(', ')}; rendered ${generatedAt})`, file) +
`-- Each group: event rows first (pre-image in payload.before), only if the group's live count still equals the confirmed
-- count; then the UPDATE, only for cases that have this clean-up's event. Idempotent: a re-run finds no open case.
-- Writes ≈ 2 rows + indexes per case (≈ 5 row-writes each).
${blocks.join('\n')}`;
}

export function rollbackSql() {
  const blocks = Object.entries(GROUPS).map(([id, g]) => {
    const to = TO(g);
    const mine = a => `${a}.status = ${q(to)} AND ${a}.resolved_by = ${q(ACTOR)} AND ${g.sel(a)}
     AND EXISTS (SELECT 1 FROM ops_case_event e WHERE e.idempotency_key = ${q(KEY_PREFIX)} || ${a}.case_ref)`;
    return `-- ${id}
INSERT OR IGNORE INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, body, payload, actor, actor_source, actor_role, occurred_at, idempotency_key)
  SELECT 'exception', CAST(x.exception_id AS TEXT), 'reopened', x.status,
         (SELECT e.from_value FROM ops_case_event e WHERE e.idempotency_key = ${q(KEY_PREFIX)} || x.case_ref),
         'Rollback of the MA-DEC-OPS.JOBS case clean-up.', json_object('before', ${PRE_IMAGE('x')}, 'request', json_object('action', 'reopen', 'packet', 'MA-DEC-OPS.JOBS', 'group', ${q(id)})),
         ${q(ACTOR)}, 'system', 'Operations Lead', ${NOW}, ${q(RB_PREFIX)} || x.case_ref
    FROM ops_exception x
   WHERE ${mine('x')};
UPDATE ops_exception
   SET status = (SELECT e.from_value FROM ops_case_event e WHERE e.idempotency_key = ${q(KEY_PREFIX)} || ops_exception.case_ref),
       resolution = NULL, resolved_by = NULL, resolved_at = NULL, updated_at = ${NOW}
 WHERE ${mine('ops_exception')}
   AND EXISTS (SELECT 1 FROM ops_case_event r WHERE r.idempotency_key = ${q(RB_PREFIX)} || ops_exception.case_ref);
`;
  });
  return header('rollback', 'cases-2026-12-cleanup-rollback.sql') +
`-- Reopens every case this clean-up closed (event key ${KEY_PREFIX}<case_ref>) to the status it had before
-- (open or acknowledged), with a 'reopened' event first. Only a case still in the state the clean-up left it
-- (same status, resolved_by ${ACTOR}) is touched. Note: the sweep never auto-resolves a case that has a 'reopened'
-- event (a human reopen is final), so these then need closing by hand.
${blocks.join('\n')}`;
}

// --- CLI ----------------------------------------------------------------------
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2);
  const opt = k => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
  if (argv.includes('--static')) {
    writeFileSync(path.join(MIG, 'cases-2026-12-cleanup-precheck.sql'), precheckSql());
    writeFileSync(path.join(MIG, 'cases-2026-12-cleanup-postcheck.sql'), postcheckSql());
    writeFileSync(path.join(MIG, 'cases-2026-12-cleanup-rollback.sql'), rollbackSql());
    console.log('wrote precheck, postcheck, rollback to App/Ops/migrations/');
  } else if (argv.includes('--apply')) {
    const counts = {};
    for (const id of ['G1', 'G2', 'G3']) if (opt(id) !== undefined) counts[id] = Number(opt(id));
    for (const id of (opt('with') || '').split(',').filter(Boolean)) {
      if (!GROUPS[id] || !GROUPS[id].individual) throw new Error(`--with takes I1..I4, got ${id}`);
      counts[id] = opt(id) !== undefined ? Number(opt(id)) : GROUPS[id].expected_1dec;
    }
    const out = opt('out');
    if (!out) throw new Error('--out <file.sql> is required');
    writeFileSync(path.resolve(out), applySql(counts));
    console.log(`wrote ${out}: ${Object.entries(counts).map(([k, v]) => `${k}=${v}`).join(', ')}`);
  } else {
    console.error('usage: case-cleanup.mjs --static | --apply --G1 <n> --G2 <n> --G3 <n> [--with I1,I2,I3,I4] [--I3 <n>] --out <file.sql>');
    process.exit(2);
  }
}
