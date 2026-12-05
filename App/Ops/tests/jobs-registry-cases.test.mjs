// MA-DEC-OPS.JOBS items 3–5 — registry rows, boost slot labels, case clean-up. Fake D1 (node:sqlite with the real
// Ops migrations and registry loads); the SQL files under test are executed exactly as committed. 0 network, 0 D1.
//   node --test App/Ops/tests/jobs-registry-cases.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir, homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const OPS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CA = path.resolve(OPS, '../Corporate Atlas');
const MIG = f => readFileSync(path.join(OPS, 'migrations', f), 'utf8');
const { computeLateness, expectedSlots, slotKey } = await import(pathToFileURL(path.join(OPS, 'src/lateness.js')).href);
const { latestLocalSlot } = await import(pathToFileURL(path.join(CA, 'lib/local-slot.mjs')).href);
const CC = await import(pathToFileURL(path.join(OPS, 'tools/case-cleanup.mjs')).href);

const BOOST = 'local.entities-enrich-boost', BOOT = 'cf.meridian-bootstrap', EXPBF = 'cf.meridian-entities-enrich.expbf', FIRDS = 'local.firds-weekly-seed';
const MANUAL7 = ['manual.backfill-bridgewater-13f-holdings', 'manual.backfill-bridgewater-q4-surgical', 'manual.debug-d1-raw-shape', 'manual.gate1-instrument-seed',
  'manual.gate1-instrument-resume', 'manual.gate2-instrument-entity-map', 'manual.gleif-schema-migrate', 'manual.gleif-seed', 'manual.gleif-seed-4a',
  'manual.gleif-seed-4d-fix', 'manual.isin-backfill', 'manual.isin-backfill-step4', 'manual.seed-ops-tables'];

// Registry as it stands live (ASSESS.OPS R01): the Oct loads, the expbf load, bootstrap still a 4-hourly cron.
function liveDb() {
  const db = new DatabaseSync(':memory:');
  for (const f of ['002-ops-control-plane.sql', '003-ops-job-pause.sql', '004-ops-cases.sql']) db.exec(MIG(f));
  db.exec(`INSERT INTO ops_job_registry (job_id, display_name, domain, owner_role, execution_mode, emitter_id, notes)
           VALUES ('ops.ingest','Ops ingest global switch','Ops','Operations Lead','control',NULL,'control');
           -- registered by MA-OCT-001, before the Oct loads (as in heartbeats-contract.mjs); 10-13 sets its schedule
           INSERT INTO ops_job_registry (job_id, display_name, domain, owner_role, execution_mode, source_path, emitter_id, expected_max_duration_s, intended_schedule)
           VALUES ('local.entities-enrich-boost','boost','Entities','Data-Identity Lead','local_schedule','App/Corporate Atlas/entities-enrich-boost-run.mjs','boost-local',120,'{"kind":"none"}');`);
  for (const f of ['registry-load-2026-10-12.sql', 'registry-load-2026-10-13.sql', 'registry-load-2026-11-20-expbf.sql']) db.exec(MIG(f));
  db.exec(`UPDATE ops_job_registry SET emitter_id = 'boost-local' WHERE job_id = '${BOOST}';
           UPDATE ops_job_registry SET emitter_id = 'bootstrap-cf' WHERE job_id = '${BOOT}';`);
  return db;
}
const row = (db, id) => db.prepare(`SELECT job_id, status, execution_mode, emitter_id, intended_schedule FROM ops_job_registry WHERE job_id = ?`).get(id);
const snapshot = db => db.prepare(`SELECT job_id, status, execution_mode, emitter_id, intended_schedule FROM ops_job_registry ORDER BY job_id`).all().map(r => JSON.stringify(r));
const nEvents = db => db.prepare(`SELECT COUNT(*) AS n FROM ops_case_event`).get().n;
// SQLite's `date('now', '-11 hours', '+1 day', 'weekday 0')` in JS, for a given now.
const firdsObservedSince = nowMs => { const d = new Date(nowMs - 11 * 3600e3 + 86400e3); const add = (7 - d.getUTCDay()) % 7;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + add)).toISOString().slice(0, 10) + 'T10:30:00Z'; };

// ---------------------------------------------------------------------------- registry (item 3)
test('[registry] pre-check: all 18 rows need the change; 0 events', () => {
  const db = liveDb();
  const r = db.prepare(MIG('registry-2026-12-jobs-precheck.sql').split(';\n')[0].split('\n').filter(l => !l.startsWith('--')).join('\n')).all();
  assert.equal(r.length, 18);
  assert.ok(r.every(x => x.needs_change === 1 && x.applied_events === 0), JSON.stringify(r.filter(x => x.needs_change !== 1)));
  assert.deepEqual(JSON.parse(row(db, BOOST).intended_schedule).utc_targets, ['10:50', '16:50']);
});

test('[registry] apply #1–#5 and #7: exact values, one audit event per row with the pre-image, idempotent', () => {
  const db = liveDb();
  const before = Object.fromEntries([BOOT, 'local.financialfact-backfill', EXPBF, BOOST, FIRDS, ...MANUAL7].map(id => [id, row(db, id)]));
  const ev0 = nEvents(db);
  db.exec(MIG('registry-2026-12-jobs-apply.sql'));
  db.exec(MIG('registry-2026-12-jobs-apply-manual.sql'));
  assert.equal(nEvents(db) - ev0, 18);
  for (const id of [BOOT, 'local.financialfact-backfill']) {
    const r = row(db, id);
    assert.deepEqual([r.status, r.execution_mode, r.intended_schedule], ['retired', 'retired', '{"kind":"none"}'], id);
  }
  assert.equal(JSON.parse(row(db, EXPBF).intended_schedule).observed_since, '2026-11-22T05:50:00Z');
  const b = JSON.parse(row(db, BOOST).intended_schedule);
  assert.equal(b.utc_targets, undefined); assert.equal(b.installed_utc_offset, undefined);
  assert.deepEqual(b.entries, [{ hour: 11, minute: 50 }, { hour: 17, minute: 50 }]); assert.equal(b.tz, 'Europe/London');
  const f = row(db, FIRDS), fi = JSON.parse(f.intended_schedule);
  assert.equal(f.emitter_id, 'firds-local');
  assert.equal(fi.observed_since, firdsObservedSince(Date.now()));
  assert.deepEqual(fi.entries, [{ weekday: 0, hour: 11, minute: 0 }]); assert.equal(fi.grace_s, 43200);
  for (const id of MANUAL7) assert.deepEqual([row(db, id).status, row(db, id).execution_mode], ['retired', 'retired'], id);
  assert.equal(row(db, 'manual.generate-docs').status, 'active', 'not on the #7 list');
  // Audit rows carry the pre-image (from_value) — what the rollback restores from.
  const e = db.prepare(`SELECT from_value, to_value, actor, subject_type FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#1:${BOOT}'`).get();
  assert.equal(JSON.parse(e.from_value).intended_schedule, before[BOOT].intended_schedule);
  assert.equal(JSON.parse(e.from_value).status, 'active'); assert.equal(e.subject_type, 'ops_control');
  // Post-check: done = 1 and one event each.
  const post = db.prepare(MIG('registry-2026-12-jobs-postcheck.sql').split('\n').filter(l => !l.startsWith('--')).join('\n').trim().replace(/;$/, '')).all();
  assert.equal(post.length, 18);
  assert.ok(post.every(x => x.done === 1 && x.events === 1), JSON.stringify(post.filter(x => !(x.done === 1 && x.events === 1))));
  // Idempotent: a second run writes nothing.
  const snap = snapshot(db), ev1 = nEvents(db);
  db.exec(MIG('registry-2026-12-jobs-apply.sql')); db.exec(MIG('registry-2026-12-jobs-apply-manual.sql'));
  assert.deepEqual(snapshot(db), snap); assert.equal(nEvents(db), ev1);
});

test('[registry] a row struck from #7 at the go-live is untouched; a row already changed is not re-touched', () => {
  const db = liveDb();
  const manual = MIG('registry-2026-12-jobs-apply-manual.sql');
  const blocks = manual.split('\n-- #7 ');
  const struck = blocks.filter(b => !b.startsWith('manual.seed-ops-tables:')).join('\n-- #7 ');   // the Founder deletes one block
  db.exec(struck);
  assert.equal(row(db, 'manual.seed-ops-tables').status, 'active');
  assert.equal(row(db, 'manual.gleif-seed-4a').status, 'retired');
  db.exec(`UPDATE ops_job_registry SET emitter_id = 'firds-local', intended_schedule = json_set(intended_schedule, '$.observed_since', '2026-12-13T10:30:00Z') WHERE job_id = '${FIRDS}'`);
  db.exec(MIG('registry-2026-12-jobs-apply.sql'));
  assert.equal(JSON.parse(row(db, FIRDS).intended_schedule).observed_since, '2026-12-13T10:30:00Z');
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ops_case_event WHERE idempotency_key = 'registry:MA-DEC-OPS.JOBS:#5:${FIRDS}'`).get().n, 0);
});

test('[registry] rollback restores every changed field exactly; a later change is never clobbered', () => {
  const db = liveDb();
  const snap0 = snapshot(db);
  db.exec(MIG('registry-2026-12-jobs-apply.sql')); db.exec(MIG('registry-2026-12-jobs-apply-manual.sql'));
  db.exec(`UPDATE ops_job_registry SET status = 'held' WHERE job_id = 'manual.gleif-seed-4a'`);   // someone changed it since
  db.exec(MIG('registry-2026-12-jobs-rollback.sql'));
  const after = snapshot(db).map(s => JSON.parse(s)), want = snap0.map(s => JSON.parse(s));
  for (let i = 0; i < want.length; i++) {
    if (want[i].job_id === 'manual.gleif-seed-4a') { assert.equal(after[i].status, 'held'); continue; }
    assert.deepEqual(after[i], want[i], want[i].job_id);
  }
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ops_case_event WHERE idempotency_key LIKE 'registry-rollback:MA-DEC-OPS.JOBS:%'`).get().n, 17);
});

test('[registry → lateness] bootstrap: no slots; expbf: pre-go-live slots unobserved; FIRDS: unobserved before, missed/on_time after', () => {
  const db = liveDb();
  db.exec(MIG('registry-2026-12-jobs-apply.sql'));
  const now = Date.parse('2026-12-01T18:49:00Z');
  const boot = computeLateness({ ...row(db, BOOT), expected_max_duration_s: 900 }, [], [], now);
  assert.equal(boot.slots.length, 0);
  const ex = computeLateness({ ...row(db, EXPBF), expected_max_duration_s: 900 }, [], [], Date.parse('2026-11-22T12:00:00Z'));
  assert.ok(ex.slots.filter(s => s.slot < '2026-11-22T05:50Z').every(s => s.state === 'unobserved'));
  assert.equal(ex.slots.find(s => s.slot === '2026-11-22T06:00Z').state, 'missed');
  // FIRDS: observed_since = the first Sunday 11:00Z after the apply.
  const f = row(db, FIRDS), since = JSON.parse(f.intended_schedule).observed_since, first = since.slice(0, 10) + 'T11:00Z';
  const at = Date.parse(first) + 13 * 3600e3;
  const job = { ...f, expected_max_duration_s: 3600 };
  const none = computeLateness(job, [], [], at, 14);
  assert.equal(none.slots.find(s => s.slot === first).state, 'missed');
  assert.ok(none.slots.filter(s => s.slot < first).every(s => s.state === 'unobserved'));
  const fired = Date.parse(first) + 5000, slot = latestLocalSlot(fired, { tz: 'Europe/London', entries: [{ weekday: 0, hour: 11, minute: 0 }] });
  const run = id => [{ run_id: id, phase: 'start', event_type: 'start', job_id: FIRDS, trigger: 'launchd', started_at: new Date(fired).toISOString(), detail: JSON.stringify({ slot }) },
                     { run_id: id, phase: 'end', event_type: 'success', job_id: FIRDS, trigger: 'launchd', started_at: new Date(fired).toISOString(), ended_at: new Date(fired + 120e3).toISOString(), items_attempted: 18000, items_progressed: 140, detail: JSON.stringify({ slot }) }];
  const ok = computeLateness(job, run('r1'), [], at, 14);
  assert.equal(ok.slots.find(s => s.slot === first).state, 'on_time');
  const paused = computeLateness(job, [], [{ job_id: FIRDS, starts_at: first.replace('T11:00Z', 'T00:00:00Z'), ends_at: '2099-01-01T00:00:00Z' }], at, 14);
  assert.equal(paused.slots.find(s => s.slot === first).state, 'paused', 'a paused Sunday + ops_job_pause row is not missed');
});

// ---------------------------------------------------------------------------- boost labels (item 4)
const BOOST_SCHED = { tz: 'Europe/London', entries: [{ hour: 11, minute: 50 }, { hour: 17, minute: 50 }] };
const OLD_LABEL = now => {   // the live runner's scheduledSlot (fixed UTC 10:50 / 16:50), verbatim logic
  for (let back = 0; back < 2; back++) {
    const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - back));
    for (const h of [16, 10]) { const s = new Date(day.getTime() + (h * 60 + 50) * 60000); if (s <= now) return s.toISOString().slice(0, 16) + 'Z'; }
  }
  return null;
};

test('[boost labels] across 25 Oct 2026 and 28 Mar 2027 every fire is labelled with the slot lateness expects', () => {
  for (const [from, to] of [['2026-10-20T00:00:00Z', '2026-10-30T23:59:00Z'], ['2027-03-24T00:00:00Z', '2027-04-02T23:59:00Z']]) {
    const slots = expectedSlots({ kind: 'launchd_calendar', ...BOOST_SCHED }, Date.parse(from), Date.parse(to));
    assert.ok(slots.length >= 20);
    for (const s of slots) {
      assert.equal(latestLocalSlot(s + 5000, BOOST_SCHED), slotKey(s), `fire at ${new Date(s + 5000).toISOString()}`);
      assert.equal(latestLocalSlot(s + 2 * 3600e3, BOOST_SCHED), slotKey(s), 'a late fire (Mac asleep) keeps its slot');
    }
  }
  // Agrees with lateness.js's own conversion on every hour of a year (DST edges included).
  for (let t = Date.parse('2026-06-01T00:00:00Z'); t < Date.parse('2027-06-01T00:00:00Z'); t += 3600e3 * 7 + 60e3) {
    const exp = expectedSlots({ kind: 'launchd_calendar', ...BOOST_SCHED }, t - 3 * 86400e3, t);
    assert.equal(latestLocalSlot(t, BOOST_SCHED), slotKey(exp[exp.length - 1]), new Date(t).toISOString());
  }
});

test('[boost labels] lateness: stale pre-DST labels → missed (the 73 cases); new labels → on_time', () => {
  const db = liveDb();
  db.exec(MIG('registry-2026-12-jobs-apply.sql'));
  const job = { ...row(db, BOOST), expected_max_duration_s: 120 };
  const now = Date.parse('2026-12-01T23:00:00Z');
  const fires = expectedSlots(JSON.parse(job.intended_schedule), now - 2 * 86400e3, now).map(s => s + 5000);
  const runs = label => fires.flatMap((f, i) => { const at = new Date(f).toISOString(), d = JSON.stringify({ slot: label(new Date(f)), fired_at: at, out_of_window: false });
    return [{ run_id: `r${i}`, phase: 'start', event_type: 'start', job_id: BOOST, trigger: 'launchd', started_at: at, detail: d },
            { run_id: `r${i}`, phase: 'end', event_type: 'success', job_id: BOOST, trigger: 'launchd', started_at: at, ended_at: at, detail: d }]; });
  const oldL = computeLateness(job, runs(OLD_LABEL), [], now, 2), newL = computeLateness(job, runs(n => latestLocalSlot(n, BOOST_SCHED)), [], now, 2);
  assert.ok(oldL.slots.length >= 4);
  assert.ok(oldL.slots.every(s => s.state === 'missed'), JSON.stringify(oldL.slots));
  assert.ok(newL.slots.every(s => s.state === 'on_time'), JSON.stringify(newL.slots));
  // Summer (BST): old and new labels agree, so nothing changes for runs before 25 Oct.
  for (const t of ['2026-10-12T10:50:05Z', '2026-10-12T16:50:05Z', '2026-07-01T10:50:30Z']) assert.equal(latestLocalSlot(Date.parse(t), BOOST_SCHED), OLD_LABEL(new Date(t)));
});

test('[boost runner] the next runner labels a GMT fire 11:50Z (live runner: 10:50Z); same /run, same exit, same run-log', () => {
  const runAt = (runner, at) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'boost-slot-'));
    const copy = path.join(dir, 'entities-enrich-boost-run.mjs');
    writeFileSync(copy, readFileSync(runner));
    spawnSync('mkdir', ['-p', path.join(dir, 'lib'), path.join(dir, 'secrets')]);
    for (const f of ['ops-outbox.mjs', 'local-slot.mjs']) writeFileSync(path.join(dir, 'lib', f), readFileSync(path.join(CA, 'lib', f)));
    writeFileSync(path.join(dir, 'secrets/entities-enrich-run.env'), 'ENTITIES_ENRICH_RUN_SECRET=test-only\n');
    writeFileSync(path.join(dir, 'secrets/ops-ingest.env'), 'OPS_INGEST_URL=http://127.0.0.1:9/x\nOPS_EMITTER=boost-local\nOPS_INGEST_KEY=test-only\n');
    writeFileSync(path.join(dir, 'stub.mjs'), `
      import { appendFileSync } from 'node:fs';
      const T0 = Date.parse('${at}'), R = Date, s = R.now();
      globalThis.Date = class extends R { constructor(...a) { a.length ? super(...a) : super(T0 + (R.now() - s)); } static now() { return T0 + (R.now() - s); } };
      globalThis.fetch = async (u) => {
        if (String(u).endsWith('/run')) { appendFileSync('${dir}/run.txt', 'x\\n'); return new Response('{"ok":true}', { status: 200 }); }
        if (String(u).includes('/cf/d1-today')) return new Response(JSON.stringify({ ok: true, date: 'd', rowsWritten: 100, daily_cap: 100000 }), { status: 200 });
        throw new TypeError('no network');
      };`);
    const r = spawnSync(process.execPath, ['--import', path.join(dir, 'stub.mjs'), copy], { cwd: dir, encoding: 'utf8', env: { PATH: process.env.PATH, NODE_NO_WARNINGS: '1', MERIDIAN_SECRETS_DIR: path.join(dir, 'secrets') } });
    const spool = existsSync(path.join(dir, 'logs/ops-outbox/entities-enrich-boost.jsonl')) ? readFileSync(path.join(dir, 'logs/ops-outbox/entities-enrich-boost.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l).event) : [];
    const out = { code: r.status, log: readFileSync(path.join(dir, 'logs/entities-enrich-boost.log'), 'utf8').trim().replace(/^\S+ \| /, ''), run: existsSync(path.join(dir, 'run.txt')), slot: spool[0]?.detail?.slot };
    rmSync(dir, { recursive: true, force: true });
    return out;
  };
  const LIVE = path.join(CA, 'entities-enrich-boost-run.mjs'), NEXT = path.join(CA, 'scripts/entities-enrich-boost-run.mjs');
  const gmt = '2026-12-01T11:50:05Z', bst = '2026-10-12T10:50:05Z';
  const [l1, n1, l2, n2] = [runAt(LIVE, gmt), runAt(NEXT, gmt), runAt(LIVE, bst), runAt(NEXT, bst)];
  assert.equal(l1.slot, '2026-12-01T10:50Z'); assert.equal(n1.slot, '2026-12-01T11:50Z');
  assert.equal(l2.slot, '2026-10-12T10:50Z'); assert.equal(n2.slot, '2026-10-12T10:50Z');
  for (const [l, n] of [[l1, n1], [l2, n2]]) { assert.equal(n.code, l.code); assert.equal(n.run, l.run); assert.equal(n.log, l.log); }
  assert.ok(n1.run && n1.code === 0);
});

test('[boost runner] next runner differs from the live one only in paths and the slot function', () => {
  const live = readFileSync(path.join(CA, 'entities-enrich-boost-run.mjs'), 'utf8'), next = readFileSync(path.join(CA, 'scripts/entities-enrich-boost-run.mjs'), 'utf8');
  const body = s => s.slice(s.indexOf('const RUN_URL'), s.indexOf('// --- ops-heartbeat')) + s.slice(s.indexOf('function appendHeartbeatLog'), s.indexOf('// The scheduled slot')) + s.slice(s.indexOf('const RUN = {'));
  assert.equal(body(next), body(live));
  assert.match(next, /const SCHEDULE = \{ tz: 'Europe\/London', entries: \[\{ hour: 11, minute: 50 \}, \{ hour: 17, minute: 50 \}\] \};/);
  const inst = readFileSync(path.join(CA, 'scripts/entities-enrich-boost-install.sh'), 'utf8');
  assert.match(inst, /^FIRE_LOCAL_HOURS=\(11 17\)$/m, 'install hours = runner SCHEDULE');
  assert.doesNotMatch(inst, /^FIRE_HOURS_UTC=/m);
});

// ---------------------------------------------------------------------------- case clean-up (item 5)
// Cases as on 1 Dec (ASSESS.OPS §5/§6): boost 73 false (+2 real misses after 25 Oct, +3 real in Oct), bootstrap 24 false
// after 27 Nov 20:00Z (+2 on 6 Nov, + earlier closed ones), expbf 7 false (+1 real after go-live), plus I1/I2 and others.
let seq = 0;
function addCase(db, { type = 'job_missed', job, slot, status = 'open', ref }) {
  const key = type === 'job_missed' ? `job_missed:${job}:${slot}` : `${type}:${job}:${slot}`;
  const cref = ref || `EXC-S-${(++seq).toString(16).toUpperCase().padStart(12, '0')}`;
  db.prepare(`INSERT INTO ops_exception (case_ref, exception_type, severity, status, title, job_id, raised_by, raised_via, dedupe_key, opened_at)
              VALUES (?, ?, 'sev3', ?, 't', ?, 'service:health-check-local', 'ingest_auto', ?, ?)`).run(cref, type, status, job, key, new Date(Date.parse(slot.replace('Z', ':00Z')) + 4 * 3600e3).toISOString());
  return cref;
}
function addRun(db, job, at, slot) {
  const id = `run-${++seq}`, d = JSON.stringify({ slot, fired_at: at });
  db.prepare(`INSERT INTO ops_job_run (run_id, phase, event_type, job_id, emitter_id, trigger, started_at, detail, contract_version) VALUES (?, 'start', 'start', ?, 'boost-local', 'launchd', ?, ?, 1)`).run(id, job, at, d);
  db.prepare(`INSERT INTO ops_job_run (run_id, phase, event_type, job_id, emitter_id, trigger, started_at, ended_at, detail, contract_version) VALUES (?, 'end', 'success', ?, 'boost-local', 'launchd', ?, ?, ?, 1)`).run(id, job, at, at, d);
}
function casesDb() {
  const db = liveDb();
  const real = { G1: [], I4: [] };
  // boost, GMT since 25 Oct: fires 11:50Z / 17:50Z labelled 10:50Z / 16:50Z
  let n = 0;
  for (let d = Date.parse('2026-10-25T00:00:00Z'); n < 75; d += 86400e3) for (const h of ['11:50', '17:50']) {
    if (n >= 75) break;
    const day = new Date(d).toISOString().slice(0, 10), slot = `${day}T${h}Z`;
    if (n === 10 || n === 40) { real.G1.push(addCase(db, { job: BOOST, slot })); n++; continue; }   // Mac asleep: no run → real
    addRun(db, BOOST, `${day}T${h}:05.123Z`, `${day}T${String(+h.slice(0, 2) - 1).padStart(2, '0')}:50Z`);
    addCase(db, { job: BOOST, slot, status: n % 9 === 0 ? 'acknowledged' : 'open' });
    n++;
  }
  for (const s of ['2026-10-07T10:50Z', '2026-10-08T16:50Z', '2026-10-12T10:50Z']) real.I4.push(addCase(db, { job: BOOST, slot: s }));
  addCase(db, { job: BOOST, slot: '2026-10-20T10:50Z', status: 'resolved' });   // already closed: untouched
  // bootstrap: 24 four-hourly slots from 27 Nov 20:00Z; 2 on 6 Nov; an older resolved one; I1, I2
  for (let t = Date.parse('2026-11-27T20:00:00Z'), k = 0; k < 24; k++, t += 4 * 3600e3) addCase(db, { job: BOOT, slot: new Date(t).toISOString().slice(0, 16) + 'Z' });
  addCase(db, { job: BOOT, slot: '2026-11-06T00:00Z' }); addCase(db, { job: BOOT, slot: '2026-11-06T04:00Z' });
  addCase(db, { job: BOOT, slot: '2026-11-20T08:00Z', status: 'dismissed' });
  addCase(db, { type: 'schedule_drift', job: BOOT, slot: '2026-11-28', ref: 'EXC-S-763F2D4EEA43' });
  addCase(db, { type: 'job_frozen', job: BOOT, slot: '2026-11-10', ref: 'EXC-S-AD855D22978A' });
  // expbf: 7 before go-live, 1 real after
  for (let k = 15; k <= 21; k++) addCase(db, { job: EXPBF, slot: `2026-11-${k}T06:00Z` });
  const realExp = addCase(db, { job: EXPBF, slot: '2026-11-24T06:00Z' });
  // an unrelated case on another job
  const other = addCase(db, { job: 'cf.meridian-holdings', slot: '2026-11-29T04:00Z' });
  return { db, real, realExp, other };
}
const sqlOf = s => s.split('\n').filter(l => !l.startsWith('--')).join('\n');
const state = db => Object.fromEntries(db.prepare(`SELECT case_ref, status, resolution, resolved_by FROM ops_exception`).all().map(r => [r.case_ref, `${r.status}|${r.resolution}|${r.resolved_by}`]));

test('[cases] committed precheck / postcheck / rollback are exactly what the tool generates', () => {
  assert.equal(MIG('cases-2026-12-cleanup-precheck.sql'), CC.precheckSql());
  assert.equal(MIG('cases-2026-12-cleanup-postcheck.sql'), CC.postcheckSql());
  assert.equal(MIG('cases-2026-12-cleanup-rollback.sql'), CC.rollbackSql());
});

test('[cases] pre-check counts each group from the data; real misses are listed, not selected', () => {
  const { db, real } = casesDb();
  const [q1, q2] = sqlOf(MIG('cases-2026-12-cleanup-precheck.sql')).split(';').map(s => s.trim()).filter(Boolean);
  const got = Object.fromEntries(db.prepare(q1).all().map(r => [r.grp, r.n]));
  assert.deepEqual(got, { G1: 73, G2: 24, G3: 7, I1: 1, I2: 1, I3: 2, I4: 3 });
  assert.deepEqual(db.prepare(q2).all().map(r => r.case_ref).sort(), real.G1.sort());
});

test('[cases] apply: wrong count → nothing; confirmed counts → exactly the false positives dismissed, with events', () => {
  const { db, real, realExp, other } = casesDb();
  const s0 = state(db), ev0 = nEvents(db);
  db.exec(CC.applySql({ G1: 72, G2: 24, G3: 7 }));                     // G1 miscounted
  const s1 = state(db);
  assert.equal(Object.keys(s1).filter(k => s1[k] !== s0[k]).length, 24 + 7, 'G1 untouched, G2 + G3 applied');
  db.exec(CC.applySql({ G1: 73 }));
  const s2 = state(db);
  const changed = Object.keys(s2).filter(k => s2[k] !== s0[k]);
  assert.equal(changed.length, 73 + 24 + 7);
  assert.ok(changed.every(k => s2[k] === 'dismissed|false_positive|ops_lead:wrangler'));
  for (const k of [...real.G1, ...real.I4, realExp, other, 'EXC-S-763F2D4EEA43', 'EXC-S-AD855D22978A']) assert.equal(s2[k], s0[k], `${k} must stay`);
  assert.equal(nEvents(db) - ev0, 104);
  const e = db.prepare(`SELECT e.event_type, e.from_value, e.to_value, e.body, e.payload FROM ops_case_event e JOIN ops_exception x ON e.subject_id = CAST(x.exception_id AS TEXT)
                         WHERE e.subject_type = 'exception' AND x.job_id = ? AND x.status = 'dismissed' AND e.from_value = 'acknowledged' LIMIT 1`).get(BOOST);
  assert.equal(e.event_type, 'dismissed'); assert.equal(JSON.parse(e.payload).before.status, 'acknowledged');
  assert.match(e.body, /^false positive \(registry\/labelling\): /);
  // Re-run: nothing more.
  const s3 = state(db), ev3 = nEvents(db);
  db.exec(CC.applySql({ G1: 73, G2: 24, G3: 7 }));
  assert.deepEqual(state(db), s3); assert.equal(nEvents(db), ev3);
});

test('[cases] individual reviews: I1/I2 wait for registry #1; I3/I4 resolve as transient; post-check counts', () => {
  const { db } = casesDb();
  db.exec(CC.applySql({ G1: 73, G2: 24, G3: 7, I1: 1, I2: 1, I3: 2, I4: 3 }));
  let s = state(db);
  assert.equal(s['EXC-S-763F2D4EEA43'].split('|')[0], 'open', 'I1 needs registry #1 first');
  assert.equal(s['EXC-S-AD855D22978A'].split('|')[0], 'open');
  db.exec(MIG('registry-2026-12-jobs-apply.sql'));
  db.exec(CC.applySql({ I1: 1, I2: 1 }));
  s = state(db);
  assert.equal(s['EXC-S-763F2D4EEA43'], 'resolved|fixed|ops_lead:wrangler');
  assert.equal(s['EXC-S-AD855D22978A'], 'resolved|superseded|ops_lead:wrangler');
  const post = db.prepare(sqlOf(MIG('cases-2026-12-cleanup-postcheck.sql')).trim().replace(/;$/, '')).all();
  const by = Object.fromEntries(post.map(r => [r.grp, `${r.status}/${r.resolution}=${r.n}`]));
  assert.deepEqual(by, { G1: 'dismissed/false_positive=73', G2: 'dismissed/false_positive=24', G3: 'dismissed/false_positive=7',
                         I1: 'resolved/fixed=1', I2: 'resolved/superseded=1', I3: 'resolved/transient=2', I4: 'resolved/transient=3' });
});

test('[cases] rollback reopens exactly the cleaned cases to their prior status, with reopened events', () => {
  const { db } = casesDb();
  const s0 = state(db);
  db.exec(MIG('registry-2026-12-jobs-apply.sql'));
  db.exec(CC.applySql({ G1: 73, G2: 24, G3: 7, I1: 1, I2: 1, I3: 2, I4: 3 }));
  db.exec(MIG('cases-2026-12-cleanup-rollback.sql'));
  const s1 = state(db);
  const st = v => v.split('|')[0];
  for (const k of Object.keys(s0)) assert.equal(st(s1[k]), st(s0[k]), k);
  assert.ok(Object.keys(s0).filter(k => s0[k] !== s1[k]).length === 0, 'resolution/resolved_by cleared too');
  assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ops_case_event WHERE event_type = 'reopened'`).get().n, 73 + 24 + 7 + 1 + 1 + 2 + 3);
});

test('[cases] the tool refuses bad input', () => {
  assert.throws(() => CC.applySql({}), /no group/);
  assert.throws(() => CC.applySql({ G1: -1 }), /non-negative/);
  assert.throws(() => CC.applySql({ G9: 1 }), /unknown group/);
});

// ---------------------------------------------------------------------------- registry-sync agrees (no revert)
test('[registry-sync] after the apply, a sync proposes no change to the rows this packet set', { skip: !existsSync(path.join(homedir(), 'Library/LaunchAgents/com.meridianatlas.firds-weekly-seed.plist')) && 'needs the installed plists' }, () => {
  const db = liveDb();
  db.exec(MIG('registry-2026-12-jobs-apply.sql')); db.exec(MIG('registry-2026-12-jobs-apply-manual.sql'));
  const dir = mkdtempSync(path.join(tmpdir(), 'regsync-'));
  writeFileSync(path.join(dir, 'live.json'), JSON.stringify(db.prepare(`SELECT job_id, execution_mode, status, intended_schedule, expected_max_duration_s, emitter_id, worker_name, source_path FROM ops_job_registry`).all()));
  const r = spawnSync(process.execPath, [path.join(OPS, 'tools/registry-sync.mjs'), '--registry-json', path.join(dir, 'live.json'), '--out', path.join(dir, 'out.sql')], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const sql = readFileSync(path.join(dir, 'out.sql'), 'utf8');
  for (const id of [BOOT, 'local.financialfact-backfill', BOOST, FIRDS, ...MANUAL7]) assert.doesNotMatch(sql, new RegExp(`WHERE job_id = '${id.replace(/\./g, '\\.')}' AND`), id);
  rmSync(dir, { recursive: true, force: true });
});
