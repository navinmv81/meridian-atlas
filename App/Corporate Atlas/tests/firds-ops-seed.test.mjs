// MA-DEC-OPS.JOBS items 1–2 — the next FIRDS seed (scripts/firds-local-seed.mjs) against the live one
// (firds-local-seed.mjs), end to end, with zero production side effects:
//   - D1: a fake `node_modules/.bin/wrangler` (in a temp sandbox) that runs each --command on a local SQLite file
//     and logs every statement; ESMA: fetch stubbed by a --import preload serving a FULINS_C zip built here.
//   - Ops: the REAL meridian-ops ingest route (App/Ops/src/ops-api.js) on node:sqlite behind a local HTTP server,
//     with the registry made by the real migrations + this packet's registry apply file.
// Checks: same writes and same final rows as the old seed (FIRDS writes unchanged); same run-log line; the new
// counting reads only rowid seeks/ranges; start + success accepted by ingest (contract v1); key absent → runs, one
// warning; pause → no D1, no network; failure → `failed` awaited before exit (delivered, or spooled on 5xx);
// error.class from the Cloudflare code. Plus the counting cost harness (old vs new, representative row counts).
//   node --test "App/Corporate Atlas/tests/firds-ops-seed.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { deflateRawSync } from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync, existsSync, symlinkSync, chmodSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OPS = path.resolve(CA, '../Ops');
const OLD = path.join(CA, 'firds-local-seed.mjs');
const NEW = path.join(CA, 'scripts/firds-local-seed.mjs');
const sha = s => createHash('sha256').update(s).digest('hex');
const TABLES = ['firds_instrument_reference', 'entity_isin_map', 'instrument_master', 'entity_enrichment_queue', 'entity_master'];

// --- fixture: a FULINS_C file -------------------------------------------------
const PUB = '2026-12-05';
function refData(isin, lei, cfi, name, ccy = 'EUR', mic = 'XLON', ftd = '2020-01-02') {
  return `<RefData><FinInstrmGnlAttrbts><Id>${isin}</Id><FullNm>${name}</FullNm><ShrtNm>${name.slice(0, 10)}</ShrtNm>` +
         `<ClssfctnTp>${cfi}</ClssfctnTp><NtnlCcy>${ccy}</NtnlCcy></FinInstrmGnlAttrbts><Issr>${lei}</Issr>` +
         `<TradgVnRltdAttrbts><Id>${mic}</Id><FrstTradDt>${ftd}T00:00:00Z</FrstTradDt></TradgVnRltdAttrbts></RefData>`;
}
const isin = n => `IE00TEST${String(n).padStart(4, '0')}`;
const lei = n => `5493TESTLEI${String(n).padStart(9, '0')}`;
function fixtureXml() {
  const recs = [];
  for (let i = 1; i <= 40; i++) recs.push(refData(isin(i), lei(i % 12), 'CIOGEU', `Test Fund ${i}`));            // 1–20 exist, 21–40 new
  recs.push(refData(isin(5), lei(5), 'CIOGEU', 'Test Fund 5'));                                                 // duplicate ISIN in file
  for (let i = 1; i <= 6; i++) recs.push(refData(`US00BOND${String(i).padStart(4, '0')}`, lei(99), 'DBFTFB', `Bond ${i}`)); // non-C: filtered
  recs.push(refData(isin(41), '', 'CIOGEU', 'Fund with no LEI'));
  return `<?xml version="1.0"?><BizData><Pyld><Document><FinInstrmRptgRefDataRpt><RptHdr><RptgPrd><Dt>${PUB}</Dt></RptgPrd></RptHdr>${recs.join('')}</FinInstrmRptgRefDataRpt></Document></Pyld></BizData>`;
}
function zip(name, text) {
  const data = Buffer.from(text, 'utf8'), comp = deflateRawSync(data), nm = Buffer.from(name);
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
  lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nm.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(20, 4); cd.writeUInt16LE(20, 6); cd.writeUInt16LE(8, 10);
  cd.writeUInt32LE(comp.length, 20); cd.writeUInt32LE(data.length, 24); cd.writeUInt16LE(nm.length, 28); cd.writeUInt32LE(0, 42);
  const cdOff = lh.length + nm.length + comp.length;
  const eocd = Buffer.alloc(22); eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(1, 8); eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cd.length + nm.length, 12); eocd.writeUInt32LE(cdOff, 16);
  return Buffer.concat([lh, nm, comp, cd, nm, eocd]);
}

// --- the D1 tables, seeded like production (AUTOINCREMENT gaps, existing rows) ---------
function seedDb(file) {
  const db = new DatabaseSync(file);
  db.exec(readFileSync(path.join(CA, 'migrations/firds-001-create-table.sql'), 'utf8'));
  db.exec(`CREATE TABLE entity_master (entity_id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, normalized_name TEXT, type TEXT, lei TEXT,
             updated_at TEXT, UNIQUE (normalized_name, type));
           CREATE INDEX idx_em_lei ON entity_master(lei);
           CREATE TABLE entity_isin_map (map_id INTEGER PRIMARY KEY AUTOINCREMENT, isin TEXT NOT NULL, lei TEXT, entity_id INTEGER,
             match_source TEXT, confidence INTEGER, UNIQUE (isin, lei));
           CREATE TABLE instrument_master (instrument_key TEXT PRIMARY KEY, security_name TEXT, security_ticker TEXT, isin TEXT, cusip TEXT,
             cusip_issuer_6 TEXT, asset_cat TEXT, country TEXT, first_seen_date TEXT);
           CREATE TABLE entity_enrichment_queue (entity_id INTEGER PRIMARY KEY, status TEXT NOT NULL DEFAULT 'pending');`);
  const em = db.prepare(`INSERT INTO entity_master (entity_id, name, normalized_name, type, lei) VALUES (?, ?, ?, 'holding', ?)`);
  for (let i = 0; i < 6; i++) em.run(700000 + i * 11, lei(i), lei(i).toLowerCase(), lei(i));           // big ids, gaps
  for (let i = 1; i <= 20; i++) {
    db.prepare(`INSERT INTO firds_instrument_reference (isin, lei, cfi_code, full_name, short_name, notional_currency, trading_venue_mic, first_trade_date, publication_date, source_file,
                  first_seen_at, last_updated_at)
                VALUES (?, ?, 'CIOGEU', ?, ?, 'EUR', 'XLON', '2020-01-02', '2026-11-28', 'FULINS_C_20261128_01of01.zip', '2026-11-29 11:01:00', '2026-11-29 11:01:00')`)
      .run(isin(i), lei(i % 12), i % 4 === 0 ? `Old name ${i}` : `Test Fund ${i}`, (i % 4 === 0 ? `Old name ${i}` : `Test Fund ${i}`).slice(0, 10));
    db.prepare(`INSERT INTO instrument_master (instrument_key, security_name, isin, first_seen_date) VALUES (?, ?, ?, '2020-01-02')`).run(isin(i), `Test Fund ${i}`, isin(i));
  }
  for (let i = 1; i <= 15; i++) db.prepare(`INSERT INTO entity_isin_map (isin, lei, entity_id, match_source, confidence) VALUES (?, ?, 1, 'firds_direct', 100)`).run(isin(i), lei(i % 12));
  db.prepare(`INSERT INTO entity_enrichment_queue (entity_id) VALUES (700000)`).run();
  db.close();
}

// --- the fake wrangler and the ESMA stub ------------------------------------------
const FAKE_WRANGLER = `#!/usr/bin/env node
const { DatabaseSync } = require('node:sqlite');
const { appendFileSync } = require('node:fs');
const a = process.argv.slice(2), sql = a[a.indexOf('--command') + 1];
if (a.join(' ') === '--version') { console.log('4.96.0'); process.exit(0); }
if (process.env.FAKE_FAIL_MATCH && sql.includes(process.env.FAKE_FAIL_MATCH)) {
  process.stdout.write(JSON.stringify({ error: { text: 'A request to the Cloudflare API (/accounts/ea36070477560935a68ad9110a2fd40b/d1/database) failed.', notes: [{ text: 'Authentication error [code: 10000]' }], code: 10000 } }));
  process.exit(1);
}
const db = new DatabaseSync(process.env.FAKE_D1);
const stmts = sql.split(/;\\s*(?=(?:INSERT|UPDATE|SELECT|DELETE)\\b)|;\\s*$/i).map(s => s.trim()).filter(Boolean);
const out = [];
for (const s of stmts) {
  appendFileSync(process.env.FAKE_LOG, JSON.stringify(s) + '\\n');
  if (/^(SELECT|WITH)\\b/i.test(s)) { const rows = db.prepare(s).all(); out.push({ results: rows, success: true, meta: { rows_read: rows.length + 1, rows_written: 0 } }); }
  else { const r = db.prepare(s).run(); out.push({ results: [], success: true, meta: { rows_read: 1, rows_written: Number(r.changes), changes: Number(r.changes) } }); }
}
process.stdout.write('fake wrangler\\n' + JSON.stringify(out));
`;
const STUB = `
import { readFileSync, appendFileSync } from 'node:fs';
const real = globalThis.fetch;
const note = u => { if (process.env.NET_LOG) appendFileSync(process.env.NET_LOG, String(u) + '\\n'); };
globalThis.fetch = async (u, o) => {
  const s = String(u);
  if (s.startsWith('https://registers.esma.europa.eu/')) {
    note(s);
    if (process.env.SOLR_STATUS) return new Response('{}', { status: Number(process.env.SOLR_STATUS) });
    if (s.includes('rows=1&')) return Response.json({ response: { docs: [{ publication_date: '${PUB}T00:00:00Z' }] } });
    return Response.json({ response: { docs: [{ file_name: 'FULINS_C_20261205_01of01.zip', download_link: 'https://firds.test/FULINS_C_20261205_01of01.zip' }] } });
  }
  if (s === 'https://firds.test/FULINS_C_20261205_01of01.zip') { note(s); return new Response(readFileSync(process.env.FIRDS_ZIP)); }
  note(s);
  return real(u, o);
};`;

// Sandbox laid out like App/Corporate Atlas: <dir>/{firds-local-seed.mjs | scripts/firds-local-seed.mjs}, src → real src,
// lib/ (copies), node_modules/.bin/wrangler (fake). The seed files are COPIED (they locate logs/pause flag from their own path).
function sandbox(which, { db, key = null, paused = false } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), `firds-${which}-`));
  symlinkSync(path.join(CA, 'src'), path.join(dir, 'src'));
  mkdirSync(path.join(dir, 'lib'));
  for (const f of ['ops-outbox.mjs', 'local-slot.mjs']) copyFileSync(path.join(CA, 'lib', f), path.join(dir, 'lib', f));
  mkdirSync(path.join(dir, 'node_modules/.bin'), { recursive: true });
  writeFileSync(path.join(dir, 'node_modules/.bin/wrangler'), FAKE_WRANGLER); chmodSync(path.join(dir, 'node_modules/.bin/wrangler'), 0o755);
  let script;
  if (which === 'old') { script = path.join(dir, 'firds-local-seed.mjs'); copyFileSync(OLD, script); }
  else { mkdirSync(path.join(dir, 'scripts')); script = path.join(dir, 'scripts/firds-local-seed.mjs'); copyFileSync(NEW, script); }
  writeFileSync(path.join(dir, 'stub.mjs'), STUB);
  writeFileSync(path.join(dir, 'fulins.zip'), zip('FULINS_C_20261205_01of01.xml', fixtureXml()));
  mkdirSync(path.join(dir, 'secrets'));
  if (key) writeFileSync(path.join(dir, 'secrets/firds-ops-ingest.env'), `OPS_INGEST_URL=${key.url}\nOPS_EMITTER=firds-local\nOPS_INGEST_KEY=${key.key}\n`);
  if (paused) writeFileSync(path.join(dir, '.firds-seed-paused'), 'paused by test');
  const dbFile = path.join(dir, 'd1.sqlite');
  if (db) copyFileSync(db, dbFile); else seedDb(dbFile);
  return { dir, script, dbFile };
}
const rd = (dir, f) => (existsSync(path.join(dir, f)) ? readFileSync(path.join(dir, f), 'utf8').split('\n').filter(Boolean) : []);
function runSeed(sb, env = {}, { async = false } = {}) {
  const e = { PATH: process.env.PATH, HOME: process.env.HOME, NODE_NO_WARNINGS: '1', FAKE_D1: sb.dbFile, FAKE_LOG: path.join(sb.dir, 'sql.log'),
              NET_LOG: path.join(sb.dir, 'net.log'), FIRDS_ZIP: path.join(sb.dir, 'fulins.zip'), MERIDIAN_SECRETS_DIR: path.join(sb.dir, 'secrets'), ...env };
  const args = ['--import', path.join(sb.dir, 'stub.mjs'), sb.script];
  const collect = r => ({ code: r.status, out: `${r.stdout || ''}${r.stderr || ''}`, runlog: rd(sb.dir, 'logs/firds-seed.log'), hb: rd(sb.dir, 'logs/firds-seed-heartbeat.log'),
                          sql: rd(sb.dir, 'sql.log').map(l => JSON.parse(l)), net: rd(sb.dir, 'net.log'), outbox: rd(sb.dir, 'logs/ops-outbox/firds-weekly-seed.jsonl') });
  if (!async) return collect(spawnSync(process.execPath, args, { cwd: sb.dir, env: e, encoding: 'utf8', timeout: 60000 }));
  return new Promise(res => {
    const c = spawn(process.execPath, args, { cwd: sb.dir, env: e });
    let so = '', se = ''; c.stdout.on('data', d => (so += d)); c.stderr.on('data', d => (se += d));
    c.on('exit', status => res(collect({ status, stdout: so, stderr: se })));
  });
}
const isWrite = s => !/^(SELECT|WITH)\b/i.test(s);
const norm = l => l.replace(/^\S+ \| /, '');
function dump(file) {
  const db = new DatabaseSync(file), out = {};
  for (const t of TABLES) out[t] = db.prepare(`SELECT * FROM ${t} ORDER BY rowid`).all()
    .map(r => { const { first_seen_at, last_updated_at, updated_at, ...rest } = r; return JSON.stringify(rest); });
  db.close();
  return out;
}

// --- the real meridian-ops ingest, on node:sqlite -----------------------------------
const TEST_KEY = 'test-only-firds-key-0001';
let opsDb, ops, recv = [], status5xx = false;
function stmt(sql, args = []) {
  const isW = /^\s*(INSERT|UPDATE|DELETE)/i.test(sql);
  const exec = () => { if (isW) { const r = opsDb.prepare(sql).run(...args); return { results: [], meta: { changes: Number(r.changes), rows_read: 0 } }; }
                       const results = opsDb.prepare(sql).all(...args); return { results, meta: { rows_read: results.length } }; };
  return { bind: (...a) => stmt(sql, a), async all() { return exec(); }, async first() { return exec().results[0] ?? null; }, async run() { return exec(); }, execSync: exec };
}
const D1 = { prepare: s => stmt(s), async batch(ss) { opsDb.exec('BEGIN'); try { const o = ss.map(s => s.execSync()); opsDb.exec('COMMIT'); return o; } catch (e) { opsDb.exec('ROLLBACK'); throw e; } } };
function freshOps({ registryApplied = true } = {}) {
  opsDb = new DatabaseSync(':memory:');
  for (const f of ['002-ops-control-plane.sql', '003-ops-job-pause.sql', '004-ops-cases.sql']) opsDb.exec(readFileSync(path.join(OPS, 'migrations', f), 'utf8'));
  opsDb.exec(`INSERT INTO ops_job_registry (job_id, display_name, domain, owner_role, execution_mode, emitter_id, notes)
              VALUES ('ops.ingest','Ops ingest global switch','Ops','Operations Lead','control',NULL,'control');`);
  opsDb.exec(readFileSync(path.join(OPS, 'migrations/registry-load-2026-10-12.sql'), 'utf8'));
  if (registryApplied) opsDb.exec(readFileSync(path.join(OPS, 'migrations/registry-2026-12-jobs-apply.sql'), 'utf8'));
}
const opsEnv = () => ({ DB: D1, OPS_INGEST_ENABLED: 'true', OPS_INGEST_KEYS: JSON.stringify({ 'firds-local': sha(TEST_KEY) }) });
const server = createServer((req, resp) => {
  let b = ''; req.on('data', d => (b += d)); req.on('end', async () => {
    let evt = null; try { evt = JSON.parse(b); } catch { /* */ }
    if (status5xx) { recv.push({ evt, status: 503 }); resp.writeHead(503); resp.end('{"ok":false}'); return; }
    const r = await ops.fetch(new Request('https://meridian-ops.test/api/ops/ingest/run-event', { method: 'POST', headers: req.headers, body: b }), opsEnv(), { waitUntil() {} });
    const text = await r.text();
    recv.push({ evt, status: r.status, body: text, headers: req.headers });
    resp.writeHead(r.status, { 'Content-Type': 'application/json' }); resp.end(text);
  });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const INGEST = `http://127.0.0.1:${server.address().port}/api/ops/ingest/run-event`;
({ default: ops } = await import(pathToFileURL(path.join(OPS, 'src/ops-api.js')).href));
test.after(() => server.close());

// ================================================================================
const baseDb = path.join(mkdtempSync(path.join(tmpdir(), 'firds-base-')), 'base.sqlite');
seedDb(baseDb);

// MA-DEC-GOLIVE.PREP P6 (JOBS.R F2/G4): replaces "[safe for Sun 6 Dec]". Green before AND after the go-live's S11
// agent switch: the installer default is the new seed; an installed agent may run either the old or the new path.
test('[installer path] installer default is scripts/firds-local-seed.mjs; an installed agent runs the old or the new path', () => {
  const inst = readFileSync(path.join(CA, 'scripts/firds-seed-install.sh'), 'utf8');
  assert.match(inst, /SEED_SCRIPT_REL="\$\{SEED_SCRIPT_REL:-scripts\/firds-local-seed\.mjs\}"/);
  const plist = path.join(process.env.HOME, 'Library/LaunchAgents/com.meridianatlas.firds-weekly-seed.plist');
  if (existsSync(plist)) {   // read-only look at the installed agent on this Mac
    const j = JSON.parse(spawnSync('/usr/bin/plutil', ['-convert', 'json', '-o', '-', plist], { encoding: 'utf8' }).stdout);
    const m = String(j.ProgramArguments[2]).match(/&& "[^"]+" ((?:scripts\/)?firds-local-seed\.mjs)$/);
    assert.ok(m, `installed agent must run firds-local-seed.mjs or scripts/firds-local-seed.mjs: ${j.ProgramArguments[2]}`);
    console.log(`# installed FIRDS agent runs: ${m[1]} (${m[1].startsWith('scripts/') ? 'new' : 'old'} path)`);
  } else {
    console.log('# installed FIRDS agent: no plist on this machine (installer default checked only)');
  }
});

test('[writes unchanged] old and new seeds issue the same write statements and leave the same rows', async () => {
  freshOps(); recv = [];
  const a = sandbox('old', { db: baseDb }), b = sandbox('new', { db: baseDb, key: { url: INGEST, key: TEST_KEY } });
  const ra = runSeed(a), rb = await runSeed(b, {}, { async: true });
  assert.equal(ra.code, 0, ra.out); assert.equal(rb.code, 0, rb.out);
  const wa = ra.sql.filter(isWrite), wb = rb.sql.filter(isWrite);
  assert.ok(wa.length > 0);
  assert.deepEqual(wb, wa, 'write statements differ');
  assert.deepEqual(dump(b.dbFile), dump(a.dbFile), 'final rows differ');
  // Same run-log line, same meaning (row deltas), incl. AUTOINCREMENT gaps from ignored inserts.
  assert.equal(ra.runlog.length, 1); assert.equal(rb.runlog.length, 1);
  assert.equal(norm(rb.runlog[0]), norm(ra.runlog[0]));
  assert.match(ra.runlog[0], /\| success \| firds_instrument_reference:\+21 entity_isin_map:\+25 instrument_master:\+21 entity_enrichment_queue:\+0 entity_master:\+6 firds_ref_refreshed:5$/);
  // Counting: old = 10 full COUNT(*); new = 5 MAX(rowid) + 5 rowid ranges, no full count.
  const cnt = s => /^SELECT COUNT\(\*\) as n FROM \w+$/i.test(s);
  assert.equal(ra.sql.filter(cnt).length, 10);
  assert.equal(rb.sql.filter(cnt).length, 0);
  assert.equal(rb.sql.filter(s => /^SELECT MAX\(rowid\) AS m FROM \w+$/.test(s)).length, 5);
  assert.equal(rb.sql.filter(s => /^SELECT COUNT\(\*\) AS n FROM \w+ WHERE rowid > \d+$/.test(s)).length, 5);
  // Ledger: start + success, both accepted (201) by the real ingest route.
  assert.deepEqual(recv.map(x => [x.evt.event, x.status]), [['start', 201], ['success', 201]], JSON.stringify(recv.map(x => x.body)));
  const s = recv[1].evt;
  assert.equal(s.v, 1); assert.equal(s.job_id, 'local.firds-weekly-seed'); assert.equal(recv[1].headers['x-ops-emitter'], 'firds-local');
  assert.equal(s.trigger, 'manual'); assert.equal(s.detail.slot, undefined, 'a manual run claims no slot');
  assert.equal(s.items_attempted, 41);                                   // C-records after ISIN dedup (40 + no-LEI fund)
  assert.equal(s.items_progressed, 21 + 5);                              // new firds_ref rows + refreshed
  assert.ok(Number.isInteger(s.rows_read) && s.rows_read > 0 && Number.isInteger(s.rows_written) && s.rows_written > 0);
  const deltas = Object.fromEntries(norm(ra.runlog[0]).replace(/^success \| /, '').split(' ').map(p => p.split(':')).map(([k, v]) => [k, Number(v)]));
  for (const t of TABLES) assert.equal(s.detail.deltas[t], deltas[t], t);
  assert.equal(s.detail.firds_ref_refreshed, 5); assert.equal(s.detail.publication_date, PUB); assert.equal(s.detail.counting, 'rowid');
  const row = opsDb.prepare(`SELECT event_type, emitter_id, items_attempted, items_progressed, rows_read FROM ops_job_run WHERE run_id = ? AND phase = 'end'`).get(s.run_id);
  assert.equal(row.event_type, 'success'); assert.equal(row.emitter_id, 'firds-local'); assert.equal(row.items_progressed, 26);
  assert.equal(rb.hb.filter(l => / HTTP 201 /.test(l)).length, 2);
  assert.ok(!/X-Ops|ops-ingest|test-only-firds-key/i.test(rb.out), 'nothing Ops-related (and never the key) on stdout/stderr');
  // Re-run on the same data: nothing new, both report +0 — and still the same writes.
  // The refresh count is `last_updated_at >= <run-start second>` (src/firds.js:284-295): a re-run that starts in the
  // same wall-clock second as the previous run's UPDATE re-counts its rows. Cross a second boundary first.
  await new Promise(r => setTimeout(r, 1050 - (Date.now() % 1000)));
  const ra2 = runSeed(a), rb2 = await runSeed(b, {}, { async: true });
  assert.deepEqual(rb2.sql.filter(isWrite).slice(wb.length), ra2.sql.filter(isWrite).slice(wa.length));
  assert.equal(norm(rb2.runlog[1]), norm(ra2.runlog[1]));
  assert.match(ra2.runlog[1], /firds_instrument_reference:\+0 entity_isin_map:\+0 instrument_master:\+0 entity_enrichment_queue:\+0 entity_master:\+0 firds_ref_refreshed:0$/);
  for (const sb of [a, b]) rmSync(sb.dir, { recursive: true, force: true });
});

test('[launchd] a scheduled fire claims the Sunday 11:00 London slot (lateness slot key)', async () => {
  freshOps(); recv = [];
  const b = sandbox('new', { db: baseDb, key: { url: INGEST, key: TEST_KEY } });
  const r = await runSeed(b, { OPS_TRIGGER: 'launchd' }, { async: true });
  assert.equal(r.code, 0, r.out);
  const e = recv.find(x => x.evt.event === 'success').evt;
  assert.equal(e.trigger, 'launchd');
  const now = new Date();
  const { latestLocalSlot } = await import(pathToFileURL(path.join(CA, 'lib/local-slot.mjs')).href);
  assert.equal(e.detail.slot, latestLocalSlot(now, { tz: 'Europe/London', entries: [{ weekday: 0, hour: 11, minute: 0 }] }));
  assert.match(e.detail.slot, /^\d{4}-\d{2}-\d{2}T1[01]:00Z$/);
  assert.equal(new Date(e.detail.slot).getUTCDay(), 0);
  rmSync(b.dir, { recursive: true, force: true });
});

test('[key absent] the seed runs and writes as before, with exactly one warning and no network to Ops', async () => {
  recv = [];
  const a = sandbox('old', { db: baseDb }), b = sandbox('new', { db: baseDb });
  const ra = runSeed(a), rb = await runSeed(b, {}, { async: true });
  assert.equal(rb.code, 0, rb.out);
  assert.equal((rb.out.match(/WARNING: Ops reporting off/g) || []).length, 1, rb.out);
  assert.equal((ra.out.match(/WARNING: Ops reporting off/g) || []).length, 0);
  assert.equal((rb.out.match(/WARNING/g) || []).length, (ra.out.match(/WARNING/g) || []).length + 1, 'only one warning more than the old seed');
  assert.deepEqual(rb.sql.filter(isWrite), ra.sql.filter(isWrite));
  assert.equal(norm(rb.runlog[0]), norm(ra.runlog[0]));
  assert.equal(recv.length, 0);
  assert.equal(rb.hb.length, 1); assert.match(rb.hb[0], /not reported: firds-ops-ingest\.env missing/);
  assert.equal(rb.outbox.length, 0);
  for (const sb of [a, b]) rmSync(sb.dir, { recursive: true, force: true });
});

test('[pause] a paused run does nothing: no D1, no ESMA, no Ops event; run-log line unchanged', async () => {
  recv = [];
  const a = sandbox('old', { db: baseDb, paused: true }), b = sandbox('new', { db: baseDb, paused: true, key: { url: INGEST, key: TEST_KEY } });
  const ra = runSeed(a), rb = await runSeed(b, {}, { async: true });
  assert.equal(rb.code, 0);
  assert.equal(rb.sql.length, 0); assert.equal(rb.net.length, 0); assert.equal(recv.length, 0); assert.equal(rb.hb.length, 0);
  assert.equal(norm(rb.runlog[0]), norm(ra.runlog[0]));
  assert.match(rb.runlog[0], /\| paused \| skipped run — pause flag set, no network\/D1 activity$/);
  for (const sb of [a, b]) rmSync(sb.dir, { recursive: true, force: true });
});

test('[failure] ESMA down → run-log error, exit 1, `failed` (esma_fetch) delivered BEFORE exit', async () => {
  freshOps(); recv = [];
  const a = sandbox('old', { db: baseDb }), b = sandbox('new', { db: baseDb, key: { url: INGEST, key: TEST_KEY } });
  const ra = runSeed(a, { SOLR_STATUS: '500' }), rb = await runSeed(b, { SOLR_STATUS: '500' }, { async: true });
  assert.equal(ra.code, 1); assert.equal(rb.code, 1);
  assert.equal(norm(rb.runlog[0]), norm(ra.runlog[0]));
  assert.deepEqual(recv.map(x => [x.evt.event, x.status]), [['start', 201], ['failed', 201]]);
  const f = recv[1].evt;
  assert.equal(f.error.class, 'esma_fetch'); assert.match(f.error.summary, /ESMA Solr latest-date query failed: HTTP 500/);
  assert.equal(rb.sql.filter(isWrite).length, 0);
  for (const sb of [a, b]) rmSync(sb.dir, { recursive: true, force: true });
});

test('[failure] wrangler auth error → error.class CF_API_10000; Ops 5xx → both events spooled for the next run', async () => {
  freshOps(); recv = []; status5xx = true;
  const b = sandbox('new', { db: baseDb, key: { url: INGEST, key: TEST_KEY } });
  const rb = await runSeed(b, { FAKE_FAIL_MATCH: 'MAX(rowid)' }, { async: true });
  status5xx = false;
  assert.equal(rb.code, 1);
  assert.match(rb.runlog[0], /\| error \| wrangler d1 execute failed \(select\).*cause: codes=10000/);
  assert.deepEqual(recv.map(x => [x.evt.event, x.status]), [['start', 503], ['failed', 503]]);
  assert.equal(recv[1].evt.error.class, 'CF_API_10000');
  assert.ok(!/ea36070477560935a68ad9110a2fd40b/.test(recv[1].evt.error.summary), 'account id redacted');
  const spooled = rb.outbox.map(l => JSON.parse(l).event.event);
  assert.deepEqual(spooled, ['start', 'failed']);
  // Next run (Ops back): replays the spooled pair after its own terminal event, same run_id, all accepted.
  recv = [];
  const r2 = await runSeed(b, {}, { async: true });
  assert.equal(r2.code, 0, r2.out);
  assert.deepEqual(recv.map(x => x.evt.event), ['start', 'success', 'start', 'failed']);
  assert.ok(recv.every(x => x.status === 201));
  assert.equal(recv[3].evt.run_id, JSON.parse(rb.outbox[1]).event.run_id);
  assert.equal(r2.outbox.length, 0);
  rmSync(b.dir, { recursive: true, force: true });
});

test('[registry] before registry #5 the ingest refuses emitter firds-local (403): apply #5 before the agent switch', async () => {
  freshOps({ registryApplied: false }); recv = [];
  const b = sandbox('new', { db: baseDb, key: { url: INGEST, key: TEST_KEY } });
  const r = await runSeed(b, {}, { async: true });
  assert.equal(r.code, 0);
  assert.deepEqual(recv.map(x => x.status), [403, 403]);
  assert.equal(r.outbox.length, 0, '403 is permanent: not spooled');
  rmSync(b.dir, { recursive: true, force: true });
});

// --- counting cost harness (F6) -------------------------------------------------------
test('[cost] old COUNT(*) snapshots vs new rowid marks at production row counts (29 Nov log)', () => {
  // Row counts from logs/firds-seed-launchd-stdout.log, 29 Nov BEFORE snapshot; entity_master / queue ids reach ≈ 711k.
  const N = { firds_instrument_reference: 18904, entity_isin_map: 37490, instrument_master: 73299, entity_enrichment_queue: 27703, entity_master: 43130 };
  const ADD = { firds_instrument_reference: 55, entity_isin_map: 58, instrument_master: 55, entity_enrichment_queue: 0, entity_master: 39 };   // 29 Nov deltas
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE firds_instrument_reference (isin TEXT PRIMARY KEY, x TEXT);
           CREATE TABLE entity_isin_map (map_id INTEGER PRIMARY KEY AUTOINCREMENT, isin TEXT, lei TEXT, UNIQUE (isin, lei));
           CREATE TABLE instrument_master (instrument_key TEXT PRIMARY KEY, x TEXT);
           CREATE TABLE entity_enrichment_queue (entity_id INTEGER PRIMARY KEY, status TEXT);
           CREATE TABLE entity_master (entity_id INTEGER PRIMARY KEY AUTOINCREMENT, normalized_name TEXT, type TEXT, UNIQUE (normalized_name, type));`);
  const fill = (t, n, f) => { db.exec('BEGIN'); const st = db.prepare(f.sql); for (let i = 0; i < n; i++) st.run(...f.args(i)); db.exec('COMMIT'); };
  fill('f', N.firds_instrument_reference, { sql: `INSERT INTO firds_instrument_reference VALUES (?, 'x')`, args: i => [`IE${String(i).padStart(10, '0')}`] });
  fill('m', N.entity_isin_map, { sql: `INSERT INTO entity_isin_map (isin, lei) VALUES (?, 'L')`, args: i => [`IE${String(i).padStart(10, '0')}`] });
  fill('i', N.instrument_master, { sql: `INSERT INTO instrument_master VALUES (?, 'x')`, args: i => [`K${i}`] });
  fill('q', N.entity_enrichment_queue, { sql: `INSERT INTO entity_enrichment_queue VALUES (?, 'pending')`, args: i => [Math.floor(i * 711387 / N.entity_enrichment_queue) + 1] });
  fill('e', N.entity_master, { sql: `INSERT INTO entity_master (entity_id, normalized_name, type) VALUES (?, ?, 'h')`, args: i => [Math.floor(i * 711387 / N.entity_master) + 1, `n${i}`] });
  const timeIt = fn => { const t = process.hrtime.bigint(); const v = fn(); return { v, ms: Number(process.hrtime.bigint() - t) / 1e6 }; };
  const plan = s => db.prepare(`EXPLAIN QUERY PLAN ${s}`).all().map(r => r.detail).join(' | ');
  const rows = [];
  let oldReads = 0, newReads = 0, oldMs = 0, newMs = 0;
  const marks = {};
  for (const t of TABLES) {
    const c = timeIt(() => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n);   // old BEFORE
    const m = timeIt(() => db.prepare(`SELECT MAX(rowid) AS m FROM ${t}`).get().m);  // new BEFORE
    marks[t] = m.v; oldReads += c.v; newReads += 1; oldMs += c.ms; newMs += m.ms;
    assert.match(plan(`SELECT COUNT(*) AS n FROM ${t}`), /^SCAN /);
    assert.match(plan(`SELECT MAX(rowid) AS m FROM ${t}`), /^SEARCH /);
    rows.push({ t, count: c.v });
  }
  // A week's ingest, with ignored inserts (AUTOINCREMENT gaps) on the two AUTOINCREMENT tables.
  for (let i = 0; i < 500; i++) db.prepare(`INSERT OR IGNORE INTO entity_isin_map (isin, lei) VALUES (?, 'L')`).run(`IE${String(i).padStart(10, '0')}`);
  for (let i = 0; i < ADD.entity_isin_map; i++) db.prepare(`INSERT OR IGNORE INTO entity_isin_map (isin, lei) VALUES (?, 'NEW')`).run(`IE${String(i).padStart(10, '0')}`);
  for (let i = 0; i < ADD.firds_instrument_reference; i++) db.prepare(`INSERT OR IGNORE INTO firds_instrument_reference VALUES (?, 'x')`).run(`XS${String(i).padStart(10, '0')}`);
  for (let i = 0; i < ADD.instrument_master; i++) db.prepare(`INSERT OR IGNORE INTO instrument_master VALUES (?, 'x')`).run(`NEWK${i}`);
  for (let i = 0; i < 300; i++) db.prepare(`INSERT INTO entity_master (normalized_name, type) VALUES (?, 'h') ON CONFLICT (normalized_name, type) DO UPDATE SET type = excluded.type`).run(`n${i}`);
  for (let i = 0; i < ADD.entity_master; i++) db.prepare(`INSERT INTO entity_master (normalized_name, type) VALUES (?, 'h') ON CONFLICT (normalized_name, type) DO UPDATE SET type = excluded.type`).run(`new${i}`);
  for (const r of rows) {
    const c = timeIt(() => db.prepare(`SELECT COUNT(*) AS n FROM ${r.t}`).get().n);                        // old AFTER
    const k = timeIt(() => db.prepare(`SELECT COUNT(*) AS n FROM ${r.t} WHERE rowid > ?`).get(marks[r.t]).n); // new AFTER
    assert.match(plan(`SELECT COUNT(*) AS n FROM ${r.t} WHERE rowid > 1`), /^SEARCH .*(INTEGER PRIMARY KEY|rowid)/);
    assert.equal(k.v, c.v - r.count, `${r.t}: new count = old delta`);
    assert.equal(k.v, ADD[r.t]);
    const maxDiff = db.prepare(`SELECT MAX(rowid) AS m FROM ${r.t}`).get().m - marks[r.t];
    r.delta = k.v; r.maxDiff = maxDiff;
    oldReads += c.v; newReads += k.v; oldMs += c.ms; newMs += k.ms;
  }
  assert.ok(rows.find(r => r.t === 'entity_isin_map').maxDiff > ADD.entity_isin_map, 'AUTOINCREMENT gap: a plain MAX(rowid) difference would overcount');
  console.log('# FIRDS counting cost (D1 rows_read model: a SCAN reads every row, a rowid seek reads 1, a rowid range reads its rows)');
  for (const r of rows) console.log(`#   ${r.t.padEnd(28)} rows ${String(r.count).padStart(6)}  Δ ${String(r.delta).padStart(3)}  (MAX(rowid) diff ${r.maxDiff})`);
  console.log(`#   old: 2 × COUNT(*) = ${oldReads.toLocaleString()} rows read, ${oldMs.toFixed(1)} ms locally`);
  console.log(`#   new: 5 seeks + new rows = ${newReads.toLocaleString()} rows read, ${newMs.toFixed(1)} ms locally`);
  assert.equal(oldReads, 2 * Object.values(N).reduce((a, b) => a + b, 0) + Object.values(ADD).reduce((a, b) => a + b, 0));
  assert.ok(newReads < 300 && newReads * 1000 < oldReads);
});
