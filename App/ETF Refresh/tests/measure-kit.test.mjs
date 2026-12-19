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
import { planNodes, mS1 } from '../../../tools/d1-measure/tree.mjs';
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
  for (const n of ['changes', 'overlap', 'compare-fund', 'compare-pair', 'exposure-stock', 'exposure-one-series', 'exposure-e0-ticker', 'exposure-e0-name', 'r0-pick', 'resolve-months',
    'size-distribution', 'composition', 'resolve-size', 'coverage']) {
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
  // MA-DEC-DIFF.SWITCHON: no constant is a PLACEHOLDER any more; the README states the shipped values (was /PLACEHOLDER/).
  assert.match(readme, /set by MA-DEC-DIFF\.SWITCHON from MEASURE v8/);
  assert.match(readme, /`DIFF_MAX_ROWS` = 700, `DIFF_MAX_PAIRS` = 1,400/);
  assert.match(readme, /`DIFF_CLAIM_RESERVE` = 165,000, `DIFF_DAILY_CALL_CAP` = 250, `DIFF_MIN_CHARGE` = 2,000 — measured/);
  assert.ok(!/\*\*PLACEHOLDER\*\*/.test(readme), 'no constant is marked PLACEHOLDER');
  assert.match(readme, /no D1 call/i);
});

// ── MA-DEC-DIFF.HARDEN item 8: BUILD.REVIEW §6 gaps ─────────────────────────────────────────────────────────────────
test('HARDEN kit: the diff rungs bind the pairs cap (S-4) — Changes / Overlap / Compare pair end in 40001, 40000 (the caps MEASURE bound)', () => {
  for (const r of ladder.filter((x) => ['changes', 'changes-h1-inlined', 'changes-h2-notin', 'overlap', 'compare-pair'].includes(x.statement))) {
    assert.deepEqual(r.params.slice(-4), [20001, 20000, 40001, 40000], r.step);
  }
  for (const r of ladder.filter((x) => x.statement === 'compare-fund')) assert.deepEqual(r.params.slice(-2), [20001, 20000], r.step);
  assert.equal(LADDER_JSON.pairs_cap, 40000);
});

test('SWITCHON W-2: the kit\'s compare-pair statement reads its sum from `po` (fits CROSS JOIN po), never FROM fits CROSS JOIN pr', () => {
  assert.match(statements['compare-pair'], /\npo AS \(SELECT SUM\(MIN\(xw, yw\)\) OVER \(ORDER BY xid, yid ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING\) AS s FROM pr\),/);
  assert.match(statements['compare-pair'], /\(SELECT s FROM fits CROSS JOIN po WHERE fits\.ok LIMIT 1\) AS n1/);
  assert.ok(!/CROSS JOIN pr\b/.test(statements['compare-pair']));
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

// ── MA-DEC-D1TOOL.DAY2 item 3: the day-2 statements (size distribution, composition, same-size look-up) ─────────────
// W-4/D lint gap: the harness lint does not look inside GROUP BY, so this checks it directly — no subquery in any GROUP BY.
const groupBySubqueries = (sql) => [...sql.matchAll(/GROUP\s+BY\b([\s\S]*?)(?=\bHAVING\b|\bORDER\b|\bLIMIT\b|\bWINDOW\b|\bUNION\b|\)|$)/gi)].filter((m) => /\(\s*(SELECT|WITH)\b/i.test(m[1]) || /\bSELECT\b/i.test(m[1])).map((m) => m[0]);
test('DAY2: the three day-2 statements are read-only, lint-clean, with no subquery in any GROUP BY; resolve-size is the route\'s month pick plus two columns', () => {
  for (const n of ['size-distribution', 'composition', 'resolve-size']) {
    assert.deepEqual(lintViolations(statements[n]), [], n);
    assert.deepEqual(groupBySubqueries(statements[n]), [], `${n}: no subquery in GROUP BY`);
    assert.ok(shared.checkReadOnlySingle(statements[n].replaceAll('?1', "'S'").replaceAll('?2', "'M'").replaceAll('?', '1'), 'query'), n);
    assert.ok(compoundTerms(statements[n]) <= 5, n);
  }
  assert.ok(groupBySubqueries('SELECT 1 FROM t GROUP BY (SELECT 1)').length === 1, 'the GROUP BY check itself finds one');
  assert.equal(statements['resolve-size'], statements['resolve-months'].replace('SELECT s.report_month FROM', 'SELECT s.series_id, s.report_month, s.holdings_count FROM'));
  assert.match(statements.composition, /FROM fund_holdings_monthly INDEXED BY idx_holdings_series_month\s+WHERE series_id = \?1 AND report_month = \?2/);
  // the 3,500–6,000 window and the Control's band limits
  for (const b of ['<= 500 THEN 1', '<= 1000 THEN 2', '<= 1500 THEN 3', '<= 2500 THEN 4', '<= 5000 THEN 5', '<= 10000 THEN 6']) assert.ok(statements['size-distribution'].includes(`holdings_count ${b}`), b);
  assert.match(statements['size-distribution'], /BETWEEN 3500 AND 6000/);
});

test('DAY2: local plans — composition is one SEARCH on idx_holdings_series_month (no table scan); size-distribution reads the headers once and probes the status index', () => {
  const db = buildFixture(':memory:', { only: [] });
  const plan = (sql, p) => db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...p).map((x) => x.detail);
  const c = plan(statements.composition, ['S', 'M']);
  assert.deepEqual(c.filter((d) => /fund_holdings_monthly/.test(d)), ['SEARCH fund_holdings_monthly USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)']);
  assert.ok(!c.some((d) => /^SCAN fund_holdings_monthly|MATERIALIZE|CORRELATED/.test(d)), c.join(' | '));
  const sd = plan(statements['size-distribution'], []);
  assert.ok(sd.some((d) => /^SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month/.test(d)), sd.join(' | '));
  assert.ok(!sd.some((d) => /fund_holdings_monthly/.test(d) && /^SCAN/.test(d)));
  assert.ok(!sd.some((d) => /MATERIALIZE/.test(d)), 'no materialised CTE (each CTE is read once, as a co-routine)');
  const rs = plan(statements['resolve-size'], ['S', 2]);
  assert.ok(rs.some((d) => /SEARCH s USING (COVERING )?INDEX (idx_snapshot_series|sqlite_autoindex_fund_snapshot_monthly_1) \(series_id=\?\)/.test(d)), rs.join(' | '));
});

test('DAY2: composition counts NULL / \'\' / 000000000 CUSIPs, distinct and duplicate CUSIPs and the largest same-name no-CUSIP group (checked against a direct count)', () => {
  const db = buildFixture(':memory:', { only: [] });
  const ins = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, weight_pct, snapshot_status) VALUES (?, ?, 'T', ?, ?, 1, 'complete')`);
  const rows = [['A', 'C1'], ['A', 'C1'], ['A', 'C1'], ['B', 'C2'], ['B', 'C2'], ['C', 'C3'], ['FWD EUR', null], ['FWD EUR', null], ['FWD EUR', '000000000'], ['FWD EUR', ''],
    ['CASH', null], ['CASH', '000000000'], [null, null], [null, ''], ['D', 'C4']];
  for (const [n, c] of rows) ins.run('S1', '2026-01', n, c);
  ins.run('S1', '2025-12', 'OTHER MONTH', null);
  ins.run('S2', '2026-01', 'OTHER SERIES', null);
  const got = { ...db.prepare(render(statements.composition, ['S1', '2026-01'])).get() };
  assert.deepEqual(got, { total_rows: 15, null_cusip_rows: 4, blank_cusip_rows: 2, zero_cusip_rows: 2, no_cusip_rows: 8, distinct_cusips: 4, dup_cusip_rows: 5, dup_cusip_keys: 2,
    largest_cusip_group: 3, largest_no_cusip_name_group: 4, no_cusip_null_name_rows: 2 });
  // on the Changes fixture (real-shaped funds, with duplicates and NULL / '' / 000000000 keys) it equals a direct count
  const f = buildFixture(':memory:', { scale: 0.05 });
  for (const { series_id: s, report_month: m } of f.prepare('SELECT series_id, report_month FROM fund_snapshot_monthly').all()) {
    const all = f.prepare('SELECT cusip, security_name FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?').all(s, m);
    const nc = (c) => c === null || c === '' || c === '000000000';
    const cus = new Map(); const names = new Map();
    for (const r of all) { if (nc(r.cusip)) { if (r.security_name !== null) names.set(r.security_name, (names.get(r.security_name) || 0) + 1); } else cus.set(r.cusip, (cus.get(r.cusip) || 0) + 1); }
    const g = f.prepare(render(statements.composition, [s, m])).get();
    assert.equal(g.total_rows, all.length, `${s} ${m}`);
    assert.equal(g.no_cusip_rows, all.filter((r) => nc(r.cusip)).length);
    assert.equal(g.distinct_cusips, cus.size);
    assert.equal(g.dup_cusip_rows, [...cus.values()].filter((n) => n > 1).reduce((a, n) => a + n, 0));
    assert.equal(g.largest_no_cusip_name_group, names.size ? Math.max(...names.values()) : null);
  }
});

test('DAY2: size-distribution uses each series\' newest SERVED header (complete rows), bands with running totals, and lists the 3,500–6,000 candidates', () => {
  const db = buildFixture(':memory:', { only: [] });
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count) VALUES (?, ?, 'T', ?)`);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, weight_pct, snapshot_status) VALUES (?, ?, 'T', 'x', 'c', 1, ?)`);
  const fund = (s, months) => { for (const [m, n, status] of months) { snap.run(s, m, n); if (status !== 'none') hold.run(s, m, status); } };
  fund('S1', [['2026-03', 400, 'complete'], ['2026-06', 9000, 'none']]);      // newest header has no rows → served is 2026-03 (400)
  fund('S2', [['2026-06', 1200, 'complete']]);
  fund('S3', [['2026-06', 4000, 'complete'], ['2026-03', 3900, 'complete']]); // candidate (newest 4000)
  fund('S4', [['2026-06', 7000, null]]);                                      // NULL-status rows only → not served
  fund('S5', [['2026-05', 5500, 'complete']]);                                // candidate
  fund('S6', [['2026-05', 17000, 'complete']]);
  fund('S7', [['2026-05', 1000, 'complete']]);
  const rows = db.prepare(statements['size-distribution']).all().map((r) => ({ ...r }));
  assert.deepEqual(rows.map((r) => [r.band, r.holdings, r.series, r.series_at_or_below]), [[1, '<=500', 1, 1], [2, '501-1000', 1, 2], [3, '1001-1500', 1, 3], [5, '2501-5000', 1, 4], [6, '5001-10000', 1, 5], [7, '>10000', 1, 6]]);
  const cands = rows.map((r) => r.candidates_3500_6000).filter(Boolean).join(';').split(';').sort();
  assert.deepEqual(cands, ['S3 2026-06 4000', 'S5 2026-05 5500']);
  // resolve-size: the two newest served months with their holdings
  assert.deepEqual(db.prepare(render(statements['resolve-size'], ['S1', 2])).all().map((r) => ({ ...r })), [{ series_id: 'S1', report_month: '2026-03', holdings_count: 400 }]);
  assert.deepEqual(db.prepare(render(statements['resolve-size'], ['S3', 2])).all().map((r) => r.report_month), ['2026-06', '2026-03']);
});

// ── MA-DEC-D1TOOL.DAY2C item 2a: the coverage statement (counts at 500–1,000 and the 450–750 list with tickers) ───────
test('DAY2C: coverage is read-only, lint-clean, no subquery in GROUP BY, and uses size-distribution\'s nh CTE byte for byte', () => {
  const c = statements.coverage;
  assert.deepEqual(lintViolations(c), []);
  assert.deepEqual(groupBySubqueries(c), []);
  assert.ok(shared.checkReadOnlySingle(c, 'query'));
  assert.ok(compoundTerms(c) <= 5);
  assert.deepEqual(shared.placeholders(c), [], 'no parameters');
  const nh = statements['size-distribution'].slice(0, statements['size-distribution'].indexOf('\nb AS ('));
  assert.ok(nh.startsWith('WITH nh AS (') && nh.endsWith('GROUP BY s.series_id),'));
  assert.ok(c.startsWith(`${nh}\ntk AS (`), 'the same newest-served-header rule as D2-size');
  for (const n of [500, 550, 600, 650, 700, 1000]) assert.ok(c.includes(`SUM(CASE WHEN nh.holdings_count <= ${n} THEN 1 ELSE 0 END) AS le_${n},`), String(n));
  assert.equal((c.match(/BETWEEN 450 AND 750/g) || []).length, 2);
  assert.match(c, /FROM etf_master\n  WHERE series_id IS NOT NULL\n  GROUP BY series_id\)/);
});

test('DAY2C: coverage local plan — headers read once with the status-index probe, etf_master scanned once (grouped, then an index), no scan of fund_holdings_monthly', () => {
  const db = buildFixture(':memory:', { only: [] });
  const d = db.prepare(`EXPLAIN QUERY PLAN ${statements.coverage}`).all().map((x) => x.detail);
  assert.ok(d.some((x) => /^SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month/.test(x)), d.join(' | '));
  assert.ok(!d.some((x) => /^SCAN (f|fund_holdings_monthly)\b/.test(x)), d.join(' | '));
  assert.equal(d.filter((x) => /^SCAN etf_master\b/.test(x)).length, 1, d.join(' | '));
  assert.equal(d.filter((x) => /^SCAN s\b/.test(x)).length, 1, d.join(' | '));
  assert.ok(!d.some((x) => /CORRELATED/.test(x)), d.join(' | '));
});

test('DAY2C: coverage counts each series\' newest SERVED header at ≤ 500 … ≤ 1,000 and lists every 450–750 series with its ticker(s) (checked against a direct count)', () => {
  const db = buildFixture(':memory:', { only: [] });
  db.exec('DELETE FROM etf_master; DELETE FROM fund_snapshot_monthly; DELETE FROM fund_holdings_monthly;');
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count) VALUES (?, ?, 'T', ?)`);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, weight_pct, snapshot_status) VALUES (?, ?, 'T', 'x', 'c', 1, ?)`);
  const em = db.prepare(`INSERT INTO etf_master (ticker, name, series_id) VALUES (?, 'n', ?)`);
  const fund = (s, months, tickers = []) => { for (const [m, n, status] of months) { snap.run(s, m, n); if (status !== 'none') hold.run(s, m, status); } for (const t of tickers) em.run(t, s); };
  fund('S1', [['2026-06', 449, 'complete']], ['A1']);
  fund('S2', [['2026-06', 450, 'complete']], ['A2']);                                   // window low edge
  fund('S3', [['2026-05', 507, 'complete'], ['2026-08', 900, 'none']], ['IVV']);       // newest header not served → 507
  fund('S4', [['2026-06', 519, 'complete'], ['2026-03', 518, 'complete']], ['VOO', 'VFIAX']);   // two tickers on one series
  fund('S5', [['2026-06', 550, 'complete']]);                                           // no etf_master row → '?'
  fund('S6', [['2026-06', 601, 'complete']], ['A6']);
  fund('S7', [['2026-06', 700, 'complete']], ['A7']);
  fund('S8', [['2026-06', 750, 'complete']], ['A8']);                                   // window high edge
  fund('S9', [['2026-06', 751, 'complete']], ['A9']);
  fund('S10', [['2026-06', 1000, 'complete']], ['A10']);
  fund('S11', [['2026-06', 1001, 'complete']], ['A11']);
  fund('S12', [['2026-06', null, 'complete']], ['A12']);                                // unknown size
  fund('S13', [['2026-06', 500, null]], ['A13']);                                       // NULL-status rows only → not served
  em.run('ORPHAN', 'S99');                                                              // etf_master row with no header
  em.run('NOSERIES', null);
  const r = { ...db.prepare(statements.coverage).get() };
  const list = r.series_450_750.split(';').sort();
  delete r.series_450_750;
  assert.deepEqual(r, { series: 12, unknown_holdings: 1, le_500: 2, le_550: 5, le_600: 5, le_650: 6, le_700: 7, le_1000: 10, n_450_750: 7 });
  assert.equal(list.length, 7);
  assert.deepEqual(list.map((x) => x.split(' ').slice(1).join(' ')).sort((x, y) => Number(x.split(' ')[2]) - Number(y.split(' ')[2])), ['S2 2026-06 450', 'S3 2026-05 507', 'S4 2026-06 519', 'S5 2026-06 550', 'S6 2026-06 601', 'S7 2026-06 700', 'S8 2026-06 750']);
  assert.equal(list.find((x) => / S3 /.test(x)).split(' ')[0], 'IVV');
  assert.deepEqual(list.find((x) => / S4 /.test(x)).split(' ')[0].split('/').sort(), ['VFIAX', 'VOO']);
  assert.equal(list.find((x) => / S5 /.test(x)).split(' ')[0], '?');
  // the counts equal a direct count over size-distribution's own rule on a real-shaped fixture
  const f = buildFixture(':memory:', { scale: 0.05 });
  const served = f.prepare(`SELECT s.series_id, MAX(s.report_month) AS m, s.holdings_count AS n FROM fund_snapshot_monthly s
    WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly h WHERE h.snapshot_status = 'complete' AND h.series_id = s.series_id AND h.report_month = s.report_month) GROUP BY s.series_id`).all();
  const g = f.prepare(statements.coverage).get();
  assert.equal(g.series, served.length);
  for (const n of [500, 550, 600, 650, 700, 1000]) assert.equal(g[`le_${n}`], served.filter((x) => x.n !== null && x.n <= n).length, String(n));
  assert.equal(g.n_450_750, served.filter((x) => x.n >= 450 && x.n <= 750).length);
});


// ── MA-DEC-D1TOOL.EXPO item 1a: the pairs counts of Changes, Overlap and Compare pair ─────────────────────────────────
const PAIRS = [
  { name: 'changes-pairs', shipped: 'changes', cut: '\nwc AS (', cte: 'pairs' },
  { name: 'overlap-pairs', shipped: 'overlap', cut: '\nsh AS (', cte: 'pairs' },
  { name: 'compare-pair-pairs', shipped: 'compare-pair', cut: '\npo AS (', cte: 'pr' },
];
// the shipped join semantics, written out: Changes matches by CUSIP unless the CUSIP is NULL or '000000000' ('' is a
// CUSIP there, so '' rows pair with every '' row), with no weight filter; Overlap and Compare pair also treat '' as
// no-CUSIP and keep only rows with weight > 0 on both sides. Name matches need a non-NULL name (SQL equality).
function directPairs(kind, xs, ys) {
  let n = 0;
  for (const x of xs) {
    if (kind !== 'changes' && !(x.weight_pct > 0)) continue;
    const byCusip = kind === 'changes' ? x.cusip !== null && x.cusip !== '000000000' : x.cusip !== null && x.cusip !== '000000000' && x.cusip !== '';
    for (const y of ys) {
      if (kind !== 'changes' && !(y.weight_pct > 0)) continue;
      if (byCusip ? y.cusip === x.cusip : x.security_name !== null && y.security_name === x.security_name) n++;
    }
  }
  return n;
}

test('EXPO: each pairs statement is its shipped statement up to the pairs CTE byte for byte, then one count; same placeholders, read-only, lint-clean', () => {
  for (const p of PAIRS) {
    const s = statements[p.name], shipped = statements[p.shipped];
    const head = shipped.slice(0, shipped.indexOf(p.cut));
    assert.ok(head.endsWith('),'), p.name);
    assert.ok(s.startsWith(`${head.slice(0, -1)}\nSELECT COUNT(*) AS pairs,`), `${p.name}: the shipped text up to the ${p.cte} CTE`);
    assert.ok(s.endsWith(`\nFROM ${p.cte}`), p.name);
    assert.equal((s.match(/\bAS MATERIALIZED \(/g) || []).length, (head.match(/\bAS MATERIALIZED \(/g) || []).length, `${p.name}: no CTE added`);
    assert.deepEqual([...new Set(shared.placeholders(s))].sort(), [...new Set(shared.placeholders(shipped))].sort(), `${p.name}: the shipped bind order`);
    assert.deepEqual(lintViolations(s), [], p.name);
    assert.ok(shared.checkReadOnlySingle(shared.render(s, p.shipped === 'changes' ? ['S', 'M', 'N', 20001, 700, 40001, 1400] : ['S', 'M', 'T', 'N', 20001, 700, 40001, 1400]), 'query'), p.name);
    assert.ok(compoundTerms(s) <= 5, p.name);
  }
  assert.match(files['README.md'], /`statements\/changes-pairs\.sql`/);
});

test('EXPO: the pairs counts equal a direct count of the shipped join, \'\' CUSIPs and zero weights included, and the gate equals the shipped statement\'s', () => {
  const db = buildFixture(':memory:', { scale: 0.05 });
  // an adversarial fund-month pair: '' CUSIPs (Changes cross-joins them), zero and negative weights, NULL names, 000000000
  const ins = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, weight_pct, snapshot_status) VALUES ('SX', ?, 'X', ?, ?, ?, 'complete')`);
  for (const m of ['2026-02', '2026-01']) {
    for (const [n, c, w] of [['A', '', 1], ['B', '', 1], ['C', '', 0], ['D', 'C1', 1], ['D', 'C1', 0], ['E', '000000000', 1], ['E', null, 2], [null, null, 1], [null, '', 1], ['F', 'C2', -1], ['G', 'C3', 1]]) ins.run(m, n, c, w);
  }
  const rows = (s, m) => db.prepare('SELECT cusip, security_name, weight_pct FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?').all(s, m);
  const fm = db.prepare('SELECT DISTINCT series_id, report_month FROM fund_holdings_monthly ORDER BY series_id, report_month DESC').all().map((r) => [r.series_id, r.report_month]);
  const bySeries = new Map();
  for (const [s, m] of fm) { if (!bySeries.has(s)) bySeries.set(s, []); bySeries.get(s).push(m); }
  const cases = [];
  for (const [s, ms] of bySeries) if (ms.length >= 2) cases.push([s, ms[0], s, ms[1]]);
  const newest = [...bySeries].map(([s, ms]) => [s, ms[0]]);
  for (let i = 0; i < newest.length; i++) for (let j = i + 1; j < newest.length; j++) cases.push([...newest[i], ...newest[j]]);
  assert.ok(cases.length >= 15 && cases.some(([s]) => s === 'SX'), String(cases.length));
  let seenTooMany = 0, seenBlank = 0, seenBig = 0;
  for (const [sa, ma, sb, mb] of cases) {
    const [xa, xb] = [rows(sa, ma), rows(sb, mb)];
    for (const p of PAIRS) {
      const kind = p.shipped === 'changes' ? 'changes' : 'other';
      if (kind === 'changes' && sa !== sb) continue;   // Changes compares two months of one series
      const want = directPairs(kind, xa, xb);
      for (const pairsCap of [1400, Math.max(want - 1, 0)]) {
        const params = kind === 'changes' ? [sa, ma, mb, 20001, 700, 40001, pairsCap] : [sa, ma, sb, mb, 20001, 700, 40001, pairsCap];
        const got = db.prepare(render(statements[p.name], params)).get();
        const label = `${p.name} ${sa} ${ma} / ${sb} ${mb} cap ${pairsCap}`;
        assert.equal(got.pairs, want, label);
        assert.deepEqual([got.a_rows, got.b_rows], [xa.length, xb.length], label);
        assert.equal(got.pairs_fit, want <= pairsCap ? 1 : 0, label);
        assert.equal(got.rows_fit, xa.length <= 700 && xb.length <= 700 ? 1 : 0, label);
        if (kind !== 'changes') assert.equal(got.zero_weight_pairs ?? 0, 0, label);
        if (got.blank_cusip_pairs) seenBlank++;
        // the shipped statement's own gate (its `fits.ok`, as it reports it) equals rows_fit AND pairs_fit
        const out = db.prepare(render(statements[p.shipped], params)).all();
        const ok = p.shipped === 'changes' ? out.find((r) => r.k === 'z').d : p.shipped === 'overlap' ? out.find((r) => r.k === 'z').asset_cat : out[0].n2;
        assert.equal(ok, got.rows_fit && got.pairs_fit ? 1 : 0, label);
        if (!got.pairs_fit) seenTooMany++;
        if (!got.rows_fit) seenBig++;
      }
    }
  }
  assert.ok(seenTooMany > 0 && seenBig > 0 && seenBlank > 0, 'both gates\' outcomes and \'\'-CUSIP pairs were exercised');
  // SX by hand (Changes): 4 '' rows per month (A, B, zero-weight C, NULL-name) pair by CUSIP '' → 4 × 4 = 16; C1 2 × 2 = 4;
  // C2 1 (negative weight kept); C3 1; name branch: E (000000000) and E (NULL) match both E rows → 2 × 2 = 4; the NULL-name
  // NULL-CUSIP row matches nothing → 16 + 4 + 1 + 1 + 4 = 26
  const sx = db.prepare(render(statements['changes-pairs'], ['SX', '2026-02', '2026-01', 20001, 700, 40001, 1400])).get();
  assert.deepEqual([sx.pairs, sx.blank_cusip_pairs, sx.name_pairs], [26, 16, 4]);
  assert.equal(directPairs('changes', rows('SX', '2026-02'), rows('SX', '2026-01')), 26);
});

test('EXPO: local plans — each pairs count reads its sides through idx_holdings_series_month, never scans fund_holdings_monthly, and passes expo.json\'s M-S1', () => {
  const db = buildFixture(':memory:', { only: [] });
  const expo = JSON.parse(fs.readFileSync(path.join(HERE, '../../../tools/d1-measure/plans/expo.json'), 'utf8'));
  for (const st of expo.steps.filter((x) => x.kind === 'explain' && /-pairs$/.test(x.statement))) {
    const sql = render(statements[st.statement], st.params);
    const rows = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all().map((x) => ({ ...x }));
    const d = rows.map((x) => x.detail);
    assert.equal(d.filter((x) => /^SEARCH fund_holdings_monthly USING INDEX idx_holdings_series_month \(series_id=\? AND report_month=\?\)/.test(x)).length, 2, `${st.id}: ${d.join(' | ')}`);
    assert.ok(!d.some((x) => /^SCAN fund_holdings_monthly/.test(x)), st.id);
    assert.deepEqual(mS1(planNodes(rows), expo.m_s1, sql), [], st.id);
  }
});

// ── MA-DEC-D1TOOL.E1D item 1a: the IVV no-hit diagnosis (exposure-diag-tickers, exposure-diag-name) ──────────────────
const DIAG = ['exposure-diag-tickers', 'exposure-diag-name'];
const lmOf = (sql) => sql.slice(0, sql.indexOf('GROUP BY s.series_id)') + 'GROUP BY s.series_id)'.length);   // lm, without the comma

test('E1D: both diagnostics start with E1′\'s lm CTE byte for byte (series as ?1); read-only, lint-clean, ≤ 5 compound terms; indexed in the README', () => {
  const lm = lmOf(statements['exposure-one-series']).replace('AND s.series_id = ?6', 'AND s.series_id = ?1');
  for (const n of DIAG) {
    assert.ok(statements[n].startsWith(lm), n);
    assert.ok(!/\?6\b/.test(statements[n].slice(0, lm.length)), n);
    assert.deepEqual(lintViolations(statements[n]), [], n);
    assert.ok(compoundTerms(statements[n]) <= 5, n);
    assert.match(files['README.md'], new RegExp(`\`statements/${n}\\.sql\``), n);
  }
  assert.ok(shared.checkReadOnlySingle(shared.render(statements['exposure-diag-tickers'], ['S000004310', 20, 'IVV']), 'query'));
  assert.ok(shared.checkReadOnlySingle(shared.render(statements['exposure-diag-name'], ['S000004310', '%APPLE%', 'APPLE INC', '%APPLE INC%', '037833100', 20]), 'query'));
  // the hit test in exposure-diag-name is the shipped hit CTE's, with ?3 / ?4 for its ?1 / ?2
  assert.ok(statements['exposure-stock'].includes('WHERE (UPPER(h.security_ticker) = ?1 OR UPPER(h.security_name) LIKE ?2)'));
  assert.ok(statements['exposure-diag-name'].includes('CASE WHEN UPPER(h.security_ticker) = ?3 OR UPPER(h.security_name) LIKE ?4 THEN 1 ELSE 0 END AS c7'));
  assert.ok(statements['exposure-stock'].includes('JOIN etf_master m ON m.ticker = h.ticker'));
  assert.ok(statements['exposure-diag-tickers'].includes('FROM g LEFT JOIN etf_master m ON m.ticker = g.t'));
});

test('E1D: local plans — each diagnostic seeks the one month through idx_holdings_series_month and etf_master by primary key, never scans fund_holdings_monthly, and passes e1d.json\'s M-S1', () => {
  const db = buildFixture(':memory:', { only: [] });
  const e1d = JSON.parse(fs.readFileSync(path.join(HERE, '../../../tools/d1-measure/plans/e1d.json'), 'utf8'));
  const ex = e1d.steps.filter((x) => x.kind === 'explain');
  assert.deepEqual(ex.map((x) => x.statement), DIAG);
  for (const st of ex) {
    const sql = render(statements[st.statement], st.params);
    const rows = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all().map((x) => ({ ...x }));
    const d = rows.map((x) => x.detail);
    assert.deepEqual(d.filter((x) => /fund_holdings_monthly|^SEARCH h |^SCAN h/.test(x)), ['SEARCH h USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)'], `${st.id}: ${d.join(' | ')}`);
    assert.ok(d.some((x) => /^SEARCH s USING (COVERING )?INDEX idx_snapshot_series \(series_id=\?\)/.test(x)), st.id);
    assert.ok(d.filter((x) => /etf_master|^SEARCH m2? |^SCAN m2? /.test(x)).every((x) => /USING (COVERING )?INDEX sqlite_autoindex_etf_master_1 \(ticker=\?\)/.test(x)), `${st.id}: ${d.join(' | ')}`);
    assert.ok(!d.some((x) => /^SCAN (fund_holdings_monthly|h|etf_master|m|m2)\b/.test(x)), st.id);
    assert.deepEqual(mS1(planNodes(rows), e1d.m_s1, sql), [], st.id);
  }
});

test('E1D: on the exposure fixture the diagnostics find a fund ticker missing from etf_master, and a row is a hit of the one-series statement iff c7 = 1, weight > 0 and c8 = 1', () => {
  const db = exposureDb();
  const series = db.prepare(`SELECT series_id FROM fund_snapshot_monthly GROUP BY series_id ORDER BY series_id`).all().map((x) => x.series_id);
  const one = (term, s) => db.prepare(render(statements['exposure-one-series'], [term, `%${term}%`, 50, 1000, 13000, s])).all();
  const name = (s, broad, term) => db.prepare(render(statements['exposure-diag-name'], [s, broad, term, `%${term}%`, '000000000', 50])).all();
  const tick = (s, t) => db.prepare(render(statements['exposure-diag-tickers'], [s, 20, t])).all();
  const check = (label) => {
    let hits = 0;
    for (const s of series) {
      for (const term of ['NVIDIA', 'APPLE', 'CORP']) {
        const r = one(term, s).filter((x) => x.k === 'r');
        // every row of the month is in the broad diagnostic ('%' matches every non-NULL name); its hit flags reproduce r
        const n = name(s, '%', term).filter((x) => x.c7 === 1 && x.c3 > 0 && x.c8 === 1);
        assert.equal(n.length, Math.min(r.length, 50), `${label} ${s} ${term}`);
        hits += r.length;
      }
      const t = tick(s, 'NONE');
      const z = t.find((x) => x.k === 'z'), g = t.filter((x) => x.k === 'g');
      assert.equal(z.c1, g.reduce((a, x) => a + x.c2, 0), `${label} ${s}: z rows = Σ groups`);
      assert.equal(z.c2, g.filter((x) => x.c4 === 0).reduce((a, x) => a + x.c2, 0), `${label} ${s}: z unmatched = Σ unmatched groups`);
      assert.equal(t.filter((x) => x.k === 'm').length, 0);
    }
    return hits;
  };
  assert.ok(check('as built') > 0, 'the fixture has hits');
  // break the join for one series: its fund ticker in the holdings rows gets a trailing blank (no etf_master row)
  const s0 = series[0];
  const fund = db.prepare(`SELECT DISTINCT ticker FROM fund_holdings_monthly WHERE series_id = ?`).get(s0).ticker;
  db.prepare(`UPDATE fund_holdings_monthly SET ticker = ticker || ' ' WHERE series_id = ?`).run(s0);
  check('broken');
  assert.equal(one('APPLE', s0).filter((x) => x.k === 'r').length, 0, 'the one-series statement now finds nothing in that series');
  const t = tick(s0, fund);
  const z = t.find((x) => x.k === 'z'), g = t.filter((x) => x.k === 'g'), m = t.find((x) => x.k === 'm');
  assert.equal(z.c2, z.c1, 'every row of the month has no etf_master ticker');
  assert.deepEqual([g.length, g[0].c1, g[0].c4, g[0].c7], [1, `${fund} `, 0, fund.length + 1]);
  assert.deepEqual([m.c1, m.c2], [fund, s0], 'etf_master still has the fund under its own ticker and series');
  const n = name(s0, '%APPLE%', 'APPLE');
  assert.ok(n.length > 0 && n.every((x) => x.c7 === 1 && x.c8 === 0), 'the Apple row meets the name test; its fund ticker is not in etf_master');
});

// ── MA-DEC-D1TOOL.CTRY: the Exposure country search (exposure-country, exposure-country-one-series) ──────────────────
const CTRY_PLAN = JSON.parse(fs.readFileSync(path.join(HERE, '../../../tools/d1-measure/plans/ctry.json'), 'utf8'));

test('CTRY: exposure-country is the shipped EXPOSURE_COUNTRY_SQL; the one-series form differs by one line (series as ?3); read-only, lint-clean, ≤ 5 compound terms; indexed in the README', () => {
  const src = fs.readFileSync(path.join(HERE, '../src/index.js'), 'utf8');
  const shipped = src.slice(src.indexOf('const EXPOSURE_COUNTRY_SQL = `') + 'const EXPOSURE_COUNTRY_SQL = `'.length).split('`;')[0]
    .replace('${EXPOSURE_LM_CTE}', src.slice(src.indexOf('const EXPOSURE_LM_CTE = `') + 'const EXPOSURE_LM_CTE = `'.length).split('`;')[0]);
  assert.equal(statements['exposure-country'], shipped);
  assert.ok(statements['exposure-country'].includes('WHERE UPPER(h.issuer_country) = ?1\n    AND h.weight_pct > 0\n  GROUP BY h.ticker)'));
  assert.ok(statements['exposure-country'].includes('FROM (SELECT * FROM g ORDER BY country_weight DESC LIMIT ?2)'));
  // the same lm CTE as the stock statement, byte for byte
  assert.equal(lmOf(statements['exposure-country']), lmOf(statements['exposure-stock']));
  const [a, b] = [statements['exposure-country'].split('\n'), statements['exposure-country-one-series'].split('\n')];
  assert.deepEqual(b.filter((l) => !a.includes(l)), ['      AND s.series_id = ?3']);
  assert.equal(b.length, a.length + 1);
  assert.equal(lmOf(statements['exposure-country-one-series']), lmOf(statements['exposure-one-series']).replace('?6', '?3'));
  for (const [n, p] of [['exposure-country', ['US', 50]], ['exposure-country-one-series', ['US', 50, 'S000004310']]]) {
    assert.deepEqual(lintViolations(statements[n]), [], n);
    assert.ok(compoundTerms(statements[n]) <= 5, n);
    assert.ok(shared.checkReadOnlySingle(shared.render(statements[n], p), 'query'), n);
    assert.match(files['README.md'], new RegExp(`\`statements/${n}\\.sql\``), n);
  }
});

test('CTRY: local plans — both country statements seek the month through idx_holdings_series_month and etf_master by primary key, never scan fund_holdings_monthly, and pass ctry.json\'s M-S1', () => {
  const db = buildFixture(':memory:', { only: [] });
  const ex = CTRY_PLAN.steps.filter((x) => x.kind === 'explain');
  assert.deepEqual(ex.map((x) => x.statement), ['exposure-country-one-series', 'exposure-country']);
  for (const st of ex) {
    const sql = render(statements[st.statement], st.params);
    const rows = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all().map((x) => ({ ...x }));
    const d = rows.map((x) => x.detail);
    assert.deepEqual(d.filter((x) => /fund_holdings_monthly|^SEARCH h |^SCAN h/.test(x)), ['SEARCH h USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)'], `${st.id}: ${d.join(' | ')}`);
    assert.ok(d.includes('SEARCH m USING INDEX sqlite_autoindex_etf_master_1 (ticker=?)'), st.id);
    assert.ok(d.some((x) => (st.statement === 'exposure-country' ? /^SCAN s USING (COVERING )?INDEX idx_snapshot_series/ : /^SEARCH s USING (COVERING )?INDEX idx_snapshot_series \(series_id=\?\)/).test(x)), st.id);
    assert.ok(!d.some((x) => /^SCAN (fund_holdings_monthly|h|etf_master|m)\b/.test(x)), st.id);
    assert.deepEqual(mS1(planNodes(rows), CTRY_PLAN.m_s1, sql), [], st.id);
  }
});

test('CTRY: on the exposure fixture the one-series form returns exactly the full search\'s row for that series\' fund, for every series and country', () => {
  const db = exposureDb();
  const series = db.prepare(`SELECT series_id FROM fund_snapshot_monthly GROUP BY series_id ORDER BY series_id`).all().map((x) => x.series_id);
  const countries = db.prepare(`SELECT DISTINCT UPPER(issuer_country) AS c FROM fund_holdings_monthly WHERE issuer_country IS NOT NULL ORDER BY c`).all().map((x) => x.c);
  assert.ok(countries.length >= 2, 'the fixture has several countries');
  let seen = 0;
  for (const c of countries) {
    const full = db.prepare(render(statements['exposure-country'], [c, 50])).all().filter((x) => x.k === 'r');
    for (const s of series) {
      const tick = db.prepare(`SELECT DISTINCT ticker FROM fund_holdings_monthly WHERE series_id = ?`).all(s).map((x) => x.ticker);
      const one = db.prepare(render(statements['exposure-country-one-series'], [c, 50, s])).all().filter((x) => x.k === 'r').map((x) => ({ ...x }));
      assert.deepEqual(one, full.filter((x) => tick.includes(x.c1)).map((x) => ({ ...x })), `${c} ${s}`);
      seen += one.length;
    }
  }
  assert.ok(seen > 0, 'some series hold some country');
});

// ── MA-DEC-D1TOOL.CTRY2: the served-set check before the full country search (served-set-check) ──────────────────────
const CTRY2_PLAN = JSON.parse(fs.readFileSync(path.join(HERE, '../../../tools/d1-measure/plans/ctry2.json'), 'utf8'));
const nhOf = (sql) => sql.slice(0, sql.indexOf('GROUP BY s.series_id),') + 'GROUP BY s.series_id),'.length);

test('CTRY2: served-set-check — nh is size-distribution\'s nh CTE byte for byte (MATERIALIZED), which serves the same set as the shipped lm; read-only, lint-clean, ≤ 5 compound terms; indexed in the README', () => {
  const st = statements['served-set-check'];
  assert.equal(nhOf(st), nhOf(statements['size-distribution']).replace('WITH nh AS (', 'WITH nh AS MATERIALIZED ('));
  // nh's served rule and grouping are lm's: same FROM, EXISTS probe and GROUP BY (lm also carries filing_date)
  const lm = lmOf(statements['exposure-country']);
  for (const l of ['    FROM fund_snapshot_monthly s', "    WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f", "                  WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)", '    GROUP BY s.series_id)']) {
    assert.ok(lm.includes(l), l);
    assert.ok(st.includes(l.trim()), l);
  }
  assert.ok(st.includes('MAX(0, sigma - ?1) * ?3 + 2 * MAX(0, headers - ?2) AS delta'));
  assert.ok(st.endsWith('WHERE unknown = 0 AND delta <= ?4'));
  assert.deepEqual(lintViolations(st), []);
  assert.ok(compoundTerms(st) <= 5);
  assert.ok(shared.checkReadOnlySingle(shared.render(st, [231771, 744, 1.0513, 8968]), 'query'));
  assert.match(files['README.md'], /`statements\/served-set-check\.sql`/);
});

test('CTRY2: local plan — served-set-check reads headers only (the header index scan, the status-index EXISTS probe, the header table), never a holdings row, and passes ctry2.json\'s M-S1', () => {
  const db = buildFixture(':memory:', { only: [] });
  const st = CTRY2_PLAN.steps.find((x) => x.id === 'CT2-M0-served');
  const sql = render(statements[st.statement], st.params);
  const rows = db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all().map((x) => ({ ...x }));
  const d = rows.map((x) => x.detail);
  assert.deepEqual(d.filter((x) => /fund_holdings_monthly|^SEARCH f |^SCAN f\b|^SCAN h|^SEARCH h /.test(x)), ['SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month (snapshot_status=? AND series_id=? AND report_month=?)']);
  assert.ok(d.some((x) => /^SCAN s USING (COVERING )?INDEX idx_snapshot_series/.test(x)));
  assert.ok(d.some((x) => /^SCAN fund_snapshot_monthly/.test(x)));
  assert.ok(d.includes('MATERIALIZE nh') && d.includes('MATERIALIZE z'));
  assert.ok(!d.some((x) => /etf_master/.test(x)));
  assert.deepEqual(mS1(planNodes(rows), CTRY2_PLAN.m_s1, sql), [], 'M-S1');
  // the country explains of ctry2.json pass the same rules (ctry.json's, unchanged)
  assert.deepEqual(CTRY2_PLAN.m_s1, CTRY_PLAN.m_s1);
});

test('CTRY2: on the fixture the check returns the served set\'s exact figures (newest served header per series, the lm rule) and its ok row exactly while delta ≤ ?4 and no served header lacks a holdings_count', () => {
  const db = exposureDb();
  const run = (p) => db.prepare(render(statements['served-set-check'], p)).all().map((x) => ({ ...x }));
  const expected = () => {
    const hdr = db.prepare('SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly').all();
    const served = hdr.filter((h) => db.prepare("SELECT 1 FROM fund_holdings_monthly WHERE snapshot_status = 'complete' AND series_id = ? AND report_month = ? LIMIT 1").get(h.series_id, h.report_month));
    const nh = new Map();
    for (const h of served) if (!nh.has(h.series_id) || h.report_month > nh.get(h.series_id).report_month) nh.set(h.series_id, h);
    const v = [...nh.values()];
    return { series: v.length, sigma: v.reduce((a, x) => a + (x.holdings_count ?? 0), 0), headers: hdr.length,
      maxServed: v.map((x) => x.report_month).sort().at(-1), maxHeader: hdr.map((x) => x.report_month).sort().at(-1),
      sigmaAll: hdr.reduce((a, x) => a + (x.holdings_count ?? 0), 0), lm: db.prepare(`${lmOf(statements['exposure-country'])}\nSELECT COUNT(*) AS n FROM lm`).get().n };
  };
  const check = (label) => {
    const e = expected();
    assert.equal(e.lm, e.series, `${label}: nh serves as many series as the shipped lm`);
    const [floor, h0] = [Math.max(0, e.sigma - 7), Math.max(0, e.headers - 2)];
    const delta = 7 * 1.0513 + 2 * 2;
    const z = run([floor, h0, 1.0513, 1000]);
    assert.deepEqual(z.map((x) => x.k), ['z', 'ok'], label);
    assert.deepEqual([z[0].c1, z[0].c2, z[0].c3, z[0].c4, z[0].c5, z[0].c6, z[0].c7, z[0].c9], [e.series, e.sigma, e.headers, e.maxServed, e.maxHeader, 0, e.sigmaAll, 1000], label);
    assert.ok(Math.abs(z[0].c8 - delta) < 1e-9, `${label}: delta`);
    assert.deepEqual(run([floor, h0, 1.0513, delta + 1e-6]).map((x) => x.k), ['z', 'ok'], `${label}: at the threshold`);
    assert.deepEqual(run([floor, h0, 1.0513, delta - 0.01]).map((x) => x.k), ['z'], `${label}: just above it — no ok`);
    // a fall in S or in header rows never counts against the threshold
    assert.equal(run([e.sigma + 500, e.headers + 9, 1.0513, 0])[0].c8, 0, label);
    return e;
  };
  const before = check('as built');
  // the newest header of one series loses its complete rows (stranded): the check moves that series to its older month,
  // like lm; and a served header with no holdings_count withholds 'ok'
  const s0 = db.prepare('SELECT series_id, MAX(report_month) AS m FROM fund_snapshot_monthly GROUP BY series_id HAVING COUNT(*) > 1 ORDER BY series_id').get();
  db.prepare('UPDATE fund_holdings_monthly SET snapshot_status = NULL WHERE series_id = ? AND report_month = ?').run(s0.series_id, s0.m);
  const after = check('stranded');
  assert.equal(after.headers, before.headers);
  const s1 = db.prepare('SELECT series_id FROM fund_snapshot_monthly ORDER BY series_id LIMIT 1').get().series_id;
  db.prepare('UPDATE fund_snapshot_monthly SET holdings_count = NULL WHERE series_id = ?').run(s1);
  const u = run([0, 0, 1.0513, 1e12]);
  assert.deepEqual(u.map((x) => x.k), ['z']);
  assert.ok(u[0].c6 >= 1);
});
