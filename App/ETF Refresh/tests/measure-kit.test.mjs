// MA-DEC-DIFF.BUILD item 10 — the C-17 measurement kit (tests/fixtures/measure-d1/) is current and usable.
// Files only; no D1. Checks: the kit on disk is exactly what build-kit.mjs writes from the current src/index.js; every
// statement and rendered rung compiles under D1's limits (sqlite3 shell); the H1 / H2 variants differ from the shipped
// Changes statement only in the construct under test and return the same rows on the fixture; the README indexes
// every rendered file.
//   node --test --no-warnings "App/ETF Refresh/tests/measure-kit.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kitFiles, buildKit, render } from './fixtures/measure-d1/build-kit.mjs';
import { compileUnderD1Limits, lintViolations, compoundTerms } from './d1-limits.mjs';
import { buildFixture, LIVE_SCHEMA } from './fixtures/etf-changes/fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.join(HERE, 'fixtures/measure-d1');
const files = await kitFiles();
const { statements, ladder } = await buildKit();

test('kit is current: every generated file is on disk byte for byte, and nothing else is in statements/ or rendered/', () => {
  for (const [rel, body] of Object.entries(files)) {
    const p = path.join(KIT, rel);
    assert.ok(fs.existsSync(p), `${rel} missing — run build-kit.mjs`);
    assert.equal(fs.readFileSync(p, 'utf8'), body, `${rel} is stale — run build-kit.mjs`);
  }
  for (const dir of ['statements', 'rendered']) {
    for (const f of fs.readdirSync(path.join(KIT, dir))) assert.ok(files[`${dir}/${f}`], `${dir}/${f} is not generated`);
  }
});

test('every statement and every rendered rung compiles under D1\'s limits (EXPLAIN, sqlite3 shell)', { skip: !compileUnderD1Limits(LIVE_SCHEMA, []) && 'sqlite3 shell not found' }, () => {
  const list = Object.entries(files).filter(([rel]) => rel.endsWith('.sql')).map(([rel, sql]) => ({ label: rel, sql: sql.replace(/^EXPLAIN QUERY PLAN /, '') }));
  const r = compileUnderD1Limits(LIVE_SCHEMA, list);
  assert.deepEqual([...r].filter(([, e]) => e), [], 'no statement fails to compile');
  for (const { label, sql } of list) assert.ok(compoundTerms(sql) <= 5, label);
});

test('lint: the shipped statements are clean; the H1 and H2 variants carry exactly the construct they test', () => {
  for (const n of ['changes', 'overlap', 'compare-fund', 'compare-pair', 'exposure-stock', 'exposure-sizing']) {
    assert.deepEqual(lintViolations(statements[n]), [], n);
  }
  const h1 = lintViolations(statements['changes-h1-inlined']);
  assert.equal(h1.length, 3);
  assert.ok(h1.every((x) => x.kind === 'scalar subquery' && x.text === '(SELECT ok FROM fits)'));
  const h2 = lintViolations(statements['changes-h2-notin']);
  assert.equal(h2.length, 4);
  assert.ok(h2.every((x) => x.kind === 'NOT IN (SELECT …)'));
});

test('H1 / H2 variants return the shipped statement\'s rows on the fixture (they differ only in cost)', () => {
  const db = buildFixture(':memory:', { scale: 0.05 });
  for (const ser of ['S000002564', 'S000099999']) {
    const p = [ser, '2026-06', '2026-05', 20001, 20000];
    const run = (n) => JSON.stringify(db.prepare(render(statements[n], p)).all());
    const base = run('changes');
    assert.ok(base.length > 100);
    assert.equal(run('changes-h1-inlined'), base, `${ser}: H1 variant`);
    assert.equal(run('changes-h2-notin'), base, `${ser}: H2 variant`);
  }
});

test('ladder: smallest first per statement; plan-C budgets; every unconfirmed candidate is marked and left unrendered until resolved', () => {
  const order = (s) => ladder.filter((r) => r.statement === s).map((r) => r.step.slice(0, 2));
  for (const s of ['changes', 'overlap', 'compare-fund', 'compare-pair']) assert.deepEqual(order(s), ['C1', 'C2', 'C3', 'C4', 'C5'], s);
  assert.deepEqual(ladder.filter((r) => r.step.startsWith('C1')).map((r) => r.budget_rows), Array(6).fill(3000));
  for (const r of ladder) {
    if (r.unresolved) assert.ok(!files[`rendered/${r.step}.sql`], `${r.step} unresolved → template only`);
    else assert.ok(files[`rendered/${r.step}.sql`] && files[`rendered/${r.step}.explain.sql`], r.step);
    if (/UNCONFIRMED/.test(r.candidate.status)) assert.ok(r.note === null || r.note.length > 0);
  }
  assert.ok(ladder.find((r) => r.step === 'C1-changes').candidate.series === 'S000006410', 'XLE first');
});

test('README indexes every rendered file and every statement', () => {
  const readme = fs.readFileSync(path.join(KIT, 'README.md'), 'utf8');
  for (const rel of Object.keys(files)) {
    if (rel.endsWith('.explain.sql')) continue;
    assert.ok(readme.includes(path.basename(rel)), `README lists ${rel}`);
  }
  assert.match(readme, /PLACEHOLDER/);
  assert.match(readme, /no D1 call/i);
});
