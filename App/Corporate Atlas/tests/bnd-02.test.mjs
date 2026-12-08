#!/usr/bin/env node
// MA-DEC-BND.BUILD — BND-02 tests: F3 /api/fi/coverage document counts (spec v1 §5; BND.CHECK §5) and the #/fi directory counts.
// The REAL src/entities-api.js over in-memory node:sqlite D1 fixtures (migrations 008 + 009 gate + BOND-CR1 + idx1, and a pre-CR1
// "legacy" fixture), and the REAL App/ma-entities.js in a vm with a minimal DOM stub (as bond-ui). No network, no D1.
//   node "App/Corporate Atlas/tests/bnd-02.test.mjs"
//   BND_WORKER=<entities-api.js> BND_APP=<ma-entities.js> … runs the same suite against other files (the 39b2c73 tree must fail).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CA = path.resolve(HERE, '..');
const APP = path.resolve(CA, '..');
const SRC = readFileSync(process.env.BND_APP ? path.resolve(process.env.BND_APP) : path.join(APP, 'ma-entities.js'), 'utf8');
const worker = (await import(pathToFileURL(process.env.BND_WORKER ? path.resolve(process.env.BND_WORKER) : path.join(CA, 'src', 'entities-api.js')).href)).default;

let pass = 0, fail = 0;
const check = (name, ok, extra) => { ok ? pass++ : fail++; if (!ok || process.env.VERBOSE) console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${!ok && extra !== undefined ? ' — ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 700) : ''}`); };
const tick = () => new Promise(r => setTimeout(r, 0));
const mig = f => readFileSync(path.join(CA, 'migrations', f), 'utf8');

// --- fixture -----------------------------------------------------------------------------------------
// CIK 1 (linked, entity 1): a 2-tranche final, a 1-tranche final, a draft replaced by the deal, an open draft, a structured skip,
// a failed filing, and a final under the ≥ 60 rule (not served). CIK 2 (unmatched): 30 demand-note skips, one with no reason.
// CIK 3 (linked, entity 3): no bond_issuance rows at all. CIK 9 rows: a filer that is not in bond_issuer_link (never listed).
function buildDb({ cr1 = true } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE entity_master (entity_id INTEGER PRIMARY KEY, name TEXT, legal_name TEXT, lei TEXT, type TEXT, entity_status TEXT);
    CREATE TABLE entity_merge_redirect (duplicate_id INTEGER PRIMARY KEY, survivor_id INTEGER NOT NULL, merged_at TEXT, packet TEXT);
    INSERT INTO entity_master VALUES (1,'ISSUER A','Issuer A Inc.',NULL,'operating','ACTIVE'), (3,'ISSUER C','Issuer C Inc.',NULL,'operating','ACTIVE');`);
  db.exec(mig('008-bonds.sql'));
  db.exec(mig('009-fi-serving-gate.sql'));
  db.exec(`UPDATE fi_serving_gate SET state='open', changed_at='2026-10-29T08:00:00Z' WHERE id=1`);
  if (cr1) { db.exec(mig('ma-nov-bond-cr1.sql')); db.exec(mig('ma-nov-bond-idx1.sql')); }
  const L = db.prepare(`INSERT INTO bond_issuer_link (cik, entity_id, link_method, confidence, issuer_name, status, linked_at, last_polled_at) VALUES (?,?,?,?,?,?,'2026-10-15T00:00:00Z',?)`);
  L.run('0000000001', 1, 'cik', 95, 'ISSUER A INC', 'active', '2026-10-20T06:00:00Z');
  L.run('0000000002', null, 'unmatched', 1, 'PAGER CO', 'active', '2026-10-21T06:00:00Z');
  L.run('0000000003', 3, 'cik', 95, 'ISSUER C INC', 'active', null);
  const B = db.prepare(`INSERT INTO bond_issuance (accession_number, tranche_seq, cik, form_type, filing_date, filing_status, tranche_label, security_class, rate_type,
    principal_amount, currency, maturity_date, seniority, source_url, parse_confidence, parser_version, ingested_at)
    VALUES (?,?,?,'424B2',?,?,'Notes','notes','fixed',1e8,'USD','2030-01-01','senior','https://www.sec.gov/x.htm',?,'bonds-1.3.1','2026-11-25T00:00:00Z')`);
  const A = n => `0000000001-26-${String(n).padStart(6, '0')}`;
  B.run(A(10), 1, '0000000001', '2026-03-02', 'final', 95); B.run(A(10), 2, '0000000001', '2026-03-02', 'final', 95);
  B.run(A(14), 1, '0000000001', '2026-04-01', 'final', 90);
  B.run(A(15), 1, '0000000001', '2026-06-30', 'final', 50);                 // under the ≥ 60 rule: not shown, not "latest"
  B.run(A(9), 1, '0000000001', '2026-03-01', 'preliminary', 40);
  B.run(A(11), 1, '0000000001', '2026-05-01', 'preliminary', 40);
  B.run(A(12), 1, '0000000001', '2026-05-02', 'skipped_structured', 40);
  B.run(A(13), 1, '0000000001', '2026-05-03', 'parse_failed', 30);
  for (let i = 0; i < 30; i++) B.run(`0000000002-26-${String(100 + i).padStart(6, '0')}`, 1, '0000000002', `2026-01-${String(1 + (i % 28)).padStart(2, '0')}`, 'skipped_other', 40);
  B.run('0000000009-26-000001', 1, '0000000009', '2026-02-02', 'final', 95);
  if (cr1) {
    const R = db.prepare(`UPDATE bond_issuance SET status_reason = ? WHERE accession_number = ?`);
    R.run('superseded', A(9)); R.run('draft_no_final', A(11)); R.run('structured', A(12)); R.run('no_maturity', A(13));
    db.exec(`UPDATE bond_issuance SET status_reason = 'demand_note' WHERE cik = '0000000002' AND accession_number <> '0000000002-26-000129'`);
  }
  return db;
}
function workerEnv(db) {
  const log = [];
  const run = (sql, p, mode) => { log.push(sql); const st = db.prepare(sql); return mode === 'first' ? (st.get(...p) ?? null) : { results: st.all(...p) }; };
  const prep = sql => { const st = { sql, params: [], bind(...p) { st.params = p; return st; }, async first() { return run(sql, st.params, 'first'); }, async all() { return run(sql, st.params, 'all'); } }; return st; };
  return { env: { DB: { prepare: prep, batch: async s => s.map(x => run(x.sql, x.params, 'all')) } }, log };
}
globalThis.caches = undefined;
async function call(env, p) {
  const r = await worker.fetch(new Request(`https://w.test${p}`), env, { waitUntil() {} });
  let body = null; try { body = await r.json(); } catch {}
  return { status: r.status, body };
}
const Z = { filings: 0, shown: 0, drafts_replaced: 0, drafts_open: 0, could_not_read: 0, not_covered: 0, unknown_reason: 0 };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ================= F3 contract =================
{
  const db = buildDb();
  const { env, log } = workerEnv(db);
  const b0 = log.length;
  const c = await call(env, '/api/fi/coverage');
  const b = c.body;
  check('[F3] 200, gate open', c.status === 200 && b.gate === 'open', c);
  check('[F3] statements per miss unchanged: gate + 3', log.length - b0 === 4, log.slice(b0));
  check('[F3] statement 2 is the BND.CHECK §5 GROUP BY (cik, status, reason)', /GROUP BY cik, filing_status, status_reason/.test(log[b0 + 2]) && /COUNT\(DISTINCT accession_number\)/.test(log[b0 + 2]), log[b0 + 2]);

  // Old fields: exactly what the 39b2c73 statement gives.
  const old = new Map(db.prepare(`SELECT cik, COUNT(*) AS finals, MAX(filing_date) AS latest_filing FROM bond_issuance
    WHERE filing_status = 'final' AND parse_confidence >= 60 GROUP BY cik`).all().map(r => [r.cik, r]));
  const keys = ['cik', 'issuer_name', 'entity_id', 'link_method', 'band', 'finals', 'latest_filing', 'last_polled_at'];
  check('[F3] every old issuer field present, in order, with documents added last', b.issuers.every(i => eq(Object.keys(i), [...keys, 'documents'])), b.issuers.map(i => Object.keys(i)));
  check('[F3] finals and latest_filing equal the 39b2c73 statement per CIK (0 / null when none)',
    b.issuers.every(i => i.finals === Number(old.get(i.cik)?.finals ?? 0) && i.latest_filing === (old.get(i.cik)?.latest_filing ?? null)), b.issuers.map(i => [i.cik, i.finals, i.latest_filing]));
  check('[F3] ISSUER A finals 3, latest 2026-04-01 (the < 60 final of 06-30 does not count)', b.issuers.find(i => i.cik === '0000000001').finals === 3 && b.issuers.find(i => i.cik === '0000000001').latest_filing === '2026-04-01');
  check('[F3] old totals unchanged: issuers 3 · linked 2 · unmatched 1 · finals 3; order of keys kept, documents added last',
    eq(Object.keys(b.totals), ['issuers', 'linked', 'unmatched', 'finals', 'documents']) && b.totals.issuers === 3 && b.totals.linked === 2 && b.totals.unmatched === 1 && b.totals.finals === 3, b.totals);
  check('[F3] multi_cik_keys and as_of kept', b.multi_cik_keys === 0 && b.as_of === '2026-10-21T06:00:00Z', [b.multi_cik_keys, b.as_of]);
  check('[F3] issuers sorted by name as before', eq(b.issuers.map(i => i.cik), ['0000000001', '0000000003', '0000000002']), b.issuers.map(i => i.cik));
  check('[F3] the CIK not in bond_issuer_link is not listed and not counted', !b.issuers.some(i => i.cik === '0000000009') && b.totals.documents?.filings === 37, b.totals.documents);

  // New counts.
  const dA = b.issuers.find(i => i.cik === '0000000001')?.documents, dP = b.issuers.find(i => i.cik === '0000000002')?.documents, dC = b.issuers.find(i => i.cik === '0000000003')?.documents;
  check('[F3] ISSUER A documents = 7 filings: 3 shown · 1 replaced · 1 open · 1 failed · 1 not covered', eq(dA, { filings: 7, shown: 3, drafts_replaced: 1, drafts_open: 1, could_not_read: 1, not_covered: 1, unknown_reason: 0 }), dA);
  check('[F3] PAGER documents = 30 not covered, 1 with no reason', eq(dP, { ...Z, filings: 30, not_covered: 30, unknown_reason: 1 }), dP);
  check('[F3] ISSUER C (no rows) documents all zero', eq(dC, Z), dC);
  check('[F3] totals.documents = the sum over listed issuers', eq(b.totals.documents, { filings: 37, shown: 3, drafts_replaced: 1, drafts_open: 1, could_not_read: 1, not_covered: 31, unknown_reason: 1 }), b.totals.documents);
  check('[F3] totals.documents.shown = totals.finals', b.totals.documents?.shown === b.totals.finals);

  // Same class rules as F1: the F3 issuer row agrees with F1 ?documents=1 for the same issuer.
  const f1 = await call(env, '/api/fi/issuers/1/bonds?documents=1');
  check('[F3 = F1] ISSUER A: F3 documents equal F1 documents (one set of class rules)', eq(f1.body.documents, dA), [f1.body.documents, dA]);

  // Plan: statement 2 on idx_bi_cik_status (no new index, no schema change).
  const plan = db.prepare(`EXPLAIN QUERY PLAN ${log[b0 + 2]}`).all().map(r => r.detail).join(' | ');
  check('[F3] plan of statement 2 uses idx_bi_cik_status', /USING (COVERING )?INDEX idx_bi_cik_status/.test(plan), plan);
}

// Pre-CR1 schema: statement 2 retried once with NULL reasons; old fields still right.
{
  const db = buildDb({ cr1: false });
  const { env, log } = workerEnv(db);
  const b0 = log.length;
  const c = await call(env, '/api/fi/coverage');
  const dA = c.body?.issuers?.find(i => i.cik === '0000000001')?.documents;
  check('[F3 pre-CR1] 200 with finals 3 and documents (reasons unknown)', c.status === 200 && c.body.totals.finals === 3
    && eq(dA, { filings: 7, shown: 3, drafts_replaced: 0, drafts_open: 2, could_not_read: 1, not_covered: 1, unknown_reason: 4 }), dA ?? c);
  check('[F3 pre-CR1] one retry only (gate + 3 failed-at-2 + 3)', log.length - b0 <= 7, log.length - b0);
}

// Gate closed: body unchanged (no counts).
{
  const db = buildDb();
  db.exec(`UPDATE fi_serving_gate SET state='closed' WHERE id=1`);
  const c = await call(workerEnv(db).env, '/api/fi/coverage');
  check('[F3] gate closed → the closed body as before, no counts', c.body.gate === 'closed' && c.body.totals === null && eq(c.body.issuers, []), c.body);
}

// ================= #/fi directory =================
function makeEl(tag = 'div') {
  return { tagName: tag, innerHTML: '', className: '', id: '', dataset: {}, style: { cssText: '', display: '' }, isConnected: false, textContent: '',
    remove() { this.isConnected = false; }, querySelector() { return null; }, querySelectorAll() { return []; }, insertAdjacentHTML(_, h) { this.innerHTML += h; },
    addEventListener() {}, closest() { return null; } };
}
function makeCtx(fetcher) {
  const head = { appendChild(e) { head.kids.push(e); }, kids: [] };
  const body = { ...makeEl('body'), isConnected: true, appendChild(e) { e.isConnected = true; } };
  const ctx = {
    console: { ...console, error() {}, warn() {}, log() {} }, CSS: { escape: s => s }, URLSearchParams, setTimeout, clearTimeout,
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    location: { pathname: '/', search: '', hash: '' },
    history: { state: null, entries: [], pushState(s, _, h) { this.state = s; this.entries.push(h); }, replaceState(s) { this.state = s; }, back() {}, go() {} },
    document: { body, head, createElement: makeEl, addEventListener() {}, dispatchEvent() {}, getElementById(id) { return head.kids.find(k => k.id === id) || null; }, querySelector() { return null; }, querySelectorAll() { return []; } },
    _nextAtlasOverlayZ: () => 1600,
    data_entitiesGet: fetcher,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'ma-entities.js' });
  return { ctx, run: code => vm.runInContext(code, ctx) };
}
const viaWorker = env => async p => {
  const r = await worker.fetch(new Request(`https://w.test${p}`), env, { waitUntil() {} });
  let data = null; try { data = await r.json(); } catch {}
  return { ok: r.ok, status: r.status, data };
};
const dec = h => h.replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const openDir = async c => { c.run('openFixedIncome()'); for (let i = 0; i < 4; i++) await tick(); return dec(c.run('_navStack[0].el.innerHTML')); };

{
  const c = makeCtx(viaWorker(workerEnv(buildDb()).env));
  const h = await openDir(c);
  check('[#/fi] old header line kept verbatim', h.includes('3 issuers · 3 bonds · 1 not linked yet'), h.slice(0, 1200));
  check('[#/fi] header counts: every class, plain labels; no colon (BND.SHOW N1)',
    h.includes("37 SEC filings · 3 bonds shown · 1 draft replaced · 1 draft open · 1 filing we couldn't read · 31 not covered · 1 reason unknown"), h.slice(0, 1600));
  const rows = h.slice(h.indexOf('fi-dir-rows'));
  check('[#/fi] row ISSUER A: its filings and only the classes it has', rows.includes("7 SEC filings · 1 draft replaced · 1 draft open · 1 filing we couldn't read · 1 not covered"), rows.slice(0, 2500));
  check('[#/fi] row PAGER: "30 SEC filings · 30 not covered · 1 reason unknown"', rows.includes('30 SEC filings · 30 not covered · 1 reason unknown'), rows);
  check('[#/fi] row ISSUER C: "0 SEC filings", no classes', rows.includes('>0 SEC filings<'), rows);
  check('[#/fi] counts sit in the existing fi-dir-row (one per issuer) with the fi-dir-docs class', (rows.match(/class="fi-dir-row"/g) || []).length === 3 && (rows.match(/class="fi-dir-docs"/g) || []).length === 3, rows);
  check('[#/fi] old row parts kept: "3 bonds", latest filing, checked', rows.includes('>3 bonds<') && rows.includes('latest filing') && rows.includes('checked'), rows.slice(0, 1500));
  const f = dec(c.run(`_fiDirectoryRowsHtml(_navStack[0]._fiIssuers.filter(i => /PAGER/.test(i.issuer_name)))`));   // what _fiFilterDirectory renders
  check('[#/fi] the filter keeps the counts on the rows it shows', f.includes('30 SEC filings · 30 not covered') && !f.includes('ISSUER A'), f);
}
{
  // An older Worker body (no `documents`): the directory renders as before, without the counts lines.
  const body = { data_type: 'issuance_reference', gate: 'open', issuers: [{ cik: '0000000001', issuer_name: 'ISSUER A INC', entity_id: 1, link_method: 'cik', band: 'high', finals: 3, latest_filing: '2026-04-01', last_polled_at: null }],
    totals: { issuers: 1, linked: 1, unmatched: 0, finals: 3 }, multi_cik_keys: 0, as_of: null };
  const c = makeCtx(async () => ({ ok: true, status: 200, data: body }));
  const h = await openDir(c);
  check('[#/fi] body without documents (older Worker): old header, no counts lines', h.includes('1 issuers · 3 bonds · 0 not linked yet') && !h.includes('fi-dir-docs') && !/\d SEC filings?\b/.test(h), h.slice(0, 1500));
}
{
  // No new module or import: the directory code uses only what ma-entities.js already has.
  check('[#/fi] no import/require added to ma-entities.js', !/^\s*import\s|require\(/m.test(SRC));
}

console.log(`bnd-02: ${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
