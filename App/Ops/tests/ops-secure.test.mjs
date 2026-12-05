#!/usr/bin/env node
// MA-DEC-OPS.SECURE — tests for the four meridian-ops changes, running the REAL App/Ops/src/ops-api.js in Node on an
// in-memory SQLite D1 built from the real Ops migrations (002, 003, 004) and the A1 registry load. Cloudflare Access
// is exercised for real (RS256 JWT signed here, JWKS served by a stubbed fetch). No network, no remote D1.
//   [H]  item 1  System Health behind Access: GET /api/ops/admin/jobs?view=health (shape + query rules moved from
//                the proxy's ops-health test, MON26/ML-1025-3)
//   [F]  item 2  openfigi-status snapshot: hit / miss, 12-h staleness bound, read cost, ≤ 2 recounts a day
//   [S]  item 4  console shell ?v= stamp = App/index.html's release stamp; CSP without meridian-proxy
//   [D]  item 5  dead-man check: stale → case, fresh → clear, planned stops, key and caller checks, error paths
//   [R]  route ceiling: 15 endpoints before and after
// Usage: node App/Ops/tests/ops-secure.test.mjs
//   OPS_SRC=<path to another ops-api.js> runs the same checks against that copy (mutation check).

import { readFileSync } from 'node:fs';
import { createHash, webcrypto as crypto } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

const ROOT = new URL('../', import.meta.url);
const read = rel => readFileSync(new URL(rel, ROOT), 'utf8');
let pass = 0, fail = 0;
const check = (name, ok, got) => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  → ' + String(JSON.stringify(got)).slice(0, 700)}`); };
const sha = s => createHash('sha256').update(s).digest('hex');

// --- mutable fixed clock -------------------------------------------------------------------------------------
let NOW = Date.parse('2026-12-08T06:00:20Z');   // a Tuesday 06:00Z, the entities-enrich Phase 1 firing
const RealDate = Date;
globalThis.Date = class extends RealDate { constructor(...a) { a.length ? super(...a) : super(NOW); } static now() { return NOW; } };
const iso = ms => new RealDate(ms).toISOString();
const H = 3600 * 1000;

// --- D1 on SQLite, recording every statement -------------------------------------------------------------------
let db, seen = [], failOn = null;
function freshDb() {
  db = new DatabaseSync(':memory:');
  db.exec(read('migrations/002-ops-control-plane.sql'));
  db.exec(read('migrations/003-ops-job-pause.sql'));
  db.exec(read('migrations/004-ops-cases.sql'));
  db.exec(`INSERT INTO ops_job_registry (job_id, display_name, domain, owner_role, execution_mode, emitter_id, notes)
           VALUES ('ops.ingest','Ops ingest global switch','Ops','Operations Lead','control',NULL,'control');`);
  db.exec(read('migrations/registry-load-2026-10-12.sql'));
  db.exec(`UPDATE ops_job_registry SET emitter_id = 'health-check-local' WHERE job_id = 'local.health-check';
           UPDATE ops_job_registry SET emitter_id = 'entities-enrich-cf' WHERE job_id LIKE 'cf.meridian-entities-enrich.%';`);
  db.exec(`CREATE TABLE holdings_pipeline_state (key TEXT PRIMARY KEY, value TEXT);
           INSERT INTO holdings_pipeline_state VALUES ('etf_offset','71'), ('last_full_run','2026-12-06T07:00:00Z'), ('last_run_status','ok'),
                                                      ('writes_today_2026-12-07','12000'), ('writes_today_2026-12-08','31'), ('hold_all_jobs','false');
           CREATE TABLE etf_master (ticker TEXT PRIMARY KEY, coverage_status TEXT, coverage_depth INTEGER);
           CREATE TABLE edgar_bootstrap_state (key TEXT PRIMARY KEY, value TEXT);
           INSERT INTO edgar_bootstrap_state VALUES ('cik_offset','12345');
           CREATE TABLE entity_master (entity_id INTEGER PRIMARY KEY, gleif_enrichment_version INTEGER);
           CREATE TABLE instrument_master (instrument_key TEXT PRIMARY KEY);
           CREATE TABLE instrument_entity_map (instrument_key TEXT PRIMARY KEY);
           CREATE TABLE openfigicache (instrument_key TEXT PRIMARY KEY, has_warning INTEGER, matched_entity_id INTEGER);`);
  const em = db.prepare(`INSERT INTO etf_master VALUES (?, 'deep', ?)`);
  for (let i = 0; i < 200; i++) em.run(`D1-${i}`, 1);
  for (let i = 0; i < 44; i++) em.run(`D2-${i}`, 2);
  const im = db.prepare(`INSERT INTO instrument_master VALUES (?)`), map = db.prepare(`INSERT INTO instrument_entity_map VALUES (?)`),
        fc = db.prepare(`INSERT INTO openfigicache VALUES (?, ?, ?)`);
  for (let i = 0; i < 40; i++) { im.run(`I${i}`); if (i < 10) map.run(`I${i}`); if (i < 20) fc.run(`I${i}`, i % 5 === 0 ? 1 : 0, i < 4 ? 7 : null); }
}
function stmt(sql, args = []) {
  const exec = () => {
    seen.push(sql);
    if (failOn && failOn.test(sql)) throw new Error('D1_ERROR: simulated');
    if (/^\s*(INSERT|UPDATE|DELETE)/i.test(sql)) { const r = db.prepare(sql).run(...args); return { results: [], meta: { changes: Number(r.changes), rows_read: 0 } }; }
    const results = db.prepare(sql).all(...args);
    return { results, meta: { rows_read: results.length } };
  };
  return { bind: (...a) => stmt(sql, a), async all() { return exec(); }, async first() { return exec().results[0] ?? null; }, async run() { return exec(); }, execSync: exec };
}
const DB = { prepare: s => stmt(s), async batch(ss) { return ss.map(s => s.execSync()); } };

// --- Access ---------------------------------------------------------------------------------------------------------
const TEAM = 'test-team.cloudflareaccess.com', AUD = 'aud-test-0000';
const kp = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', kp.publicKey)), kid: 'test-kid', alg: 'RS256' };
globalThis.fetch = async u => String(u) === `https://${TEAM}/cdn-cgi/access/certs`
  ? new Response(JSON.stringify({ keys: [jwk] }), { status: 200 }) : new Response('no network', { status: 599 });
const b64 = x => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
async function jwt(claims) {
  const h = b64({ alg: 'RS256', kid: 'test-kid' }), p = b64(claims);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${Buffer.from(sig).toString('base64url')}`;
}
const human = await jwt({ aud: [AUD], iss: `https://${TEAM}`, exp: Math.floor(NOW / 1000) + 86400 * 30, email: 'founder@example.test' });
const service = await jwt({ aud: [AUD], iss: `https://${TEAM}`, exp: Math.floor(NOW / 1000) + 86400 * 30, common_name: 'svc-test.access' });

const SRC = process.env.OPS_SRC ? pathToFileURL(process.env.OPS_SRC).href : '../src/ops-api.js';
const { default: worker } = await import(SRC);
const KEY_ENRICH = 'k-enrich-test-0001', KEY_HC = 'k-hc-test-0001';
const baseEnv = { DB, CF_ACCESS_TEAM_DOMAIN: TEAM, CF_ACCESS_AUD: AUD, OPS_INGEST_ENABLED: 'true', OPS_SWEEP_ENABLED: 'true',
                  OPS_SERVICE_ACTORS: JSON.stringify({ 'svc-test.access': { label: 'ops-script', routes: ['E-1'] } }),
                  OPS_INGEST_KEYS: JSON.stringify({ 'entities-enrich-cf': sha(KEY_ENRICH), 'health-check-local': sha(KEY_HC) }) };
async function call(path, { method = 'GET', headers = {}, body, env = baseEnv } = {}) {
  seen = [];
  const resp = await worker.fetch(new Request(`https://meridian-ops.test${path}`, { method, headers, body }), env, { waitUntil() {} });
  const text = await resp.text();
  let json = null; try { json = JSON.parse(text); } catch { /* html */ }
  return { status: resp.status, body: json, text, headers: resp.headers, sql: seen.slice() };
}
const count = (sql, ...a) => db.prepare(sql).get(...a).n;

// =================================================================================================================
// [H] System Health behind Access
// =================================================================================================================
freshDb();
let r = await call('/api/ops/admin/jobs?view=health');
check('[H] no Access JWT → 401, no D1 query', r.status === 401 && r.sql.length === 0, { status: r.status, sql: r.sql.length });
r = await call('/api/ops/admin/jobs?view=health', { headers: { 'Cf-Access-Jwt-Assertion': service } });
check('[H] an Access service token → 403 (Health is human-only, route id "other"), no D1 query', r.status === 403 && r.sql.length === 0, { status: r.status, body: r.body });
r = await call('/api/ops/admin/jobs?view=health', { headers: { 'Cf-Access-Jwt-Assertion': human } });
const hb = r.body || {};
check('[H] signed in → 200 JSON', r.status === 200 && !!r.body, { status: r.status, text: r.text.slice(0, 200) });
check('[H] private: no Access-Control-Allow-Origin, Cache-Control no-store', r.headers.get('access-control-allow-origin') === null && r.headers.get('cache-control') === 'no-store', null);
check('[H] issues NO query containing FROM entity_master (ML-1025-3)', !r.sql.some(s => /FROM\s+entity_master/i.test(s)), r.sql);
check('[H] no LIKE on holdings_pipeline_state (PK range instead)', !r.sql.some(s => /holdings_pipeline_state/i.test(s) && /\bLIKE\b/i.test(s)), r.sql);
check('[H] no write', !r.sql.some(s => /^\s*(INSERT|UPDATE|DELETE|REPLACE)/i.test(s)), r.sql);
check('[H] exactly 4 queries (the proxy route\'s 4)', r.sql.length === 4, r.sql.length);
for (const k of ['pipeline', 'coverage', 'bootstrap', 'enrichment', 'snapshot_at', 'rows_read']) check(`[H] top-level key "${k}" (proxy shape kept)`, k in hb, Object.keys(hb));
for (const k of ['offset', 'total', 'last_run', 'last_status', 'writes_today', 'writes_limit', 'writes_guard']) check(`[H] pipeline.${k} kept`, hb.pipeline && k in hb.pipeline, hb.pipeline);
check('[H] values: offset 71, writes_today = the latest writes_today_* key (31)', hb.pipeline?.offset === 71 && hb.pipeline?.writes_today === 31, hb.pipeline);
check('[H] coverage: depth_1 200, depth_2_plus 44, total_deep 244', hb.coverage?.depth_1 === 200 && hb.coverage?.depth_2_plus === 44 && hb.coverage?.total_deep === 244, hb.coverage);
check('[H] bootstrap.current_cik 12345', hb.bootstrap?.current_cik === 12345, hb.bootstrap);
check('[H] enrichment keys kept as null, source removed-ML-1025-3', hb.enrichment && hb.enrichment.total === null && hb.enrichment.enrichment_source === 'removed-ML-1025-3', hb.enrichment);
r = await call('/api/ops/admin/jobs', { headers: { 'Cf-Access-Jwt-Assertion': human } });
check('[H] /api/ops/admin/jobs without ?view=health is still the fleet list', r.status === 200 && Array.isArray(r.body?.jobs) && !('pipeline' in r.body), Object.keys(r.body || {}));
r = await call('/api/ops-health');
check('[H] meridian-ops has no anonymous /api/ops-health (404)', r.status === 404, r.status);

// ma-ops.js reads Health through data_opsAdmin on the new path (no proxy).
const maOps = readFileSync(new URL('../../ma-ops.js', import.meta.url), 'utf8');
check('[H] ma-ops.js: OPS_HEALTH_PATH = /api/ops/admin/jobs?view=health, read via data_opsAdmin, no data_proxyGet call',
  /const OPS_HEALTH_PATH = '\/api\/ops\/admin\/jobs\?view=health';/.test(maOps) && /await data_opsAdmin\(OPS_HEALTH_PATH\)/.test(maOps) && !/data_proxyGet\(/.test(maOps), null);
check('[H] ma-ops.js: sweep_stale has a label', /sweep_stale: 'Alarm silent'/.test(maOps), null);

// =================================================================================================================
// [F] openfigi-status snapshot
// =================================================================================================================
freshDb();
const COUNTS = s => /SELECT COUNT\(\*\) AS c FROM (instrument_master|instrument_entity_map|openfigicache)/.test(s);
const snaps = () => count(`SELECT COUNT(*) n FROM ops_case_event WHERE subject_type = 'ops_control' AND subject_id = 'openfigi-status' AND event_type = 'snapshot'`);
const EXPECT = { instrument_master_total: 40, instrument_entity_map_total: 10, coverage_pct: 25, openfigicache_total: 20, openfigi_matched_no_entity: 13 };
const same = b => Object.entries(EXPECT).every(([k, v]) => b?.[k] === v);
NOW = Date.parse('2026-12-08T06:00:20Z');
r = await call('/api/ops/openfigi-status');
check('[F] first load (no snapshot): recount — 4 COUNT queries, cached:false, values right', r.status === 200 && r.sql.filter(COUNTS).length === 4 && r.body.cached === false && same(r.body), { sql: r.sql, body: r.body });
check('[F] shape kept: ok + the 5 original fields; adds snapshot_at, max_age_min 720, rows_read', r.body.ok === true && r.body.max_age_min === 720 && r.body.snapshot_at === iso(NOW) && Number.isInteger(r.body.rows_read), r.body);
check('[F] the recount stores one snapshot row (ops_control / openfigi-status / snapshot, actor_source system)', snaps() === 1
  && db.prepare(`SELECT actor_source a FROM ops_case_event WHERE event_type = 'snapshot'`).get().a === 'system', snaps());
check('[F] public route keeps its CORS (unchanged until Access covers it at go-live)', r.headers.get('access-control-allow-origin') === '*', null);
NOW += 1 * H;
r = await call('/api/ops/openfigi-status');
check('[F] load 1 h later: hit — 0 COUNT queries, 1 query in all, cached:true, same values', r.sql.filter(COUNTS).length === 0 && r.sql.length === 1 && r.body.cached === true && same(r.body), { sql: r.sql, body: r.body });
check('[F] hit read cost ≤ 2 rows (newest-snapshot probe)', r.body.rows_read <= 2, r.body.rows_read);
check('[F] a hit writes nothing', snaps() === 1 && !r.sql.some(s => /^\s*INSERT/i.test(s)), snaps());
const plan = db.prepare(`EXPLAIN QUERY PLAN SELECT payload, occurred_at FROM ops_case_event WHERE subject_type = 'ops_control' AND subject_id = ? AND event_type = 'snapshot' ORDER BY occurred_at DESC LIMIT 1`).all('openfigi-status').map(x => x.detail).join(' | ');
check('[F] the probe is an index SEARCH on idx_ops_case_event_subject (no scan, no temp sort)', /SEARCH ops_case_event USING INDEX idx_ops_case_event_subject/.test(plan) && !/TEMP B-TREE/.test(plan), plan);
db.exec(`INSERT INTO instrument_master VALUES ('NEW-1')`);
NOW = Date.parse('2026-12-08T06:00:20Z') + 12 * H - 1000;
r = await call('/api/ops/openfigi-status');
check('[F] staleness bound: 11 h 59 m 59 s old → still served (stale by design, ≤ 12 h)', r.body.cached === true && r.body.instrument_master_total === 40, r.body);
NOW = Date.parse('2026-12-08T06:00:20Z') + 12 * H + 1000;
r = await call('/api/ops/openfigi-status');
check('[F] 12 h + 1 s old → recount (picks up the new instrument), new snapshot row', r.body.cached === false && r.body.instrument_master_total === 41 && snaps() === 2, { body: r.body, snaps: snaps() });
// Load every 10 minutes for 3 days: recounts ≤ 2 per UTC day.
freshDb(); NOW = Date.parse('2026-12-09T00:00:00Z');
const recountsByDay = {};
for (let t = 0; t < 3 * 24 * 6; t++) {
  r = await call('/api/ops/openfigi-status');
  if (r.sql.some(COUNTS)) { const d = iso(NOW).slice(0, 10); recountsByDay[d] = (recountsByDay[d] || 0) + 1; }
  NOW += 10 * 60000;
}
check('[F] 432 loads over 3 days (every 10 min): ≤ 2 recounts each UTC day (≈342k reads/day max vs ≈171k per load before)',
  Object.values(recountsByDay).every(n => n <= 2) && Object.keys(recountsByDay).length === 3, recountsByDay);
check('[F] snapshot rows: one per recount (≤ 2 a day)', snaps() === Object.values(recountsByDay).reduce((a, b) => a + b, 0), { snaps: snaps(), recountsByDay });
// Two loads racing on a miss: one row (idempotency key = the 12-h bucket).
freshDb(); NOW = Date.parse('2026-12-10T03:00:00Z');
db.prepare(`INSERT INTO ops_case_event (subject_type, subject_id, event_type, payload, actor, actor_source, occurred_at, idempotency_key)
            VALUES ('ops_control','openfigi-status','snapshot','{}','service:meridian-ops','system',?,?)`).run('2026-12-09T14:00:00.000Z', 'snapshot:openfigi-status:other');
r = await call('/api/ops/openfigi-status');
check('[F] a snapshot with an unusable payload → recount (never serves a bad shape)', r.body.cached === false && same(r.body), r.body);
const r2 = await call('/api/ops/openfigi-status');
check('[F] ...and the next load hits the new snapshot', r2.body.cached === true && same(r2.body), r2.body);
freshDb(); NOW = Date.parse('2026-12-10T03:00:00Z');
await call('/api/ops/openfigi-status'); NOW += 13 * H; // force a later miss in the same bucket is impossible; simulate a race instead:
const raceKey = `snapshot:openfigi-status:${Math.floor(NOW / (720 * 60000))}`;
db.prepare(`INSERT INTO ops_case_event (subject_type, subject_id, event_type, payload, actor, actor_source, occurred_at, idempotency_key)
            VALUES ('ops_control','openfigi-status','snapshot','{}','service:meridian-ops','system','2026-12-01T00:00:00.000Z',?)`).run(raceKey);
const before = snaps();
r = await call('/api/ops/openfigi-status');
check('[F] race: a second recount in the same 12-h bucket inserts no second row (INSERT OR IGNORE), still answers', r.status === 200 && r.body.cached === false && snaps() === before, { before, after: snaps() });
freshDb(); NOW = Date.parse('2026-12-10T03:00:00Z'); failOn = /FROM ops_case_event/;
r = await call('/api/ops/openfigi-status');
failOn = null;
check('[F] snapshot table unreadable → falls back to the recount, 200 with the right values', r.status === 200 && same(r.body), r.body);
freshDb(); failOn = /INTO ops_case_event/;
r = await call('/api/ops/openfigi-status');
failOn = null;
check('[F] snapshot write fails → still 200 with the recount (logged only)', r.status === 200 && same(r.body) && r.body.cached === false, r.body);

// =================================================================================================================
// [S] console shell stamp (SEC-04) and CSP
// =================================================================================================================
const cp = await import(new URL('../src/console-page.js', import.meta.url).href);
const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const pageStamps = [...indexHtml.matchAll(/<script src="(?!https?:)[^"]+\?v=([^"]+)"/g)].map(x => x[1]);
check('[S] CONSOLE_RELEASE_STAMP equals the ?v= stamp on every local script in App/index.html (one release, one stamp)',
  typeof cp.CONSOLE_RELEASE_STAMP === 'string' && pageStamps.length === 9 && pageStamps.every(s => s === cp.CONSOLE_RELEASE_STAMP), { stamp: cp.CONSOLE_RELEASE_STAMP, pageStamps });
const shell = await cp.renderConsoleShell().text();
const srcs = [...shell.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
check('[S] shell loads ma-data.js then ma-ops.js, both with ?v=<release stamp>', JSON.stringify(srcs) === JSON.stringify([
  `${cp.CONSOLE_ASSET_BASE}ma-data.js?v=${cp.CONSOLE_RELEASE_STAMP}`, `${cp.CONSOLE_ASSET_BASE}ma-ops.js?v=${cp.CONSOLE_RELEASE_STAMP}`]), srcs);
const bumped = await cp.renderConsoleShell(cp.CONSOLE_ASSET_BASE, 'rel-20261217').text();
check('[S] a bumped stamp reaches both tags (the release sets it in one place)', (bumped.match(/\?v=rel-20261217"/g) || []).length === 2, null);
const csp = cp.consoleCsp('n0nce');
check('[S] CSP connect-src = self + meridian-control only (meridian-proxy removed)', /connect-src 'self' https:\/\/meridian-control\.navinmv1981\.workers\.dev;/.test(csp) && !/meridian-proxy/.test(csp), csp);
check('[S] CSP script-src unchanged: the Pages path + nonce (a ?v= query does not affect path matching)', csp.includes(`script-src ${cp.CONSOLE_ASSET_BASE} 'nonce-n0nce'`), csp);

// =================================================================================================================
// [D] dead-man check
// =================================================================================================================
freshDb();
NOW = Date.parse('2026-12-08T06:00:20Z');
let runN = 0;
const dm = ({ emitter = 'entities-enrich-cf', key = KEY_ENRICH, env = baseEnv, body, header = 'deadman' } = {}) => {
  const headers = { 'Content-Type': 'application/json' };
  if (header) headers['X-Ops-Check'] = header;
  if (emitter) headers['X-Ops-Emitter'] = emitter;
  if (key) headers['X-Ops-Ingest-Key'] = key;
  return call('/api/ops/ingest/sweep', { method: 'POST', headers, env,
    body: body ?? JSON.stringify({ v: 1, run_id: `00000000-0000-4000-8000-${String(++runN).padStart(12, '0')}` }) });
};
const cases = () => db.prepare(`SELECT case_ref, exception_type, severity, status, resolution, job_id, raised_via, dedupe_key, owner_role FROM ops_exception WHERE exception_type = 'sweep_stale' ORDER BY exception_id`).all();
const endEvent = (startedMs, receivedMs, runId = `hc-${startedMs}`) => db.prepare(`INSERT INTO ops_job_run (run_id, phase, event_type, job_id, emitter_id, trigger, started_at, ended_at, duration_ms, contract_version, received_at)
  VALUES (?, 'end', 'success', 'local.health-check', 'health-check-local', 'launchd', ?, ?, 1000, 1, ?)`).run(runId, iso(startedMs), iso(startedMs + 1000), iso(receivedMs));

r = await dm({ emitter: null, key: null });
check('[D] no key → 401, no D1', r.status === 401 && r.sql.length === 0, r);
r = await dm({ key: 'wrong' });
check('[D] wrong key → 401, no D1', r.status === 401 && r.sql.length === 0, r);
r = await dm({ emitter: 'health-check-local', key: KEY_HC });
check('[D] a valid key of another emitter (health-check-local) → 403: only the registry emitter of cf.meridian-entities-enrich.phase1 may call', r.status === 403, r.body);
r = await dm({ env: { ...baseEnv, OPS_INGEST_KEYS: undefined } });
check('[D] meridian-ops missing its OPS_INGEST_KEYS secret → 401 (fails closed)', r.status === 401 && r.sql.length === 0, r.status);
r = await dm({ env: { ...baseEnv, OPS_DEADMAN_ENABLED: 'false' } });
check('[D] OPS_DEADMAN_ENABLED="false" → 202 deadman_disabled, 0 D1 queries (before auth)', r.status === 202 && r.body.reason === 'deadman_disabled' && r.sql.length === 0, r);
r = await dm({ body: '{"v":2}' });
check('[D] wrong contract version → 400', r.status === 400, r.body);
r = await dm({ body: '{"v":1}' });
check('[D] missing run_id → 400', r.status === 400, r.body);
r = await dm({ body: 'nope' });
check('[D] invalid JSON → 400', r.status === 400, r.body);
check('[D] 0 cases from rejected calls', cases().length === 0, cases());

r = await dm();
let c = cases();
check('[D] never reported → 201 raised sweep_stale (sev2, open, job local.health-check, ingest_auto, dedupe sweep_stale:none)',
  r.status === 201 && r.body.raised === true && c.length === 1 && c[0]?.severity === 'sev2' && c[0]?.status === 'open' && c[0]?.job_id === 'local.health-check'
  && c[0]?.raised_via === 'ingest_auto' && c[0]?.dedupe_key === 'sweep_stale:none' && c[0]?.owner_role === 'Operations Lead', { r: r.body, c });
check('[D] the raise writes its case_event (raised, actor service:entities-enrich-cf, ingest_key)',
  count(`SELECT COUNT(*) n FROM ops_case_event WHERE event_type = 'raised' AND actor = 'service:entities-enrich-cf' AND actor_source = 'ingest_key'`) === 1, null);
check('[D] the case_ref is in the sweep\'s EXC-S- form', /^EXC-S-[0-9A-F]{12}$/.test(c[0]?.case_ref), c[0]?.case_ref);
check('[D] per-call reads bounded (≤ 30 rows)', r.body.rows_read <= 30, r.body.rows_read);
r = await dm();
check('[D] still silent next day → 200, raised:false, same case (no duplicate)', r.status === 200 && r.body.raised === false && r.body.case_ref === c[0]?.case_ref && cases().length === 1, r.body);

// The sweep reports again (received 1 h ago) → clear.
endEvent(NOW - 2 * H, NOW - 1 * H, 'hc-run-a');
r = await dm();
c = cases();
check('[D] fresh (end received 1 h ago) → 200, stale:false, the open case is cleared (resolved / fixed)',
  r.status === 200 && r.body.stale === false && r.body.cleared?.[0] === c[0]?.case_ref && c[0]?.status === 'resolved' && c[0]?.resolution === 'fixed', { r: r.body, c });
check('[D] the clear writes an auto_resolved case_event (open → resolved)',
  count(`SELECT COUNT(*) n FROM ops_case_event WHERE event_type = 'auto_resolved' AND from_value = 'open' AND to_value = 'resolved' AND actor = 'service:entities-enrich-cf'`) === 1, null);
r = await dm();
check('[D] fresh again → 200, nothing to clear, 0 writes', r.status === 200 && r.body?.cleared?.length === 0 && !r.sql.some(s => /^\s*(INSERT|UPDATE)/i.test(s)), r);
check('[D] a normal (fresh) day reads ≤ 30 rows and writes 0', r.body.rows_read <= 30, r.body.rows_read);

// 12-h boundary on server-received time.
freshDb(); NOW = Date.parse('2026-12-08T06:00:20Z');
endEvent(NOW - 13 * H, NOW - 12 * H + 60000, 'hc-near');
r = await dm();
check('[D] last end received 11 h 59 m ago → fresh, no case', r.body.stale === false && cases().length === 0, r.body);
NOW += 2 * 60000;
r = await dm();
c = cases();
check('[D] same event 12 h 01 m later → stale, case raised with the last end in its dedupe key',
  r.status === 201 && c.length === 1 && c[0]?.dedupe_key === `sweep_stale:${iso(Date.parse('2026-12-08T06:00:20Z') - 13 * H)}`, { r: r.body, c });
check('[D] the newest END decides: a start-only (lost) run does not count as reporting', (() => {
  db.prepare(`INSERT INTO ops_job_run (run_id, phase, event_type, job_id, emitter_id, trigger, started_at, contract_version, received_at)
              VALUES ('hc-lost','start','start','local.health-check','health-check-local','launchd',?,1,?)`).run(iso(NOW - 60000), iso(NOW - 60000));
  return true; })() && (await dm()).body.stale === true, null);
// A new silent spell after a recovery raises a new case (dedupe = the new last end).
endEvent(NOW - 30 * 60000, NOW - 20 * 60000, 'hc-b');
r = await dm();
check('[D] recovery clears the case', r.body.stale === false && r.body?.cleared?.length === 1 && cases()[0]?.status === 'resolved', r.body);
NOW += 13 * H;
r = await dm();
check('[D] a second silent spell → a second case (new dedupe key), the first stays resolved', r.status === 201 && cases().length === 2 && cases()[0]?.status === 'resolved' && cases()[1]?.status === 'open', cases());

// A human reopen is final: a reopened case is not auto-cleared.
freshDb(); NOW = Date.parse('2026-12-08T06:00:20Z');
await dm();
const ex = db.prepare(`SELECT exception_id, case_ref FROM ops_exception WHERE exception_type = 'sweep_stale'`).get();
db.prepare(`INSERT INTO ops_case_event (subject_type, subject_id, event_type, from_value, to_value, actor, actor_source, occurred_at, idempotency_key)
            VALUES ('exception', ?, 'reopened', 'resolved', 'open', 'founder@example.test', 'access_jwt', ?, 'reopen-test')`).run(String(ex?.exception_id ?? 0), iso(NOW));
endEvent(NOW - H, NOW - H / 2, 'hc-c');
r = await dm();
check('[D] a case a human reopened is not auto-cleared', r.status === 200 && r.body?.cleared?.length === 0 && cases()[0]?.status === 'open', { r: r.body, c: cases() });

// Planned stops: no raise.
const planned = async (name, prep, reason) => {
  freshDb(); NOW = Date.parse('2026-12-20T06:00:20Z');   // a freeze-period Sunday
  prep();
  const x = await dm();
  check(`[D] planned stop — ${name} → 202 ${reason}, no case`, x.status === 202 && x.body.reason === reason && cases().length === 0, x.body);
};
await planned('an ops_job_pause row covering now', () => db.prepare(`INSERT INTO ops_job_pause (job_id, starts_at, ends_at, reason, created_by) VALUES ('local.health-check', ?, ?, 'Mac away', 'ops_lead:wrangler')`).run(iso(NOW - 48 * H), iso(NOW + 48 * H)), 'sweep_paused');
await planned('the sweep job held', () => db.exec(`UPDATE ops_job_registry SET status = 'held' WHERE job_id = 'local.health-check'`), 'sweep_not_expected');
await planned('the sweep job retired', () => db.exec(`UPDATE ops_job_registry SET status = 'retired' WHERE job_id = 'local.health-check'`), 'sweep_not_expected');
await planned('the sweep job ingest_enabled = 0', () => db.exec(`UPDATE ops_job_registry SET ingest_enabled = 0 WHERE job_id = 'local.health-check'`), 'sweep_not_expected');
await planned('global ingest off (ops.ingest)', () => db.exec(`UPDATE ops_job_registry SET ingest_enabled = 0 WHERE job_id = 'ops.ingest'`), 'ingest_disabled');
freshDb(); NOW = Date.parse('2026-12-20T06:00:20Z');
db.prepare(`INSERT INTO ops_job_pause (job_id, starts_at, ends_at, reason, created_by) VALUES ('local.health-check', ?, ?, 'ended', 'x')`).run(iso(NOW - 48 * H), iso(NOW - H));
r = await dm();
check('[D] an expired pause does not suppress (ends_at is exclusive)', r.status === 201 && cases().length === 1, r.body);
freshDb(); NOW = Date.parse('2026-12-20T06:00:20Z');
db.exec(`UPDATE holdings_pipeline_state SET value = 'true' WHERE key = 'hold_all_jobs'`);
// the sweep's planned schedule: 08/12/18/22 London; the 06:00Z check after a 22:00 run is 8 h — never stale.
endEvent(Date.parse('2026-12-19T22:00:00Z'), Date.parse('2026-12-19T22:02:10Z'), 'hc-22');
r = await dm();
check('[D] freeze-period Sunday with hold_all_jobs = true and the normal 22:00 → 06:00 gap (8 h) → fresh, no case', r.status === 200 && r.body.stale === false && cases().length === 0, r.body);

// Caller and registry error paths.
freshDb(); db.exec(`UPDATE ops_job_registry SET emitter_id = NULL WHERE job_id = 'cf.meridian-entities-enrich.phase1'`);
r = await dm();
check('[D] caller job has no emitter in the registry → 403', r.status === 403 && cases().length === 0, r.body);
freshDb(); db.exec(`DELETE FROM ops_job_registry WHERE job_id = 'local.health-check'`);
r = await dm();
check('[D] sweep job missing from the registry → 422 unknown_job', r.status === 422 && r.body.error === 'unknown_job', r.body);
freshDb(); failOn = /FROM ops_job_run/;
r = await dm();
failOn = null;
check('[D] a D1 error inside the check → 500 private (no CORS), nothing written', r.status === 500 && r.headers.get('access-control-allow-origin') === null && cases().length === 0, r);

// The health-check's own sweep is unchanged by the fold.
freshDb(); NOW = Date.parse('2026-12-08T06:00:20Z');
globalThis.fetch = async u => String(u).startsWith('https://api.cloudflare.com/client/v4/graphql')
  ? new Response(JSON.stringify({ data: { viewer: { accounts: [{ d1AnalyticsAdaptiveGroups: [{ sum: { readQueries: 1, writeQueries: 1, rowsRead: 10, rowsWritten: 1234 } }] }] } } }), { status: 200 })
  : new Response('no network', { status: 599 });
r = await dm({ emitter: 'health-check-local', key: KEY_HC, header: null, body: JSON.stringify({ v: 1, run_id: '00000000-0000-4000-8000-00000000f00d', lookback_days: 1 }) });
check('[D] without X-Ops-Check the endpoint is the health-check sweep, as before (200, swept fields, no sweep_stale)', r.status === 200 && 'findings' in r.body && 'open_counts' in r.body && cases().length === 0, r.body && Object.keys(r.body));
r = await dm({ header: null });
check('[D] without X-Ops-Check the enrich key cannot run the sweep (403, as before)', r.status === 403, r.body);
const types = (await import(new URL('../src/cases.js', import.meta.url).href)).EXCEPTION_TYPES;
check('[D] sweep_stale is a known exception type (console filter accepts it)', types.includes('sweep_stale'), types);

// =================================================================================================================
// [R] route ceiling
// =================================================================================================================
const src = readFileSync(process.env.OPS_SRC || new URL('../src/ops-api.js', import.meta.url), 'utf8');
const literal = [...src.matchAll(/path === '(\/api\/ops\/[^']+)' && method === '(GET|POST)'/g)].map(m => `${m[2]} ${m[1]}`);
const routes = new Set([...literal, 'GET /api/ops/admin/exceptions', 'POST /api/ops/admin/exceptions', 'GET /api/ops/admin/cases/:ref',
                        'POST /api/ops/admin/cases/:ref/action', 'GET /api/ops/admin/dq-tickets', 'POST /api/ops/admin/dq-tickets', 'GET /api/ops/admin/dq/new']);
check('[R] 15 endpoints (the ceiling), none added', routes.size === 15, [...routes]);

console.log(`\nops-secure (MA-DEC-OPS.SECURE): ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
