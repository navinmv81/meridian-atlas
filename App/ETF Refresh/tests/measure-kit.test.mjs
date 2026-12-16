// MA-DEC-DIFF.BUILD item 10 — the C-17 measurement kit (tests/fixtures/measure-d1/) is current and usable.
// Files only; no D1. Checks: the kit on disk is exactly what build-kit.mjs writes from the current src/index.js; every
// statement and rendered rung compiles under D1's limits (sqlite3 shell); the H1 / H2 variants differ from the shipped
// Changes statement only in the construct under test and return the same rows on the fixture; the README indexes
// every rendered file. MA-DEC-DIFF.HARDEN: regenerated from the HARDEN statements; G2 / G4 / G5 / R0 checked below.
//   node --test --no-warnings "App/ETF Refresh/tests/measure-kit.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kitFiles, buildKit, render } from './fixtures/measure-d1/build-kit.mjs';
import * as shared from '../../../tools/d1-measure/render.mjs';
import { compileUnderD1Limits, lintViolations, compoundTerms } from './d1-limits.mjs';
import { buildFixture, LIVE_SCHEMA } from './fixtures/etf-changes/fixture.mjs';
import { makeDb as exposureDb } from './fixtures/etf-exposure/fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const KIT = path.join(HERE, 'fixtures/measure-d1');
const files = await kitFiles();
const { statements, ladder } = await buildKit();
const LADDER_JSON = JSON.parse(files['ladder.json']);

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
  for (const n of ['changes', 'overlap', 'compare-fund', 'compare-pair', 'exposure-stock', 'exposure-one-series', 'exposure-e0-ticker', 'exposure-e0-name', 'r0-pick', 'resolve-months']) {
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
    const p = [ser, '2026-06', '2026-05', 20001, 20000, 40001, 40000];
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
    if (rel.endsWith('.explain.sql') || rel === 'README.md') continue;
    assert.ok(readme.includes(path.basename(rel)), `README lists ${rel}`);
  }
  assert.match(readme, /PLACEHOLDER/);
  assert.match(readme, /no D1 call/i);
});

// ── MA-DEC-DIFF.HARDEN item 8: BUILD.REVIEW §6 gaps ─────────────────────────────────────────────────────────────────
test('HARDEN kit: the diff rungs bind the pairs cap (S-4) — Changes / Overlap / Compare pair end in 40001, 40000', () => {
  for (const r of ladder.filter((x) => ['changes', 'changes-h1-inlined', 'changes-h2-notin', 'overlap', 'compare-pair'].includes(x.statement))) {
    assert.deepEqual(r.params.slice(-4), [20001, 20000, 40001, 40000], r.step);
  }
  for (const r of ladder.filter((x) => x.statement === 'compare-fund')) assert.deepEqual(r.params.slice(-2), [20001, 20000], r.step);
  assert.equal(LADDER_JSON.pairs_cap, 40000);
});

test('G2: no AVEM / BNDX C4 rung is rendered (their 1a-list months may be stranded) — months come from step R', () => {
  for (const step of ['C4-changes', 'C4-overlap', 'C4-compare-fund', 'C4-compare-pair']) {
    const r = ladder.find((x) => x.step === step);
    assert.equal(r.unresolved, true, step);
    assert.ok(!files[`rendered/${step}.sql`] && !files[`rendered/${step}.explain.sql`], `${step} not rendered`);
  }
  assert.ok(!Object.values(files).some((body) => /'2026-05'/.test(body) && /S000066454/.test(body) && !/fund_snapshot_monthly s/.test(body)), 'no rendered rung uses AVEM 2026-05');
  assert.ok(files['rendered/R-AVEM.sql'] && files['rendered/R-BNDX.sql'], 'their R- look-ups are rendered');
});

test('G4: ladder.json carries the 1.0M day cap; the plain C1–C3 + E0/E1′ budgets fit under it', () => {
  assert.equal(LADDER_JSON.day_cap_rows, 1000000);
  assert.match(LADDER_JSON.day_cap_rule, /≤ day_cap_rows/);
  const day1 = ladder.filter((r) => /^(R0|C1|C3)/.test(r.step) || /^E0|^E1p/.test(r.step)).reduce((s, r) => s + (r.budget_rows || 0), 0);
  assert.ok(day1 <= 1000000, `${day1}`);
});

test('G5: E0 (index-seek sizing) and E1′ (one series) are the first exposure rungs; the hit-set sizing statement is gone', () => {
  const ex = ladder.filter((r) => /^E/.test(r.step)).map((r) => r.step);
  assert.deepEqual(ex, ['E0-ticker', 'E0-name', 'E1p-exposure-one-series', 'E1-exposure', 'E2-exposure', 'E3-exposure']);
  assert.ok(!statements['exposure-sizing']);
  for (const r of ladder.filter((x) => /^E0|^E1p/.test(x.step))) assert.equal(r.budget_rows, 20000, r.step);
  assert.equal(ladder.find((r) => r.step === 'E1-exposure').budget_rows, 750000);
  // E1′ differs from the shipped statement only by the one-series line, and binds the series as ?6.
  const [a, b] = [statements['exposure-stock'].split('\n'), statements['exposure-one-series'].split('\n')];
  assert.deepEqual(b.filter((l) => !a.includes(l)), ['      AND s.series_id = ?6']);
  assert.equal(b.length, a.length + 1);
  // Local plans (live index set): E0 seeks its index; E1′ seeks the one series' headers.
  const db = buildFixture(':memory:', { only: [] });
  const plan = (sql, p) => db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...p).map((x) => x.detail).join(' | ');
  assert.match(plan(statements['exposure-e0-ticker'], ['NVDA']), /SEARCH fund_holdings_monthly USING INDEX idx_holdings_security \(security_ticker=\?\)/);
  assert.match(plan(statements['exposure-e0-name'], ['APPLE INC']), /SEARCH fund_holdings_monthly USING INDEX idx_holdings_security_name \(<expr>=\?\)/);
  assert.match(plan(statements['exposure-one-series'], ['NVDA', '%NVDA%', 50, 1000, 13000, 'S000004310']), /SEARCH s USING (COVERING )?INDEX idx_snapshot_series \(series_id=\?\)/);
  // On the exposure fixture, E1′ returns rows only from that series' fund.
  const edb = exposureDb();
  const series = edb.prepare(`SELECT series_id FROM fund_snapshot_monthly GROUP BY series_id ORDER BY series_id LIMIT 1`).get().series_id;
  const tick = edb.prepare(`SELECT DISTINCT ticker FROM fund_holdings_monthly WHERE series_id = ?`).all(series).map((x) => x.ticker);
  const rows = edb.prepare(render(statements['exposure-one-series'], ['NVIDIA', '%NVIDIA%', 50, 1000, 13000, series])).all();
  assert.ok(rows.filter((r) => r.k === 'r').every((r) => tick.includes(r.c1)), 'only the one series');
});

// MA-DEC-D1TOOL.FIX D-4 (D1TOOL.REVIEW F-4): R0 returns every header row (no WHERE / LIMIT), so the tool's pick sees each
// series' two newest months; the budget is unchanged (the scan already read the whole header table).
test('R0: rendered, header rows only — every header (no WHERE, no LIMIT), budget 1,600', () => {
  assert.ok(files['rendered/R0.sql'] && files['rendered/R0.explain.sql']);
  assert.equal(statements['r0-pick'], 'SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly');
  assert.equal(files['rendered/R0.sql'], 'SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly;\n');
  assert.ok(!/\b(WHERE|LIMIT|ORDER)\b/i.test(statements['r0-pick']));
  assert.equal(ladder.find((r) => r.step === 'R0').budget_rows, 1600);
});

// MA-DEC-D1TOOL (DML-1216-3): the old render() replaced only ?N, so every rendered/R-*.sql kept two bare ? and all 8 were
// byte-identical (sha256 1192aa92…745e). These tests fail on that kit.
test('D1TOOL: no rendered file has a placeholder left (numbered ?N, bare ?, or named) outside its literals', () => {
  const rendered = Object.entries(files).filter(([rel]) => rel.startsWith('rendered/'));
  assert.ok(rendered.length >= 50, 'every rendered file is checked');
  for (const [rel, body] of rendered) assert.deepEqual(shared.placeholders(body), [], rel);
  for (const f of fs.readdirSync(path.join(KIT, 'rendered'))) {
    assert.deepEqual(shared.placeholders(fs.readFileSync(path.join(KIT, 'rendered', f), 'utf8')), [], `on disk: ${f}`);
  }
});

test('D1TOOL: the R look-ups name their own series and bind LIMIT 2; the 8 files are all different', () => {
  const r = Object.entries(files).filter(([rel]) => /^rendered\/R-[A-Z]+\.sql$/.test(rel));
  assert.equal(r.length, 8);
  assert.equal(new Set(r.map(([, body]) => body)).size, 8);
  assert.ok(!r.some(([, body]) => shared.sha256(body) === '1192aa92518732ad2c0ef31961ecc3faf4da0c18df935cc627bc888e819d745e'));
  for (const [rel, body] of r) {
    const k = rel.slice('rendered/R-'.length, -'.sql'.length);
    assert.equal(body, `${statements['resolve-months'].trim().replace('s.series_id = ?', `s.series_id = '${LADDER_JSON.candidates[k].series}'`).replace('LIMIT ?', 'LIMIT 2')};\n`, rel);
  }
});

test('D1TOOL: the kit and the tool share one renderer (no second copy in build-kit.mjs)', () => {
  assert.equal(render, shared.render);
  const src = fs.readFileSync(path.join(KIT, 'build-kit.mjs'), 'utf8');
  assert.ok(!/function render\s*\(/.test(src) && !/const lit\s*=/.test(src), 'build-kit.mjs defines no renderer of its own');
  assert.throws(() => render('SELECT ? , ?', ['a']), /no parameter/);
  assert.throws(() => render('SELECT ?1', ['a', 'b']), /not used/);
});
