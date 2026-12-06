// MA-DEC-GOLIVE.PREP P7d — DAYS F2 registry write (cf.meridian-holdings intended_schedule.exprs → sun,wed,fri).
// Fake D1 (node:sqlite with the real Ops migrations 002/003/004 and the Oct/Nov registry loads, as in
// jobs-registry-cases.test.mjs); the three SQL files under test are executed exactly as committed. 0 network, 0 D1.
//   node --test App/Ops/tests/registry-days-f2.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OPS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIG = f => readFileSync(path.join(OPS, 'migrations', f), 'utf8');
const HLD = 'cf.meridian-holdings';
const KEY = 'registry:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings';
const RKEY = 'registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings';
const APPLY = 'registry-2026-12-holdings-days-apply.sql';
const POST = 'registry-2026-12-holdings-days-postcheck.sql';
const ROLLBACK = 'registry-2026-12-holdings-days-rollback.sql';
const NEW = ['0 4 * * sun,wed,fri'];

// Registry as it stands live (same construction as jobs-registry-cases.test.mjs liveDb()).
function liveDb() {
  const db = new DatabaseSync(':memory:');
  for (const f of ['002-ops-control-plane.sql', '003-ops-job-pause.sql', '004-ops-cases.sql']) db.exec(MIG(f));
  db.exec(`INSERT INTO ops_job_registry (job_id, display_name, domain, owner_role, execution_mode, emitter_id, notes)
           VALUES ('ops.ingest','Ops ingest global switch','Ops','Operations Lead','control',NULL,'control');
           INSERT INTO ops_job_registry (job_id, display_name, domain, owner_role, execution_mode, source_path, emitter_id, expected_max_duration_s, intended_schedule)
           VALUES ('local.entities-enrich-boost','boost','Entities','Data-Identity Lead','local_schedule','App/Corporate Atlas/entities-enrich-boost-run.mjs','boost-local',120,'{"kind":"none"}');`);
  for (const f of ['registry-load-2026-10-12.sql', 'registry-load-2026-10-13.sql', 'registry-load-2026-11-20-expbf.sql']) db.exec(MIG(f));
  db.exec(`UPDATE ops_job_registry SET emitter_id = 'boost-local' WHERE job_id = 'local.entities-enrich-boost';
           UPDATE ops_job_registry SET emitter_id = 'bootstrap-cf' WHERE job_id = 'cf.meridian-bootstrap';`);
  return db;
}
// Every column except updated_at, as text — "other fields byte-identical".
const fullRow = (db, id) => { const r = db.prepare(`SELECT * FROM ops_job_registry WHERE job_id = ?`).get(id); delete r.updated_at; return JSON.stringify(r); };
const sched = db => db.prepare(`SELECT intended_schedule FROM ops_job_registry WHERE job_id = ?`).get(HLD).intended_schedule;
const snapshot = db => db.prepare(`SELECT * FROM ops_job_registry ORDER BY job_id`).all().map(r => { delete r.updated_at; return JSON.stringify(r); });
const nEvents = (db, k) => db.prepare(`SELECT COUNT(*) AS n FROM ops_case_event WHERE idempotency_key = ?`).get(k).n;
const allEvents = db => db.prepare(`SELECT COUNT(*) AS n FROM ops_case_event`).get().n;
// The post-check file is one statement for --command; run it the way the lane will (comments stripped, one statement).
const postcheck = db => {
  const sql = MIG(POST).split('\n').filter(l => !l.startsWith('--')).join('\n').trim();
  assert.equal(sql.split(';').filter(s => s.trim()).length, 1, 'post-check must be ONE statement (runbook M1: --command)');
  return db.prepare(sql.replace(/;$/, '')).all();
};

test('[days-f2] precondition: live registry holds the old Sunday-only expression', () => {
  const db = liveDb();
  assert.deepEqual(JSON.parse(sched(db)).exprs, ['0 4 * * sun']);
  const p = postcheck(db);
  assert.equal(p.length, 1);
  assert.deepEqual([p[0].done, p[0].events, p[0].rollback_events], [0, 0, 0]);
});

test('[days-f2] apply: exprs → sun,wed,fri; one audit event with the pre-image; other fields and keys byte-identical', () => {
  const db = liveDb();
  const before = sched(db), beforeRow = JSON.parse(fullRow(db, HLD)), others = snapshot(db).filter(s => !s.includes(`"job_id":"${HLD}"`));
  const ev0 = allEvents(db);
  db.exec(MIG(APPLY));
  const s = JSON.parse(sched(db)), b = JSON.parse(before);
  assert.deepEqual(s.exprs, NEW);
  assert.deepEqual({ ...s, exprs: undefined }, { ...b, exprs: undefined }, 'other intended_schedule keys unchanged');
  assert.deepEqual(Object.keys(s), Object.keys(b), 'key order unchanged');
  const afterRow = JSON.parse(fullRow(db, HLD));
  for (const k of Object.keys(beforeRow)) if (k !== 'intended_schedule') assert.equal(afterRow[k], beforeRow[k], k);
  assert.deepEqual(snapshot(db).filter(x => !x.includes(`"job_id":"${HLD}"`)), others, 'no other registry row touched');
  assert.equal(allEvents(db) - ev0, 1);
  const e = db.prepare(`SELECT subject_type, subject_id, event_type, from_value, to_value, actor FROM ops_case_event WHERE idempotency_key = ?`).get(KEY);
  assert.deepEqual([e.subject_type, e.subject_id, e.event_type], ['ops_control', HLD, 'registry_updated']);
  assert.equal(JSON.parse(e.from_value).intended_schedule, before, 'pre-image is the exact old text');
  assert.equal(db.prepare(`SELECT json_extract(to_value, '$.intended_schedule') AS v FROM ops_case_event WHERE idempotency_key = ?`).get(KEY).v, sched(db),
    'to_value holds exactly what the row now holds (the rollback guard depends on it)');
  const p = postcheck(db);
  assert.deepEqual([p[0].exprs, p[0].done, p[0].events, p[0].rollback_events], ['["0 4 * * sun,wed,fri"]', 1, 1, 0]);
});

test('[days-f2] re-apply: no change, no new event', () => {
  const db = liveDb();
  db.exec(MIG(APPLY));
  const snap = snapshot(db), ev = allEvents(db);
  db.exec(MIG(APPLY));
  assert.deepEqual(snapshot(db), snap); assert.equal(allEvents(db), ev);
});

test('[days-f2] re-apply leaves updated_at untouched (the UPDATE keeps its exprs IS NOT guard — PREP.REVIEW N-e)', () => {
  const db = liveDb();
  db.exec(MIG(APPLY));
  const SENTINEL = '2000-01-01T00:00:00.000Z';   // a value no apply could write, so a same-millisecond re-write cannot hide
  db.exec(`UPDATE ops_job_registry SET updated_at = '${SENTINEL}' WHERE job_id = '${HLD}'`);
  db.exec(MIG(APPLY));
  assert.equal(db.prepare(`SELECT updated_at FROM ops_job_registry WHERE job_id = ?`).get(HLD).updated_at, SENTINEL, 're-apply rewrote the row');
});

test('[days-f2] rollback restores a NON-canonical pre-image byte for byte (PREP.REVIEW N-e)', () => {
  const db = liveDb();
  const canon = JSON.parse(sched(db));
  const odd = '{ "kind": "cf_cron",  ' + JSON.stringify(Object.fromEntries(Object.entries(canon).filter(([k]) => k !== 'kind')), null, 1).slice(1);
  assert.notEqual(odd, JSON.stringify(canon)); assert.deepEqual(JSON.parse(odd), canon, 'same JSON value, different text');
  db.exec(`UPDATE ops_job_registry SET intended_schedule = '${odd.replace(/'/g, "''")}' WHERE job_id = '${HLD}'`);
  const before = sched(db), snap0 = snapshot(db);
  assert.equal(before, odd);
  db.exec(MIG(APPLY));
  assert.deepEqual(JSON.parse(sched(db)).exprs, NEW);
  db.exec(MIG(ROLLBACK));
  assert.equal(sched(db), odd, 'exact pre-image TEXT, not a rebuilt or json()-normalised value');
  assert.deepEqual(snapshot(db), snap0);
  assert.equal(nEvents(db, RKEY), 1);
});

test('[days-f2] apply after registry-2026-12-jobs-apply(+manual): no interference either way', () => {
  const a = liveDb();
  a.exec(MIG('registry-2026-12-jobs-apply.sql')); a.exec(MIG('registry-2026-12-jobs-apply-manual.sql'));
  const jobsOnly = snapshot(a).filter(s => !s.includes(`"job_id":"${HLD}"`)), ev = allEvents(a);
  a.exec(MIG(APPLY));
  assert.deepEqual(JSON.parse(sched(a)).exprs, NEW);
  assert.deepEqual(snapshot(a).filter(s => !s.includes(`"job_id":"${HLD}"`)), jobsOnly, 'JOBS rows unchanged by DAYS F2');
  assert.equal(allEvents(a) - ev, 1);
  // and the JOBS post-check still passes after DAYS F2
  const post = a.prepare(MIG('registry-2026-12-jobs-postcheck.sql').split('\n').filter(l => !l.startsWith('--')).join('\n').trim().replace(/;$/, '')).all();
  assert.ok(post.every(x => x.done === 1 && x.events === 1), JSON.stringify(post.filter(x => !(x.done === 1 && x.events === 1))));
  // the JOBS apply never touches cf.meridian-holdings
  const b = liveDb(), h0 = fullRow(b, HLD);
  b.exec(MIG('registry-2026-12-jobs-apply.sql')); b.exec(MIG('registry-2026-12-jobs-apply-manual.sql'));
  assert.equal(fullRow(b, HLD), h0);
});

test('[days-f2] rollback: exact pre-image text, one rollback event; re-run is a no-op', () => {
  const db = liveDb();
  const snap0 = snapshot(db), before = sched(db);
  db.exec(MIG(APPLY));
  const ev = allEvents(db);
  db.exec(MIG(ROLLBACK));
  assert.equal(sched(db), before, 'exact pre-image text');
  assert.deepEqual(snapshot(db), snap0, 'whole registry back to its pre-apply state');
  assert.equal(allEvents(db) - ev, 1);
  assert.equal(nEvents(db, RKEY), 1);
  const re = db.prepare(`SELECT from_value, to_value, payload FROM ops_case_event WHERE idempotency_key = ?`).get(RKEY);
  assert.deepEqual(JSON.parse(re.to_value), { intended_schedule: before });
  assert.equal(JSON.parse(re.payload).action, 'rollback');
  const p = postcheck(db);
  assert.deepEqual([p[0].exprs, p[0].done, p[0].events, p[0].rollback_events], ['["0 4 * * sun"]', 0, 1, 1]);
  const snap1 = snapshot(db), ev1 = allEvents(db);
  db.exec(MIG(ROLLBACK));
  assert.deepEqual(snapshot(db), snap1); assert.equal(allEvents(db), ev1);
});

test('[days-f2] rollback after an unrelated field changed: no change, no rollback event (P7c fix 1)', () => {
  const db = liveDb();
  db.exec(MIG(APPLY));
  db.exec(`UPDATE ops_job_registry SET intended_schedule = json_set(intended_schedule, '$.grace_s', 9000) WHERE job_id = '${HLD}'`);   // someone changed it since
  const changed = sched(db), ev = allEvents(db);
  db.exec(MIG(ROLLBACK));
  assert.equal(sched(db), changed, 'a later change is never clobbered');
  assert.equal(JSON.parse(sched(db)).grace_s, 9000);
  assert.equal(allEvents(db), ev); assert.equal(nEvents(db, RKEY), 0);
});

test('[days-f2] rollback with no apply event: nothing happens', () => {
  const db = liveDb();
  const snap = snapshot(db), ev = allEvents(db);
  db.exec(MIG(ROLLBACK));
  assert.deepEqual(snapshot(db), snap); assert.equal(allEvents(db), ev);
});

test('[days-f2] the apply refuses a row whose intended_schedule is not valid JSON', () => {
  const db = liveDb();
  db.exec(`UPDATE ops_job_registry SET intended_schedule = 'not json' WHERE job_id = '${HLD}'`);
  const ev = allEvents(db);
  db.exec(MIG(APPLY));
  assert.equal(sched(db), 'not json'); assert.equal(allEvents(db), ev);
});

// ---------------------------------------------------------------------------- registry-sync agrees (no revert)
test('[days-f2 → registry-sync] after the apply, a sync proposes no change to cf.meridian-holdings', { skip: !existsSync(path.join(homedir(), 'Library/LaunchAgents/com.meridianatlas.firds-weekly-seed.plist')) && 'needs the installed plists' }, () => {
  const db = liveDb();
  db.exec(MIG('registry-2026-12-jobs-apply.sql')); db.exec(MIG('registry-2026-12-jobs-apply-manual.sql'));
  db.exec(MIG(APPLY));
  const dir = mkdtempSync(path.join(tmpdir(), 'regsync-f2-'));
  try {
    writeFileSync(path.join(dir, 'live.json'), JSON.stringify(db.prepare(`SELECT job_id, execution_mode, status, intended_schedule, expected_max_duration_s, emitter_id, worker_name, source_path FROM ops_job_registry`).all()));
    const r = spawnSync(process.execPath, [path.join(OPS, 'tools/registry-sync.mjs'), '--registry-json', path.join(dir, 'live.json'), '--out', path.join(dir, 'out.sql')], { encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    const sql = readFileSync(path.join(dir, 'out.sql'), 'utf8');
    assert.doesNotMatch(sql, /WHERE job_id = 'cf\.meridian-holdings' AND/, 'registry-sync would rewrite the holdings row');
    // and without the apply it WOULD propose the change (the toml already says sun,wed,fri) — proves the check bites
    const db0 = liveDb();
    writeFileSync(path.join(dir, 'live0.json'), JSON.stringify(db0.prepare(`SELECT job_id, execution_mode, status, intended_schedule, expected_max_duration_s, emitter_id, worker_name, source_path FROM ops_job_registry`).all()));
    const r0 = spawnSync(process.execPath, [path.join(OPS, 'tools/registry-sync.mjs'), '--registry-json', path.join(dir, 'live0.json'), '--out', path.join(dir, 'out0.sql')], { encoding: 'utf8' });
    assert.equal(r0.status, 0, r0.stderr);
    assert.match(readFileSync(path.join(dir, 'out0.sql'), 'utf8'), /UPDATE ops_job_registry SET intended_schedule = '[^']*sun,wed,fri[^']*'[^\n]*\n  WHERE job_id = 'cf\.meridian-holdings' AND/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
