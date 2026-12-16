// MA-DEC-D1TOOL — tests for tools/d1-measure (d1m.mjs, render.mjs, tree.mjs). No D1, no wrangler, no HTTP:
// every CLI run uses test/fake-wrangler.mjs (injected only via D1M_TEST_WRANGLER with NODE_ENV=test) and a d1-today JSON
// file. Canned D1 plans in test/fixtures/d1-plans/ are the MEASURE v2 run's recorded D1 EXPLAIN outputs (0 rows).
//   node --test --no-warnings tools/d1-measure/test/
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { render, lit, tokenize, placeholders, checkRendered, checkReadOnlySingle, sha256 } from '../render.mjs';
import { planNodes, treeSha, treeText, compareBaseline, mS1, aliasMap } from '../tree.mjs';
import { blockedWindow, blockedWindowAhead, pickSeries, validatePlan, wranglerArgv, VERSION_ARGV, LEDGER_DIR, insideRepo, testHooks, REPO } from '../d1m.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOOL = path.resolve(HERE, '..');
const D1M = path.join(TOOL, 'd1m.mjs');
const FAKE = path.join(HERE, 'fake-wrangler.mjs');
const KIT = 'App/ETF Refresh/tests/fixtures/measure-d1';
const TKIT = path.relative(REPO, path.join(HERE, 'fixtures/kit'));
const ACCOUNT = '0123456789abcdef0123456789abcdef';   // a well-formed fake id
const THU = '2026-12-17T08:00:00Z';
const PLANS = Object.fromEntries(['C1-changes', 'C1-changes-h1-inlined', 'C1-overlap', 'C1-compare-fund', 'C1-compare-pair']
  .map((k) => [k, JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures/d1-plans', `${k}.json`), 'utf8'))]));
const V2_TREE = { changes: '0ec4d08af50c285c0047d33f33c73692d11c425adc254410ebe67ec565b72529', 'changes-h1': '379696521f5397f682b7161ca4b94ba0a3b51c9ae9eb5ec320df7c9a9e34da79',
  overlap: '32f0403164c3fc7ef07034bb854aeb3a6555a83e9e9770317696daa61ce8fa5f', 'compare-fund': '178b23b4fce8da9243813de77c45ce9382ee9b9798112045591ae4f7229ef6b3',
  'compare-pair': '5fe900021acf33ed8067853123324c91d67658d6f2c3748cad451381eede9492' };
const MS1 = { forbid: ['SCAN fund_holdings_monthly', 'CORRELATED'], inner_scan_allow: ['fits -> x', 'fits -> sh', 'fits -> ca', 'fits -> h', 'fits -> pr'] };

// ---- canned D1 answers ----
const d1 = (rows, rowsRead, extra = {}) => ({ json: [{ results: rows, success: true, meta: { served_by_region: 'TEST', duration: 1.5, changes: 0, changed_db: false, rows_read: rowsRead, rows_written: 0, ...extra } }] });
const explain = (k) => ({ json: PLANS[k] });
const months = (...m) => m.map((x) => ({ report_month: x }));

// ---- harness ----
function sandbox({ responses = [], d1today = { ok: true, date: '2026-12-17', rowsRead: 50000 }, now = THU, env = {} } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd1m-test-'));
  fs.writeFileSync(path.join(dir, 'scenario.json'), JSON.stringify({ responses }));
  fs.writeFileSync(path.join(dir, 'd1today.json'), JSON.stringify(d1today));
  const E = { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'test', CLOUDFLARE_ACCOUNT_ID: ACCOUNT, D1M_TEST_WRANGLER: FAKE,
    D1M_TEST_D1_TODAY: path.join(dir, 'd1today.json'), D1M_TEST_NOW: now,
    FAKE_D1_SCENARIO: path.join(dir, 'scenario.json'), FAKE_D1_STATE: path.join(dir, 'state'), FAKE_D1_LOG: path.join(dir, 'argv.log'),
    FAKE_D1_VERSION_LOG: path.join(dir, 'version.log'), ...env };
  for (const [k, v] of Object.entries(E)) if (v === undefined) delete E[k];
  const ledger = path.join(dir, 'ledger');
  return {
    dir, ledger, env: E,
    // D-3: a plan names its ledger; test plans name this sandbox's (unless the test sets one)
    plan(p) { const f = path.join(dir, `plan-${Math.random().toString(36).slice(2)}.json`); fs.writeFileSync(f, JSON.stringify({ ...p, ledger: p.ledger === undefined || p.ledger === UNSET_LEDGER ? ledger : p.ledger })); return f; },
    run(planFile, extraArgs = ['--ledger', ledger]) {
      const r = spawnSync(process.execPath, [D1M, 'run', planFile, ...extraArgs], { env: E, encoding: 'utf8' });
      return { code: r.status, out: r.stdout, err: r.stderr };
    },
    versionCalls() { const f = path.join(dir, 'version.log'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; },
    calls() { const f = path.join(dir, 'argv.log'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; },
    ledgerRecs() { const f = path.join(ledger, 'ledger.jsonl'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; },
    summary() { const f = fs.readdirSync(ledger).filter((x) => x.startsWith('summary-')).sort().at(-1); return JSON.parse(fs.readFileSync(path.join(ledger, f), 'utf8')); },
  };
}
// D-3: every plan names its ledger. basePlan names a placeholder outside the repo; sandbox.plan() swaps in its own.
const UNSET_LEDGER = path.join(os.tmpdir(), 'd1m-test-ledger-placeholder');
const basePlan = (steps, over = {}) => ({ plan: 'test', kit: KIT, ledger: UNSET_LEDGER, runnable: true, inputs: {}, day_cap_rows: 1000000, d1_today_max_rows_read: 2500000, m_s1: MS1, steps, ...over });
const changesStep = (id, budget, rowsIn, extra = {}) => ({ id, kind: 'query', statement: 'changes', params: ['S000006410', '2026-06', '2026-03', 20001, 20000, 40001, 40000], budget, rows_in: rowsIn, ...extra });
const cfund = (id, budget, rowsIn, extra = {}) => ({ id, kind: 'query', statement: 'compare-fund', params: ['S000006410', '2026-06', 20001, 20000], budget, rows_in: rowsIn, ...extra });

// =====================================================================================================================
// Transport
// =====================================================================================================================
test('transport: the only command is `npx wrangler d1 execute meridian-etf --remote --json --command <sql>` — exact argv, sql = rendered text', () => {
  const s = sandbox({ responses: [d1([], 40)] });
  const r = s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51)])));
  assert.equal(r.code, 0, r.err);
  const calls = s.calls();
  assert.equal(calls.length, 1);
  const sql = render(fs.readFileSync(path.join(REPO, KIT, 'statements/changes.sql'), 'utf8'), ['S000006410', '2026-06', '2026-03', 20001, 20000, 40001, 40000]);
  assert.deepEqual(calls[0], ['wrangler', 'd1', 'execute', 'meridian-etf', '--remote', '--json', '--command', sql]);
  assert.deepEqual(wranglerArgv('X'), ['wrangler', 'd1', 'execute', 'meridian-etf', '--remote', '--json', '--command', 'X']);
  assert.equal(s.ledgerRecs()[0].sha256, sha256(sql));
});

test('transport: no tool source contains the import-API flag, and there is exactly one spawn site (npx, or the test double)', () => {
  const flag = ['--', 'file'].join('');
  for (const f of ['d1m.mjs', 'render.mjs', 'tree.mjs']) assert.ok(!fs.readFileSync(path.join(TOOL, f), 'utf8').includes(flag), `${f} mentions ${flag}`);
  const src = fs.readFileSync(D1M, 'utf8');
  assert.equal(src.match(/spawnSync\(/g).length, 1);
  assert.match(src, /const exe = process\.env\.D1M_TEST_WRANGLER \|\| 'npx';/);
  assert.ok(!/\bexec(Sync)?\(|execFile|\bfork\(/.test(src), 'no other child-process call');
  // D-8: the spawn site is called with exactly two argv shapes — the measurement and the local --version
  assert.deepEqual(src.match(/spawnWrangler\([^)]*\)/g).filter((x) => !x.startsWith('spawnWrangler(argv')).sort(), ['spawnWrangler(VERSION_ARGV, { env: { ...process.env, npm_config_offline: \'true\', WRANGLER_SEND_METRICS: \'false\' }, timeout: 30000 })', 'spawnWrangler(wranglerArgv(sql)'].sort());
  assert.deepEqual(VERSION_ARGV, ['--no', 'wrangler', '--version']);
});

test('transport: one statement per call — a ; before the end, or a second statement, is refused (a trailing ; is fine)', () => {
  assert.throws(() => checkReadOnlySingle('SELECT 1; SELECT 2', 'query'), /more than one statement/);
  assert.throws(() => checkReadOnlySingle('SELECT 1 ; ', 'query') && checkReadOnlySingle('SELECT 1; --x\nSELECT 2', 'query'), /more than one statement/);
  assert.ok(checkReadOnlySingle('SELECT 1;\n', 'query'));
  assert.ok(checkReadOnlySingle("SELECT 'a;b' AS x", 'query'), 'a ; inside a literal is not a separator');
  const s = sandbox({ responses: [d1([], 1)] });
  const r = s.run(s.plan(basePlan([{ id: 'X', kind: 'query', statement: 'two-statements', params: [], budget: 10 }], { kit: TKIT })));
  assert.equal(r.code, 2);
  assert.match(r.err, /more than one statement/);
  assert.equal(s.calls().length, 0, 'refused before any call');
});

test('transport: read-only — only SELECT, WITH or EXPLAIN QUERY PLAN; any write/schema/transaction keyword is refused', () => {
  for (const bad of ['DELETE FROM t', 'INSERT INTO t VALUES (1)', 'WITH x AS (SELECT 1) UPDATE t SET a = 1', 'PRAGMA table_info(t)', 'REPLACE INTO t VALUES (1)',
    'SELECT 1 FROM t RETURNING 1', 'CREATE TABLE t (a)', 'ATTACH DATABASE \'x\' AS y', 'VALUES (1)']) {
    assert.throws(() => checkReadOnlySingle(bad, 'query'), /refused/, bad);
  }
  assert.throws(() => checkReadOnlySingle('EXPLAIN SELECT 1', 'explain'), /EXPLAIN QUERY PLAN/);
  assert.throws(() => checkReadOnlySingle('EXPLAIN QUERY PLAN DELETE FROM t', 'explain'), /SELECT or WITH/);
  assert.throws(() => checkReadOnlySingle('EXPLAIN QUERY PLAN SELECT 1', 'query'), /not SELECT or WITH/);
  assert.ok(checkReadOnlySingle("SELECT replace(a, 'x', '') FROM t WHERE b = 'DELETE'", 'query'), 'replace() and words inside literals are fine');
  for (const st of ['delete', 'with-update']) {
    const s = sandbox({ responses: [d1([], 1)] });
    const r = s.run(s.plan(basePlan([{ id: 'X', kind: 'query', statement: st, params: st === 'delete' ? ['S'] : [], budget: 10 }], { kit: TKIT })));
    assert.equal(r.code, 2, st);
    assert.match(r.err, /refused/);
    assert.equal(s.calls().length, 0);
  }
});

// =====================================================================================================================
// Rendering (shared with the kit)
// =====================================================================================================================
test('render: ?N and bare ? (SQLite numbering), quoting, and text inside literals/comments untouched', () => {
  assert.equal(render('SELECT ?2, ?, ?1', ['a', 'b', 'c']), "SELECT 'b', 'c', 'a'", 'bare ? after ?2 is ?3');
  assert.equal(render('SELECT ? , ?', ['x', 7]), "SELECT 'x' , 7");
  assert.equal(render("SELECT ?1 AS a, ? AS b, '?' AS c -- ? in a comment", ["O'Neil", 2]), "SELECT 'O''Neil' AS a, 2 AS b, '?' AS c -- ? in a comment");
  assert.equal(lit("it's"), "'it''s'");
  assert.throws(() => lit(NaN), /finite/);
  assert.throws(() => lit(null), /cannot be a literal/);
  assert.throws(() => lit(true), /cannot be a literal/);
  const st = fs.readFileSync(path.join(REPO, KIT, 'statements/resolve-months.sql'), 'utf8');
  assert.equal(placeholders(st).length, 2, 'COMPLETE_MONTHS_SQL uses two bare ?');
  const out = render(st, ['S000006410', 2]);
  assert.match(out, /s\.series_id = 'S000006410'/);
  assert.match(out, /LIMIT 2$/);
});

test('render: refuses any leftover placeholder, a missing or unused parameter, and named placeholders', () => {
  assert.throws(() => render('SELECT ?, ?', ['a']), /no parameter for \?2/);
  assert.throws(() => render('SELECT ?3', ['a', 'b']), /no parameter for \?3/);
  assert.throws(() => render('SELECT ?1', ['a', 'b']), /parameter 2 .* is not used/);
  assert.throws(() => render('SELECT :name', []), /named placeholder/);
  assert.throws(() => render('SELECT @x, $y', []), /named placeholder/);
  assert.deepEqual(placeholders("SELECT '?', \"?\", [?], `?` -- ?\n /* ? */"), []);
  assert.deepEqual(placeholders('SELECT ?, ?7, :a'), ['?', '?7', ':a']);
  assert.throws(() => tokenize("SELECT 'open"), /unterminated/);
});

test('D-5: lit refuses negative numbers; render refuses a placeholder directly after an identifier character (review F-5)', () => {
  assert.throws(() => lit(-1), /negative/);
  assert.throws(() => lit(-0.5), /negative/);
  assert.equal(lit(0), '0');
  assert.throws(() => render('SELECT 1 -?1 AS a, 2 AS b', [-1]), /negative/, 'the `--1` comment break-out');
  assert.equal(render('SELECT 1 -?1 AS a', [1]), 'SELECT 1 -1 AS a', 'a positive number after - is an ordinary minus');
  assert.throws(() => render('SELECT X?1', ['41']), /directly after an identifier character/, "X?1 → BLOB literal X'41'");
  for (const bad of ['SELECT a?1', 'SELECT 1?1', 'SELECT _?', 'SELECT $?1']) assert.throws(() => render(bad, ['x']), /directly after an identifier character/, bad);
  for (const ok of ['SELECT (?1)', 'SELECT a = ?1', 'SELECT a=?1', 'SELECT f(?1)', 'SELECT ?1 + 1', "SELECT 'x'||?1"]) assert.ok(render(ok, ['x']), ok);
  const s = sandbox({ responses: [d1([], 1)] });
  const r = s.run(s.plan(basePlan([{ ...changesStep('A', 3000, 51), params: ['S000006410', '2026-06', '2026-03', -1, 20000, 40001, 40000] }])));
  assert.equal(r.code, 2);
  assert.match(r.err, /negative/);
  assert.equal(s.calls().length, 0, 'refused before any call');
});

test('render: re-checks that the output is the statement with only the literals substituted', () => {
  const st = 'SELECT a FROM t WHERE b = ?1 AND c = ?';
  const out = render(st, ['x', 3]);
  assert.ok(checkRendered(st, ['x', 3], out));
  assert.throws(() => checkRendered(st, ['x', 3], out.replace('SELECT a', 'SELECT z')), /differs/);
  assert.throws(() => checkRendered(st, ['x', 3], out.replace("'x'", "'y'")), /differs/);
  assert.throws(() => checkRendered(st, ['x', 3], `${out} OR 1=1`), /extra content/);
});

test('render: the tool renders the kit\'s committed rendered files byte for byte (same renderer, no drift)', () => {
  const ladder = JSON.parse(fs.readFileSync(path.join(REPO, KIT, 'ladder.json'), 'utf8'));
  let n = 0;
  for (const r of ladder.ladder) {
    if (r.unresolved) continue;
    const body = render(fs.readFileSync(path.join(REPO, KIT, 'statements', `${r.statement}.sql`), 'utf8'), r.params);
    assert.equal(fs.readFileSync(path.join(REPO, KIT, 'rendered', `${r.step}.sql`), 'utf8'), `${body};\n`, r.step);
    assert.equal(fs.readFileSync(path.join(REPO, KIT, 'rendered', `${r.step}.explain.sql`), 'utf8'), `EXPLAIN QUERY PLAN ${body};\n`, r.step);
    n++;
  }
  assert.ok(n >= 20);
});

// =====================================================================================================================
// Gates before each call
// =====================================================================================================================
test('gate: CLOUDFLARE_ACCOUNT_ID must be set (a stop, before any call)', () => {
  const s = sandbox({ responses: [d1([], 1)], env: { CLOUDFLARE_ACCOUNT_ID: undefined } });
  const r = s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51)])));
  assert.equal(r.code, 3);
  assert.match(r.err, /^STOP: C1-changes: CLOUDFLARE_ACCOUNT_ID is not set/m);
  assert.equal(s.calls().length, 0);
});

test('gate: the window — not Sunday, not 04:00–05:00, 05:50–07:10, 11:40–12:10, 17:40–18:10 or 23:50–00:10Z', () => {
  const at = (t) => blockedWindow(new Date(t));
  assert.match(at('2026-12-20T09:00:00Z'), /Sunday/);
  for (const t of ['04:00', '04:59', '05:50', '07:09', '11:40', '12:09', '17:40', '18:09', '23:50', '23:59', '00:00', '00:09']) assert.ok(at(`2026-12-17T${t}:30Z`), t);
  for (const t of ['03:59', '05:00', '05:49', '07:10', '11:39', '12:10', '17:39', '18:10', '23:49', '00:10', '08:00', '21:00']) assert.equal(at(`2026-12-17T${t}:00Z`), null, t);
  const s = sandbox({ responses: [d1([], 1)], now: '2026-12-17T06:30:00Z' });
  const r = s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51)])));
  assert.equal(r.code, 3);
  assert.match(r.err, /window — .* inside 05:50–07:10Z/);
  assert.equal(s.calls().length, 0);
  const s2 = sandbox({ responses: [d1([], 1)], now: '2026-12-20T09:00:00Z', d1today: { ok: true, date: '2026-12-20', rowsRead: 1 } });
  assert.match(s2.run(s2.plan(basePlan([changesStep('C1-changes', 3000, 51)]))).err, /Sunday/);
  assert.equal(s2.calls().length, 0);
});

test('D-6: a call may not start within 180 s (the wrangler timeout) of a blocked window (review F-8)', () => {
  const at = (t) => blockedWindowAhead(new Date(t));
  assert.equal(at('2026-12-17T05:46:59Z'), null, '05:46:59 + 180 s = 05:49:59');
  assert.match(at('2026-12-17T05:47:00Z'), /180 s before a blocked window \(05:50–07:10Z\)/);
  assert.match(at('2026-12-17T05:49:59Z'), /before a blocked window/);
  assert.match(at('2026-12-17T03:58:00Z'), /04:00–05:00Z/);
  assert.match(at('2026-12-19T23:47:30Z'), /23:50–00:10Z/);
  assert.match(at('2026-12-17T06:00:00Z'), /inside 05:50–07:10Z/);
  for (const t of ['07:10', '05:00', '12:10', '18:10', '00:10', '08:00', '11:36', '17:36']) assert.equal(at(`2026-12-17T${t}:00Z`), null, t);
  for (const t of ['11:37', '17:37', '23:47', '03:57']) assert.ok(at(`2026-12-17T${t}:00Z`), t);
  const s = sandbox({ responses: [d1([], 1)], now: '2026-12-17T05:48:00Z' });
  const r = s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51)])));
  assert.equal(r.code, 3);
  assert.match(r.err, /C1-changes: window — 2026-12-17T05:48:00\.000Z is 120 s before a blocked window \(05:50–07:10Z\)/);
  assert.equal(s.calls().length, 0);
});

test('D-6: every query rung of a statement with more than one rung must have rows_in (review F-6); look-ups and picks are not rungs', () => {
  assert.throws(() => validatePlan(basePlan([changesStep('C1', 3000, 51), { ...changesStep('C2', 30000, 500), rows_in: undefined }])), /statement changes has 2 rungs; C2 has no rows_in/);
  const s = sandbox({ responses: [d1([], 51), d1([], 1020)] });
  const bare = { ...changesStep('C2', 30000, 1), rows_in: undefined };
  delete bare.rows_in;
  const r = s.run(s.plan(basePlan([changesStep('C1', 3000, 51), bare])));
  assert.equal(r.code, 2);
  assert.match(r.err, /^REFUSED: plan: statement changes has 2 rungs; C2 has no rows_in/m);
  assert.equal(s.calls().length, 0, 'the review\'s 20× jump can no longer run');
  // one rung alone may omit rows_in; month look-ups (months_as) and picks are not rungs
  assert.ok(validatePlan(basePlan([{ ...cfund('B', 3000, 1) , rows_in: undefined }])));
  assert.ok(validatePlan(basePlan([{ id: 'R-a', kind: 'query', statement: 'resolve-months', params: ['S1', 2], budget: 50, months_as: 'a' },
    { id: 'R-b', kind: 'query', statement: 'resolve-months', params: ['S2', 2], budget: 50, months_as: 'b' }])));
  for (const name of ['day1', 'day2', 'exposure']) assert.ok(validatePlan(JSON.parse(fs.readFileSync(path.join(TOOL, `plans/${name}.json`), 'utf8'))), name);
});

test('F-10: step ids that differ only in case are refused (out/<id>.json is on a case-insensitive disk)', () => {
  assert.throws(() => validatePlan(basePlan([changesStep('C1-changes', 3000, 51), cfund('c1-CHANGES', 3000, 25)])), /appears twice \(ids are compared ignoring case\)/);
  const s = sandbox({ responses: [d1([], 1)] });
  assert.equal(s.run(s.plan(basePlan([changesStep('A', 3000, 51), cfund('a', 3000, 25)]))).code, 2);
  assert.equal(s.calls().length, 0);
});

test('gate: d1-today must be below the plan\'s threshold (and a usable reading for today)', () => {
  for (const [d1today, re] of [[{ ok: true, date: '2026-12-17', rowsRead: 2500000 }, /rowsRead 2500000 ≥ 2500000/],
    [{ ok: true, date: '2026-12-16', rowsRead: 1 }, /d1-today is for 2026-12-16/], [{ ok: false, error: 'x' }, /not usable/]]) {
    const s = sandbox({ responses: [d1([], 1)], d1today });
    const r = s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51)])));
    assert.equal(r.code, 3);
    assert.match(r.err, re);
    assert.equal(s.calls().length, 0);
  }
  // a step may set a lower threshold (Exposure E1: < 2.0M)
  const s = sandbox({ responses: [d1([], 1)], d1today: { ok: true, date: '2026-12-17', rowsRead: 2100000 } });
  const r = s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51, { d1_today_max_rows_read: 2000000 })])));
  assert.match(r.err, /≥ 2000000/);
});

test('gate: spent today + budget ≤ day cap', () => {
  const s = sandbox({ responses: [d1([], 600), d1([], 1)] });
  const r = s.run(s.plan(basePlan([changesStep('A', 1000, 51), cfund('B', 500, 25)], { day_cap_rows: 1000 })));
  assert.equal(r.code, 3);
  assert.match(r.err, /B: spent 600 \+ budget 500 > day cap 1000/);
  assert.equal(s.calls().length, 1);
});

test('gate: projection = previous rung ratio × rows_in (first rung: its budget); projection > budget stops before the call', () => {
  const s = sandbox({ responses: [d1([], 102), d1([], 1)] });   // ratio 102/51 = 2.0
  const r = s.run(s.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 900, 500)])));
  assert.equal(r.code, 3);
  assert.match(r.err, /C2: projection 1000 \(C1 ratio 2\.0000 × rows_in 500\) > budget 900/);
  assert.equal(s.calls().length, 1);
  const rec = s.ledgerRecs()[0];
  assert.equal(rec.projection, 3000);
  assert.equal(rec.projection_basis, 'budget (no previous rung)');
});

test('gate: rows_in ≤ 10 × the previous rung', () => {
  const s = sandbox({ responses: [d1([], 51), d1([], 1)] });
  const r = s.run(s.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 30000, 511)])));
  assert.equal(r.code, 3);
  assert.match(r.err, /C2: rows_in 511 > 10 × previous rung C1 \(51\)/);
  assert.equal(s.calls().length, 1);
});

test('gate: a "largest" rung runs only after the ratio held on two rungs in a row', () => {
  const s = sandbox({ responses: [d1([], 51), d1([], 500), d1([], 1)] });
  const r = s.run(s.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 3000, 500), changesStep('C5', 30000, 5000, { largest: true })])));
  assert.equal(r.code, 3);
  assert.match(r.err, /C5: largest rung — the ratio has not held on two rungs in a row \(2 rung\(s\) measured\)/);
  assert.equal(s.calls().length, 2);
  const ok = sandbox({ responses: [d1([], 51), d1([], 500), d1([], 5000), d1([], 40000)] });
  const r2 = ok.run(ok.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 3000, 500), changesStep('C3', 30000, 5000), changesStep('C5', 300000, 40000, { largest: true })])));
  assert.equal(r2.code, 0, r2.err);
  assert.equal(ok.calls().length, 4);
});

test('gate: never re-run a step id that is in the ledger — across runs, and after a crash (attempt recorded, no result)', () => {
  const s = sandbox({ responses: [d1([], 40), d1([], 40)] });
  const p = s.plan(basePlan([changesStep('C1-changes', 3000, 51)]));
  assert.equal(s.run(p).code, 0);
  const r = s.run(p);
  assert.equal(r.code, 3);
  assert.match(r.err, /C1-changes: step id is already in the ledger — never re-run a step/);
  assert.equal(s.calls().length, 1);
  // a crash between the attempt line and the result line still blocks a re-run
  const c = sandbox({ responses: [d1([], 40)] });
  fs.mkdirSync(c.ledger, { recursive: true });
  fs.writeFileSync(path.join(c.ledger, 'attempts.jsonl'), `${JSON.stringify({ run_id: 'old', step: 'C1-changes', t: THU })}\n`);
  assert.match(c.run(c.plan(basePlan([changesStep('C1-changes', 3000, 51)]))).err, /already in the ledger/);
  assert.equal(c.calls().length, 0);
});

// =====================================================================================================================
// Stops after each call (exit non-zero at once; nothing after the stop is called)
// =====================================================================================================================
test('stop: a wrangler error (non-zero exit / not JSON) or a D1 error stops at once', () => {
  for (const [resp, re] of [[{ raw: '', exit: 1, stderr: 'Authentication error' }, /wrangler exited 1: Authentication error/],
    [{ raw: 'not json' }, /not JSON/], [{ json: [{ success: false, error: 'D1_ERROR: no such column' }] }, /D1 error: .*no such column/],
    [{ json: [d1([], 1).json[0], d1([], 1).json[0]] }, /not exactly one result/], [{ json: [{ success: true, results: [] }] }, /no meta/]]) {
    const s = sandbox({ responses: [resp, d1([], 1)] });
    const r = s.run(s.plan(basePlan([changesStep('A', 3000, 51), cfund('B', 3000, 25)])));
    assert.equal(r.code, 3, JSON.stringify(resp));
    assert.match(r.err, re);
    assert.equal(s.calls().length, 1, 'B is never called');
    const rec = s.ledgerRecs()[0];
    assert.ok(rec.error && rec.stop, 'the failed call is in the ledger');
    assert.equal(s.summary().status, 'stopped');
  }
});

test('stop: rows_written > 0 (or changes / changed_db) stops at once', () => {
  for (const extra of [{ rows_written: 1 }, { changes: 1 }, { changed_db: true }]) {
    const s = sandbox({ responses: [d1([], 10, extra), d1([], 1)] });
    const r = s.run(s.plan(basePlan([changesStep('A', 3000, 51), cfund('B', 3000, 25)])));
    assert.equal(r.code, 3);
    assert.match(r.err, /a measurement must write nothing/);
    assert.equal(s.calls().length, 1);
  }
});

test('stop: rows_read > 2 × budget', () => {
  const s = sandbox({ responses: [d1([], 6001), d1([], 1)] });
  const r = s.run(s.plan(basePlan([changesStep('A', 3000, 51), cfund('B', 3000, 25)])));
  assert.equal(r.code, 3);
  assert.match(r.err, /rows_read 6001 > 2 × budget 3000/);
  assert.equal(s.calls().length, 1);
  // an explain step has budget 0: any rows read stops
  const e = sandbox({ responses: [{ json: [{ ...PLANS['C1-changes'][0], meta: { ...PLANS['C1-changes'][0].meta, rows_read: 1 } }] }] });
  assert.match(e.run(e.plan(basePlan([{ id: 'M0', kind: 'explain', statement: 'changes', params: ['S000006410', '2026-06', '2026-03', 20001, 20000, 40001, 40000], budget: 0 }]))).err, /rows_read 1 > 2 × budget 0/);
});

test('stop: ratio rising > 1.5× from one rung to the next (super-linear) — linear passes', () => {
  // linear: 1.0 per row in at every rung
  const lin = sandbox({ responses: [d1([], 51), d1([], 500), d1([], 2475)] });
  const r1 = lin.run(lin.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 30000, 500), changesStep('C3', 150000, 2475)])));
  assert.equal(r1.code, 0, r1.err);
  assert.deepEqual(lin.summary().ratios.changes.map((x) => x.ratio), [1, 1, 1]);
  // super-linear: (a + b)²/2 rows
  const sup = sandbox({ responses: [d1([], 1300), d1([], 125000), d1([], 1)] });
  const r2 = sup.run(sup.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 300000, 500), changesStep('C3', 3000000, 2475)], { day_cap_rows: 5000000 })));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /C2: ratio 250\.0000 rose > 1\.5× from C1 \(25\.4902\)/);
  assert.equal(sup.calls().length, 2);
  // a plan stop rule: C1-changes ≥ ½(a + b)²
  const h = sandbox({ responses: [d1([], 1301), d1([], 1)] });
  assert.match(h.run(h.plan(basePlan([changesStep('C1', 3000, 51, { stop_at_rows_read: 1301 }), cfund('B', 3000, 25)]))).err, /rows_read 1301 ≥ stop_at_rows_read 1301/);
  assert.equal(h.calls().length, 1);
});

test('stop: M-S1 plan rule hit (recorded D1 plan of H1: SCAN x -> SCAN prv_c) — the shipped plans pass the exemption list', () => {
  const m0 = (id, st, params, extra = {}) => ({ id, kind: 'explain', statement: st, params, budget: 0, ...extra });
  const P7 = ['S000006410', '2026-06', '2026-03', 20001, 20000, 40001, 40000];
  const ok = sandbox({ responses: [explain('C1-changes'), explain('C1-overlap'), explain('C1-compare-fund'), explain('C1-compare-pair')] });
  const r = ok.run(ok.plan(basePlan([m0('M0-a', 'changes', P7), m0('M0-b', 'overlap', ['S000006410', '2026-06', 'S000006410', '2026-03', 20001, 20000, 40001, 40000]),
    m0('M0-c', 'compare-fund', ['S000006410', '2026-06', 20001, 20000]), m0('M0-d', 'compare-pair', ['S000006410', '2026-06', 'S000006410', '2026-03', 20001, 20000, 40001, 40000])])));
  assert.equal(r.code, 0, r.err);
  assert.deepEqual(ok.ledgerRecs().map((x) => x.m_s1), [[], [], [], []]);
  const hit = sandbox({ responses: [explain('C1-changes-h1-inlined'), explain('C1-changes')] });
  const r2 = hit.run(hit.plan(basePlan([m0('M0-h1', 'changes-h1-inlined', P7), m0('M0-a', 'changes', P7)])));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /M-S1: inner-loop SCAN not on the exemption list: SCAN x -> SCAN prv_c LEFT-JOIN/);
  assert.equal(hit.calls().length, 1);
  // forbidden nodes
  const n = planNodes([{ id: 1, parent: 0, detail: 'SCAN fund_holdings_monthly' }, { id: 2, parent: 0, detail: 'CORRELATED SCALAR SUBQUERY 3' }, { id: 3, parent: 2, detail: 'SEARCH f USING COVERING INDEX idx_holdings_status_series_month (x=?)' }]);
  assert.equal(mS1(n, MS1).length, 2);
  assert.equal(mS1(n, { ...MS1, correlated_allow: ['idx_holdings_status_series_month'] }).length, 1, 'the exposure lm probe exemption');
});

test('stop: plan trees — tree text reproduces the MEASURE v2 sha256s; a changed tree stops; Bloom-only differences pass the baseline-text check', () => {
  const t = (k) => planNodes(PLANS[k][0].results);
  assert.equal(treeSha(t('C1-changes')), V2_TREE.changes);
  assert.equal(treeSha(t('C1-changes-h1-inlined')), V2_TREE['changes-h1']);
  assert.equal(treeSha(t('C1-overlap')), V2_TREE.overlap);
  assert.equal(treeSha(t('C1-compare-fund')), V2_TREE['compare-fund']);
  assert.equal(treeSha(t('C1-compare-pair')), V2_TREE['compare-pair']);
  // Bloom-only: the baseline has no BLOOM FILTER notes (as the local plans had fewer) — no difference
  const text = treeText(t('C1-changes'));
  assert.ok(/BLOOM FILTER/.test(text));
  const noBloom = text.split('\n').filter((l) => !/BLOOM FILTER/.test(l)).join('\n');
  assert.deepEqual(compareBaseline(t('C1-changes'), noBloom), []);
  assert.ok(compareBaseline(t('C1-changes'), noBloom.replace('SEARCH prv_c USING AUTOMATIC', 'SCAN prv_c USING AUTOMATIC')).length > 0, 'a loop change is a difference');
  // through the CLI
  const P7 = ['S000006410', '2026-06', '2026-03', 20001, 20000, 40001, 40000];
  const step = (extra) => ({ id: 'M0', kind: 'explain', statement: 'changes', params: P7, budget: 0, ...extra });
  const a = sandbox({ responses: [explain('C1-changes')] });
  assert.equal(a.run(a.plan(basePlan([step({ baseline_tree_sha256: V2_TREE.changes, baseline_tree: noBloom })]))).code, 0);
  assert.equal(a.ledgerRecs()[0].tree_sha256, V2_TREE.changes);
  assert.ok(fs.existsSync(path.join(a.ledger, 'out/M0.tree.txt')));
  const b = sandbox({ responses: [explain('C1-changes')] });
  assert.match(b.run(b.plan(basePlan([step({ baseline_tree_sha256: V2_TREE.overlap })]))).err, /plan tree 0ec4d08af50c285c… ≠ baseline 32f0403164c3fc7e…/);
  const c = sandbox({ responses: [explain('C1-changes')] });
  assert.match(c.run(c.plan(basePlan([step({ baseline_tree: noBloom.replace('SCAN x', 'SCAN y') })]))).err, /differs from the baseline tree/);
});

test('D-7: Exposure M-S1 catches aliased fund_holdings_monthly scans through the statement\'s alias map — local exposure plan (review F-7)', async () => {
  const { buildFixture } = await import(pathToFileURL(path.join(REPO, 'App/ETF Refresh/tests/fixtures/etf-changes/fixture.mjs')).href);
  const exposure = JSON.parse(fs.readFileSync(path.join(TOOL, 'plans/exposure.json'), 'utf8'));
  const sql = fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-stock.sql'), 'utf8');
  const P5 = ['NVDA', '%NVDA%', 50, 1000, 13000];
  const amap = aliasMap(sql);
  for (const a of ['c', 'f', 'h', 't', 'x', 'y', 'z']) assert.deepEqual([...amap.get(a)], ['fund_holdings_monthly'], a);
  assert.deepEqual([...amap.get('s')], ['fund_snapshot_monthly']);
  assert.ok(!amap.has('hit') && !amap.has('WHERE') && !amap.has('CROSS'), 'CTE names and keywords are not aliases');
  const eqp = (drop) => {
    const db = buildFixture(':memory:', { only: [] });
    if (drop.length) db.exec('PRAGMA automatic_index = OFF');
    for (const d of drop) db.exec(`DROP INDEX ${d}`);
    return db.prepare(`EXPLAIN QUERY PLAN ${sql}`).all(...P5).map((r) => ({ id: r.id, parent: r.parent, notused: 0, detail: r.detail }));
  };
  // the local plan on the live index set: every holdings access is an index SEARCH under its alias → no hit
  const live = planNodes(eqp([]));
  assert.ok(live.some((n) => /^SEARCH h USING INDEX idx_holdings_series_month/.test(n.text)), 'aliased: SEARCH h, not SEARCH fund_holdings_monthly');
  assert.deepEqual(mS1(live, exposure.m_s1, sql), []);
  // the same statement with the holdings indexes gone: SQLite prints SCAN h / SCAN c / SCAN z / SCAN f EXISTS
  const bad = eqp(['idx_holdings_series_month', 'idx_holdings_month', 'idx_holdings_status_series_month', 'idx_holdings_cusip']);
  const nodes = planNodes(bad);
  assert.ok(nodes.some((n) => n.text === 'SCAN h') && !nodes.some((n) => n.text.includes('fund_holdings_monthly')), 'the scans carry only the alias');
  const forbidHits = (h) => h.filter((x) => x.startsWith('forbidden "SCAN fund_holdings_monthly"'));
  assert.deepEqual(forbidHits(mS1(nodes, exposure.m_s1)), [], 'without the statement (the 69014a0 check) no forbid hit — the hole');
  const hits = forbidHits(mS1(nodes, exposure.m_s1, sql));
  for (const a of ['f', 'h', 'c', 'z']) assert.ok(hits.some((x) => x.includes(`(${a} = fund_holdings_monthly in the statement)`)), a);
  // an OUTER aliased scan alone (which the inner-loop rule ignores) is caught too
  const outer = planNodes([{ id: 1, parent: 0, detail: 'SCAN h' }, { id: 2, parent: 0, detail: 'SEARCH m USING INDEX sqlite_autoindex_etf_master_1 (ticker=?)' }]);
  assert.deepEqual(mS1(outer, exposure.m_s1), []);
  assert.equal(forbidHits(mS1(outer, exposure.m_s1, sql)).length, 1);
  // through the CLI: an explain step of the exposure statement whose D1 plan scans h stops on M-S1
  const s = sandbox({ responses: [{ json: [{ results: bad, success: true, meta: { rows_read: 0, rows_written: 0, changes: 0, changed_db: false, duration: 1 } }] }] });
  const r = s.run(s.plan(basePlan([{ id: 'M0-E1', kind: 'explain', statement: 'exposure-stock', params: P5, budget: 0 }], { m_s1: exposure.m_s1 })));
  assert.equal(r.code, 3);
  assert.match(r.err, /M-S1: forbidden "SCAN fund_holdings_monthly": SCAN f EXISTS \(f = fund_holdings_monthly in the statement\)/);
  assert.match(r.err, /SCAN h \(h = fund_holdings_monthly in the statement\)/);
  // day 1 is unchanged: its statements alias only CTEs, and the shipped plans still pass
  for (const st of ['changes', 'overlap', 'compare-fund', 'compare-pair']) {
    const m = aliasMap(fs.readFileSync(path.join(REPO, KIT, `statements/${st}.sql`), 'utf8'));
    assert.ok(![...m.values()].some((set) => set.has('fund_holdings_monthly')), st);
  }
});

test('D-8: a sha stop says whether it was Bloom-only (baseline_tree text carried on every day-1 M0 step)', () => {
  const t = (k) => planNodes(PLANS[k][0].results);
  const P7 = ['S000006410', '2026-06', '2026-03', 20001, 20000, 40001, 40000];
  const text = treeText(t('C1-changes'));
  // D1 adds one BLOOM FILTER note the baseline did not have: sha differs, text (Bloom ignored) equal → "Bloom-only"
  const bloomy = JSON.parse(JSON.stringify(PLANS['C1-changes']));
  const r0 = bloomy[0].results;
  const parentOfBloom = r0.find((x) => /^BLOOM FILTER/.test(x.detail)).parent;
  r0.push({ id: 99999, parent: parentOfBloom, notused: 0, detail: 'BLOOM FILTER ON extra (k=?)' });
  const a = sandbox({ responses: [{ json: bloomy }] });
  const ra = a.run(a.plan(basePlan([{ id: 'M0', kind: 'explain', statement: 'changes', params: P7, budget: 0, baseline_tree: text, baseline_tree_sha256: V2_TREE.changes }])));
  assert.equal(ra.code, 3);
  assert.match(ra.err, /plan tree [0-9a-f]{16}… ≠ baseline 0ec4d08af50c285c… \(Bloom-only: the tree text equals the baseline with BLOOM FILTER notes ignored\)/);
  assert.ok(!/differs from the baseline tree/.test(ra.err));
  assert.equal(a.ledgerRecs()[0].baseline_diffs, 0);
  assert.equal(a.ledgerRecs()[0].bloom_only, true);
  // a real loop change: not Bloom-only, and the first differing line is named
  const b = sandbox({ responses: [explain('C1-changes')] });
  const rb = b.run(b.plan(basePlan([{ id: 'M0', kind: 'explain', statement: 'changes', params: P7, budget: 0, baseline_tree: text.replace('SEARCH prv_c USING AUTOMATIC', 'SCAN prv_c USING AUTOMATIC'), baseline_tree_sha256: V2_TREE.overlap }])));
  assert.match(rb.err, /\(not Bloom-only: see the baseline-tree difference\) \| plan differs from the baseline tree/);
  assert.equal(b.ledgerRecs()[0].bloom_only, false);
  // day1.json: all 8 M0 steps carry the v2 tree text, and its sha256 is the step's baseline sha (C3 = C1)
  const plan = JSON.parse(fs.readFileSync(path.join(TOOL, 'plans/day1.json'), 'utf8'));
  const m0 = plan.steps.filter((x) => x.kind === 'explain');
  assert.equal(m0.length, 8);
  for (const st of m0) {
    assert.equal(typeof st.baseline_tree, 'string', st.id);
    assert.equal(sha256(st.baseline_tree), st.baseline_tree_sha256, st.id);
    assert.equal(st.baseline_tree, treeText(t(`C1-${st.statement}`)), st.id);
  }
});

test('D-8 / F-9: the ledger and the summary record `wrangler --version`, read once per run, offline; "unknown" when it cannot be read', () => {
  const s = sandbox({ responses: [d1([], 40), d1([], 20)] });
  const r = s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51), cfund('C1-compare-fund', 3000, 25)])));
  assert.equal(r.code, 0, r.err);
  const v = s.versionCalls();
  assert.equal(v.length, 1, 'once per run');
  assert.deepEqual(v[0], { argv: ['--no', 'wrangler', '--version'], offline: 'true' });
  assert.equal(s.calls().length, 2, '--version is not a D1 call');
  assert.ok(s.ledgerRecs().every((x) => x.wrangler_version === '9.99.0-test'));
  assert.equal(s.summary().wrangler_version, '9.99.0-test');
  const f = sandbox({ responses: [d1([], 40)], env: { FAKE_WRANGLER_VERSION: 'fail' } });
  assert.equal(f.run(f.plan(basePlan([changesStep('C1-changes', 3000, 51)]))).code, 0);
  assert.equal(f.ledgerRecs()[0].wrangler_version, 'unknown');
  assert.equal(f.summary().wrangler_version, 'unknown');
});

test('stop: any plan-file field it does not understand is refused before any call', () => {
  const s = sandbox({ responses: [d1([], 1)] });
  for (const p of [basePlan([changesStep('A', 3000, 51)], { extra: 1 }), basePlan([changesStep('A', 3000, 51, { budgets: 1 })]),
    basePlan([changesStep('A', 3000, 51)], { m_s1: { ...MS1, allow: [] } }),
    basePlan([{ id: 'R0', kind: 'query', statement: 'r0-pick', params: [], budget: 1600, pick: { name: 'c2', window: [150, 250], target_rows_in: 500, size: 1 } }]),
    basePlan([changesStep('A', 3000, { $: 'c9.rows_in' })]), basePlan([changesStep('A', 3000, { $: 'x', y: 1 })])]) {
    const r = s.run(s.plan(p));
    assert.equal(r.code, 2);
    assert.match(r.err, /^REFUSED: plan: (unknown field|.*refers to "c9"|.*reference)/m);
  }
  assert.equal(s.calls().length, 0);
  assert.throws(() => validatePlan(basePlan([changesStep('A', 3000, 51), changesStep('A', 3000, 51)])), /appears twice/);
  assert.throws(() => validatePlan(basePlan([changesStep('A', 3000, 51)], { kit: '../outside' })), /inside the repo/);
});

test('stop: test-only hooks are refused unless NODE_ENV=test (the shipped CLI never runs the fake)', () => {
  const s = sandbox({ responses: [d1([], 1)], env: { NODE_ENV: undefined } });
  const r = s.run(s.plan(basePlan([changesStep('A', 3000, 51)])));
  assert.equal(r.code, 2);
  assert.match(r.err, /refused — test-only hook\(s\) D1M_TEST_WRANGLER, D1M_TEST_D1_TODAY, D1M_TEST_NOW set without NODE_ENV=test/);
  assert.equal(s.calls().length, 0);
  const s2 = sandbox({ env: { NODE_ENV: 'production', D1M_TEST_D1_TODAY: undefined, D1M_TEST_NOW: undefined } });
  assert.match(s2.run(s2.plan(basePlan([changesStep('A', 3000, 51)]))).err, /D1M_TEST_WRANGLER set without NODE_ENV=test/);
});

// a PATH whose only `npx` is a shim that records it was spawned (stands in for the real transport; makes no call)
function npxShim(dir) {
  const bin = path.join(dir, 'shim-bin');
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, 'npx'), `#!/bin/sh\necho "$@" >> "${path.join(dir, 'npx-spawned.log')}"\necho '[]'\n`, { mode: 0o755 });
  return { PATH: `${bin}:${process.env.PATH}`, log: path.join(dir, 'npx-spawned.log') };
}

test('D-1: the test hooks are all set or none — clock + d1-today hooks without the wrangler hook → refused, 0 spawns (review F-1)', () => {
  for (const missing of [['D1M_TEST_WRANGLER'], ['D1M_TEST_NOW'], ['D1M_TEST_D1_TODAY'], ['D1M_TEST_WRANGLER', 'D1M_TEST_NOW']]) {
    const s = sandbox({ responses: [d1([], 1)] });
    const shim = npxShim(s.dir);
    s.env.PATH = shim.PATH;
    for (const k of missing) delete s.env[k];
    const r = s.run(s.plan(basePlan([changesStep('A', 3000, 51)])));
    assert.equal(r.code, 2, missing.join());
    assert.match(r.err, /^REFUSED: test-only hooks must be all set or none: .* set, .* not — refused/m);
    assert.ok(!fs.existsSync(shim.log), `${missing}: the real transport (npx) was never spawned`);
    assert.equal(s.calls().length, 0);
    assert.equal(s.versionCalls().length, 0, 'not even --version');
    assert.ok(!fs.existsSync(s.ledger), 'nothing written');
  }
  assert.throws(() => testHooks({ NODE_ENV: 'test', D1M_TEST_NOW: 'x', D1M_TEST_D1_TODAY: 'y' }), /all set or none/);
  assert.throws(() => testHooks({ NODE_ENV: 'test', D1M_TEST_NOW: '', D1M_TEST_D1_TODAY: 'y', D1M_TEST_WRANGLER: 'z' }), /must not be empty/);
  assert.throws(() => testHooks({ D1M_TEST_NOW: 'x', D1M_TEST_D1_TODAY: 'y', D1M_TEST_WRANGLER: 'z' }), /without NODE_ENV=test/);
  assert.deepEqual(testHooks({ NODE_ENV: 'test' }), []);
  assert.deepEqual(testHooks({}), []);
});

test('D-1: every ledger line and the summary record test_hooks and node_env', () => {
  const s = sandbox({ responses: [d1([], 40), d1([], 20)] });
  const r = s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51), cfund('C1-compare-fund', 3000, 25)])));
  assert.equal(r.code, 0, r.err);
  for (const rec of s.ledgerRecs()) {
    assert.deepEqual(rec.test_hooks, ['D1M_TEST_WRANGLER', 'D1M_TEST_D1_TODAY', 'D1M_TEST_NOW']);
    assert.equal(rec.node_env, 'test');
  }
  const sum = s.summary();
  assert.deepEqual(sum.test_hooks, ['D1M_TEST_WRANGLER', 'D1M_TEST_D1_TODAY', 'D1M_TEST_NOW']);
  assert.equal(sum.node_env, 'test');
  assert.match(r.out, /TEST HOOKS D1M_TEST_WRANGLER D1M_TEST_D1_TODAY D1M_TEST_NOW/);
});

// =====================================================================================================================
// Ledger and summary
// =====================================================================================================================
test('ledger: refused inside the repo (nothing created); outside it, one JSONL line per call with every field, plus a summary', () => {
  const inRepo = path.join(TOOL, 'ledger-should-not-exist');
  const s = sandbox({ responses: [d1([], 40), d1([], 20)] });
  const p = s.plan(basePlan([changesStep('C1-changes', 3000, 51), cfund('C1-compare-fund', 3000, 25)]));
  const r = s.run(p, ['--ledger', inRepo]);
  assert.equal(r.code, 2);
  assert.match(r.err, /inside the repo — refused/);
  assert.ok(!fs.existsSync(inRepo));
  assert.match(s.run(p, ['--ledger', path.join(REPO, 'App')]).err, /inside the repo/);
  const r2 = s.run(p);
  assert.equal(r2.code, 0, r2.err);
  const recs = s.ledgerRecs();
  assert.equal(recs.length, 2);
  for (const k of ['t_start', 't_end', 'step', 'file', 'sha256', 'statement_sha256', 'params', 'projection', 'rows_read', 'rows_written', 'duration_ms', 'running_total', 'd1_today_rows_read', 'budget', 'rows_in', 'ratio']) {
    assert.ok(k in recs[0], k);
  }
  assert.equal(recs[0].file, `${KIT}/statements/changes.sql`);
  assert.deepEqual([recs[0].running_total, recs[1].running_total], [40, 60]);
  assert.equal(recs[0].d1_today_rows_read, 50000);
  const sum = s.summary();
  assert.equal(sum.status, 'complete');
  assert.equal(sum.steps.length, 2);
  assert.deepEqual(Object.keys(sum.ratios).sort(), ['changes', 'compare-fund']);
});

const caseInsensitive = fs.existsSync(REPO.toUpperCase()) && fs.existsSync(REPO.toLowerCase());
test('D-2: a case-variant path inside the repo is refused and not created (realpathSync.native; review F-2)', { skip: !caseInsensitive && 'case-sensitive disk' }, () => {
  const base = path.basename(REPO);
  const variants = [path.join(path.dirname(REPO), base.toUpperCase(), 'tools', 'd1m-case-ledger'), path.join(path.dirname(REPO), base.toLowerCase(), 'TOOLS', 'd1m-case-ledger'),
    path.join(REPO.toLowerCase(), 'd1m-case-ledger')];
  for (const v of variants) {
    assert.notEqual(v.startsWith(REPO + path.sep), true, 'the variant differs from the repo path in case');
    assert.equal(insideRepo(v), true, v);
    const s = sandbox({ responses: [d1([], 1)] });
    const r = s.run(s.plan(basePlan([changesStep('A', 3000, 51)], { ledger: s.ledger })), ['--ledger', v]);
    assert.equal(r.code, 2);
    assert.match(r.err, /inside the repo — refused/);
    assert.ok(!fs.existsSync(path.join(REPO, 'tools', 'd1m-case-ledger')) && !fs.existsSync(path.join(REPO, 'd1m-case-ledger')), 'not created');
    assert.equal(s.calls().length, 0);
  }
  assert.throws(() => validatePlan(basePlan([changesStep('A', 3000, 51)], { ledger: variants[0] })), /"ledger" .* is inside the repo/);
});

test('D-3: the plan names one ledger; run refuses a different --ledger (0 calls, nothing created); every runnable plan uses the Main Lane path', () => {
  assert.equal(LEDGER_DIR, '/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger');
  for (const name of ['day1', 'day2', 'exposure']) assert.equal(JSON.parse(fs.readFileSync(path.join(TOOL, `plans/${name}.json`), 'utf8')).ledger, LEDGER_DIR, name);
  const s = sandbox({ responses: [d1([], 40), d1([], 40)] });
  const p = s.plan(basePlan([changesStep('C1-changes', 3000, 51)]));
  const other = path.join(s.dir, 'L2');
  const r = s.run(p, ['--ledger', other]);
  assert.equal(r.code, 2);
  assert.match(r.err, /--ledger .*L2 differs from the plan's ledger .* — refused/);
  assert.ok(!fs.existsSync(other), 'the other ledger is not created');
  assert.equal(s.calls().length, 0);
  // the same directory, spelled with a trailing slash, is the same ledger; it is created when missing
  assert.ok(!fs.existsSync(s.ledger));
  assert.equal(s.run(p, ['--ledger', `${s.ledger}/`]).code, 0);
  assert.ok(fs.existsSync(path.join(s.ledger, 'ledger.jsonl')));
  // the review's F-3 attack: a second run of the same step cannot escape the re-run guard through a fresh --ledger
  assert.equal(s.run(p, ['--ledger', other]).code, 2);
  assert.match(s.run(p).err, /already in the ledger/);
  assert.equal(s.calls().length, 1);
  // a plan without a ledger, or with a relative one, is refused
  const { ledger: _unused, ...noLedger } = basePlan([changesStep('A', 3000, 51)]);
  assert.throws(() => validatePlan(noLedger), /"ledger" \(an absolute directory outside the repo\) is required/);
  assert.throws(() => validatePlan({ ...noLedger, ledger: 'rel/dir' }), /"ledger" \(an absolute/);
});

// =====================================================================================================================
// Dependent steps: R0-style pick and R-style month look-up
// =====================================================================================================================
test('D-4: pick uses each series\' two newest months overall — an out-of-window newest month is not picked (review F-4)', () => {
  const rows = [
    { series_id: 'SX', report_month: '2026-06', holdings_count: 260 }, { series_id: 'SX', report_month: '2026-03', holdings_count: 200 },
    { series_id: 'SX', report_month: '2025-12', holdings_count: 210 },
  ];
  assert.equal(pickSeries(rows, { window: [150, 250], target_rows_in: 500, max_rows_in: 510 }), null, 'the old code picked ["2026-03","2025-12"]');
  const ok = [...rows, { series_id: 'SY', report_month: '2026-05', holdings_count: 200 }, { series_id: 'SY', report_month: '2026-02', holdings_count: 190 },
    { series_id: 'SY', report_month: '2025-11', holdings_count: 9000 }];
  assert.deepEqual(pickSeries(ok, { window: [150, 250], target_rows_in: 500, max_rows_in: 510 }), { series_id: 'SY', months: ['2026-05', '2026-02'], holdings: [200, 190], rows_in: 390 });
  // the second-newest out of the window also disqualifies
  assert.equal(pickSeries([{ series_id: 'SZ', report_month: '2026-06', holdings_count: 200 }, { series_id: 'SZ', report_month: '2026-03', holdings_count: 100 },
    { series_id: 'SZ', report_month: '2025-12', holdings_count: 200 }], { window: [150, 250], target_rows_in: 500 }), null);
  // through the CLI: an R0 answer with only the out-of-window-newest series stops at R0, before R-c2 or any rung
  const s = sandbox({ responses: [d1(rows, 735), d1([], 1)] });
  const r = s.run(s.plan(basePlan([{ id: 'R0', kind: 'query', statement: 'r0-pick', params: [], budget: 1600, pick: { name: 'c2', window: [150, 250], target_rows_in: 500, max_rows_in: 510 } },
    { id: 'R-c2', kind: 'query', statement: 'resolve-months', params: [{ $: 'c2.series_id' }, 2], budget: 50, months_as: 'c2served', expect_months: { $: 'c2.months' } }])));
  assert.equal(r.code, 3);
  assert.match(r.err, /R0: pick c2: no series in \[150,250\]/);
  assert.equal(s.calls().length, 1);
  // the kit's R0 is every header row
  assert.equal(fs.readFileSync(path.join(REPO, KIT, 'statements/r0-pick.sql'), 'utf8'), 'SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly\n');
});

test('pick: a series with its two newest months in the window, rows_in nearest the target, under the cap; ties by series id', () => {
  const rows = [
    { series_id: 'S1', report_month: '2026-05', holdings_count: 240 }, { series_id: 'S1', report_month: '2026-02', holdings_count: 245 },
    { series_id: 'S2', report_month: '2026-06', holdings_count: 160 }, { series_id: 'S2', report_month: '2026-03', holdings_count: 158 }, { series_id: 'S2', report_month: '2025-12', holdings_count: 151 },
    { series_id: 'S3', report_month: '2026-06', holdings_count: 249 },   // one month only
    { series_id: 'S4', report_month: '2026-06', holdings_count: 4800 }, { series_id: 'S4', report_month: '2026-03', holdings_count: 4700 },
  ];
  assert.deepEqual(pickSeries(rows, { window: [150, 250], target_rows_in: 500 }), { series_id: 'S1', months: ['2026-05', '2026-02'], holdings: [240, 245], rows_in: 485 });
  assert.deepEqual(pickSeries(rows, { window: [150, 250], target_rows_in: 500, max_rows_in: 400 }).series_id, 'S2');
  assert.deepEqual(pickSeries(rows, { window: [150, 250], target_rows_in: 500, max_rows_in: 400 }).months, ['2026-06', '2026-03']);
  assert.equal(pickSeries(rows, { window: [3500, 6000], target_rows_in: 10000 }).series_id, 'S4');
  assert.equal(pickSeries(rows, { window: [300, 400], target_rows_in: 700 }), null);
  assert.throws(() => pickSeries([{ series_id: 'S', report_month: 1 }], { window: [0, 1], target_rows_in: 1 }), /need series_id/);
});

test('dependent steps: the R0 pick and the month look-ups feed later rungs automatically and are recorded; moved months stop', () => {
  const r0 = [{ series_id: 'S000000999', report_month: '2026-04', holdings_count: 240 }, { series_id: 'S000000999', report_month: '2026-01', holdings_count: 250 },
    { series_id: 'S000000111', report_month: '2026-05', holdings_count: 151 }];
  const plan = basePlan([
    { id: 'R0', kind: 'query', statement: 'r0-pick', params: [], budget: 1600, pick: { name: 'c2', window: [150, 250], target_rows_in: 500, max_rows_in: 510 } },
    { id: 'R-XLE', kind: 'query', statement: 'resolve-months', params: ['S000006410', 2], budget: 50, months_as: 'XLE', expect_months: ['2026-06', '2026-03'] },
    { id: 'R-c2', kind: 'query', statement: 'resolve-months', params: [{ $: 'c2.series_id' }, 2], budget: 50, months_as: 'c2served', expect_months: { $: 'c2.months' } },
    { id: 'C1-changes', kind: 'query', statement: 'changes', params: ['S000006410', { $: 'XLE.months.0' }, { $: 'XLE.months.1' }, 20001, 20000, 40001, 40000], budget: 3000, rows_in: 51 },
    { id: 'C2-changes', kind: 'query', statement: 'changes', params: [{ $: 'c2.series_id' }, { $: 'c2.months.0' }, { $: 'c2.months.1' }, 20001, 20000, 40001, 40000], budget: 30000, rows_in: { $: 'c2.rows_in' } },
    { id: 'C2-compare-fund', kind: 'query', statement: 'compare-fund', params: [{ $: 'c2.series_id' }, { $: 'c2.months.0' }, 20001, 20000], budget: 30000, rows_in: { $: 'c2.holdings.0' } },
  ]);
  const s = sandbox({ responses: [d1(r0, 40), d1(months('2026-06', '2026-03'), 6), d1(months('2026-04', '2026-01'), 6), d1([], 51), d1([], 490), d1([], 240)] });
  const r = s.run(s.plan(plan));
  assert.equal(r.code, 0, r.err);
  const recs = s.ledgerRecs();
  assert.deepEqual(recs[0].outputs.c2, { series_id: 'S000000999', months: ['2026-04', '2026-01'], holdings: [240, 250], rows_in: 490 });
  assert.deepEqual(recs[1].outputs.XLE.months, ['2026-06', '2026-03']);
  assert.deepEqual(recs[3].params.slice(0, 3), ['S000006410', '2026-06', '2026-03']);
  assert.deepEqual(recs[4].params.slice(0, 3), ['S000000999', '2026-04', '2026-01']);
  assert.equal(recs[4].rows_in, 490);
  assert.equal(recs[4].projection, 490, 'C1 ratio 1.0 × 490');
  assert.equal(recs[5].rows_in, 240);
  assert.match(s.calls()[2][7], /s\.series_id = 'S000000999'/);
  assert.equal(s.summary().values.c2.series_id, 'S000000999');
  // the look-up returned other months than expected → stop before any rung uses them
  const m = sandbox({ responses: [d1(r0, 40), d1(months('2026-09', '2026-06'), 6), d1([], 1)] });
  const r2 = m.run(m.plan(plan));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /R-XLE: served months for XLE are \["2026-09","2026-06"\], expected \["2026-06","2026-03"\]/);
  assert.equal(m.calls().length, 2);
  // no candidate in the window → stop
  const n = sandbox({ responses: [d1([{ series_id: 'S1', report_month: '2026-01', holdings_count: 9 }], 1), d1([], 1)] });
  assert.match(n.run(n.plan(plan)).err, /pick c2: no series in \[150,250\]/);
});

// =====================================================================================================================
// Plans: day1 dry-run and end-to-end on canned answers; drafts are not runnable
// =====================================================================================================================
const day1 = path.join(TOOL, 'plans/day1.json');

test('day1.json: dry-run renders every static step (= the kit\'s files), lists every gate, plans ≤ the day cap — no call of any kind', () => {
  const env = { PATH: process.env.PATH, HOME: process.env.HOME };   // no hooks, no account id: dry-run needs none
  const r = spawnSync(process.execPath, [D1M, 'dry-run', day1], { env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /ledger \/Users\/navinkumar\/MeridianAtlas-work\/d1-measure\/ledger \(run refuses any other --ledger\)/);
  assert.match(out, /command per call: npx wrangler d1 execute meridian-etf --remote --json --command <sql>/);
  for (const k of ['C1', 'C3']) for (const st of ['changes', 'overlap', 'compare-fund', 'compare-pair']) {
    assert.match(out, new RegExp(`M0-${k}-${st} .*\\n    rendered: sha256 [0-9a-f]{64} .* = kit rendered/${k}-${st}\\.explain\\.sql`));
    assert.match(out, new RegExp(`\\n${k}-${st} .*PREVIEW.*\\n    rendered: sha256 [0-9a-f]{64} .* = kit rendered/${k}-${st}\\.sql`));
  }
  assert.match(out, /R0 .*\n    rendered: .* = kit rendered\/R0\.sql/);
  assert.match(out, /R-XLE .*\n    rendered: .* = kit rendered\/R-XLE\.sql/);
  assert.match(out, /R-EEM .*\n    rendered: .* = kit rendered\/R-EEM\.sql/);
  assert.match(out, /R-c2 .*\n    rendered: DEFERRED/);
  assert.equal((out.match(/rendered: DEFERRED/g) || []).length, 5, 'R-c2 and the four C2 rungs wait for the R0 pick');
  assert.ok(!/H1|h1-inlined|h2-notin|C4-|C5-|E[0-3]/.test(out), 'no H step, no C4/C5/E on day 1');
  assert.match(out, /planned maximum \(every step at budget\): 733,750 rows ≤ day cap 1,000,000/);
  const plan = JSON.parse(fs.readFileSync(day1, 'utf8'));
  assert.deepEqual(plan.steps.map((s) => s.id), ['M0-C1-changes', 'M0-C1-overlap', 'M0-C1-compare-fund', 'M0-C1-compare-pair', 'M0-C3-changes', 'M0-C3-overlap', 'M0-C3-compare-fund', 'M0-C3-compare-pair',
    'R0', 'R-XLE', 'R-EEM', 'R-c2', 'C1-changes', 'C1-overlap', 'C1-compare-fund', 'C1-compare-pair', 'C2-changes', 'C2-overlap', 'C2-compare-fund', 'C2-compare-pair',
    'C3-changes', 'C3-overlap', 'C3-compare-fund', 'C3-compare-pair']);
});

test('day1.json: an end-to-end run on canned linear D1 answers completes; the same plan on a super-linear C3 stops there', () => {
  const r0 = [{ series_id: 'S000000999', report_month: '2026-04', holdings_count: 240 }, { series_id: 'S000000999', report_month: '2026-01', holdings_count: 250 }];
  const m0 = ['C1-changes', 'C1-overlap', 'C1-compare-fund', 'C1-compare-pair'].map(explain);
  const head = [...m0, ...m0, d1(r0, 1500), d1(months('2026-06', '2026-03'), 6), d1(months('2026-02', '2025-11'), 6), d1(months('2026-04', '2026-01'), 6)];
  const rung = (pair, one) => [d1([], pair), d1([], pair), d1([], one), d1([], pair)];
  // the shipped plan with only its ledger pointed at the sandbox (D-3: run refuses any other --ledger; no test writes to
  // the real ledger)
  const asIs = JSON.parse(fs.readFileSync(day1, 'utf8'));
  const s = sandbox({ responses: [...head, ...rung(51, 25), ...rung(490, 240), ...rung(2475, 1231)] });
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  assert.equal(s.calls().length, 24);
  const sum = s.summary();
  assert.equal(sum.status, 'complete');
  assert.equal(sum.steps.at(-1).running_total, 1500 + 18 + 51 * 3 + 25 + 490 * 3 + 240 + 2475 * 3 + 1231);
  assert.ok(s.ledgerRecs().slice(0, 8).every((x) => x.m_s1.length === 0 && x.tree_sha256 && x.baseline_diffs === 0));
  const sup = sandbox({ responses: [...head, ...rung(51, 25), ...rung(490, 240), d1([], 2475 * 2)] });
  const r2 = sup.run(sup.plan({ ...asIs, ledger: sup.ledger }));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /C3-changes: ratio 2\.0000 rose > 1\.5× from C2-changes/);
  assert.equal(sup.calls().length, 21);
});

test('day2.json and exposure.json: drafts — dry-run lists the unfilled inputs; run refuses them', () => {
  for (const name of ['day2', 'exposure']) {
    const f = path.join(TOOL, `plans/${name}.json`);
    const plan = JSON.parse(fs.readFileSync(f, 'utf8'));
    assert.equal(plan.runnable, false);
    assert.ok(Object.values(plan.inputs).some((v) => v.value === null));
    const d = spawnSync(process.execPath, [D1M, 'dry-run', f], { env: { PATH: process.env.PATH }, encoding: 'utf8' });
    assert.equal(d.status, 0, d.stderr);
    assert.match(d.stdout, /runnable: NO \(draft\); unfilled inputs: /);
    const s = sandbox({ responses: [d1([], 1)] });
    const r = s.run(f);
    assert.equal(r.code, 2);
    assert.match(r.err, /marked not runnable \(draft\)/);
    assert.equal(s.calls().length, 0);
    // filling runnable alone is not enough
    const s2 = sandbox();
    assert.match(s2.run(s2.plan({ ...plan, runnable: true })).err, /unfilled inputs/);
  }
});
