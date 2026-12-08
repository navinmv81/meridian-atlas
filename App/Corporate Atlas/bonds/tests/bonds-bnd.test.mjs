// MA-DEC-BND.BUILD tests — the proceeds_total basis fix (November F4 + the BND.CHECK NextEra wording), the withheld guard,
// and the proceeds_total apply builder (ptotal-build.mjs) on a synthetic run, rehearsed on node:sqlite.
// Local only: fixtures in ../fixtures (copied from state/cache), 0 SEC requests, 0 D1 calls.
//   node --test "App/Corporate Atlas/bonds/tests/"*.test.mjs
//   BND_OFFERING=<bonds-offering.mjs> … runs the extractor tests against another file (the 39b2c73 copy must fail).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';

import { sha256 } from '../bonds-lib.mjs';
import { parseFiling } from '../bonds-parse.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BONDS = path.join(HERE, '..');
const OFF = process.env.BND_OFFERING ? path.resolve(process.env.BND_OFFERING) : path.join(BONDS, 'bonds-offering.mjs');
const { extractOffering, applyWithheld, WITHHELD_FIELDS, OFFERING_VERSION, FACT_COLS } = await import(pathToFileURL(OFF).href);
const BEFORE_EXPENSES = (await import(pathToFileURL(OFF).href)).BEFORE_EXPENSES;
const FX = path.join(BONDS, 'fixtures');
const manifest = JSON.parse(readFileSync(path.join(FX, 'manifest.json'), 'utf8')).fixtures;
const AT = '2026-12-08T00:00:00Z';
const run = name => {
  const m = manifest.find(x => x.name === name);
  assert.ok(m, `fixture ${name} in manifest`);
  const html = gunzipSync(readFileSync(path.join(FX, m.file))).toString('utf8');
  assert.equal(sha256(html), m.html_sha256, `${name}: fixture SHA-256`);
  const filing = { accessionNumber: m.accession, form: m.form, filingDate: m.filing_date, cik: m.cik, url: m.url, fileNumber: m.file_number };
  const parsed = parseFiling(filing, html, { fwps: [], ingestedAt: AT });
  return extractOffering({ filing, html, parsed, fwps: [], ingestedAt: AT });
};
const total = r => r.facts.find(f => f.field === 'proceeds_total' && f.tranche_seq === 0);

// ── F4: "after deducting the underwriting discounts but before … expenses" is its own basis ──

test('F4 ICE 26-349174: "after deducting the underwriting discounts but before offering expenses, will be approximately $3.71 billion"', () => {
  const t = total(run('ice-424b5-final-2026-08-13'));
  assert.equal(t.value_text, 'USD · approximately, before expenses');
  assert.equal(t.value_num, 3.71e9);
  assert.equal(t.source_part, 'use of proceeds');
});

test('F4 Pfizer 25-120844: "approximately €3.27 billion (after deducting the underwriting discounts, but before deducting expenses of the offering)"', () => {
  const t = total(run('pfizer-424b2-nl-guaranteed-eur-2025-05-15'));
  assert.equal(t.value_text, 'EUR · approximately, before expenses');
  assert.equal(t.value_num, 3.27e9);
});

test('F4 Realty Income 24-002638: "… but before deducting estimated expenses payable by us, will be approximately $1,229.7 million"', () => {
  const t = total(run('realty-424b5-proceeds-before-expenses-2024-01-09'));
  assert.equal(t.value_text, 'USD · approximately, before expenses');
  assert.equal(t.value_num, 1229.7e6);
});

test('NextEra 26-273933: "expected to be approximately $3.712 billion (after deducting underwriting discounts and other estimated offering expenses)" → a row, after expenses', () => {
  const t = total(run('nextera-424b2-junior-sub-proceeds-2026-06-17'));
  assert.ok(t, 'a proceeds_total row (BND.CHECK counted it "missing but in source"; the no-row was the withholding)');
  assert.equal(t.state, 'disclosed');
  assert.equal(t.value_text, 'USD · approximately, after expenses');
  assert.equal(t.value_num, 3.712e9);
  assert.equal(t.source_page, 'S-13');
});

test('BEFORE_EXPENSES: the three F4 wordings yes; "after deducting … and … expenses" no; "before" outside the sentence no', () => {
  for (const s of ['after deducting the underwriting discounts but before offering expenses, will be approximately $1.236 billion',
    'approximately €3.27 billion (after deducting the underwriting discounts, but before deducting expenses of the offering',
    'after deducting the underwriting discounts but before deducting estimated expenses payable by us, will be approximately $787.9 million',
    'after deducting underwriting commissions but before estimated offering expenses']) assert.ok(BEFORE_EXPENSES.test(s), s);
  for (const s of ['after deducting underwriting discounts and other estimated offering expenses',
    'after deducting the underwriting discount and estimated offering expenses payable by us',
    'after deducting the underwriting discounts. Before the offering, expenses',
    'before deducting expenses']) assert.ok(!BEFORE_EXPENSES.test(s), s);
});

test('version bumped to bonds-offering-1.2.1; proceeds_total still withheld (no row written)', () => {
  assert.equal(OFFERING_VERSION, 'bonds-offering-1.2.1');
  assert.equal(WITHHELD_FIELDS.proceeds_total, 'row');
  const r = run('ice-424b5-final-2026-08-13');
  assert.ok(total(r), 'the extractor still reads it');
  assert.equal(applyWithheld(r.facts).filter(f => f.field === 'proceeds_total').length, 0);
});

// ── offer-build.mjs: the withheld guard still keeps proceeds_total out of the apply ──

const tmp = () => mkdtempSync(path.join(tmpdir(), 'bnd-'));
const fact = (acc, seq, field, o = {}) => Object.fromEntries(FACT_COLS.map(c => [c, { accession_number: acc, tranche_seq: seq, field, state: 'disclosed', value_text: null,
  value_num: null, value_date: null, source_doc: '424b', source_url: 'https://www.sec.gov/x.htm', source_part: 'cover', source_heading: null, source_anchor: null,
  source_page: 'cover', char_offset: 1, parser_version: OFFERING_VERSION, ingested_at: AT, ...o }[c]]));
const filing = (acc, facts) => ({ accession: acc, cik: '1', issuer: 'X', status: 'debt', rows: [{ tranche_seq: 1 }], facts, parties: [] });

test('offer-build: proceeds_total in the run → no proceeds_total row in the SQL, list recorded in the summary', () => {
  const d = tmp();
  const runFile = path.join(d, 'run.json');
  writeFileSync(runFile, JSON.stringify({ offering_version: OFFERING_VERSION, parser_version: 'bonds-1.3.1', ingested_at: AT, filings: [
    filing('0000000001-26-000001', [fact('0000000001-26-000001', 0, 'document_date', { value_date: '2026-01-01' }), fact('0000000001-26-000001', 0, 'proceeds_total', { value_text: 'USD · before expenses', value_num: 1e9 })])] }));
  const r = spawnSync(process.execPath, [path.join(BONDS, 'apply', 'offer-build.mjs'), `--run=${runFile}`, `--out=${d}`, '--generated=2026-12-08T00:00:00Z'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const sql = readFileSync(path.join(d, 'offer-apply-run1.sql'), 'utf8');
  assert.ok(sql.includes("'document_date'") && !sql.includes("'proceeds_total'"));
  assert.equal(JSON.parse(readFileSync(path.join(d, 'offer-summary.json'), 'utf8')).withheld.proceeds_total, 'row');
});

// ── ptotal-build.mjs on a synthetic corpus, rehearsed on node:sqlite ──

const CR2 = readFileSync(path.join(BONDS, '..', 'migrations', 'ma-nov-bond-cr2.sql'), 'utf8');
function corpus() {
  const A = n => `0000000001-26-${String(n).padStart(6, '0')}`;
  const base = [], next = [];
  for (let i = 1; i <= 45; i++) {
    const before = [fact(A(i), 0, 'document_date', { value_date: '2026-01-01', parser_version: 'bonds-offering-1.2.0' }), fact(A(i), 1, 'bank_fee_pct', { value_num: 0.65, parser_version: 'bonds-offering-1.2.0' })];
    if (i % 9) before.push(fact(A(i), 0, 'proceeds_total', { value_text: 'USD · approximately, after expenses', value_num: i * 1e6, parser_version: 'bonds-offering-1.2.0' }));
    base.push(filing(A(i), before));
    next.push(filing(A(i), before.map(f => ({ ...f, parser_version: OFFERING_VERSION, value_text: f.field === 'proceeds_total' && i % 4 === 0 ? 'USD · approximately, before expenses' : f.value_text }))));
  }
  return { base: { offering_version: 'bonds-offering-1.2.0', filings: base }, next: { offering_version: OFFERING_VERSION, filings: next } };
}
function build(base, next) {
  const d = tmp();
  writeFileSync(path.join(d, 'base.json'), JSON.stringify(base));
  writeFileSync(path.join(d, 'run.json'), JSON.stringify(next));
  const r = spawnSync(process.execPath, [path.join(BONDS, 'apply', 'ptotal-build.mjs'), `--run=${path.join(d, 'run.json')}`, `--base=${path.join(d, 'base.json')}`, `--out=${d}`, '--generated=2026-12-08T00:00:00Z'], { encoding: 'utf8' });
  return { d, r };
}
const stmtsOf = text => text.split('\n').filter(l => /^(INSERT|DELETE)/.test(l));
const vectors = text => [...text.matchAll(/expected \[([\d,]+)\]/g)].map(m => m[1].split(',').map(Number));
function load(db, filings, skip = new Set()) {
  const ins = db.prepare(`INSERT INTO bond_offering_fact (${FACT_COLS.join(', ')}) VALUES (${FACT_COLS.map(() => '?').join(', ')})`);
  // November's state (BOND.APPLY, FIX3 list): no use_of_proceeds / proceeds_total row; fixed, so it holds after ptotal-withheld.patch.
  for (const f of filings) if (!skip.has(f.accession)) for (const x of f.facts) if (!['use_of_proceeds', 'proceeds_total'].includes(x.field)) ins.run(...FACT_COLS.map(c => x[c]));
}
const dump = db => JSON.stringify(db.prepare('SELECT * FROM bond_offering_fact ORDER BY accession_number, tranche_seq, field').all());

test('ptotal-build: guarded INSERT OR IGNORE apply, idempotent, rollback restores the table byte for byte', () => {
  const { base, next } = corpus();
  const { d, r } = build(base, next);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.changed, 10);            // basis changed where i % 4 === 0 and a total exists: 4,8,12,16,20,24,28,32,40,44
  assert.equal(out.rows, 40);               // 45 filings, 5 without a total (i % 9 === 0)
  const ap = readFileSync(path.join(d, 'ptotal-apply.sql'), 'utf8'), rb = readFileSync(path.join(d, 'ptotal-rollback.sql'), 'utf8');
  assert.deepEqual(vectors(ap), [[40]]);
  assert.ok(stmtsOf(ap).every(s => s.startsWith('INSERT OR IGNORE INTO bond_offering_fact') && /AS v WHERE EXISTS \(SELECT 1 FROM bond_offering_fact o WHERE o\.accession_number = v\.column1 AND o\.tranche_seq = 0 AND o\.parser_version = 'bonds-offering-1\.2\.0'\);$/.test(s)));
  const db = new DatabaseSync(':memory:');
  db.exec(CR2);
  load(db, base.filings);                   // what November applied: no proceeds_total row
  const before = dump(db);
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM bond_offering_fact WHERE field = 'proceeds_total'`).get().n, 0);
  assert.deepEqual(stmtsOf(ap).map(s => db.prepare(s).run().changes), [40]);
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM bond_offering_fact WHERE field = 'proceeds_total' AND parser_version = ?`).get(OFFERING_VERSION).n, 40);
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM bond_offering_fact WHERE value_text = 'USD · approximately, before expenses'`).get().n, 10);
  assert.deepEqual(stmtsOf(ap).map(s => db.prepare(s).run().changes), [0], 'a re-run changes 0 rows');
  assert.deepEqual(stmtsOf(rb).map(s => db.prepare(s).run().changes), vectors(rb)[0]);
  assert.equal(dump(db), before, 'rollback = the state before the apply');
});

test('ptotal-build: a filing whose November offering is not in D1 makes the statement fall short of its vector', () => {
  const { base, next } = corpus();
  const { d } = build(base, next);
  const ap = readFileSync(path.join(d, 'ptotal-apply.sql'), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(CR2);
  load(db, base.filings, new Set(['0000000001-26-000001']));
  assert.deepEqual(stmtsOf(ap).map(s => db.prepare(s).run().changes), [39]);   // ≠ expected [40] → stop
});

test('ptotal-build: refuses when the corpus diff changes any other field, or the versions are wrong', () => {
  const { base, next } = corpus();
  next.filings[2].facts[1] = { ...next.filings[2].facts[1], value_num: 0.7 };
  const a = build(base, next);
  assert.notEqual(a.r.status, 0);
  assert.match(a.r.stderr, /corpus diff changes bank_fee_pct/);
  const c = corpus();
  const b = build(c.base, { ...c.next, offering_version: 'bonds-offering-1.2.0' });
  assert.notEqual(b.r.status, 0);
});

// ── the WITHHELD_FIELDS patch is a ready-to-apply one-line change, not applied in source ──

test('ptotal-withheld.patch: in bonds-offering.mjs it removes only the proceeds_total line; the source still withholds it', () => {
  const t = readFileSync(path.join(BONDS, 'apply', 'ptotal-withheld.patch'), 'utf8');
  const sections = t.split(/^(?=diff --git )/m).filter(x => x.startsWith('diff --git'));
  const src = sections.filter(x => /^diff --git a\/App\/Corporate Atlas\/bonds\/bonds-offering\.mjs /.test(x));
  assert.equal(src.length, 1);
  const lines = src[0].split('\n');
  assert.deepEqual(lines.filter(l => /^-(?!--)/.test(l)), ["-  proceeds_total: 'row',                   // no row written"]);
  assert.deepEqual(lines.filter(l => /^\+(?!\+\+)/.test(l)), []);
  assert.ok(sections.every(x => /^diff --git a\/App\/Corporate Atlas\/(bonds\/bonds-offering\.mjs|bonds\/tests\/|tests\/)/.test(x)), 'source line + test updates only');
  assert.match(readFileSync(path.join(BONDS, 'bonds-offering.mjs'), 'utf8'), /^  proceeds_total: 'row',/m, 'not applied in source');
});
