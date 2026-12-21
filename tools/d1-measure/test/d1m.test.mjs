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
import { blockedWindow, blockedWindowAhead, pickSeries, validatePlan, wranglerArgv, VERSION_ARGV, LEDGER_DIR, insideRepo, testHooks, REPO, afterStopProblem, AFTER_STOP_FACTOR_DEFAULT, maxRowsInOf, floorOf, hitScanRatios, perRowProblem, projectFrom, rowKinds, ONE_SERIES_STATEMENT } from '../d1m.mjs';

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
  assert.deepEqual(VERSION_ARGV, ['--no', '--', 'wrangler', '--version']);   // DAY2 N-1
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
  // REH v2 (DML-1221-9 decision 3): an explain of ONE write statement is accepted; anything else after the prefix is not
  assert.ok(checkReadOnlySingle('EXPLAIN QUERY PLAN DELETE FROM t', 'explain'));
  assert.throws(() => checkReadOnlySingle('EXPLAIN QUERY PLAN DROP TABLE t', 'explain'), /must be followed by SELECT, WITH, INSERT/);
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

test('transport (REH v2, DML-1221-9 decision 3): an explain step may carry a write statement only as EXPLAIN QUERY PLAN <INSERT|REPLACE|UPDATE|DELETE …>; a bare or hidden write is refused', () => {
  // accepted: one write statement straight after the prefix (its own DML words allowed)
  for (const ok of ['EXPLAIN QUERY PLAN INSERT INTO t VALUES (1)', 'EXPLAIN QUERY PLAN INSERT OR IGNORE INTO t (a) SELECT a FROM u WHERE NOT EXISTS (SELECT 1 FROM t)',
    'EXPLAIN QUERY PLAN INSERT OR REPLACE INTO t VALUES (1);', 'EXPLAIN QUERY PLAN REPLACE INTO t VALUES (1)', 'EXPLAIN QUERY PLAN UPDATE t SET a = (SELECT b FROM u) WHERE k = 1',
    'EXPLAIN QUERY PLAN DELETE FROM t WHERE k IN (\'a\', \'b\');\n', 'EXPLAIN QUERY PLAN INSERT INTO t VALUES (1) ON CONFLICT (k) DO UPDATE SET a = 2', 'EXPLAIN QUERY PLAN /* c */ DELETE FROM t']) {
    assert.ok(checkReadOnlySingle(ok, 'explain'), ok);
  }
  // a bare write is refused, as an explain step and as a query step
  for (const bare of ['DELETE FROM t', 'INSERT INTO t VALUES (1)', 'UPDATE t SET a = 1', 'REPLACE INTO t VALUES (1)', 'EXPLAIN DELETE FROM t']) {
    assert.throws(() => checkReadOnlySingle(bare, 'explain'), /refused: an explain step must start with EXPLAIN QUERY PLAN/, bare);
    assert.throws(() => checkReadOnlySingle(bare, 'query'), /refused/, bare);
  }
  assert.throws(() => checkReadOnlySingle('EXPLAIN QUERY PLAN DELETE FROM t', 'query'), /not SELECT or WITH/, 'a query step never carries a write, explained or not');
  // a write hidden after a comment or a second statement is refused
  for (const [hid, re] of [
    ['-- EXPLAIN QUERY PLAN\nDELETE FROM t', /must start with EXPLAIN QUERY PLAN/],
    ['/* EXPLAIN QUERY PLAN */ DELETE FROM t', /must start with EXPLAIN QUERY PLAN/],
    ['EXPLAIN QUERY PLAN SELECT 1; DELETE FROM t', /more than one statement/],
    ['EXPLAIN QUERY PLAN SELECT 1 -- x\n; DELETE FROM t', /more than one statement/],
    ['EXPLAIN QUERY PLAN SELECT 1 /* ; */ DELETE FROM t', /DELETE is not allowed/],
    ['EXPLAIN QUERY PLAN DELETE FROM t; DELETE FROM u', /more than one statement/],
    ['EXPLAIN QUERY PLAN DELETE FROM t /* ; */; DROP TABLE t', /more than one statement/],
    ['EXPLAIN QUERY PLAN UPDATE t SET a = 1 -- ;\n; PRAGMA writable_schema = 1', /more than one statement/],
    ["EXPLAIN QUERY PLAN SELECT ';' AS x; INSERT INTO t VALUES (1)", /more than one statement/],
    ['EXPLAIN QUERY PLAN WITH x AS (SELECT 1) DELETE FROM t', /DELETE is not allowed/],
    ['EXPLAIN QUERY PLAN DELETE FROM t RETURNING *', /RETURNING is not allowed/],
    ['EXPLAIN QUERY PLAN UPDATE t SET a = 1 WHERE EXISTS (SELECT 1) AND 1 = (SELECT 1) ; ', null],
    ['EXPLAIN QUERY PLAN CREATE TABLE t (a)', /must be followed by SELECT, WITH, INSERT/],
    ['EXPLAIN QUERY PLAN DROP TABLE t', /must be followed by SELECT, WITH, INSERT/],
    ['EXPLAIN QUERY PLAN PRAGMA table_info(t)', /must be followed by SELECT, WITH, INSERT/],
    ['EXPLAIN QUERY PLAN EXPLAIN DELETE FROM t', /must be followed by SELECT, WITH, INSERT/],
    ['EXPLAIN QUERY PLAN INSERT INTO t SELECT * FROM u WHERE a = (SELECT 1) AND b IN (VALUES (1)) AND c = \'x\' ATTACH', /ATTACH is not allowed/]]) {
    if (re === null) { assert.ok(checkReadOnlySingle(hid, 'explain'), 'one statement, trailing ; only'); continue; }
    assert.throws(() => checkReadOnlySingle(hid, 'explain'), re, hid);
  }
  // through the tool: an explain step with a write statement sends EXPLAIN QUERY PLAN <statement> and keeps both stops
  const seek = { json: [{ results: [{ id: 2, parent: 0, notused: 0, detail: 'SEARCH fund_snapshot_monthly USING PRIMARY KEY (series_id=?)' }], success: true, meta: { rows_read: 0, rows_written: 0 } }] };
  const a = sandbox({ responses: [seek] });
  const ra = a.run(a.plan(basePlan([{ id: 'X-del-plan', kind: 'explain', statement: 'delete', params: ['S'], budget: 0 }], { kit: TKIT })));
  assert.equal(ra.code, 0, ra.err);
  assert.equal(a.calls().length, 1);
  assert.equal(a.calls()[0].at(-1), "EXPLAIN QUERY PLAN DELETE FROM fund_snapshot_monthly WHERE series_id = 'S'");
  for (const [meta, re] of [[{ rows_read: 0, rows_written: 1 }, /rows_written 1/], [{ rows_read: 1, rows_written: 0 }, /rows_read 1 > 2 × budget 0/]]) {
    const b = sandbox({ responses: [{ json: [{ ...seek.json[0], meta }] }] });
    const rb = b.run(b.plan(basePlan([{ id: 'X-del-plan', kind: 'explain', statement: 'delete', params: ['S'], budget: 0 }], { kit: TKIT })));
    assert.equal(rb.code, 3, rb.out);
    assert.match(rb.err, re);
  }
  // WITH … UPDATE stays refused as an explain too (the feature is the verb straight after the prefix only)
  const c = sandbox({ responses: [seek] });
  const rc = c.run(c.plan(basePlan([{ id: 'X-wu-plan', kind: 'explain', statement: 'with-update', params: [], budget: 0 }], { kit: TKIT })));
  assert.equal(rc.code, 2);
  assert.match(rc.err, /UPDATE is not allowed/);
  assert.equal(c.calls().length, 0);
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
  assert.deepEqual(v[0], { argv: ['--no', '--', 'wrangler', '--version'], offline: 'true' });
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

test('exposure.json: still a draft — dry-run lists the unfilled inputs; run refuses it (day2.json is runnable since DAY2)', () => {
  for (const name of ['exposure']) {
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

// =====================================================================================================================
// MA-DEC-D1TOOL.DAY2 — follow-ups N-1…N-5 (FIX.REVIEW §5), after_stop, day2.json
// =====================================================================================================================
const DAY1_LEDGER = path.join(HERE, 'fixtures/day1-ledger');   // the day-1 ledger lines, verbatim from MEASURE report App. B
const day2 = path.join(TOOL, 'plans/day2.json');
const withDay1 = (s) => { fs.mkdirSync(s.ledger, { recursive: true }); fs.copyFileSync(path.join(DAY1_LEDGER, 'ledger.jsonl'), path.join(s.ledger, 'ledger.jsonl')); return s; };

test('N-1 (F-9): the version argv is `npx --no -- wrangler --version`; the fake answers only that and refuses the old argv (npx reads it as npm\'s --version)', () => {
  assert.deepEqual(VERSION_ARGV, ['--no', '--', 'wrangler', '--version']);
  const env = { PATH: process.env.PATH };
  const old = spawnSync(process.execPath, [FAKE, '--no', 'wrangler', '--version'], { env, encoding: 'utf8' });
  assert.equal(old.status, 1, 'the fake fails the old argv, as real npx answers it with npm\'s version');
  assert.match(old.stderr, /prints npm's version/);
  const neu = spawnSync(process.execPath, [FAKE, ...VERSION_ARGV], { env, encoding: 'utf8' });
  assert.equal(neu.status, 0);
  assert.match(neu.stdout, /wrangler 9\.99\.0-test/);
  // through the tool: the ledger records wrangler's version (would be "unknown" if the tool sent the old argv)
  const s = sandbox({ responses: [d1([], 40)] });
  assert.equal(s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51)]))).code, 0);
  assert.deepEqual(s.versionCalls().map((v) => v.argv), [['--no', '--', 'wrangler', '--version']]);
  assert.ok(!s.versionCalls().some((v) => v.refused));
  assert.equal(s.ledgerRecs()[0].wrangler_version, '9.99.0-test');
  assert.equal(s.summary().wrangler_version, '9.99.0-test');
});

test('N-2 (R-2): render refuses a placeholder next to a string, a quoted identifier or another placeholder, or followed by a quote / identifier character', () => {
  const bad = [['SELECT ?1?2', ['a', 'b']], ['SELECT ?1?2', [1, 2]], ["SELECT 'x'?1", ['y']], ["SELECT ?1'x'", ['y']], ['SELECT ?1x', ['y']], ['SELECT ?1 , ?2?3', [1, 2, 3]],
    ['SELECT "a"?1', ['y']], ['SELECT ?1"a"', ['y']], ['SELECT [a]?1', ['y']], ['SELECT ?1[a]', ['y']], ['SELECT `a`?1', ['y']], ['SELECT ?1_', ['y']], ['SELECT ?1$', ['y']], ['SELECT ??', ['a', 'b']]];
  for (const [sql, p] of bad) assert.throws(() => render(sql, p), /refused/, sql);
  for (const [sql, p] of [['SELECT ?1, ?2', ['a', 'b']], ['SELECT ?1 || ?2', ['a', 'b']], ["SELECT 'x' || ?1", ['y']], ['SELECT (?1)', ['y']], ['SELECT ?1 AS a', [1]], ['SELECT ?1\n', [1]], ['SELECT f(?1,?2)', [1, 2]]]) {
    assert.ok(render(sql, p), sql);
  }
  // every kit statement still renders (no kit statement has such an adjacency)
  for (const f of fs.readdirSync(path.join(REPO, KIT, 'statements'))) {
    const toks = tokenize(fs.readFileSync(path.join(REPO, KIT, 'statements', f), 'utf8'));
    toks.forEach((x, i) => {
      if (x.t !== 'ph') return;
      assert.ok(!['str', 'ident', 'ph'].includes(toks[i - 1]?.t) && !['str', 'ident', 'ph'].includes(toks[i + 1]?.t), `${f}: ${x.s}`);
    });
  }
});

test('N-3 (R-3): aliasMap reads quoted names, schema.table and comma joins (FROM clauses only); M-S1 catches SCAN <alias> for each form', () => {
  const T = 'fund_holdings_monthly';
  const forms = [`SELECT 1 FROM "${T}" h`, `SELECT 1 FROM \`${T}\` h`, `SELECT 1 FROM [${T}] AS h`, `SELECT 1 FROM main.${T} h`, `SELECT 1 FROM "main"."${T}" AS "h"`,
    `SELECT 1 FROM etf_master m, ${T} h WHERE m.ticker = h.ticker`, `SELECT 1 FROM etf_master m, main.${T} AS h`, `SELECT 1 FROM etf_master m JOIN (SELECT 1) q ON 1, ${T} h`];
  for (const sql of forms) {
    const m = aliasMap(sql);
    assert.deepEqual([...(m.get('h') || [])], [T], sql);
    const hits = mS1(planNodes([{ id: 1, parent: 0, detail: 'SCAN h' }]), { forbid: [`SCAN ${T}`] }, sql);
    assert.equal(hits.length, 1, sql);
    assert.match(hits[0], /\(h = fund_holdings_monthly in the statement\)/);
  }
  // a comma outside a FROM clause is not a join: select lists, function arguments, window and GROUP BY lists
  const m2 = aliasMap('SELECT a, b c, f(x, y) z FROM t1 q GROUP BY a, b ORDER BY a, b x');
  assert.deepEqual([...m2.keys()], ['q']);
  assert.deepEqual([...aliasMap(`SELECT 1 FROM ${T} INDEXED BY idx_holdings_series_month WHERE 1`).keys()], [], 'INDEXED BY is not an alias');
  // the exposure statement maps exactly as before
  const ex = aliasMap(fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-stock.sql'), 'utf8'));
  assert.deepEqual([...ex.keys()].sort(), ['c', 'f', 'h', 'm', 's', 't', 'x', 'y', 'z']);
});

const firmlink = path.join('/System/Volumes/Data', REPO);
test('N-4 (R-4): a firmlink path to the repo (/System/Volumes/Data/…) is inside the repo — refused as a ledger, not created', { skip: !fs.existsSync(firmlink) && 'no /System/Volumes/Data firmlink here' }, () => {
  const v = path.join(firmlink, 'tools', 'd1m-firmlink-ledger');
  assert.equal(insideRepo(v), true);
  assert.equal(insideRepo(path.join(firmlink, 'App')), true, 'an existing folder inside');
  assert.equal(insideRepo(firmlink), true, 'the repo itself');
  assert.equal(insideRepo(path.join('/System/Volumes/Data', path.dirname(REPO), 'd1m-sibling')), false, 'a sibling folder is outside');
  assert.equal(insideRepo(os.tmpdir()), false);
  assert.throws(() => validatePlan(basePlan([changesStep('A', 3000, 51)], { ledger: v })), /"ledger" .* is inside the repo/);
  const s = sandbox({ responses: [d1([], 1)] });
  const r = s.run(s.plan(basePlan([changesStep('A', 3000, 51)], { ledger: s.ledger })), ['--ledger', v]);
  assert.equal(r.code, 2);
  assert.match(r.err, /inside the repo — refused/);
  assert.ok(!fs.existsSync(path.join(REPO, 'tools', 'd1m-firmlink-ledger')));
  assert.equal(s.calls().length, 0);
});

test('N-5 (R-5): the window is checked again right before the spawn, after the d1-today read — a call that would start inside the 180 s margin stops', () => {
  // the test clock moves 60 s at every read: run id 05:44, summary 05:45, the step's first gate 05:46 (05:46 + 180 s =
  // 05:49, passes), the re-check after d1-today 05:47 (05:47 + 180 s = 05:50 — blocked)
  const s = sandbox({ responses: [d1([], 1)], now: '2026-12-17T05:44:00Z@60000' });
  const r = s.run(s.plan(basePlan([changesStep('C1-changes', 3000, 51)])));
  assert.equal(r.code, 3);
  assert.match(r.err, /C1-changes: window \(re-checked right before the call\) — 2026-12-17T05:47:00\.000Z is 180 s before a blocked window \(05:50–07:10Z\)/);
  assert.equal(s.calls().length, 0, 'no call');
  // the same steps with time to spare run
  const ok = sandbox({ responses: [d1([], 1)], now: '2026-12-17T08:00:00Z@60000' });
  assert.equal(ok.run(ok.plan(basePlan([changesStep('C1-changes', 3000, 51)]))).code, 0);
  const src = fs.readFileSync(D1M, 'utf8');
  assert.ok(src.indexOf('re-checked right before the call') > src.indexOf('await d1Today()') && src.indexOf('re-checked right before the call') < src.indexOf('callWrangler(rs.sql)'), 'between the d1-today read and the call');
});

test('after_stop: a later rung of a statement whose previous rung stopped is refused unless the plan says after_stop (0 calls)', () => {
  const s = withDay1(sandbox({ responses: [d1([], 1)] }));
  const st = (extra = {}) => ({ ...changesStep('C3s-changes', 150000, 2100), ...extra });
  const r = s.run(s.plan(basePlan([st()])));
  assert.equal(r.code, 2);
  assert.match(r.err, /refused before any call — C3s-changes: the previous rung of changes, C3-changes, stopped \("ratio 35\.8828 rose > 1\.5× from C2-changes \(21\.1879\)"\) — a later rung needs "after_stop"/);
  assert.equal(s.calls().length, 0);
  // naming a different rung (the lower-ratio C2) is refused too
  const r2 = s.run(s.plan(basePlan([st({ after_stop: { step: 'C2-changes', reason: 'wrong rung on purpose' } })])));
  assert.equal(r2.code, 2);
  assert.match(r2.err, /after_stop names C2-changes, but the changes rung that stopped is C3-changes/);
  // after_stop where nothing stopped (overlap's latest rung C2-overlap did not stop)
  const r3 = s.run(s.plan(basePlan([{ id: 'C3-overlap', kind: 'query', statement: 'overlap', params: ['S000004266', '2026-02', 'S000004266', '2025-11', 20001, 20000, 40001, 40000], budget: 150000, rows_in: 2475,
    after_stop: { step: 'C2-overlap', reason: 'nothing stopped here' } }])));
  assert.equal(r3.code, 2);
  assert.match(r3.err, /after_stop names C2-overlap, but the latest overlap rung in the ledger \(C2-overlap\) did not stop/);
  // a second rung of the same statement in one plan may not carry after_stop (it follows a rung of this run)
  const r4 = s.run(s.plan(basePlan([st({ after_stop: { step: 'C3-changes', reason: 'the one allowed rung' } }), { ...changesStep('C4x-changes', 150000, 2200), after_stop: { step: 'C3-changes', reason: 'a second one' } }])));
  assert.equal(r4.code, 2);
  assert.match(r4.err, /C4x-changes: after_stop on a rung that follows an earlier changes rung of this plan/);
  assert.equal(s.calls().length, 0);
  // plan-file shape: after_stop needs step + reason, nothing else, and only on a ladder rung
  for (const [bad, re] of [[{ step: 'C3-changes' }, /reason must say why/], [{ step: 'C3-changes', reason: 'long enough text', x: 1 }, /unknown field "x"/], ['C3-changes', /after_stop must be/], [{ step: 'C3 changes', reason: 'long enough text' }, /after_stop.step must be a step id/]]) {
    assert.throws(() => validatePlan(basePlan([st({ after_stop: bad })])), re);
  }
  assert.throws(() => validatePlan(basePlan([{ id: 'R', kind: 'query', statement: 'resolve-months', params: ['S', 2], budget: 50, months_as: 'X', after_stop: { step: 'C3-changes', reason: 'long enough text' } }])), /after_stop applies to a ladder rung/);
  // a rung that stopped on an error has no ratio: after_stop cannot project from it
  const errRec = { step: 'E-changes', kind: 'query', statement: 'changes', rows_in: 100, rows_read: null, error: 'wrangler exited 1', stop: 'wrangler exited 1' };
  assert.match(afterStopProblem([errRec], st({ after_stop: { step: 'E-changes', reason: 'after the error' } })), /stopped without a ratio .* nothing to project from/);
  assert.match(afterStopProblem([errRec], st()), /a later rung needs "after_stop"/);
});

test('after_stop: the step runs, the ledger records the field, and the projection uses the stopped rung\'s ratio — never a lower one', () => {
  const as = { step: 'C3-changes', reason: 'same-size comparison after the C3 stop' };
  // rows_in 2,500, budget 60,000: from C2's 21.19 the projection would be 52,970 (≤ budget); from the stopped C3's 35.88 it is 89,708
  const s = withDay1(sandbox({ responses: [d1([], 1)] }));
  const r = s.run(s.plan(basePlan([{ ...changesStep('C3s-changes', 60000, 2500), after_stop: as }])));
  assert.equal(r.code, 3);
  assert.match(r.err, /C3s-changes: projection 89708 \(C3-changes ratio 35\.8828 \(the stopped rung; after_stop\) × rows_in 2500\) > budget 60000/);
  assert.equal(s.calls().length, 0);
  // inside the budget it runs; the record carries after_stop and the basis
  const ok = withDay1(sandbox({ responses: [d1([], 2500 * 30)] }));
  const r2 = ok.run(ok.plan(basePlan([{ ...changesStep('C3s-changes', 150000, 2500), after_stop: as }])));
  assert.equal(r2.code, 0, r2.err);
  const rec = ok.ledgerRecs().at(-1);
  assert.equal(rec.step, 'C3s-changes');
  assert.deepEqual(rec.after_stop, as);
  assert.equal(rec.projection, Math.ceil(35.882828282828285 * 2500));
  assert.match(rec.projection_basis, /^C3-changes ratio 35\.8828 \(the stopped rung; after_stop\) × rows_in 2500$/);
  assert.equal(rec.ratio, 30);
  // and the ratio rule still applies against the stopped rung: 1.5 × 35.88 = 53.8 → a ratio of 60 stops
  const sup = withDay1(sandbox({ responses: [d1([], 2500 * 60)] }));
  const r3 = sup.run(sup.plan(basePlan([{ ...changesStep('C3s-changes', 150000, 2500), after_stop: as }])));
  assert.equal(r3.code, 3);
  assert.match(r3.err, /ratio 60\.0000 rose > 1\.5× from C3-changes \(35\.8828\)/);
  // a rung with no stop before it carries after_stop: null in its record
  const plain = sandbox({ responses: [d1([], 40)] });
  assert.equal(plain.run(plain.plan(basePlan([changesStep('C1-changes', 3000, 51)]))).code, 0);
  assert.equal(plain.ledgerRecs()[0].after_stop, null);
});

test('day2.json: runnable; steps a → b → c → d as the Control orders them; budgets; no C4, C5 or Exposure step; after_stop only on C3s-changes', () => {
  const plan = JSON.parse(fs.readFileSync(day2, 'utf8'));
  assert.equal(plan.runnable, true);
  assert.deepEqual(plan.inputs, {});
  assert.equal(plan.ledger, LEDGER_DIR);
  assert.equal(plan.day_cap_rows, 1000000);
  assert.deepEqual(plan.steps.map((x) => x.id), ['D2-size', 'D2-comp-EEM-2026-02', 'D2-comp-EEM-2025-11', 'D2-comp-c2-2026-06', 'D2-comp-c2-2026-03', 'D2-comp-XLE-2026-06', 'D2-comp-XLE-2026-03',
    'R-ONEQ', 'C3s-changes', 'C3-overlap', 'C3-compare-fund', 'C3-compare-pair']);
  assert.ok(!plan.steps.some((x) => /^(C4|C5|E)/.test(x.id) || /exposure/.test(x.statement)));
  assert.deepEqual(plan.steps.filter((x) => x.after_stop).map((x) => [x.id, x.after_stop.step]), [['C3s-changes', 'C3-changes']]);
  const size = plan.steps[0];
  assert.deepEqual([size.statement, size.budget, size.params], ['size-distribution', 1600, []]);
  const comp = plan.steps.filter((x) => x.statement === 'composition');
  assert.deepEqual(comp.map((x) => [x.params, x.rows_in]), [[['S000004266', '2026-02'], 1231], [['S000004266', '2025-11'], 1244], [['S000004308', '2026-06'], 248], [['S000004308', '2026-03'], 247], [['S000006410', '2026-06'], 25], [['S000006410', '2026-03'], 26]]);
  for (const x of comp) assert.equal(x.budget, 2 * x.rows_in, x.id);
  assert.ok(comp.filter((x) => x.params[0] === 'S000004266').every((x) => x.budget <= 3000), 'EEM ≤ 3,000');
  const r = plan.steps.find((x) => x.id === 'R-ONEQ');
  assert.deepEqual([r.statement, r.params, r.pick.window], ['resolve-size', ['S000006011', 2], [1000, 1500]]);
  const c = plan.steps.find((x) => x.id === 'C3s-changes');
  assert.deepEqual([c.statement, c.budget, c.rows_in], ['changes', 150000, { $: 'same.rows_in' }]);
  for (const id of ['C3-overlap', 'C3-compare-fund', 'C3-compare-pair']) assert.equal(plan.steps.find((x) => x.id === id).budget, 150000, id);
});

test('day2.json: dry-run against the day-1 ledger (fixture copy of MEASURE report App. B) — no id collision, the right projections; a colliding id is caught', () => {
  const lines = fs.readFileSync(path.join(DAY1_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(lines.length, 21);
  assert.equal(lines.at(-1).step, 'C3-changes');
  assert.match(lines.at(-1).stop, /ratio 35\.8828 rose/);
  const r = spawnSync(process.execPath, [D1M, 'dry-run', day2, '--ledger', DAY1_LEDGER], { env: { PATH: process.env.PATH }, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /ledger check \(read only\): .*day1-ledger — 21 record\(s\); step-id collisions: none; after_stop: ok/);
  assert.match(out, /C3s-changes .*\n.*\n    gates: .*after_stop C3-changes .*\n    projection: C3-changes ratio 35\.8828 \(stopped rung\) × rows_in 2000…3000 = 71,766…107,649 ≤ budget 150,000; rows_in ≤ 10 × 2475 ok; after_stop size: rows_in ≤ 1\.25 × 2475 = 3093 ok → runs/);
  assert.match(out, /C3-overlap .*\n.*\n.*\n    projection: C2-overlap ratio 22\.8848 × rows_in 2475 = 56,641 ≤ budget 150,000; rows_in ≤ 10 × 495 ok → runs/);
  assert.match(out, /C3-compare-fund .*\n.*\n.*\n    projection: C2-compare-fund ratio 13\.1008 × rows_in 1231 = 16,128 ≤ budget 150,000; rows_in ≤ 10 × 248 ok → runs/);
  assert.match(out, /C3-compare-pair .*\n.*\n.*\n    projection: C2-compare-pair ratio 8\.1030 × rows_in 2475 = 20,055 ≤ budget 150,000; rows_in ≤ 10 × 495 ok → runs/);
  assert.match(out, /D2-comp-EEM-2026-02 .*\n.*\n.*\n    projection: budget 2,462 \(no previous rung in the ledger\)/);
  assert.match(out, /D2-comp-EEM-2025-11 .*\n.*\n.*\n    projection: ratio of D2-comp-EEM-2026-02 \(measured earlier in this run\)/);
  assert.match(out, /C3-overlap .* = kit rendered\/C3-overlap\.sql|C3-overlap .*\n    rendered: .* = kit rendered\/C3-overlap\.sql/);
  assert.match(out, /planned maximum \(every step at budget\): 607,692 rows ≤ day cap 1,000,000/);
  // the same numbers as run's own formula
  assert.equal(Math.ceil(22.884848484848487 * 2475), 56641);
  assert.equal(Math.ceil(13.100806451612904 * 1231), 16128);
  assert.equal(Math.ceil(8.103030303030303 * 2475), 20055);
  // a plan reusing a day-1 id (any case) is reported, and the CLI exits 2
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd1m-d2-'));
  const p = JSON.parse(fs.readFileSync(day2, 'utf8'));
  p.steps[1].id = 'c3-OVERLAP-x'; p.steps[2].id = 'r-eem';
  fs.writeFileSync(path.join(tmp, 'p.json'), JSON.stringify(p));
  const bad = spawnSync(process.execPath, [D1M, 'dry-run', path.join(tmp, 'p.json'), '--ledger', DAY1_LEDGER], { env: { PATH: process.env.PATH }, encoding: 'utf8' });
  assert.equal(bad.status, 2);
  assert.match(bad.stdout, /step-id collisions: YES/);
  assert.match(bad.stderr, /step id\(s\) already in the ledger: r-eem/);
  // without after_stop the dry-run reports the refusal run would make
  delete p.steps[1].id; p.steps[1].id = 'D2-comp-EEM-2026-02'; p.steps[2].id = 'D2-comp-EEM-2025-11';
  delete p.steps.find((x) => x.id === 'C3s-changes').after_stop;
  fs.writeFileSync(path.join(tmp, 'p.json'), JSON.stringify(p));
  const noAs = spawnSync(process.execPath, [D1M, 'dry-run', path.join(tmp, 'p.json'), '--ledger', DAY1_LEDGER], { env: { PATH: process.env.PATH }, encoding: 'utf8' });
  assert.equal(noAs.status, 2);
  assert.match(noAs.stderr, /C3s-changes: the previous rung of changes, C3-changes, stopped/);
});

test('day2.json: end to end on canned answers over the day-1 ledger — completes; ONEQ outside 1,000–1,500 stops at R-ONEQ with no Changes call', () => {
  const asIs = JSON.parse(fs.readFileSync(day2, 'utf8'));
  const sizeRows = [{ band: 1, holdings: '<=500', series: 150, series_at_or_below: 150, min_holdings: 20, max_holdings: 500, candidates_3500_6000: null }];
  const comp = (n) => d1([{ total_rows: n, null_cusip_rows: 0, blank_cusip_rows: 0, zero_cusip_rows: 0, no_cusip_rows: 0, distinct_cusips: n, dup_cusip_rows: 0, dup_cusip_keys: 0, largest_cusip_group: 1, largest_no_cusip_name_group: null, no_cusip_null_name_rows: 0 }], n + 1);
  const head = [d1(sizeRows, 1490), comp(1231), comp(1244), comp(248), comp(247), comp(25), comp(26)];
  const oneq = (a, b) => d1([{ series_id: 'S000006011', report_month: '2026-05', holdings_count: a }, { series_id: 'S000006011', report_month: '2026-02', holdings_count: b }], 4);
  const s = withDay1(sandbox({ responses: [...head, oneq(1010, 1002), d1([], 2012 * 22), d1([], 2475 * 23), d1([], 1231 * 13), d1([], 2475 * 8)] }));
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  assert.equal(s.calls().length, 12);
  const recs = s.ledgerRecs().slice(21);
  assert.equal(recs.length, 12);
  const by = Object.fromEntries(recs.map((x) => [x.step, x]));
  assert.deepEqual(by['R-ONEQ'].outputs.same, { series_id: 'S000006011', months: ['2026-05', '2026-02'], holdings: [1010, 1002], rows_in: 2012 });
  assert.deepEqual(by['C3s-changes'].params, ['S000006011', '2026-05', '2026-02', 20001, 20000, 40001, 40000]);
  assert.equal(by['C3s-changes'].projection, Math.ceil(35.882828282828285 * 2012));
  assert.deepEqual(by['C3s-changes'].after_stop.step, 'C3-changes');
  assert.equal(by['C3-overlap'].projection, 56641);
  assert.equal(by['C3-compare-fund'].projection, 16128);
  assert.equal(by['C3-compare-pair'].projection, 20055);
  assert.equal(by['D2-comp-EEM-2025-11'].projection, Math.ceil((1232 / 1231) * 1244));
  assert.equal(s.summary().status, 'complete');
  // ONEQ's newest served month at 1,030 + an older one at 998: not both in 1,000–1,500 → stop at the pick, Changes never called
  const out = withDay1(sandbox({ responses: [...head, oneq(1030, 998), d1([], 1)] }));
  const r2 = out.run(out.plan({ ...asIs, ledger: out.ledger }));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /R-ONEQ: pick same: no series in \[1000,1500\] with two months/);
  assert.equal(out.calls().length, 8);
  assert.ok(!out.ledgerRecs().some((x) => x.step === 'C3s-changes'));
});

// =====================================================================================================================
// MA-DEC-D1TOOL.DAY2B — follow-ups H-1…H-6 (DAY2.REVIEW §6) and day2b.json
// =====================================================================================================================
const DAY2_LEDGER = path.join(HERE, 'fixtures/day2-ledger');   // day-1 lines (MEASURE v4 stop report App. B) + the two day-2 lines (v6 stop report §2.2)
const day2b = path.join(TOOL, 'plans/day2b.json');
const withDay2 = (s) => { fs.mkdirSync(s.ledger, { recursive: true }); fs.copyFileSync(path.join(DAY2_LEDGER, 'ledger.jsonl'), path.join(s.ledger, 'ledger.jsonl')); return s; };
const AS = { step: 'C3-changes', reason: 'same-size comparison after the C3 stop' };
const dryRunCli = (plan, ledger) => spawnSync(process.execPath, [D1M, 'dry-run', plan, '--ledger', ledger], { env: { PATH: process.env.PATH }, encoding: 'utf8' });

test('H-1 (B2): after a stop, a later query step of the statement WITHOUT rows_in is refused too (run: exit 2, 0 calls; dry-run: exit 2)', () => {
  const s = withDay1(sandbox({ responses: [d1([], 1)] }));
  const bare = { id: 'B2-changes', kind: 'query', statement: 'changes', params: ['S000006410', '2026-06', '2026-03', 20001, 20000, 40001, 40000], budget: 500000 };
  const f = s.plan(basePlan([bare]));
  const r = s.run(f);
  assert.equal(r.code, 2);
  assert.match(r.err, /refused before any call — B2-changes: the previous rung of changes, C3-changes, stopped .* needs "after_stop"/);
  assert.equal(s.calls().length, 0);
  const d = dryRunCli(f, DAY1_LEDGER);
  assert.equal(d.status, 2);
  assert.match(d.stdout, /after_stop: PROBLEM/);
  // the rule itself: no rows_in no longer skips it
  const recs = fs.readFileSync(path.join(DAY1_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.match(afterStopProblem(recs, bare), /needs "after_stop"/);
  // such a step cannot carry after_stop (it is not a ladder rung), so after a stop it can never run
  assert.throws(() => validatePlan(basePlan([{ ...bare, after_stop: AS }])), /after_stop applies to a ladder rung/);
  // a statement whose latest rung did not stop is unaffected (overlap), and so is a statement with no rungs (size-distribution)
  assert.equal(afterStopProblem(recs, { id: 'X', kind: 'query', statement: 'overlap', params: [], budget: 1 }), null);
  assert.equal(afterStopProblem(recs, { id: 'X', kind: 'query', statement: 'size-distribution', params: [], budget: 1 }), null);
});

test('H-2 (B3): an after_stop rung may not be larger than the stopped rung\'s rows_in × the plan factor (default 1.25); a pick is bounded by its window', () => {
  assert.equal(AFTER_STOP_FACTOR_DEFAULT, 1.25);
  // B3 exactly: rows_in 20,000, budget 900,000 → refused before any call
  const s = withDay1(sandbox({ responses: [d1([], 1)] }));
  const r = s.run(s.plan(basePlan([{ ...changesStep('B3-changes', 900000, 20000), after_stop: AS }])));
  assert.equal(r.code, 2);
  assert.match(r.err, /B3-changes: after_stop rung rows_in 20000 > 1\.25 × the stopped rung C3-changes's rows_in 2475 \(3093\) — an after_stop rung may not be larger/);
  assert.equal(s.calls().length, 0);
  const recs = fs.readFileSync(path.join(DAY1_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const st = (n) => ({ ...changesStep('X-changes', 150000, n), after_stop: AS });
  assert.equal(afterStopProblem(recs, st(3093), { maxRowsIn: 3093 }), null);
  assert.match(afterStopProblem(recs, st(3094), { maxRowsIn: 3094 }), /rows_in 3094 > 1\.25 ×/);
  // a declared factor: 1.2122 × 2,475 = 3,000.2 → 3,000 runs, 3,001 does not
  assert.equal(afterStopProblem(recs, st(3000), { maxRowsIn: 3000, factor: 1.2122 }), null);
  assert.match(afterStopProblem(recs, st(3001), { maxRowsIn: 3001, factor: 1.2122 }), /rows_in 3001 > 1\.2122 × the stopped rung C3-changes's rows_in 2475 \(3000\)/);
  // an unbounded rows_in (not a number, not a pick) is refused
  assert.match(afterStopProblem(recs, st(1), { maxRowsIn: null }), /rows_in is not bounded/);
  // a pick-fed rung is checked against the pick's bound before any call (window high 2,000 → rows_in up to 4,000)
  const pick = (hi, extra = {}) => basePlan([{ id: 'R-x', kind: 'query', statement: 'resolve-size', params: ['S000006011', 2], budget: 100, pick: { name: 'same', window: [1000, hi], target_rows_in: 2500 } },
    { ...changesStep('P-changes', 150000, { $: 'same.rows_in' }), params: [{ $: 'same.series_id' }, { $: 'same.months.0' }, { $: 'same.months.1' }, 20001, 20000, 40001, 40000], after_stop: AS }], extra);
  assert.equal(maxRowsInOf(pick(2000), pick(2000).steps[1]), 4000);
  const s2 = withDay1(sandbox({ responses: [d1([], 1)] }));
  const r2 = s2.run(s2.plan(pick(2000)));
  assert.equal(r2.code, 2);
  assert.match(r2.err, /P-changes: after_stop rung rows_in 4000 > 1\.25 ×/);
  assert.equal(s2.calls().length, 0);
  const s3 = withDay1(sandbox({ responses: [d1([], 1)] }));
  assert.match(s3.run(s3.plan(pick(1501, { after_stop_max_factor: 1.2122 }))).err, /P-changes: after_stop rung rows_in 3002 > 1\.2122 ×/);
  // at run time the resolved rows_in is checked too (a pick inside the bound runs)
  const s4 = withDay1(sandbox({ responses: [d1([{ series_id: 'S000006011', report_month: '2026-05', holdings_count: 1500 }, { series_id: 'S000006011', report_month: '2026-02', holdings_count: 1500 }], 4), d1([], 3000 * 30)] }));
  const r4 = s4.run(s4.plan(pick(1500, { after_stop_max_factor: 1.2122 })));
  assert.equal(r4.code, 0, r4.err);
  assert.equal(s4.ledgerRecs().at(-1).rows_in, 3000);
  // the plan field is checked
  for (const bad of [0, -1, '1.25', null, Infinity]) assert.throws(() => validatePlan(basePlan([changesStep('A', 3000, 51)], { after_stop_max_factor: bad })), /after_stop_max_factor" must be a positive number/);
});

test('H-3 (B5): the re-run guard compares step ids ignoring case — c3-CHANGES after C3-changes stops before any call; out/C3-changes.json is not touched', () => {
  const s = withDay1(sandbox({ responses: [d1([], 1)] }));
  fs.mkdirSync(path.join(s.ledger, 'out'), { recursive: true });
  fs.writeFileSync(path.join(s.ledger, 'out', 'C3-changes.json'), 'day-1 output');
  const r = s.run(s.plan(basePlan([{ ...changesStep('c3-CHANGES', 150000, 2100), after_stop: AS }])));
  assert.equal(r.code, 3);
  assert.match(r.err, /c3-CHANGES: step id is already in the ledger as C3-changes \(ids are compared ignoring case\) — never re-run a step/);
  assert.equal(s.calls().length, 0);
  assert.equal(fs.readFileSync(path.join(s.ledger, 'out', 'C3-changes.json'), 'utf8'), 'day-1 output');
  // the attempts file counts too
  const a = sandbox({ responses: [d1([], 1)] });
  fs.mkdirSync(a.ledger, { recursive: true });
  fs.writeFileSync(path.join(a.ledger, 'attempts.jsonl'), `${JSON.stringify({ run_id: 'x', step: 'C1-Changes', t: THU, sha256: 'x' })}\n`);
  assert.match(a.run(a.plan(basePlan([changesStep('c1-changes', 3000, 51)]))).err, /already in the ledger as C1-Changes/);
  assert.equal(a.calls().length, 0);
  // and the source compares in lower case
  assert.match(fs.readFileSync(D1M, 'utf8'), /String\(r\.step\)\.toLowerCase\(\) === step\.id\.toLowerCase\(\)/);
});

test('H-4 (B7): after a stop, the stopped ratio is a floor for every later rung of the statement until a step\'s clear_floor names it', () => {
  // B7 exactly: the after_stop rung measures ratio 10, then a second changes rung of 4,000: projection 143,532 (35.8828 × 4,000), not 40,000
  const s = withDay1(sandbox({ responses: [d1([], 2500 * 10), d1([], 1)] }));
  const r = s.run(s.plan(basePlan([{ ...changesStep('A-changes', 150000, 2500), after_stop: AS }, changesStep('B-changes', 100000, 4000)])));
  assert.equal(r.code, 3);
  assert.match(r.err, /B-changes: projection 143532 \(floor: C3-changes ratio 35\.8828 \(stopped rung; previous rung A-changes 10\.0000 is lower\) × rows_in 4000\) > budget 100000/);
  assert.equal(s.calls().length, 1, 'only the after_stop rung was called');
  // the floor carries over to a later plan (the ledger keeps it)
  const recs = s.ledgerRecs();
  assert.equal(floorOf(recs, changesStep('Z', 1, 1)).step, 'C3-changes');
  const later = sandbox({ responses: [d1([], 1)] });
  fs.mkdirSync(later.ledger, { recursive: true });
  fs.writeFileSync(path.join(later.ledger, 'ledger.jsonl'), recs.map((x) => JSON.stringify(x)).join('\n') + '\n');
  const r2 = later.run(later.plan(basePlan([changesStep('C-changes', 100000, 4000)])));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /C-changes: projection 143532 \(floor: C3-changes/);
  // clear_floor naming the stopped rung lifts it: projection from the previous rung (10 × 4,000)
  const cl = sandbox({ responses: [d1([], 4000 * 10)] });
  fs.mkdirSync(cl.ledger, { recursive: true });
  fs.copyFileSync(path.join(later.ledger, 'ledger.jsonl'), path.join(cl.ledger, 'ledger.jsonl'));
  const r3 = cl.run(cl.plan(basePlan([{ ...changesStep('D-changes', 100000, 4000), clear_floor: { step: 'C3-changes', reason: 'Main Lane decision: the C3 rise was data-driven' } }])));
  assert.equal(r3.code, 0, r3.err);
  assert.equal(cl.ledgerRecs().at(-1).projection, 40000);
  assert.match(cl.ledgerRecs().at(-1).projection_basis, /^A-changes ratio 10\.0000 × rows_in 4000$/);
  // clear_floor must name a stopped rung of the statement with a ratio, and needs a reason
  const bad = sandbox({ responses: [d1([], 1)] });
  fs.mkdirSync(bad.ledger, { recursive: true });
  fs.copyFileSync(path.join(later.ledger, 'ledger.jsonl'), path.join(bad.ledger, 'ledger.jsonl'));
  const r4 = bad.run(bad.plan(basePlan([{ ...changesStep('E-changes', 100000, 4000), clear_floor: { step: 'A-changes', reason: 'not a stopped rung at all' } }])));
  assert.equal(r4.code, 2);
  assert.match(r4.err, /clear_floor names A-changes, which is not a stopped changes rung with a ratio in the ledger/);
  assert.equal(bad.calls().length, 0);
  assert.throws(() => validatePlan(basePlan([{ ...changesStep('F', 1, 1), clear_floor: { step: 'C3-changes' } }])), /clear_floor.reason must say why/);
  assert.throws(() => validatePlan(basePlan([{ id: 'G', kind: 'query', statement: 'changes', params: [], budget: 1, clear_floor: { step: 'C3-changes', reason: 'long enough text' } }])), /clear_floor applies to a ladder rung/);
  // a statement with no stopped rung has no floor
  assert.equal(floorOf(recs, { id: 'O', kind: 'query', statement: 'overlap', rows_in: 1 }), null);
});

test('H-5 (N-2 residual): render refuses a placeholder touching "." on either side (?1.5, 1.?1, t.?1, ?1.x)', () => {
  for (const [sql, p] of [['SELECT ?1.5', [3]], ['SELECT 1.?1', [3]], ['SELECT t.?1 FROM t', ['a']], ['SELECT ?1.x', ['a']], ['SELECT ?1.', [1]]]) assert.throws(() => render(sql, p), /directly (after|before) "\."/, sql);
  for (const [sql, p] of [['SELECT ?1 . 5', [3]], ['SELECT 1. + ?1', [3]], ['SELECT t.a, ?1', [1]], ["SELECT '1.' || ?1", ['x']]]) assert.ok(render(sql, p), sql);
  // no kit statement has a "." touching a placeholder (all still render through the kit's own test)
  for (const f of fs.readdirSync(path.join(REPO, KIT, 'statements'))) {
    const toks = tokenize(fs.readFileSync(path.join(REPO, KIT, 'statements', f), 'utf8'));
    toks.forEach((x, i) => {
      if (x.t !== 'ph') return;
      assert.ok(!(toks[i - 1]?.t === 'code' && toks[i - 1].s.endsWith('.')) && !(toks[i + 1]?.t === 'code' && toks[i + 1].s.startsWith('.')), `${f}: ${x.s}`);
    });
  }
});

test('H-6 (N-3 residual): M-S1 forbid entries and alias targets match ignoring case', () => {
  const T = 'fund_holdings_monthly', F = { forbid: [`SCAN ${T}`] };
  const node = (d) => planNodes([{ id: 1, parent: 0, detail: d }]);
  // the review's case: an upper-case table behind an alias
  assert.deepEqual([...aliasMap('SELECT 1 FROM FUND_HOLDINGS_MONTHLY h').get('h')], ['FUND_HOLDINGS_MONTHLY']);
  assert.equal(mS1(node('SCAN h'), F, 'SELECT 1 FROM FUND_HOLDINGS_MONTHLY h').length, 1);
  // SQLite prints an unaliased upper-case reference as written
  assert.equal(mS1(node('SCAN FUND_HOLDINGS_MONTHLY'), F, 'SELECT 1 FROM FUND_HOLDINGS_MONTHLY').length, 1);
  // an alias written in another case than the plan prints it
  assert.equal(mS1(node('SCAN H'), F, `SELECT 1 FROM ${T} h`).length, 1);
  assert.equal(mS1(node('SCAN h'), F, `SELECT 1 FROM ${T} AS H`).length, 1);
  assert.equal(mS1(node('SCAN Fund_Holdings_Monthly'), { forbid: ['scan FUND_holdings_MONTHLY'] }, 'SELECT 1').length, 1, 'the forbid entry itself in any case');
  assert.equal(mS1(node('CORRELATED SCALAR SUBQUERY 1'), { forbid: ['correlated'] }, 'SELECT 1').length, 1);
  // an alias equal to its table in another case is not an alias; other tables still pass
  assert.deepEqual([...aliasMap(`SELECT 1 FROM ${T} FUND_HOLDINGS_MONTHLY`).keys()], []);
  assert.equal(mS1(node('SCAN etf_master'), F, 'SELECT 1 FROM etf_master m').length, 0);
});

test('day2b fixture ledger: the day-1 lines verbatim, then the two day-2 lines of the v6 stop report §2.2', () => {
  const d1l = fs.readFileSync(path.join(DAY1_LEDGER, 'ledger.jsonl'), 'utf8');
  const d2l = fs.readFileSync(path.join(DAY2_LEDGER, 'ledger.jsonl'), 'utf8');
  assert.ok(d2l.startsWith(d1l));
  const tail = d2l.slice(d1l.length).trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(tail.map((x) => [x.step, x.rows_read, x.rows_in, x.stop, x.running_total]), [['D2-size', 1740, null, null, 123118], ['D2-comp-EEM-2026-02', 2463, 1231, null, 125581]]);
  const rep = fs.readFileSync(path.join(REPO, 'claude/packets/MA-DEC-DIFF.MEASURE_Report_v6stop.md'), 'utf8');
  for (const l of d2l.slice(d1l.length).trim().split('\n')) assert.ok(rep.includes(`\n${l}\n`), 'line is verbatim in the v6 stop report');
});

test('day2b.json: runnable; only the day-2 steps that did not run, in order, with D2b- ids; budgets 2h + 50 / 100; steps otherwise as in day2.json', () => {
  const p = JSON.parse(fs.readFileSync(day2b, 'utf8'));
  const d2p = JSON.parse(fs.readFileSync(day2, 'utf8'));
  assert.deepEqual([p.plan, p.runnable, p.ledger, p.day_cap_rows, p.after_stop_max_factor], ['day2b', true, LEDGER_DIR, 1000000, 1.2122]);
  assert.deepEqual(p.inputs, {});
  assert.deepEqual([p.kit, p.m_s1, p.d1_today_max_rows_read], [d2p.kit, d2p.m_s1, d2p.d1_today_max_rows_read]);
  assert.deepEqual(p.steps.map((x) => x.id), ['D2b-comp-EEM-2025-11', 'D2b-comp-c2-2026-06', 'D2b-comp-c2-2026-03', 'D2b-comp-XLE-2026-06', 'D2b-comp-XLE-2026-03',
    'D2b-R-ONEQ', 'D2b-C3s-changes', 'D2b-C3-overlap', 'D2b-C3-compare-fund', 'D2b-C3-compare-pair']);
  assert.ok(!p.steps.some((x) => x.statement === 'size-distribution' || /^D2b-(C4|C5|E)/.test(x.id) || /exposure/.test(x.statement)));
  const old = Object.fromEntries(d2p.steps.map((x) => [x.id, x]));
  const strip = (x, ...k) => { const y = { ...x }; for (const f of ['id', 'note', ...k]) delete y[f]; return y; };
  // composition: same statement, params and rows_in as day2.json; budget 2 × holdings + 50
  for (const x of p.steps.filter((y) => y.statement === 'composition')) {
    const o = old[x.id.replace('D2b-', 'D2-')];
    assert.deepEqual(strip(x, 'budget'), strip(o, 'budget'), x.id);
    assert.equal(x.budget, 2 * x.rows_in + 50, x.id);
  }
  // R-ONEQ: as day2.json, budget 50 → 100, same 1,000–1,500 gate
  assert.deepEqual(strip(p.steps[5], 'budget'), strip(old['R-ONEQ'], 'budget'));
  assert.deepEqual([old['R-ONEQ'].budget, p.steps[5].budget, p.steps[5].pick.window], [50, 100, [1000, 1500]]);
  // C3s-changes and the three C3 steps: exactly as day2.json but for the id (C3s keeps its after_stop on C3-changes)
  for (const id of ['C3s-changes', 'C3-overlap', 'C3-compare-fund', 'C3-compare-pair']) assert.deepEqual(strip(p.steps.find((x) => x.id === `D2b-${id}`), 'x'), strip(old[id], 'x'), id);
  for (const id of ['C3s-changes', 'C3-overlap', 'C3-compare-fund', 'C3-compare-pair']) assert.equal(p.steps.find((x) => x.id === `D2b-${id}`).note, old[id].note, id);
  assert.deepEqual(p.steps.filter((x) => x.after_stop).map((x) => [x.id, x.after_stop]), [['D2b-C3s-changes', old['C3s-changes'].after_stop]]);
  // H-2: the factor allows the largest rows_in the pick can give (2 × 1,500 = 3,000) and nothing larger
  assert.equal(Math.floor(p.after_stop_max_factor * 2475), 3000);
  assert.equal(maxRowsInOf(p, p.steps[6]), 3000);
  // the plan note states how the 1.5× rule applies across funds (one composition chain)
  assert.match(p.note, /ONE ratio chain across the three funds/);
  assert.match(p.note, /k > 29\.5 rows per call/);
  // validates; no day-1 or day-2 id is reused (ignoring case)
  validatePlan(JSON.parse(fs.readFileSync(day2b, 'utf8')));
  const used = new Set(fs.readFileSync(path.join(DAY2_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l).step.toLowerCase()));
  for (const x of [...d2p.steps]) used.add(x.id.toLowerCase());
  assert.ok(p.steps.every((x) => !used.has(x.id.toLowerCase())));
});

test('day2b.json: dry-run against the day-2 fixture ledger — no collision, after_stop ok, every projection ≤ its budget (also at the measured +1 per call)', () => {
  const r = dryRunCli(day2b, DAY2_LEDGER);
  assert.equal(r.status, 0, r.stderr);
  const out = r.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /day2-ledger — 23 record\(s\); step-id collisions: none; after_stop: ok/);
  assert.match(out, /D2b-comp-EEM-2025-11 .*\n.*\n.*\n    projection: D2-comp-EEM-2026-02 ratio 2\.0008 × rows_in 1244 = 2,490 ≤ budget 2,538; rows_in ≤ 10 × 1231 ok → runs/);
  for (const [id, n, proj, b] of [['c2-2026-06', 248, 497, 546], ['c2-2026-03', 247, 495, 544], ['XLE-2026-06', 25, 51, 100], ['XLE-2026-03', 26, 53, 102]]) {
    assert.match(out, new RegExp(`D2b-comp-${id} .*\\n.*\\n.*\\n    projection: ratio of D2b-comp-\\S+ \\(measured earlier in this run\\) × rows_in — known at run time; if it equals D2-comp-EEM-2026-02's 2\\.0008: × rows_in ${n} = ${proj} ≤ budget ${b} → runs`), id);
  }
  assert.match(out, /D2b-C3s-changes .*\n.*\n.*\n    projection: C3-changes ratio 35\.8828 \(stopped rung\) × rows_in 2000…3000 = 71,766…107,649 ≤ budget 150,000; rows_in ≤ 10 × 2475 ok; after_stop size: rows_in ≤ 1\.2122 × 2475 = 3000 ok → runs/);
  assert.match(out, /D2b-C3-overlap .*\n.*\n.*\n    projection: C2-overlap ratio 22\.8848 × rows_in 2475 = 56,641 ≤ budget 150,000/);
  assert.match(out, /D2b-C3-compare-fund .*\n.*\n.*\n    projection: C2-compare-fund ratio 13\.1008 × rows_in 1231 = 16,128 ≤ budget 150,000/);
  assert.match(out, /D2b-C3-compare-pair .*\n.*\n.*\n    projection: C2-compare-pair ratio 8\.1030 × rows_in 2475 = 20,055 ≤ budget 150,000/);
  assert.match(out, /planned maximum \(every step at budget\): 603,930 rows ≤ day cap 1,000,000/);
  // the chain at the measured cost law (2 reads per row + 1 per call): each projection from the rung before, as run computes it
  const p = JSON.parse(fs.readFileSync(day2b, 'utf8'));
  let prev = { rows_in: 1231, rows_read: 2463 };
  for (const x of p.steps.filter((y) => y.statement === 'composition')) {
    const proj = Math.ceil((prev.rows_read / prev.rows_in) * x.rows_in);
    assert.ok(proj <= x.budget, `${x.id}: ${proj} ≤ ${x.budget}`);
    const read = 2 * x.rows_in + 1;
    assert.ok(read / x.rows_in <= 1.5 * (prev.rows_read / prev.rows_in), `${x.id}: no false 1.5× stop`);
    prev = { rows_in: x.rows_in, rows_read: read };
  }
  // a day-2 id in any case would be caught
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd1m-d2b-'));
  const q = JSON.parse(fs.readFileSync(day2b, 'utf8'));
  q.steps[0].id = 'd2-COMP-eem-2026-02';
  fs.writeFileSync(path.join(tmp, 'q.json'), JSON.stringify(q));
  const bad = dryRunCli(path.join(tmp, 'q.json'), DAY2_LEDGER);
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /step id\(s\) already in the ledger: d2-COMP-eem-2026-02/);
  // a pick window that could give 3,001 is refused by the declared factor
  const w = JSON.parse(fs.readFileSync(day2b, 'utf8'));
  w.steps[5].pick.window = [1000, 1501];
  fs.writeFileSync(path.join(tmp, 'w.json'), JSON.stringify(w));
  assert.match(dryRunCli(path.join(tmp, 'w.json'), DAY2_LEDGER).stderr, /D2b-C3s-changes: after_stop rung rows_in 3002 > 1\.2122 ×/);
});

test('day2b.json: end to end on canned answers over the day-2 ledger (2 reads per row + 1) — completes; ONEQ outside 1,000–1,500 stops at R-ONEQ', () => {
  const asIs = JSON.parse(fs.readFileSync(day2b, 'utf8'));
  const comp = (n) => d1([{ total_rows: n, null_cusip_rows: 0, blank_cusip_rows: 0, zero_cusip_rows: 0, no_cusip_rows: 0, distinct_cusips: n, dup_cusip_rows: 0, dup_cusip_keys: 0, largest_cusip_group: 1, largest_no_cusip_name_group: null, no_cusip_null_name_rows: 0 }], 2 * n + 1);
  const head = [comp(1244), comp(248), comp(247), comp(25), comp(26)];
  const oneq = (a, b) => d1([{ series_id: 'S000006011', report_month: '2026-05', holdings_count: a }, { series_id: 'S000006011', report_month: '2026-02', holdings_count: b }], 4);
  const s = withDay2(sandbox({ responses: [...head, oneq(1500, 1500), d1([], 3000 * 22), d1([], 2475 * 23), d1([], 1231 * 13), d1([], 2475 * 8)] }));
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  assert.equal(s.calls().length, 10);
  const recs = s.ledgerRecs().slice(23);
  const by = Object.fromEntries(recs.map((x) => [x.step, x]));
  assert.deepEqual(Object.keys(by), asIs.steps.map((x) => x.id));
  assert.equal(by['D2b-comp-EEM-2025-11'].projection, 2490);
  assert.equal(by['D2b-comp-XLE-2026-03'].projection, 54);
  assert.ok(recs.every((x) => x.projection <= x.budget && x.stop === null));
  assert.equal(by['D2b-C3s-changes'].rows_in, 3000);
  assert.equal(by['D2b-C3s-changes'].projection, Math.ceil(35.882828282828285 * 3000));
  assert.equal(by['D2b-C3s-changes'].after_stop.step, 'C3-changes');
  assert.deepEqual([by['D2b-C3-overlap'].projection, by['D2b-C3-compare-fund'].projection, by['D2b-C3-compare-pair'].projection], [56641, 16128, 20055]);
  // the running total starts from the day's ledger (both days are 2026-12-17 in the fixture)
  assert.equal(by['D2b-comp-EEM-2025-11'].running_total, 125581 + 2489);
  // ONEQ at 1,030 / 998 → stop at the pick, no Changes call
  const out = withDay2(sandbox({ responses: [...head, oneq(1030, 998)] }));
  const r2 = out.run(out.plan({ ...asIs, ledger: out.ledger }));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /D2b-R-ONEQ: pick same: no series in \[1000,1500\] with two months/);
  assert.equal(out.calls().length, 6);
});

// =====================================================================================================================
// MA-DEC-D1TOOL.DAY2C item 1: max_ratio_rise — a plan-declared ratio tolerance (1.5 to 3.0) replacing 1.5 for one step
// =====================================================================================================================
test('DAY2C max_ratio_rise: validation — a number from 1.5 to 3.0, on a ladder rung only, never on a largest rung', () => {
  for (const ok of [1.5, 2, 2.75, 3, 3.0]) validatePlan(basePlan([changesStep('A', 3000, 51, { max_ratio_rise: ok })]));
  for (const bad of [1.49, 3.01, 0, -2, 1, 10, Infinity, null, '2', true, [2]]) {
    assert.throws(() => validatePlan(basePlan([changesStep('A', 3000, 51, { max_ratio_rise: bad })])), /A max_ratio_rise must be a number from 1\.5 to 3/, String(bad));
  }
  // not on a step without rows_in, a pick, a month look-up or an explain step
  assert.throws(() => validatePlan(basePlan([{ id: 'B', kind: 'query', statement: 'changes', params: [], budget: 1, max_ratio_rise: 2 }])), /B: max_ratio_rise applies to a ladder rung/);
  assert.throws(() => validatePlan(basePlan([{ id: 'R', kind: 'query', statement: 'resolve-size', params: ['S', 2], budget: 100, rows_in: 5, pick: { name: 'p', window: [1, 2], target_rows_in: 2 }, max_ratio_rise: 2 }])), /R: max_ratio_rise applies to a ladder rung/);
  assert.throws(() => validatePlan(basePlan([{ id: 'M', kind: 'query', statement: 'resolve-months', params: ['S', 2], budget: 100, rows_in: 5, months_as: 'm', max_ratio_rise: 2 }])), /M: max_ratio_rise applies to a ladder rung/);
  assert.throws(() => validatePlan(basePlan([{ id: 'E', kind: 'explain', statement: 'changes', params: [], budget: 0, max_ratio_rise: 2 }])), /E: max_ratio_rise applies to a ladder rung/);
  assert.throws(() => validatePlan(basePlan([changesStep('L', 3000, 51, { largest: true, max_ratio_rise: 2 })])), /L: max_ratio_rise may not be set on a largest rung/);
  // the CLI refuses such a plan before any call
  const s = sandbox({ responses: [d1([], 1)] });
  const r = s.run(s.plan(basePlan([changesStep('A', 3000, 51, { max_ratio_rise: 3.5 })])));
  assert.equal(r.code, 2);
  assert.match(r.err, /REFUSED: plan: step A max_ratio_rise must be a number from 1\.5 to 3/);
  assert.equal(s.calls().length, 0);
});

test('DAY2C max_ratio_rise: a 2.5× rise passes under 3.0 and is recorded; a 3.2× rise stops; without the field 1.5 still applies', () => {
  // C1 ratio 2.0 → C2 ratio 5.0 (2.5×) → C3 ratio 16.0 (3.2×)
  const s = sandbox({ responses: [d1([], 102), d1([], 2500), d1([], 2475 * 16)] });
  const r = s.run(s.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 30000, 500, { max_ratio_rise: 3 }), changesStep('C3', 150000, 2475, { max_ratio_rise: 3 })])));
  assert.equal(r.code, 3);
  assert.match(r.err, /STOP: C3: ratio 16\.0000 rose > 3× from C2 \(5\.0000\) \(max_ratio_rise declared by the plan\)/);
  assert.equal(s.calls().length, 3);
  const recs = s.ledgerRecs();
  assert.deepEqual(recs.map((x) => [x.step, x.max_ratio_rise, x.stop === null]), [['C1', 1.5, true], ['C2', 3, true], ['C3', 3, false]]);
  assert.deepEqual(s.summary().steps.map((x) => x.max_ratio_rise), [1.5, 3, 3]);
  // the same 2.5× rise with no max_ratio_rise stops at 1.5× (default unchanged, message unchanged)
  const d = sandbox({ responses: [d1([], 102), d1([], 2500)] });
  const r2 = d.run(d.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 30000, 500)])));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /STOP: C2: ratio 5\.0000 rose > 1\.5× from C1 \(2\.0000\)$/m);
  assert.equal(d.ledgerRecs()[1].max_ratio_rise, 1.5);
  // exactly 3.0× is not a rise above the tolerance
  const e = sandbox({ responses: [d1([], 102), d1([], 3000)] });
  assert.equal(e.run(e.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 30000, 500, { max_ratio_rise: 3 })]))).code, 0);
});

test('DAY2C max_ratio_rise: every other stop is unchanged — rows_read > 2 × budget, projection > budget, writes, errors, after_stop; the largest gate keeps 1.5', () => {
  // ratio 5.0 is inside 3 × 2.0, but 2,500 > 2 × budget 1,000 → stop
  const o = sandbox({ responses: [d1([], 102), d1([], 2500)] });
  const r = o.run(o.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 1000, 500, { max_ratio_rise: 3 })])));
  assert.equal(r.code, 3);
  assert.match(r.err, /STOP: C2: rows_read 2500 > 2 × budget 1000$/m);
  // the projection gate still stops before the call (2.0 × 500 = 1,000 > 900)
  const p = sandbox({ responses: [d1([], 102), d1([], 1)] });
  assert.match(p.run(p.plan(basePlan([changesStep('C1', 3000, 51), changesStep('C2', 900, 500, { max_ratio_rise: 3 })]))).err, /C2: projection 1000 \(C1 ratio 2\.0000 × rows_in 500\) > budget 900/);
  assert.equal(p.calls().length, 1);
  // a write still stops
  const w = sandbox({ responses: [d1([], 10, { rows_written: 1 })] });
  assert.match(w.run(w.plan(basePlan([changesStep('C1', 3000, 51, { max_ratio_rise: 3 })]))).err, /rows_written 1/);
  // a D1 error still stops
  const x = sandbox({ responses: [{ json: [{ success: false, error: 'boom' }] }] });
  assert.match(x.run(x.plan(basePlan([changesStep('C1', 3000, 51, { max_ratio_rise: 3 })]))).err, /D1 error/);
  // after a stop, max_ratio_rise does not replace after_stop
  const a = withDay1(sandbox({ responses: [d1([], 1)] }));
  const ra = a.run(a.plan(basePlan([changesStep('C3s', 150000, 2000, { max_ratio_rise: 3 })])));
  assert.equal(ra.code, 2);
  assert.match(ra.err, /a later rung needs "after_stop"/);
  assert.equal(a.calls().length, 0);
  // the largest gate's history check still uses RATIO_RISE_MAX (1.5); only the post-call ratio stop reads the step's value
  const src = fs.readFileSync(D1M, 'utf8');
  assert.match(src, /const held = \(k\) => k >= 1 && h\[k\]\.ratio <= RATIO_RISE_MAX \* h\[k - 1\]\.ratio;/);
  assert.match(src, /const rise = ratioRiseOf\(step\);/);
  assert.equal((src.match(/RATIO_RISE_MAX \*/g) || []).length, 1, 'RATIO_RISE_MAX multiplies only in the largest gate');
});

// =====================================================================================================================
// MA-DEC-D1TOOL.DAY2C item 2: plans/day2c.json — IVV/VOO on all four tabs + coverage
// =====================================================================================================================
const DAY2C_LEDGER = path.join(HERE, 'fixtures/day2c-ledger');   // day-1 + day-2 lines (day2-ledger) + v7 stop report §10 lines 24–30
const day2c = path.join(TOOL, 'plans/day2c.json');
const withDay2c = (s) => { fs.mkdirSync(s.ledger, { recursive: true }); fs.copyFileSync(path.join(DAY2C_LEDGER, 'ledger.jsonl'), path.join(s.ledger, 'ledger.jsonl')); return s; };
const FRI = '2026-12-18T08:00:00Z';

test('day2c fixture ledger: the day2b fixture verbatim, then the seven v7 lines of the stop report §10; its sha256 is the real ledger\'s after v7', () => {
  const d2 = fs.readFileSync(path.join(DAY2_LEDGER, 'ledger.jsonl'), 'utf8');
  const d2c = fs.readFileSync(path.join(DAY2C_LEDGER, 'ledger.jsonl'), 'utf8');
  assert.ok(d2c.startsWith(d2));
  const tail = d2c.slice(d2.length).trim().split('\n');
  assert.equal(tail.length, 7);
  const rep = fs.readFileSync(path.join(REPO, 'claude/packets/MA-DEC-DIFF.MEASURE_Report_v7stop.md'), 'utf8');
  for (const l of tail) assert.ok(rep.includes(`\n${l}\n`), 'line is verbatim in the v7 stop report');
  assert.deepEqual(tail.map((l) => JSON.parse(l)).map((x) => [x.step, x.rows_read]).at(-1), ['D2b-C3s-changes', 119192]);
  // the v7 report §2 gives the real ledger's sha256 after the run (30 lines): the fixture is byte-identical to it
  assert.equal(sha256(d2c), '612d45521ba5aac0fa87466bbcebc726c510c4439676735f6132f7710b176b98');
  assert.ok(rep.includes('sha256 `612d45521ba5aac0fa87466bbcebc726c510c4439676735f6132f7710b176b98`'));
});

test('day2c.json: runnable; coverage → R-IVV, R-VOO → compare-fund IVV, VOO → compare-pair → overlap → Changes IVV, VOO; budgets as the Control; no other step', () => {
  const p = JSON.parse(fs.readFileSync(day2c, 'utf8'));
  const b = JSON.parse(fs.readFileSync(day2b, 'utf8'));
  assert.deepEqual([p.plan, p.runnable, p.ledger, p.day_cap_rows, p.after_stop_max_factor], ['day2c', true, LEDGER_DIR, 1000000, undefined]);
  assert.deepEqual([p.kit, p.m_s1, p.d1_today_max_rows_read, p.inputs], [b.kit, b.m_s1, b.d1_today_max_rows_read, {}]);
  assert.deepEqual(p.steps.map((x) => [x.id, x.statement, x.budget]), [
    ['D2c-coverage', 'coverage', 2500], ['D2c-R-IVV', 'resolve-size', 100], ['D2c-R-VOO', 'resolve-size', 100],
    ['D2c-compare-fund-IVV', 'compare-fund', 30000], ['D2c-compare-fund-VOO', 'compare-fund', 30000],
    ['D2c-compare-pair-IVV-VOO', 'compare-pair', 60000], ['D2c-overlap-IVV-VOO', 'overlap', 100000],
    ['D2c-changes-IVV', 'changes', 100000], ['D2c-changes-VOO', 'changes', 100000]]);
  assert.equal(p.steps.reduce((a, x) => a + x.budget, 0), 422700);
  assert.deepEqual(p.steps[0].params, []);
  // R: IVV S000004310 and VOO S000002839, two newest served months, window [450, 750]
  assert.deepEqual(p.steps.slice(1, 3).map((x) => [x.params, x.pick.name, x.pick.window, x.pick.max_rows_in]), [[['S000004310', 2], 'ivv', [450, 750], undefined], [['S000002839', 2], 'voo', [450, 750], undefined]]);
  // every rung has max_ratio_rise 3.0; coverage and R have none
  assert.deepEqual(p.steps.map((x) => x.max_ratio_rise ?? null), [null, null, null, 3, 3, 3, 3, 3, 3]);
  // params: newest month of each fund; Changes the fund's two newest months
  const r = (x) => ({ $: x });
  assert.deepEqual(p.steps[3].params, [r('ivv.series_id'), r('ivv.months.0'), 20001, 20000]);
  assert.deepEqual(p.steps[4].params, [r('voo.series_id'), r('voo.months.0'), 20001, 20000]);
  for (const i of [5, 6]) assert.deepEqual(p.steps[i].params, [r('ivv.series_id'), r('ivv.months.0'), r('voo.series_id'), r('voo.months.0'), 20001, 20000, 40001, 40000]);
  assert.deepEqual(p.steps[7].params, [r('ivv.series_id'), r('ivv.months.0'), r('ivv.months.1'), 20001, 20000, 40001, 40000]);
  assert.deepEqual(p.steps[8].params, [r('voo.series_id'), r('voo.months.0'), r('voo.months.1'), 20001, 20000, 40001, 40000]);
  assert.deepEqual(p.steps.map((x) => x.rows_in ?? null), [null, null, null, 507, 519, 1026, 1026, r('ivv.rows_in'), r('voo.rows_in')]);
  // after_stop only on Changes IVV, naming the latest stopped changes rung; Changes VOO follows a rung of this run
  assert.deepEqual(p.steps.filter((x) => x.after_stop).map((x) => [x.id, x.after_stop.step]), [['D2c-changes-IVV', 'D2b-C3s-changes']]);
  // no other step: no C4, C5, Exposure, composition or size step; no rung above ≈ 1,100 rows per side
  assert.ok(!p.steps.some((x) => /exposure|composition|size-distribution/.test(x.statement) || /C4|C5/.test(x.id)));
  assert.ok(p.steps.slice(1, 3).every((x) => x.pick.window[1] <= 1100));
  for (const x of p.steps) assert.ok(/^D2c-/.test(x.id));
  validatePlan(JSON.parse(fs.readFileSync(day2c, 'utf8')));
  // no id used before (ledger, or any earlier plan), ignoring case
  const used = new Set(fs.readFileSync(path.join(DAY2C_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l).step.toLowerCase()));
  for (const f of ['day1.json', 'day2.json', 'day2b.json', 'exposure.json']) for (const x of JSON.parse(fs.readFileSync(path.join(TOOL, 'plans', f), 'utf8')).steps) used.add(x.id.toLowerCase());
  assert.ok(p.steps.every((x) => !used.has(x.id.toLowerCase())));
});

test('day2c.json: dry-run against the day2c fixture ledger — no collision, after_stop ok, every projection ≤ its budget, planned maximum 422,700', () => {
  const res = dryRunCli(day2c, DAY2C_LEDGER);
  assert.equal(res.status, 0, res.stderr);
  const out = res.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /day2c-ledger — 30 record\(s\); step-id collisions: none; after_stop: ok/);
  assert.match(out, /D2c-compare-fund-IVV .*\n.*\n.*\n    projection: C2-compare-fund ratio 13\.1008 × rows_in 507 = 6,643 ≤ budget 30,000; rows_in ≤ 10 × 248 ok → runs/);
  assert.match(out, /D2c-compare-fund-VOO .*\n.*\n.*\n    projection: ratio of D2c-compare-fund-IVV \(measured earlier in this run\) × rows_in — known at run time; if it equals C2-compare-fund's 13\.1008: × rows_in 519 = 6,800 ≤ budget 30,000 → runs/);
  assert.match(out, /D2c-compare-pair-IVV-VOO .*\n.*\n.*\n    projection: C2-compare-pair ratio 8\.1030 × rows_in 1026 = 8,314 ≤ budget 60,000; rows_in ≤ 10 × 495 ok → runs/);
  assert.match(out, /D2c-overlap-IVV-VOO .*\n.*\n.*\n    projection: C2-overlap ratio 22\.8848 × rows_in 1026 = 23,480 ≤ budget 100,000; rows_in ≤ 10 × 495 ok → runs/);
  assert.match(out, /D2c-changes-IVV .*\n.*\n.*after_stop D2b-C3s-changes .*\n    projection: D2b-C3s-changes ratio 58\.1708 \(stopped rung\) × rows_in 900…1500 = 52,354…87,257 ≤ budget 100,000; rows_in ≤ 10 × 2049 ok; after_stop size: rows_in ≤ 1\.25 × 2049 = 2561 ok → runs/);
  assert.match(out, /D2c-changes-VOO .*\n.*\n.*\n    projection: ratio of D2c-changes-IVV \(measured earlier in this run\) × rows_in — known at run time; if it equals D2b-C3s-changes's 58\.1708: × rows_in 900…1500 = 52,354…87,257 ≤ budget 100,000 → runs/);
  assert.equal((out.match(/→ runs/g) || []).length, 6);
  assert.ok(!/STOPS before the call/.test(out));
  assert.equal((out.match(/max_ratio_rise 3 \(ratio stop at > 3× the previous rung, not 1\.5×\)/g) || []).length, 6);
  assert.match(out, /planned maximum \(every step at budget\): 422,700 rows ≤ day cap 1,000,000/);
  // with today's 122,782 (v7) the day stays under the cap: 545,482
  const fri = fs.readFileSync(path.join(DAY2C_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((x) => x.t_start.startsWith('2026-12-18'));
  assert.equal(fri.reduce((a, x) => a + x.rows_read, 0), 122782);
  assert.ok(122782 + 422700 <= 1000000);
  // after_stop on Changes VOO too would be refused (it follows a rung of this run)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'd1m-d2c-'));
  const q = JSON.parse(fs.readFileSync(day2c, 'utf8'));
  q.steps[8].after_stop = q.steps[7].after_stop;
  fs.writeFileSync(path.join(tmp, 'q.json'), JSON.stringify(q));
  assert.match(dryRunCli(path.join(tmp, 'q.json'), DAY2C_LEDGER).stderr, /D2c-changes-VOO: after_stop on a rung that follows an earlier changes rung of this plan/);
  // and Changes IVV without after_stop would be refused (the latest changes rung stopped)
  const n = JSON.parse(fs.readFileSync(day2c, 'utf8'));
  delete n.steps[7].after_stop;
  fs.writeFileSync(path.join(tmp, 'n.json'), JSON.stringify(n));
  assert.match(dryRunCli(path.join(tmp, 'n.json'), DAY2C_LEDGER).stderr, /D2c-changes-IVV: the previous rung of changes, D2b-C3s-changes, stopped/);
});

test('day2c.json: end to end on canned answers over the day2c ledger — completes; projections and max_ratio_rise recorded; IVV outside 450–750 stops at R-IVV', () => {
  const asIs = JSON.parse(fs.readFileSync(day2c, 'utf8'));
  const cov = d1([{ series: 245, unknown_holdings: 0, le_500: 165, le_550: 168, le_600: 170, le_650: 172, le_700: 175, le_1000: 187, n_450_750: 6, series_450_750: 'IVV S000004310 2026-06 507;VOO S000002839 2026-06 519' }], 1800);
  const size = (s, a, b) => d1([{ series_id: s, report_month: '2026-06', holdings_count: a }, { series_id: s, report_month: '2026-03', holdings_count: b }], 4);
  const answers = [cov, size('S000004310', 507, 506), size('S000002839', 519, 518),
    d1([], 507 * 14), d1([], 519 * 15), d1([], 1026 * 9), d1([], 1026 * 25), d1([], 1013 * 60), d1([], 1037 * 62)];
  const s = withDay2c(sandbox({ responses: answers, now: FRI, d1today: { ok: true, date: '2026-12-18', rowsRead: 200000 } }));
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  assert.equal(s.calls().length, 9);
  const recs = s.ledgerRecs().slice(30);
  const by = Object.fromEntries(recs.map((x) => [x.step, x]));
  assert.deepEqual(Object.keys(by), asIs.steps.map((x) => x.id));
  assert.ok(recs.every((x) => x.stop === null && x.projection <= x.budget));
  assert.equal(by['D2c-coverage'].running_total, 122782 + 1800);
  assert.deepEqual([by['D2c-compare-fund-IVV'].projection, by['D2c-compare-pair-IVV-VOO'].projection, by['D2c-overlap-IVV-VOO'].projection], [6643, 8314, 23480]);
  assert.equal(by['D2c-compare-fund-VOO'].projection, Math.ceil(14 * 519));
  // Changes IVV: rows_in from the pick (507 + 506), projection from the stopped rung's ratio, after_stop recorded
  assert.equal(by['D2c-changes-IVV'].rows_in, 1013);
  assert.equal(by['D2c-changes-IVV'].projection, Math.ceil(58.17081503172279 * 1013));
  assert.equal(by['D2c-changes-IVV'].after_stop.step, 'D2b-C3s-changes');
  // Changes VOO: IVV measured 60 > the 58.17 floor → projection from IVV's ratio; no after_stop
  assert.equal(by['D2c-changes-VOO'].rows_in, 1037);
  assert.equal(by['D2c-changes-VOO'].projection, Math.ceil(60 * 1037));
  assert.equal(by['D2c-changes-VOO'].after_stop, null);
  assert.deepEqual(recs.map((x) => x.max_ratio_rise), [1.5, 1.5, 1.5, 3, 3, 3, 3, 3, 3]);
  assert.deepEqual(by['D2c-changes-VOO'].params.slice(0, 3), ['S000002839', '2026-06', '2026-03']);
  assert.deepEqual(by['D2c-overlap-IVV-VOO'].params.slice(0, 4), ['S000004310', '2026-06', 'S000002839', '2026-06']);
  // a compare-fund ratio 2.75× C2's (the v7 C2 → ONEQ spread) passes under 3.0; 1.5× would have stopped it
  const k = withDay2c(sandbox({ responses: [cov, size('S000004310', 507, 506), size('S000002839', 519, 518), d1([], Math.round(507 * 13.1008 * 2.75)), d1([], 1)], now: FRI, d1today: { ok: true, date: '2026-12-18', rowsRead: 200000 } }));
  const rk = k.run(k.plan({ ...asIs, ledger: k.ledger }));
  assert.ok(k.ledgerRecs()[33].stop === null, 'compare-fund IVV at 2.75× did not stop');
  assert.notEqual(rk.code, 2);
  // IVV's newest served month at 760 → stop at the pick; nothing after it runs
  const out = withDay2c(sandbox({ responses: [cov, size('S000004310', 760, 506)], now: FRI, d1today: { ok: true, date: '2026-12-18', rowsRead: 200000 } }));
  const r2 = out.run(out.plan({ ...asIs, ledger: out.ledger }));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /D2c-R-IVV: pick ivv: no series in \[450,750\] with two months/);
  assert.equal(out.calls().length, 2);
});

// =====================================================================================================================
// MA-DEC-D1TOOL.EXPO: plans/expo.json — S&P 500 pairs counts (IVV / VOO / SPY; Overlap + Compare pair IVV vs VOO) and
// Exposure's first rungs (M0, E0, E1′). E1 is out (it cannot fit today's day cap at an evidence-based budget).
// =====================================================================================================================
const EXPO_LEDGER = path.join(HERE, 'fixtures/expo-ledger');   // the real ledger after MEASURE v8, byte for byte (39 lines)
const expo = path.join(TOOL, 'plans/expo.json');
const withExpo = (s) => { fs.mkdirSync(s.ledger, { recursive: true }); fs.copyFileSync(path.join(EXPO_LEDGER, 'ledger.jsonl'), path.join(s.ledger, 'ledger.jsonl')); return s; };
const EXPO_SPENT = 206333;   // today's (2026-12-18) rows before this plan: MEASURE v8 report §2

test('expo fixture ledger: the day2c fixture verbatim, then the nine v8 lines; sha256 f94a21fb… (39 lines); today holds 206,333 rows', () => {
  const d2c = fs.readFileSync(path.join(DAY2C_LEDGER, 'ledger.jsonl'), 'utf8');
  const ex = fs.readFileSync(path.join(EXPO_LEDGER, 'ledger.jsonl'), 'utf8');
  assert.equal(sha256(ex), 'f94a21fbceb65e2197733ee98b8f87934b1a4a91a3bbc447c014b0bccfaf40e0');
  assert.ok(ex.startsWith(d2c));
  const recs = ex.trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(recs.length, 39);
  assert.deepEqual(recs.slice(30).map((x) => x.step), ['D2c-coverage', 'D2c-R-IVV', 'D2c-R-VOO', 'D2c-compare-fund-IVV', 'D2c-compare-fund-VOO',
    'D2c-compare-pair-IVV-VOO', 'D2c-overlap-IVV-VOO', 'D2c-changes-IVV', 'D2c-changes-VOO']);
  assert.equal(recs.filter((x) => x.t_start.startsWith('2026-12-18')).reduce((a, x) => a + x.rows_read, 0), EXPO_SPENT);
  // the IVV / VOO months and sizes the plan's literals come from
  const out = Object.fromEntries(recs.filter((x) => x.outputs).map((x) => [x.step, x.outputs]));
  assert.deepEqual(out['D2c-R-IVV'].ivv, { series_id: 'S000004310', months: ['2026-03', '2025-12'], holdings: [507, 507], rows_in: 1014 });
  assert.deepEqual(out['D2c-R-VOO'].voo, { series_id: 'S000002839', months: ['2026-03', '2025-12'], holdings: [519, 518], rows_in: 1037 });
});

test('expo.json: runnable; pairs counts (IVV, VOO, Overlap, Compare pair, then SPY last) and M0 / E0 / E1′; no E1, E2 or E3; budgets from the measured full statements', () => {
  const p = JSON.parse(fs.readFileSync(expo, 'utf8'));
  const ex = JSON.parse(fs.readFileSync(path.join(TOOL, 'plans/exposure.json'), 'utf8'));
  assert.deepEqual([p.plan, p.runnable, p.ledger, p.day_cap_rows, p.d1_today_max_rows_read, p.inputs, p.kit], ['expo', true, LEDGER_DIR, 1000000, 2500000, {}, KIT]);
  assert.deepEqual(p.m_s1, ex.m_s1, 'the exposure M-S1 exemptions, unchanged');
  assert.deepEqual(p.steps.map((x) => [x.id, x.kind, x.statement, x.budget]), [
    ['E-M0-changes-pairs', 'explain', 'changes-pairs', 0], ['E-M0-overlap-pairs', 'explain', 'overlap-pairs', 0], ['E-M0-compare-pair-pairs', 'explain', 'compare-pair-pairs', 0],
    ['E-changes-pairs-IVV', 'query', 'changes-pairs', 23000], ['E-changes-pairs-VOO', 'query', 'changes-pairs', 23000],
    ['E-overlap-pairs-IVV-VOO', 'query', 'overlap-pairs', 22000], ['E-compare-pair-pairs-IVV-VOO', 'query', 'compare-pair-pairs', 8000],
    ['E-M0-E0-ticker', 'explain', 'exposure-e0-ticker', 0], ['E-M0-E0-name', 'explain', 'exposure-e0-name', 0],
    ['E-M0-E1p', 'explain', 'exposure-one-series', 0], ['E-M0-E1', 'explain', 'exposure-stock', 0],
    ['E-E0-ticker-NVDA', 'query', 'exposure-e0-ticker', 20000], ['E-E0-name-APPLE', 'query', 'exposure-e0-name', 20000], ['E-E1p-NVDA-IVV', 'query', 'exposure-one-series', 20000],
    ['E-R-SPY', 'query', 'resolve-size', 100], ['E-changes-pairs-SPY', 'query', 'changes-pairs', 23000]]);
  const total = p.steps.reduce((a, x) => a + x.budget, 0);
  assert.equal(total, 159100);
  assert.ok(EXPO_SPENT + total <= 1000000, 'today\'s worst case 365,433 ≤ 1,000,000');
  // E1 is out: no query on the full exposure statement (its hit scan is ≈ 2 × up to 362,593 rows; 206,333 + 159,100 + 725,186 > 1M)
  assert.ok(!p.steps.some((x) => x.kind === 'query' && x.statement === 'exposure-stock'));
  assert.ok(EXPO_SPENT + total + 2 * 362593 > 1000000);
  // no E2 (term APPLE) or E3 (term CORP) on either exposure statement
  assert.ok(!p.steps.some((x) => /^exposure-(stock|one-series)$/.test(x.statement) && ['APPLE', 'CORP'].includes(x.params[0])));
  // binds: IVV / VOO as the Control (2026-03 / 2025-12); the row LIMIT and pairs LIMIT MEASURE bound; the shipped caps 700 / 1,400 for the gate
  const lim = [20001, 700, 40001, 1400];
  assert.deepEqual(p.steps[3].params, ['S000004310', '2026-03', '2025-12', ...lim]);
  assert.deepEqual(p.steps[4].params, ['S000002839', '2026-03', '2025-12', ...lim]);
  for (const i of [1, 2, 5, 6]) assert.deepEqual(p.steps[i].params, ['S000004310', '2026-03', 'S000002839', '2026-03', ...lim]);
  assert.deepEqual(p.steps[0].params, p.steps[3].params);
  assert.deepEqual(p.steps.map((x) => x.rows_in ?? null), [null, null, null, 1014, 1037, 1026, 1026, null, null, null, null, null, null, null, null, { $: 'spy.rows_in' }]);
  assert.deepEqual(p.steps.map((x) => x.max_ratio_rise ?? null), [null, null, null, null, 2, null, null, null, null, null, null, null, null, null, null, 3]);
  // SPY: the R step resolves its two newest served months; its rung is the last step
  assert.deepEqual([p.steps[14].params, p.steps[14].pick], [['C0000884394', 2], { name: 'spy', window: [400, 700], target_rows_in: 1008 }]);
  assert.deepEqual(p.steps[15].params, [{ $: 'spy.series_id' }, { $: 'spy.months.0' }, { $: 'spy.months.1' }, ...lim]);
  // exposure binds: the route's (topN 50, hit gate 1,000, trend cusip cap 13,000); E1′ on IVV
  assert.deepEqual(p.steps[13].params, ['NVDA', '%NVDA%', 50, 1000, 13000, 'S000004310']);
  assert.deepEqual(p.steps[10].params, ['NVDA', '%NVDA%', 50, 1000, 13000]);
  assert.deepEqual([p.steps[11].params, p.steps[12].params], [['NVDA'], ['APPLE INC']]);
  // every explain precedes the queries of its statement
  for (const [i, s] of p.steps.entries()) if (s.kind === 'query' && s.statement !== 'resolve-size') assert.ok(p.steps.slice(0, i).some((x) => x.kind === 'explain' && x.statement === s.statement), s.id);
  // a later Changes rung's projection stays ≤ its budget whatever the count reads up to the full statement's measured ratio
  const recs = fs.readFileSync(path.join(EXPO_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const full = Object.fromEntries(recs.map((x) => [x.step, x]));
  assert.ok(Math.ceil(full['D2c-changes-IVV'].ratio * 1037) <= 23000);
  assert.ok(Math.ceil(full['D2c-changes-VOO'].ratio * 1400) <= 23000);
  assert.ok(full['D2c-changes-IVV'].rows_read <= 23000 && full['D2c-overlap-IVV-VOO'].rows_read <= 22000 && full['D2c-compare-pair-IVV-VOO'].rows_read <= 8000);
  // ids: E- prefix, unused anywhere (ledger, every other plan), ignoring case
  for (const x of p.steps) assert.ok(/^E-/.test(x.id), x.id);
  const used = new Set(recs.map((x) => x.step.toLowerCase()));
  for (const f of ['day1.json', 'day2.json', 'day2b.json', 'day2c.json', 'exposure.json']) for (const x of JSON.parse(fs.readFileSync(path.join(TOOL, 'plans', f), 'utf8')).steps) used.add(x.id.toLowerCase());
  assert.ok(p.steps.every((x) => !used.has(x.id.toLowerCase())));
  validatePlan(JSON.parse(fs.readFileSync(expo, 'utf8')));
});

test('expo.json: dry-run against the expo fixture ledger — no collision, after_stop ok, every projection ≤ its budget, planned maximum 159,100', () => {
  const res = dryRunCli(expo, EXPO_LEDGER);
  assert.equal(res.status, 0, res.stderr);
  const out = res.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /expo-ledger — 39 record\(s\); step-id collisions: none; after_stop: ok/);
  for (const [id, b] of [['E-changes-pairs-IVV', '23,000'], ['E-overlap-pairs-IVV-VOO', '22,000'], ['E-compare-pair-pairs-IVV-VOO', '8,000']]) {
    assert.match(out, new RegExp(`${id} .*\\n.*\\n.*\\n    projection: budget ${b} \\(no previous rung in the ledger\\)`), id);
  }
  assert.match(out, /E-changes-pairs-VOO .*\n.*\n.*\n    projection: ratio of E-changes-pairs-IVV \(measured earlier in this run\) × rows_in — known at run time; budget 23,000/);
  assert.match(out, /E-changes-pairs-SPY .*\n.*DEFERRED.*\n.*\n    projection: ratio of E-changes-pairs-VOO \(measured earlier in this run\) × rows_in — known at run time; budget 23,000/);
  assert.ok(!/STOPS before the call|LEDGER PROBLEMS/.test(out));
  assert.match(out, /planned maximum \(every step at budget\): 159,100 rows ≤ day cap 1,000,000/);
  // the E0 and E1′ / E1 explains and queries render to the kit's committed files
  for (const f of ['E0-ticker.explain.sql', 'E0-name.explain.sql', 'E1p-exposure-one-series.explain.sql', 'E1-exposure.explain.sql', 'E0-ticker.sql', 'E0-name.sql', 'E1p-exposure-one-series.sql']) {
    assert.ok(out.includes(`= kit rendered/${f} (+ ";\\n")`), f);
  }
});

test('expo.json: end to end on canned answers over the expo ledger — completes from 206,333; VOO / SPY projected from the earlier rung; a SPY with one served month stops at E-R-SPY after Exposure ran', () => {
  const asIs = JSON.parse(fs.readFileSync(expo, 'utf8'));
  const tree = (...d) => ({ json: [{ results: d.map((detail, i) => ({ id: i + 2, parent: 0, notused: 0, detail })), success: true, meta: { rows_read: 0, rows_written: 0 } }] });
  const pairsTree = tree('SCAN pairs');
  const count = (pairs, a, b) => [{ pairs, name_pairs: 0, blank_cusip_pairs: 0, zero_weight_pairs: 0, a_rows: a, b_rows: b, rows_fit: 1, pairs_fit: pairs <= 1400 ? 1 : 0 }];
  const spy = (rows) => d1(rows.map(([m, n]) => ({ series_id: 'C0000884394', report_month: m, holdings_count: n })), 4);
  const head = [pairsTree, pairsTree, tree('SCAN pr'),
    d1(count(1380, 507, 507), 6000), d1(count(610, 519, 518), 5000), d1(count(640, 507, 519), 9000), d1(count(640, 507, 519), 4000),
    tree('SEARCH fund_holdings_monthly USING INDEX idx_holdings_security (security_ticker=?)'),
    tree('SEARCH fund_holdings_monthly USING INDEX idx_holdings_security_name (<expr>=?)'),
    tree('SEARCH s USING INDEX idx_snapshot_series (series_id=?)'), tree('SCAN s'),
    d1([{ n: 900, cusips: 2 }], 1800), d1([{ n: 400, cusips: 12 }], 800), d1([{ k: 'a' }], 9000)];
  const s = withExpo(sandbox({ responses: [...head, spy([['2026-09', 504], ['2026-06', 503]]), d1(count(1100, 504, 503), 5500)], now: FRI, d1today: { ok: true, date: '2026-12-18', rowsRead: 300000 } }));
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  assert.equal(s.calls().length, 16);
  const recs = s.ledgerRecs().slice(39);
  const by = Object.fromEntries(recs.map((x) => [x.step, x]));
  assert.deepEqual(Object.keys(by), asIs.steps.map((x) => x.id));
  assert.ok(recs.every((x) => x.stop === null && x.projection <= x.budget));
  assert.equal(by['E-changes-pairs-IVV'].running_total, EXPO_SPENT + 6000);
  assert.equal(by['E-changes-pairs-VOO'].projection, Math.ceil((6000 / 1014) * 1037));
  assert.equal(by['E-changes-pairs-SPY'].rows_in, 1007);
  assert.equal(by['E-changes-pairs-SPY'].projection, Math.ceil((5000 / 1037) * 1007));
  assert.deepEqual(by['E-changes-pairs-SPY'].params, ['C0000884394', '2026-09', '2026-06', 20001, 700, 40001, 1400]);
  assert.deepEqual(recs.map((x) => x.max_ratio_rise), [1.5, 1.5, 1.5, 1.5, 2, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 1.5, 3]);
  assert.ok(recs.at(-1).running_total <= 1000000);
  // SPY with one served month: the pick stops the run at E-R-SPY — every pairs and Exposure step already ran
  const one = withExpo(sandbox({ responses: [...head, spy([['2026-09', 504]])], now: FRI, d1today: { ok: true, date: '2026-12-18', rowsRead: 300000 } }));
  const r2 = one.run(one.plan({ ...asIs, ledger: one.ledger }));
  assert.equal(r2.code, 3);
  assert.match(r2.err, /E-R-SPY: pick spy: no series in \[400,700\] with two months/);
  assert.equal(one.calls().length, 15);
  assert.ok(one.ledgerRecs().slice(39, 53).every((x) => x.stop === null));
  // an E0 plan that scans the table stops at its explain, before any E0 read
  const scan = withExpo(sandbox({ responses: [...head.slice(0, 7), tree('SCAN fund_holdings_monthly')], now: FRI, d1today: { ok: true, date: '2026-12-18', rowsRead: 300000 } }));
  const r3 = scan.run(scan.plan({ ...asIs, ledger: scan.ledger }));
  assert.equal(r3.code, 3);
  assert.match(r3.err, /E-M0-E0-ticker: M-S1: forbidden "SCAN fund_holdings_monthly"/);
  assert.equal(scan.calls().length, 8);
});

// =====================================================================================================================
// MA-DEC-D1TOOL.E1C (DML-1218-14): project_from (per-row part + fixed part), require_rows, plans/e1.json (Exposure E1,
// full search, APPLE INC). No D1: every run below uses the fake wrangler.
// =====================================================================================================================
const E1_LEDGER = path.join(HERE, 'fixtures/e1-ledger');   // the real ledger after the EXPO run, byte for byte (54 lines)
const e1 = path.join(TOOL, 'plans/e1.json');
const withE1 = (s) => { fs.mkdirSync(s.ledger, { recursive: true }); fs.copyFileSync(path.join(E1_LEDGER, 'ledger.jsonl'), path.join(s.ledger, 'ledger.jsonl')); return s; };
const SAT = '2026-12-19T07:30:00Z';
const SAT_TODAY = { ok: true, date: '2026-12-19', rowsRead: 40000 };
const APPLE = ['APPLE INC', '%APPLE INC%', 50, 1000, 13000];
const oneSeries = (id, series, rowsIn, extra = {}) => ({ id, kind: 'query', statement: 'exposure-one-series', params: [...APPLE, series], budget: 20000, rows_in: rowsIn, ...extra });
const fullStep = (extra = {}) => ({ id: 'X-full', kind: 'query', statement: 'exposure-stock', params: APPLE, budget: 780000, rows_in: 362593,
  project_from: { steps: ['X-a', 'X-b'], per_row: 2, plus: 5000 }, ...extra });
// canned Exposure results: n hit rows ('r'), one 'a' row, t trend rows ('t')
const exRows = (hits, trends) => [...Array.from({ length: hits }, (_, i) => ({ k: 'r', c1: `F${i}`, c6: 1 })), { k: 'a', c1: hits }, ...Array.from({ length: trends }, (_, i) => ({ k: 't', c1: `2026-0${3 - i}` }))];
const EXPO_MS1 = { forbid: ['SCAN fund_holdings_monthly', 'CORRELATED'], correlated_allow: ['idx_holdings_status_series_month'], inner_scan_allow: ['agg -> hit', 'tcn -> tc'] };
const e1Plan = (steps, over = {}) => basePlan(steps, { m_s1: EXPO_MS1, ...over });
const threeSteps = (extra = {}) => [oneSeries('X-a', 'S000004310', 507), oneSeries('X-b', 'S000002839', 519), fullStep(extra)];

test('E1C fixture ledger: the expo fixture verbatim, then the EXPO run\'s 15 lines; sha256 e1fcf14c… (54 lines); one zero-hit one-series step', () => {
  const ex = fs.readFileSync(path.join(EXPO_LEDGER, 'ledger.jsonl'), 'utf8');
  const l = fs.readFileSync(path.join(E1_LEDGER, 'ledger.jsonl'), 'utf8');
  assert.equal(sha256(l), 'e1fcf14c2ab171e960f687dd93e07cfeee24a85a826d301c9dae1647536f97a8');
  assert.ok(l.startsWith(ex));
  const recs = l.trim().split('\n').map((x) => JSON.parse(x));
  assert.equal(recs.length, 54);
  const nv = recs.find((x) => x.step === 'E-E1p-NVDA-IVV');
  assert.deepEqual([nv.statement, nv.rows_read, nv.n_results, nv.rows_in], [ONE_SERIES_STATEMENT, 533, 1, null]);
  assert.deepEqual(hitScanRatios(recs), [{ step: 'E-E1p-NVDA-IVV', rows_read: 533, rows_in: 507, ratio: 533 / 507, from: 'D2c-R-IVV (S000004310 2026-03)' }]);
  assert.equal((533 / 507).toFixed(4), '1.0513');
  assert.equal(recs.find((x) => x.step === 'E-E0-name-APPLE').rows_read, 1013);
});

test('E1C project_from: validation — shape, named steps earlier query steps of the plan, per_row ≥ 1, plus a whole number, only on a query step with rows_in', () => {
  const ok = e1Plan(threeSteps());
  assert.ok(validatePlan(structuredClone(ok)));
  const bad = (mut, re) => { const p = structuredClone(ok); mut(p); assert.throws(() => validatePlan(p), re); };
  bad((p) => { p.steps[2].project_from = ['X-a']; }, /project_from must be/);
  bad((p) => { p.steps[2].project_from.extra = 1; }, /unknown field "extra"/);
  bad((p) => { p.steps[2].project_from.steps = []; }, /non-empty list/);
  bad((p) => { p.steps[2].project_from.steps = ['X-a', 'X-a']; }, /names a step twice/);
  bad((p) => { p.steps[2].project_from.steps = ['X-a', 'X-later']; p.steps.push(oneSeries('X-later', 'S000004310', 507)); }, /X-later, which is not an earlier step/);
  bad((p) => { p.steps[2].project_from.steps = ['X-full']; }, /X-full, which is not an earlier step/);
  bad((p) => { p.steps.unshift({ id: 'X-ex', kind: 'explain', statement: 'exposure-stock', params: APPLE, budget: 0 }); p.steps[3].project_from.steps = ['X-ex']; }, /X-ex, which is not a query step/);
  bad((p) => { p.steps[2].project_from.per_row = 0.99; }, /per_row must be a number ≥ 1/);
  bad((p) => { p.steps[2].project_from.per_row = '2'; }, /per_row must be a number ≥ 1/);
  bad((p) => { p.steps[2].project_from.plus = -1; }, /plus must be a whole number/);
  bad((p) => { p.steps[2].project_from.plus = 1.5; }, /plus must be a whole number/);
  bad((p) => { delete p.steps[2].rows_in; }, /project_from applies to a query step with rows_in/);
  bad((p) => { p.steps[2].kind = 'explain'; delete p.steps[2].rows_in; }, /project_from applies|explain step takes no rows_in/);
});

test('E1C project_from: projection = per_row × rows_in + max(rows_read of the named steps of this run) + plus; ≤ budget runs, > budget stops before the call', () => {
  const s = withE1(sandbox({ responses: [d1(exRows(3, 3), 4557), d1(exRows(3, 3), 4600), d1(exRows(50, 3), 700000)], now: SAT, d1today: SAT_TODAY }));
  const r = s.run(s.plan(e1Plan(threeSteps())));
  assert.equal(r.code, 0, r.err + r.out);
  const c = s.ledgerRecs().at(-1);
  assert.equal(c.step, 'X-full');
  assert.equal(c.projection, 725186 + 4600 + 5000);
  assert.equal(c.projection, 734786);
  assert.match(c.projection_basis, /^project_from: per_row 2 × rows_in 362593 = 725186 \+ max\(rows_read of X-a, X-b\) 4600 \+ plus 5000 \(10× rows_in gate exempt\)$/);
  assert.deepEqual(c.project_from, { steps: ['X-a', 'X-b'], per_row: 2, plus: 5000, rows_read: { 'X-a': 4557, 'X-b': 4600 }, fixed: 4600, per_row_part: 725186 });
  assert.equal(s.summary().steps.at(-1).projection, 734786);
  // over budget: max(rows_read) 49,815 → 780,001 > 780,000 — stopped before c's call (2 calls)
  const o = withE1(sandbox({ responses: [d1(exRows(3, 3), 49815), d1(exRows(3, 3), 49000)], now: SAT, d1today: SAT_TODAY }));
  const ro = o.run(o.plan(e1Plan([oneSeries('X-a', 'S000004310', 507, { budget: 50000 }), oneSeries('X-b', 'S000002839', 519, { budget: 60000 }), fullStep()])));
  assert.equal(ro.code, 3);
  assert.match(ro.err, /X-full: projection 780001 \(project_from: per_row 2 × rows_in 362593 = 725186 \+ max\(rows_read of X-a, X-b\) 49815 \+ plus 5000.*\) > budget 780000/);
  assert.equal(o.calls().length, 2);
  // exactly at the budget runs: max 49,814 → 780,000
  const e = withE1(sandbox({ responses: [d1(exRows(3, 3), 49814), d1(exRows(3, 3), 49000), d1(exRows(50, 3), 700000)], now: SAT, d1today: SAT_TODAY }));
  assert.equal(e.run(e.plan(e1Plan([oneSeries('X-a', 'S000004310', 507, { budget: 50000 }), oneSeries('X-b', 'S000002839', 519, { budget: 60000 }), fullStep()]))).code, 0);
  assert.equal(e.ledgerRecs().at(-1).projection, 780000);
  // per_row × rows_in is rounded up
  const fr = projectFrom([{ step: 'A', run_id: 'r1', rows_read: 10, stop: null, error: null }], { id: 'S', project_from: { steps: ['A'], per_row: 1.05, plus: 0 } }, 101, 'r1');
  assert.equal(fr.projection, Math.ceil(1.05 * 101) + 10);
});

test('E1C project_from: the named steps must have run earlier in THIS run and be in the ledger — a line of another run, a stopped or failed line, or none → refused', () => {
  const step = { id: 'S', project_from: { steps: ['A', 'B'], per_row: 2, plus: 0 } };
  const line = (x) => ({ step: 'A', run_id: 'r1', rows_read: 100, stop: null, error: null, ...x });
  const b = { step: 'B', run_id: 'r1', rows_read: 200, stop: null, error: null };
  assert.equal(projectFrom([line(), b], step, 10, 'r1').projection, 20 + 200);
  assert.match(projectFrom([b], step, 10, 'r1').problem, /names A, which has not run earlier in this run/);
  assert.match(projectFrom([line({ run_id: 'r0' }), b], step, 10, 'r1').problem, /names A, which has not run earlier in this run \(no ledger line of run r1\)/);
  assert.match(projectFrom([line({ stop: 'x' }), b], step, 10, 'r1').problem, /names A, whose ledger line has no clean rows_read/);
  assert.match(projectFrom([line({ error: 'x', rows_read: null }), b], step, 10, 'r1').problem, /no clean rows_read/);
  // through the CLI: the named steps are earlier steps of the plan, so a named step that is already in the ledger from an
  // earlier run cannot be named by a new plan step without re-running it — the re-run guard refuses that plan first
  const s = withE1(sandbox({ responses: [], now: SAT, d1today: SAT_TODAY }));
  const r = s.run(s.plan(e1Plan([oneSeries('E-E1p-NVDA-IVV', 'S000004310', 507), fullStep({ project_from: { steps: ['E-E1p-NVDA-IVV'], per_row: 2, plus: 5000 } })])));
  assert.equal(r.code, 3);
  assert.match(r.err, /E-E1p-NVDA-IVV: step id is already in the ledger/);
  assert.equal(s.calls().length, 0);
});

test('E1C project_from: the plan is refused if per_row is below the measured hit-scan ratio of a zero-hit one-series step in the ledger (E-E1p-NVDA-IVV 533 / 507 = 1.0513)', () => {
  // per_row 1.05 < 1.0513 → refused before any call (run exit 2, 0 calls; dry-run exit 2); 1.06 passes
  const s = withE1(sandbox({ responses: [], now: SAT, d1today: SAT_TODAY }));
  const low = e1Plan(threeSteps({ project_from: { steps: ['X-a', 'X-b'], per_row: 1.05, plus: 5000 } }));
  const r = s.run(s.plan(low));
  assert.equal(r.code, 2);
  assert.match(r.err, /refused before any call — X-full: project_from.per_row 1.05 < the measured hit-scan ratio of E-E1p-NVDA-IVV \(533 \/ 507 = 1.0513\)/);
  assert.equal(s.calls().length, 0);
  const lf = s.plan({ ...low, ledger: LEDGER_DIR });
  const dr = dryRunCli(lf, E1_LEDGER);
  assert.equal(dr.status, 2);
  assert.match(dr.stdout, /E-E1p-NVDA-IVV 533 \/ 507 = 1.0513 NO/);
  assert.match(dr.stderr, /per_row 1.05 < the measured hit-scan ratio/);
  const recs = fs.readFileSync(path.join(E1_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(perRowProblem(recs, { id: 'S', project_from: { per_row: 1.06 } }), null);
  assert.equal(perRowProblem(recs, { id: 'S' }), null, 'only a project_from step is checked');
  // a zero-hit line with rows_in uses it; with neither rows_in nor a pick output for its series → refused (cannot check)
  const zr = { kind: 'query', statement: ONE_SERIES_STATEMENT, step: 'Z', params: [...APPLE, 'S999'], rows_read: 900, rows_in: 300, n_results: 1, error: null };
  assert.match(perRowProblem([zr], { id: 'S', project_from: { per_row: 2 } }), /per_row 2 < the measured hit-scan ratio of Z \(900 \/ 300 = 3.0000\)/);
  assert.match(perRowProblem([{ ...zr, rows_in: null }], { id: 'S', project_from: { per_row: 2 } }), /Z \(rows_read 900\) has no rows_in and no pick output for its series/);
  // a hit line is not a hit-scan measurement (row_kinds r > 0, or more than one result row on an older line)
  assert.deepEqual(hitScanRatios([{ ...zr, row_kinds: { r: 3, a: 1, t: 3 } }, { ...zr, n_results: 7 }, { ...zr, statement: 'exposure-stock' }, { ...zr, error: 'x' }]), []);
  assert.equal(hitScanRatios([{ ...zr, row_kinds: { a: 1 }, n_results: 1 }])[0].ratio, 3);
  // the check is made again right before the call, against the ledger as it then stands
  const s2 = withE1(sandbox({ responses: [d1(exRows(0, 0), 2000)], now: SAT, d1today: SAT_TODAY }));
  const r2 = s2.run(s2.plan(e1Plan([oneSeries('X-z', 'S000004310', 507), fullStep({ project_from: { steps: ['X-z'], per_row: 2, plus: 5000 } })])));
  assert.equal(r2.code, 3, 'X-z itself has no require_rows here, so it records a zero-hit ratio 2000 / 507 = 3.94 > per_row 2');
  assert.match(r2.err, /X-full: project_from.per_row 2 < the measured hit-scan ratio of X-z \(2000 \/ 507 = 3.9448\)/);
  assert.equal(s2.calls().length, 1);
});

test('E1C project_from: only this step is exempt from the 10× rows_in gate; every other gate and stop stays (2 × budget after the call, day cap, d1-today)', () => {
  // a previous exposure-stock rung of 1,000 rows: without project_from, rows_in 362,593 > 10 × 1,000 stops; with it, it runs
  const prev = { id: 'X-small', kind: 'query', statement: 'exposure-stock', params: APPLE, budget: 20000, rows_in: 1000 };
  const s = withE1(sandbox({ responses: [d1(exRows(3, 3), 4557), d1(exRows(3, 3), 4600), d1(exRows(3, 3), 2000), d1(exRows(50, 3), 700000)], now: SAT, d1today: SAT_TODAY }));
  assert.equal(s.run(s.plan(e1Plan([...threeSteps().slice(0, 2), prev, fullStep()]))).code, 0);
  assert.equal(s.ledgerRecs().at(-1).step, 'X-full');
  const n = withE1(sandbox({ responses: [d1(exRows(3, 3), 2000)], now: SAT, d1today: SAT_TODAY }));
  const rn = n.run(n.plan(e1Plan([prev, { ...fullStep(), project_from: undefined, budget: 780000 }])));
  assert.equal(rn.code, 3);
  assert.match(rn.err, /X-full: rows_in 362593 > 10 × previous rung X-small \(1000\)/);
  // the ratio stop after the call still applies against the previous rung (here the ratio falls, so it passes above)
  // 2 × budget after the call
  const o = withE1(sandbox({ responses: [d1(exRows(3, 3), 4557), d1(exRows(3, 3), 4600), d1(exRows(50, 3), 1560001)], now: SAT, d1today: SAT_TODAY }));
  const ro = o.run(o.plan(e1Plan(threeSteps())));
  assert.equal(ro.code, 3);
  assert.match(ro.err, /X-full: rows_read 1560001 > 2 × budget 780000/);
  assert.equal(o.ledgerRecs().at(-1).stop, 'rows_read 1560001 > 2 × budget 780000');
  // day cap: spent + budget > cap stops before the call
  const dc = withE1(sandbox({ responses: [d1(exRows(3, 3), 4557), d1(exRows(3, 3), 4600)], now: SAT, d1today: SAT_TODAY }));
  const rdc = dc.run(dc.plan(e1Plan(threeSteps(), { day_cap_rows: 785000 })));
  assert.equal(rdc.code, 3);
  assert.match(rdc.err, /X-full: spent 9157 \+ budget 780000 > day cap 785000/);
  assert.equal(dc.calls().length, 2);
  // the step's d1-today limit
  const dt = withE1(sandbox({ responses: [d1(exRows(3, 3), 4557), d1(exRows(3, 3), 4600)], now: SAT, d1today: { ...SAT_TODAY, rowsRead: 2000000 } }));
  const rdt = dt.run(dt.plan(e1Plan(threeSteps({ d1_today_max_rows_read: 2000000 }))));
  assert.equal(rdt.code, 3);
  assert.match(rdt.err, /X-full: d1-today rowsRead 2000000 ≥ 2000000/);
  assert.equal(dt.calls().length, 2);
});

test('E1C require_rows: validation; a zero-hit result stops after the call (recorded first); a hit result passes; row_kinds recorded', () => {
  const ok = e1Plan([oneSeries('X-a', 'S000004310', 507, { require_rows: [{ k: 'r', min: 1 }, { k: 't', min: 1 }] })]);
  assert.ok(validatePlan(structuredClone(ok)));
  const bad = (rr, re, mut) => { const p = structuredClone(ok); p.steps[0].require_rows = rr; if (mut) mut(p); assert.throws(() => validatePlan(p), re); };
  bad([], /non-empty list/);
  bad({ k: 'r', min: 1 }, /non-empty list/);
  bad([{ k: 'r' }], /min must be a positive integer/);
  bad([{ k: 'r', min: 0 }], /min must be a positive integer/);
  bad([{ k: 'r', min: 1, x: 1 }], /unknown field "x"/);
  bad([{ k: 'r s', min: 1 }], /must be a row kind/);
  bad([{ k: 'r', min: 1 }, { k: 'r', min: 2 }], /names kind "r" twice/);
  bad([{ k: 'r', min: 1 }], /require_rows applies to a query step|explain step takes no rows_in/, (p) => { p.steps[0].kind = 'explain'; delete p.steps[0].rows_in; });
  assert.deepEqual(rowKinds(exRows(2, 3)), { r: 2, a: 1, t: 3 });
  assert.equal(rowKinds([{ n: 1 }]), null);
  assert.equal(rowKinds([]), null);
  // zero hits: only the 'a' row → stop, after the ledger line is written
  const z = withE1(sandbox({ responses: [d1(exRows(0, 0), 533)], now: SAT, d1today: SAT_TODAY }));
  const rz = z.run(z.plan(ok));
  assert.equal(rz.code, 3);
  assert.match(rz.err, /X-a: require_rows: 0 row\(s\) of kind "r" < 1 \| require_rows: 0 row\(s\) of kind "t" < 1/);
  const lz = z.ledgerRecs().at(-1);
  assert.deepEqual([lz.step, lz.rows_read, lz.row_kinds], ['X-a', 533, { a: 1 }]);
  // hits but no trend row → stop on t only
  const t0 = withE1(sandbox({ responses: [d1(exRows(4, 0), 1600)], now: SAT, d1today: SAT_TODAY }));
  const rt = t0.run(t0.plan(ok));
  assert.equal(rt.code, 3);
  assert.match(rt.err, /X-a: require_rows: 0 row\(s\) of kind "t" < 1$/m);
  // a hit result passes and records its kinds
  const h = withE1(sandbox({ responses: [d1(exRows(4, 3), 4557)], now: SAT, d1today: SAT_TODAY }));
  assert.equal(h.run(h.plan(ok)).code, 0);
  assert.deepEqual(h.ledgerRecs().at(-1).row_kinds, { r: 4, a: 1, t: 3 });
  // a result without a k column counts 0 of every kind
  const nk = withE1(sandbox({ responses: [d1([{ n: 5 }], 10)], now: SAT, d1today: SAT_TODAY }));
  const rnk = nk.run(nk.plan(ok));
  assert.equal(rnk.code, 3);
  assert.deepEqual(nk.ledgerRecs().at(-1).row_kinds, {});
  // a step without require_rows and without a k column records no row_kinds (earlier plans' lines unchanged)
  const plain = withE1(sandbox({ responses: [d1([{ n: 5 }], 10)], now: SAT, d1today: SAT_TODAY }));
  assert.equal(plain.run(plain.plan(e1Plan([{ id: 'X-e0', kind: 'query', statement: 'exposure-e0-name', params: ['APPLE INC'], budget: 20000 }]))).code, 0);
  assert.ok(!('row_kinds' in plain.ledgerRecs().at(-1)));
});

test('e1.json: runnable; exactly a, b, c as the Control; binds, budgets, rows_in, require_rows, project_from; ids new; shipped EXPOSURE_STOCK_SQL', () => {
  const p = JSON.parse(fs.readFileSync(e1, 'utf8'));
  const ex = JSON.parse(fs.readFileSync(expo, 'utf8'));
  assert.deepEqual([p.plan, p.runnable, p.ledger, p.day_cap_rows, p.d1_today_max_rows_read, p.inputs, p.kit], ['e1', true, LEDGER_DIR, 1000000, 2500000, {}, KIT]);
  assert.deepEqual(p.m_s1, ex.m_s1);
  assert.deepEqual(p.steps.map((x) => [x.id, x.kind, x.statement, x.budget, x.rows_in]), [
    ['E1-p-APPLE-IVV', 'query', 'exposure-one-series', 20000, 507],
    ['E1-p-APPLE-VOO', 'query', 'exposure-one-series', 20000, 519],
    ['E1-full-APPLE', 'query', 'exposure-stock', 780000, 362593]]);
  assert.deepEqual(p.steps[0].params, [...APPLE, 'S000004310']);
  assert.deepEqual(p.steps[1].params, [...APPLE, 'S000002839']);
  assert.deepEqual(p.steps[2].params, APPLE);
  for (const i of [0, 1]) assert.deepEqual(p.steps[i].require_rows, [{ k: 'r', min: 1 }, { k: 't', min: 1 }]);
  assert.deepEqual(p.steps[2].require_rows, [{ k: 'r', min: 1 }]);
  assert.deepEqual(p.steps[2].project_from, { steps: ['E1-p-APPLE-IVV', 'E1-p-APPLE-VOO'], per_row: 2, plus: 5000 });
  assert.equal(p.steps[2].d1_today_max_rows_read, 2000000);
  for (const x of p.steps) for (const k of ['after_stop', 'clear_floor', 'max_ratio_rise', 'largest', 'pick', 'months_as', 'stop_at_rows_read']) assert.ok(!(k in x), `${x.id} ${k}`);
  // rows_in of a / b = the newest served month's holdings (D2c-R-IVV / D2c-R-VOO); Σ 362,593 per the EXPO report
  const recs = fs.readFileSync(path.join(E1_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const out = Object.fromEntries(recs.filter((x) => x.outputs).map((x) => [x.step, x.outputs]));
  assert.deepEqual([out['D2c-R-IVV'].ivv.holdings[0], out['D2c-R-VOO'].voo.holdings[0]], [507, 519]);
  // Main Lane arithmetic (Control C-1): 2.0 × 362,593 + 4,557 + 5,000 = 734,743 ≤ 780,000; worst case 820,000
  assert.equal(2 * 362593 + 4557 + 5000, 734743);
  assert.equal(p.steps.reduce((a, x) => a + x.budget, 0), 820000);
  // the shipped statement as committed: exposure-stock = EXPOSURE_STOCK_SQL in src (the kit's G-tests check the byte match)
  const sql = fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-stock.sql'), 'utf8');
  assert.equal(sha256(sql).slice(0, 16), '2ff39c2e404ea7cf');
  // ids: E1- prefix, unused anywhere (ledger, every other plan), ignoring case
  for (const x of p.steps) assert.ok(/^E1-/.test(x.id), x.id);
  const used = new Set(recs.map((x) => x.step.toLowerCase()));
  for (const f of ['day1.json', 'day2.json', 'day2b.json', 'day2c.json', 'exposure.json', 'expo.json']) for (const x of JSON.parse(fs.readFileSync(path.join(TOOL, 'plans', f), 'utf8')).steps) used.add(x.id.toLowerCase());
  assert.ok(p.steps.every((x) => !used.has(x.id.toLowerCase())));
  validatePlan(p);
});

test('e1.json: dry-run against the fixture copy of the real ledger (e1fcf14c…, 54 lines) — no collision, per_row ≥ 1.0513, c\'s projection shown, planned maximum 820,000', () => {
  const res = dryRunCli(e1, E1_LEDGER);
  assert.equal(res.status, 0, res.stderr);
  const out = res.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /e1-ledger — 54 record\(s\); step-id collisions: none; after_stop: ok/);
  assert.match(out, /E1-p-APPLE-IVV .*\n.*\n.*require_rows r ≥ 1, t ≥ 1.*\n    projection: budget 20,000 \(no previous rung in the ledger\)/);
  assert.match(out, /E1-p-APPLE-VOO .*\n.*\n.*\n    projection: ratio of E1-p-APPLE-IVV \(measured earlier in this run\) × rows_in — known at run time; budget 20,000/);
  assert.match(out, /E1-full-APPLE .*\n.*\n.*project_from E1-p-APPLE-IVV, E1-p-APPLE-VOO: projection = 2 × rows_in \+ max\(their rows_read\) \+ 5000; 10× rows_in gate exempt · require_rows r ≥ 1.* · d1-today < 2,000,000\n    projection: project_from: 2 × rows_in 362,593 = 725,186 \+ max\(rows_read of E1-p-APPLE-IVV, E1-p-APPLE-VOO\) .* \+ plus 5,000; ≤ budget 780,000 iff that max ≤ 49,814 → runs if so; per_row 2 ≥ hit-scan ratio: E-E1p-NVDA-IVV 533 \/ 507 = 1.0513 ok/);
  assert.ok(!/STOPS before the call|LEDGER PROBLEMS/.test(out));
  assert.match(out, /planned maximum \(every step at budget\): 820,000 rows ≤ day cap 1,000,000/);
  // with every step id already in a ledger, the dry-run reports the collision
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd1m-e1-'));
  fs.writeFileSync(path.join(dir, 'ledger.jsonl'), `${fs.readFileSync(path.join(E1_LEDGER, 'ledger.jsonl'), 'utf8')}${JSON.stringify({ step: 'E1-p-APPLE-IVV', kind: 'query', statement: 'exposure-one-series' })}\n`);
  const c = dryRunCli(e1, dir);
  assert.equal(c.status, 2);
  assert.match(c.stderr, /step id\(s\) already in the ledger: E1-p-APPLE-IVV/);
});

test('e1.json: canned run over the real ledger — a 4,557 / b 4,600 → c projected 734,786 ≤ 780,000 and runs; a with 0 hit rows stops at a (1 call)', () => {
  const asIs = JSON.parse(fs.readFileSync(e1, 'utf8'));
  const s = withE1(sandbox({ responses: [d1(exRows(5, 3), 4557), d1(exRows(5, 3), 4600), d1(exRows(50, 3), 731000)], now: SAT, d1today: SAT_TODAY }));
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  assert.equal(s.calls().length, 3);
  const recs = s.ledgerRecs().slice(54);
  assert.deepEqual(recs.map((x) => x.step), ['E1-p-APPLE-IVV', 'E1-p-APPLE-VOO', 'E1-full-APPLE']);
  assert.ok(recs.every((x) => x.stop === null && x.projection <= x.budget));
  const [a, b, c] = recs;
  assert.equal(a.projection, 20000);
  assert.equal(b.projection, Math.ceil((4557 / 507) * 519));
  assert.equal(c.projection, 734786);
  assert.ok(c.projection <= 780000);
  assert.deepEqual(c.project_from.rows_read, { 'E1-p-APPLE-IVV': 4557, 'E1-p-APPLE-VOO': 4600 });
  assert.deepEqual([a.row_kinds, c.row_kinds], [{ r: 5, a: 1, t: 3 }, { r: 50, a: 1, t: 3 }]);
  assert.equal(c.running_total, 4557 + 4600 + 731000);
  assert.ok(c.running_total <= 1000000);
  // the SQL sent for c is the shipped statement rendered with the route's binds
  assert.equal(s.calls()[2].at(-1), render(fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-stock.sql'), 'utf8'), APPLE));
  // a with zero hit rows: stops at a after its call; b and c never run
  const z = withE1(sandbox({ responses: [d1(exRows(0, 0), 533)], now: SAT, d1today: SAT_TODAY }));
  const rz = z.run(z.plan({ ...asIs, ledger: z.ledger }));
  assert.equal(rz.code, 3);
  assert.match(rz.err, /E1-p-APPLE-IVV: require_rows: 0 row\(s\) of kind "r" < 1/);
  assert.equal(z.calls().length, 1);
  assert.deepEqual(z.ledgerRecs().slice(54).map((x) => x.step), ['E1-p-APPLE-IVV']);
  assert.equal(z.summary().status, 'stopped');
});

// =====================================================================================================================
// MA-DEC-D1TOOL.E1D (DML-1219-1): plans/e1d.json — (a) the IVV no-hit diagnosis, (b) the full Exposure search bounded by
// construction (a first rung: projection = budget). No tool code change; no D1: every run below uses the fake wrangler.
// =====================================================================================================================
const E1D_LEDGER = path.join(HERE, 'fixtures/e1d-ledger');   // the real ledger after MEASURE.E1, byte for byte (55 lines)
const e1d = path.join(TOOL, 'plans/e1d.json');
const withE1d = (s) => { fs.mkdirSync(s.ledger, { recursive: true }); fs.copyFileSync(path.join(E1D_LEDGER, 'ledger.jsonl'), path.join(s.ledger, 'ledger.jsonl')); return s; };
const E1D_SPENT = 533;   // Sat 19 Dec in the tool's day total before e1d (E1-p-APPLE-IVV)
const DIAG_T = ['S000004310', 20, 'IVV'];
const DIAG_N = ['S000004310', '%APPLE%', 'APPLE INC', '%APPLE INC%', '037833100', 20];
const e1dTree = (...d) => ({ json: [{ results: d.map((detail, i) => ({ id: i + 2, parent: 0, notused: 0, detail })), success: true, meta: { rows_read: 0, rows_written: 0 } }] });
const DIAG_TREE = e1dTree('SEARCH s USING INDEX idx_snapshot_series (series_id=?)', 'SEARCH h USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)',
  'SEARCH m USING INDEX sqlite_autoindex_etf_master_1 (ticker=?)');

test('E1D fixture ledger: the e1 fixture verbatim, then MEASURE.E1\'s one line (report §8); sha256 321c57f1… (55 lines); 533 rows today; no exposure-stock query', () => {
  const prev = fs.readFileSync(path.join(E1_LEDGER, 'ledger.jsonl'), 'utf8');
  const l = fs.readFileSync(path.join(E1D_LEDGER, 'ledger.jsonl'), 'utf8');
  assert.equal(sha256(l), '321c57f1763eeaf10a4222d87f000af5dc81bc2db19701466057ca8232b95ad4');
  assert.ok(l.startsWith(prev));
  const recs = l.trim().split('\n').map((x) => JSON.parse(x));
  assert.equal(recs.length, 55);
  const a = recs[54];
  assert.deepEqual([a.step, a.run_id, a.statement, a.rows_in, a.rows_read, a.row_kinds, a.d1_today_rows_read, a.stop],
    ['E1-p-APPLE-IVV', 'd1m-20261219T075044Z-718d', ONE_SERIES_STATEMENT, 507, 533, { a: 1 }, 44501, 'require_rows: 0 row(s) of kind "r" < 1 | require_rows: 0 row(s) of kind "t" < 1']);
  assert.equal(recs.filter((x) => (x.t_start || '').startsWith('2026-12-19')).reduce((s, x) => s + x.rows_read, 0), E1D_SPENT);
  // b is the first query rung of exposure-stock (only the explain E-M0-E1 exists), so its projection is its budget
  assert.deepEqual(recs.filter((x) => x.statement === 'exposure-stock').map((x) => [x.step, x.kind]), [['E-M0-E1', 'explain']]);
  // both zero-hit one-series lines read 533 on IVV's 507 rows (hit-scan ratio 1.0513)
  assert.deepEqual(hitScanRatios(recs).map((h) => [h.step, h.rows_read, h.rows_in]), [['E-E1p-NVDA-IVV', 533, 507], ['E1-p-APPLE-IVV', 533, 507]]);
});

test('e1d.json: runnable; a = two explains + two IVV diagnostics, b = the shipped statement with APPLE INC; budgets; first rung; ids new; worst case today ≤ 1,000,000', () => {
  const p = JSON.parse(fs.readFileSync(e1d, 'utf8'));
  const prev = JSON.parse(fs.readFileSync(e1, 'utf8'));
  assert.deepEqual([p.plan, p.runnable, p.ledger, p.day_cap_rows, p.d1_today_max_rows_read, p.inputs, p.kit], ['e1d', true, LEDGER_DIR, 1000000, 2500000, {}, KIT]);
  assert.deepEqual(p.m_s1, prev.m_s1);
  assert.deepEqual(p.steps.map((x) => [x.id, x.kind, x.statement, x.budget, x.rows_in ?? null]), [
    ['E1D-M0-diag-tickers', 'explain', 'exposure-diag-tickers', 0, null],
    ['E1D-M0-diag-name', 'explain', 'exposure-diag-name', 0, null],
    ['E1D-diag-tickers-IVV', 'query', 'exposure-diag-tickers', 2000, 507],
    ['E1D-diag-name-IVV', 'query', 'exposure-diag-name', 2000, 507],
    ['E1D-full-APPLE', 'query', 'exposure-stock', 780000, 362593]]);
  assert.deepEqual([p.steps[0].params, p.steps[2].params], [DIAG_T, DIAG_T]);
  assert.deepEqual([p.steps[1].params, p.steps[3].params], [DIAG_N, DIAG_N]);
  assert.deepEqual(p.steps[4].params, APPLE);
  // b: the gate and the assertion the Control names; no project_from (first rung: projection = budget)
  assert.equal(p.steps[4].d1_today_max_rows_read, 2000000);
  assert.deepEqual(p.steps[4].require_rows, [{ k: 'r', min: 1 }]);
  for (const x of p.steps) for (const k of ['project_from', 'after_stop', 'clear_floor', 'max_ratio_rise', 'largest', 'pick', 'months_as', 'stop_at_rows_read']) assert.ok(!(k in x), `${x.id} ${k}`);
  for (const x of p.steps.slice(0, 4)) assert.ok(!('require_rows' in x), `${x.id}: the diagnostics are evidence, not gates`);
  // the bound by construction (Control C-1): 2.0 × 362,593 + 46,000 = 771,186 ≤ 780,000; 2 × budget = 1,560,000
  assert.equal(2 * 362593 + 46000, 771186);
  assert.ok(771186 <= p.steps[4].budget);
  assert.equal(2 * p.steps[4].budget, 1560000);
  assert.ok(2000000 + 2 * p.steps[4].budget < 5000000);
  // worst case today at budget: 533 + Σ budgets = 784,533 ≤ 1,000,000
  const total = p.steps.reduce((a, x) => a + x.budget, 0);
  assert.equal(total, 784000);
  assert.equal(E1D_SPENT + total, 784533);
  assert.ok(E1D_SPENT + total <= p.day_cap_rows);
  // the shipped statement as committed (sha as e1.json); the explains precede the queries of their statements
  assert.equal(sha256(fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-stock.sql'), 'utf8')).slice(0, 16), '2ff39c2e404ea7cf');
  for (const [i, s] of p.steps.entries()) if (s.kind === 'query' && /^exposure-diag-/.test(s.statement)) assert.ok(p.steps.slice(0, i).some((x) => x.kind === 'explain' && x.statement === s.statement), s.id);
  // ids: E1D- prefix, unused anywhere (the real ledger, every other plan), ignoring case
  for (const x of p.steps) assert.ok(/^E1D-/.test(x.id), x.id);
  const recs = fs.readFileSync(path.join(E1D_LEDGER, 'ledger.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const used = new Set(recs.map((x) => x.step.toLowerCase()));
  for (const f of fs.readdirSync(path.join(TOOL, 'plans')).filter((f) => f.endsWith('.json') && f !== 'e1d.json')) for (const x of JSON.parse(fs.readFileSync(path.join(TOOL, 'plans', f), 'utf8')).steps) used.add(x.id.toLowerCase());
  assert.ok(used.has('e1-full-apple'));
  assert.ok(p.steps.every((x) => !used.has(x.id.toLowerCase())));
  validatePlan(p);
});

test('e1d.json: dry-run against the fixture copy of the real ledger (321c57f1…, 55 lines) — no collision, a at budget, b projected at its budget 780,000, planned maximum 784,000', () => {
  const res = dryRunCli(e1d, E1D_LEDGER);
  assert.equal(res.status, 0, res.stderr);
  const out = res.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /e1d-ledger — 55 record\(s\); step-id collisions: none; after_stop: ok/);
  for (const id of ['E1D-diag-tickers-IVV', 'E1D-diag-name-IVV']) assert.match(out, new RegExp(`${id} .*\\n.*\\n.*\\n    projection: budget 2,000 \\(no previous rung in the ledger\\)`), id);
  assert.match(out, /E1D-full-APPLE .*\n.*\n.*require_rows r ≥ 1 \(stop after the call if short\) · d1-today < 2,000,000\n    projection: budget 780,000 \(no previous rung in the ledger\)/);
  assert.ok(!/STOPS before the call|LEDGER PROBLEMS|DEFERRED/.test(out));
  assert.match(out, /planned maximum \(every step at budget\): 784,000 rows ≤ day cap 1,000,000/);
  // with a step id already in the ledger, the dry-run reports the collision
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd1m-e1d-'));
  fs.writeFileSync(path.join(dir, 'ledger.jsonl'), `${fs.readFileSync(path.join(E1D_LEDGER, 'ledger.jsonl'), 'utf8')}${JSON.stringify({ step: 'E1D-full-APPLE', kind: 'query', statement: 'exposure-stock' })}\n`);
  const c = dryRunCli(e1d, dir);
  assert.equal(c.status, 2);
  assert.match(c.stderr, /step id\(s\) already in the ledger: E1D-full-APPLE/);
});

test('e1d.json: canned run over the real ledger — diagnostics (even a zero-row one) do not gate b; b runs at projection = budget and is recorded; a full call with no hit stops; a scanning diagnostic stops at its explain', () => {
  const asIs = JSON.parse(fs.readFileSync(e1d, 'utf8'));
  const sat = (responses, d1today = SAT_TODAY) => withE1d(sandbox({ responses, now: SAT, d1today }));
  const tick = [{ k: 'z', c1: 507, c2: 507, c3: 1, c4: '2026-03' }, { k: 'g', c1: 'IVV ', c2: 507, c3: 505, c4: 0, c5: null, c6: '2026-03', c7: 4 }, { k: 'm', c1: 'IVV', c2: 'S000004310', c3: 'iShares Core S&P 500 ETF' }];
  const apple = [{ k: 'n', c1: 'IVV ', c2: 'Apple Inc', c3: 6.9, c4: 'AAPL', c5: '037833100', c6: '2026-03', c7: 1, c8: 0 }];
  const s = sat([DIAG_TREE, DIAG_TREE, d1(tick, 520), d1(apple, 512), d1(exRows(50, 3), 731000)]);
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  assert.equal(s.calls().length, 5);
  const recs = s.ledgerRecs().slice(55);
  assert.deepEqual(recs.map((x) => x.step), asIs.steps.map((x) => x.id));
  assert.ok(recs.every((x) => x.stop === null && x.projection <= x.budget));
  const by = Object.fromEntries(recs.map((x) => [x.step, x]));
  assert.deepEqual([by['E1D-diag-tickers-IVV'].row_kinds, by['E1D-diag-name-IVV'].row_kinds], [{ z: 1, g: 1, m: 1 }, { n: 1 }]);
  const b = by['E1D-full-APPLE'];
  assert.deepEqual([b.projection, b.projection_basis, b.budget, b.rows_in, b.project_from ?? null], [780000, 'budget (no previous rung)', 780000, 362593, null]);
  assert.deepEqual(b.row_kinds, { r: 50, a: 1, t: 3 });
  assert.equal(b.running_total, E1D_SPENT + 520 + 512 + 731000, 'the running total is the day total: today\'s 533 included');
  assert.ok(b.running_total <= 1000000);
  assert.equal(s.calls()[4].at(-1), render(fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-stock.sql'), 'utf8'), APPLE));
  assert.equal(s.calls()[2].at(-1), render(fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-diag-tickers.sql'), 'utf8'), DIAG_T));
  assert.equal(s.calls()[3].at(-1), render(fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-diag-name.sql'), 'utf8'), DIAG_N));
  // a diagnostic that finds no Apple row is evidence, not a stop: b still runs
  const z = sat([DIAG_TREE, DIAG_TREE, d1(tick, 520), d1([], 510), d1(exRows(3, 3), 700000)]);
  assert.equal(z.run(z.plan({ ...asIs, ledger: z.ledger })).code, 0);
  assert.equal(z.calls().length, 5);
  // the full call with no hit row stops after it (the line is written first)
  const n = sat([DIAG_TREE, DIAG_TREE, d1(tick, 520), d1(apple, 512), d1(exRows(0, 0), 730000)]);
  const rn = n.run(n.plan({ ...asIs, ledger: n.ledger }));
  assert.equal(rn.code, 3);
  assert.match(rn.err, /E1D-full-APPLE: require_rows: 0 row\(s\) of kind "r" < 1/);
  assert.equal(n.ledgerRecs().at(-1).step, 'E1D-full-APPLE');
  // d1-today at 2,000,000 or more: b is refused before its call (the diagnostics' own gate is the plan's 2,500,000)
  const hi = sat([DIAG_TREE, DIAG_TREE, d1(tick, 520), d1(apple, 512)], { ok: true, date: '2026-12-19', rowsRead: 2000000 });
  const rh = hi.run(hi.plan({ ...asIs, ledger: hi.ledger }));
  assert.equal(rh.code, 3);
  assert.match(rh.err, /E1D-full-APPLE: d1-today rowsRead 2000000 ≥ 2000000/);
  assert.equal(hi.calls().length, 4);
  // a diagnostic whose plan scans the holdings table stops at its explain, before any read
  const sc = sat([e1dTree('SCAN h')]);
  const rs = sc.run(sc.plan({ ...asIs, ledger: sc.ledger }));
  assert.equal(rs.code, 3);
  assert.match(rs.err, /E1D-M0-diag-tickers: M-S1: forbidden "SCAN fund_holdings_monthly": SCAN h \(h = fund_holdings_monthly in the statement\)/);
  assert.equal(sc.calls().length, 1);
  // the day cap counts today's 533: a b budget that would cross 1,000,000 is refused before its call
  const capped = { ...asIs, ledger: undefined, steps: asIs.steps.map((x) => (x.id === 'E1D-full-APPLE' ? { ...x, budget: 999000 } : x)) };
  const dc = sat([DIAG_TREE, DIAG_TREE, d1(tick, 520), d1(apple, 512)]);
  const rd = dc.run(dc.plan({ ...capped, ledger: dc.ledger }));
  assert.equal(rd.code, 3);
  assert.match(rd.err, /E1D-full-APPLE: spent 1565 \+ budget 999000 > day cap 1000000/);
});

// =====================================================================================================================
// MA-DEC-D1TOOL.CTRY (DML-1219-6): plans/ctry.json — the Exposure country search, smallest first: M0 explains of the
// one-series and the full country statement, then the one-series rung on IVV. The full step (budget 780,000) is left out:
// today's 250,594 + 780,000 > the 1,000,000 day cap (Control C-5). No tool code change; no D1: runs use the fake wrangler.
// =====================================================================================================================
const CTRY_LEDGER = path.join(HERE, 'fixtures/ctry-ledger');   // the real ledger after MEASURE.E1D, byte for byte (60 lines)
const ctry = path.join(TOOL, 'plans/ctry.json');
const withCtry = (s) => { fs.mkdirSync(s.ledger, { recursive: true }); for (const f of ['ledger.jsonl', 'attempts.jsonl']) fs.copyFileSync(path.join(CTRY_LEDGER, f), path.join(s.ledger, f)); return s; };
const CTRY_SPENT = 250594;   // Sat 19 Dec in the tool's day total before ctry: 533 + 1,029 + 517 + 248,515
const CT_ONE = ['US', 50, 'S000004310'];
const ctRows = (n) => [...Array.from({ length: n }, (_, i) => ({ k: 'r', c1: i ? `F${i}` : 'IVV', c6: 60.5, c7: 480 })), { k: 'a', c1: 1e9, c2: '2026-11-25' }];

test('CTRY fixture ledger: the e1d fixture verbatim, then MEASURE.E1D\'s five lines; sha256 020bf443… (60 lines); 250,594 rows today; no exposure-country line; attempts copied', () => {
  const prev = fs.readFileSync(path.join(E1D_LEDGER, 'ledger.jsonl'), 'utf8');
  const l = fs.readFileSync(path.join(CTRY_LEDGER, 'ledger.jsonl'), 'utf8');
  assert.equal(sha256(l), '020bf443bcf3601afaac778eb5d4f75a7025ede40dfe05054aea4395eb2181a8');
  assert.ok(l.startsWith(prev));
  const recs = l.trim().split('\n').map((x) => JSON.parse(x));
  assert.equal(recs.length, 60);
  assert.deepEqual(recs.slice(55).map((x) => [x.step, x.rows_read]), [['E1D-M0-diag-tickers', 0], ['E1D-M0-diag-name', 0], ['E1D-diag-tickers-IVV', 1029], ['E1D-diag-name-IVV', 517], ['E1D-full-APPLE', 248515]]);
  assert.equal(recs.filter((x) => (x.t_start || '').startsWith('2026-12-19')).reduce((s, x) => s + x.rows_read, 0), CTRY_SPENT);
  assert.ok(!recs.some((x) => /^exposure-country/.test(x.statement)), 'no country line yet: CT-p-US-IVV is a first rung');
  const att = fs.readFileSync(path.join(CTRY_LEDGER, 'attempts.jsonl'), 'utf8');
  assert.equal(sha256(att), '5e0d17e7474cae42fc3afc6b3487d87d508065837817a6fffedf7a5ef61da2cb');
  assert.equal(att.trim().split('\n').length, 60);
});

test('ctry.json: runnable; two explains (one-series, full) + the IVV one-series rung; budgets, bound and stops; full step left out (day cap); ids new; worst case today ≤ 1,000,000', () => {
  const p = JSON.parse(fs.readFileSync(ctry, 'utf8'));
  assert.deepEqual([p.plan, p.runnable, p.ledger, p.day_cap_rows, p.d1_today_max_rows_read, p.inputs, p.kit], ['ctry', true, LEDGER_DIR, 1000000, 2500000, {}, KIT]);
  assert.deepEqual(p.m_s1, { forbid: ['SCAN fund_holdings_monthly', 'CORRELATED'], correlated_allow: ['idx_holdings_status_series_month'], inner_scan_allow: [] });
  assert.deepEqual(p.steps.map((x) => [x.id, x.kind, x.statement, x.params, x.budget, x.rows_in ?? null]), [
    ['CT-M0-one-series', 'explain', 'exposure-country-one-series', CT_ONE, 0, null],
    ['CT-M0-full', 'explain', 'exposure-country', ['US', 50], 0, null],
    ['CT-p-US-IVV', 'query', 'exposure-country-one-series', CT_ONE, 2000, 507]]);
  const q = p.steps[2];
  assert.deepEqual([q.stop_at_rows_read, q.require_rows], [1600, [{ k: 'r', min: 1 }]]);
  for (const x of p.steps) for (const k of ['project_from', 'after_stop', 'clear_floor', 'max_ratio_rise', 'largest', 'pick', 'months_as', 'd1_today_max_rows_read']) assert.ok(!(k in x), `${x.id} ${k}`);
  // the one-series bound by construction: lm + month 517 (E1D-diag-name-IVV) + ≤ 507 etf_master seeks + 512 GROUP BY
  // (E1D-diag-tickers-IVV 1,029 − 517) + 5 (g) = 1,541 < stop 1,600 ≤ budget 2,000 (first rung: projection = budget)
  assert.equal(517 + 507 + (1029 - 517) + 5, 1541);
  assert.ok(1541 < q.stop_at_rows_read && q.stop_at_rows_read <= q.budget);
  // no full step: it does not fit today (C-5) — 250,594 + 2,000 + 780,000 > 1,000,000 (and without the rung too)
  assert.ok(!p.steps.some((x) => x.statement === 'exposure-country' && x.kind === 'query'));
  assert.ok(CTRY_SPENT + 2000 + 780000 > p.day_cap_rows && CTRY_SPENT + 780000 > p.day_cap_rows);
  // the full step's bound for another day: 3 × 248,515 + 2,460 + 5 × |g| ≤ 780,000 while |g| ≤ 6,399
  assert.equal(3 * 248515 + 2460 + 5 * 6399, 780000);
  assert.ok(3 * 248515 + 2460 + 5 * 6400 > 780000);
  // worst case today at budget: 250,594 + Σ budgets = 252,594 ≤ 1,000,000
  const total = p.steps.reduce((a, x) => a + x.budget, 0);
  assert.equal(total, 2000);
  assert.equal(CTRY_SPENT + total, 252594);
  assert.ok(CTRY_SPENT + total <= p.day_cap_rows);
  // explains precede the queries of their statements; ids CT-, unused anywhere (the real ledger and attempts, every other plan)
  for (const [i, s] of p.steps.entries()) if (s.kind === 'query') assert.ok(p.steps.slice(0, i).some((x) => x.kind === 'explain' && x.statement === s.statement), s.id);
  for (const x of p.steps) assert.ok(/^CT-/.test(x.id), x.id);
  const used = new Set();
  for (const f of ['ledger.jsonl', 'attempts.jsonl']) for (const l of fs.readFileSync(path.join(CTRY_LEDGER, f), 'utf8').trim().split('\n')) used.add(JSON.parse(l).step.toLowerCase());
  for (const f of fs.readdirSync(path.join(TOOL, 'plans')).filter((f) => f.endsWith('.json') && f !== 'ctry.json')) for (const x of JSON.parse(fs.readFileSync(path.join(TOOL, 'plans', f), 'utf8')).steps) used.add(x.id.toLowerCase());
  assert.ok(used.has('e1d-full-apple'));
  assert.ok(p.steps.every((x) => !used.has(x.id.toLowerCase())));
  validatePlan(p);
});

test('ctry.json: dry-run against the fixture copy of the real ledger (020bf443…, 60 lines) — no collision, the rung at its budget 2,000, planned maximum 2,000 → worst case today 252,594 ≤ 1,000,000', () => {
  const res = dryRunCli(ctry, CTRY_LEDGER);
  assert.equal(res.status, 0, res.stderr);
  const out = res.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /ctry-ledger — 60 record\(s\); step-id collisions: none; after_stop: ok/);
  assert.match(out, /CT-p-US-IVV .*\n.*\n.*require_rows r ≥ 1 \(stop after the call if short\) · stop if rows_read ≥ 1600\n    projection: budget 2,000 \(no previous rung in the ledger\)/);
  assert.ok(!/STOPS before the call|LEDGER PROBLEMS|DEFERRED/.test(out));
  const max = Number(out.match(/planned maximum \(every step at budget\): ([\d,]+) rows ≤ day cap 1,000,000/)[1].replaceAll(',', ''));
  assert.equal(max, 2000);
  assert.ok(CTRY_SPENT + max <= 1000000, 'worst case today (computed): today\'s ledger total + the planned maximum');
  // a step id already in the attempts file (or the ledger) is reported as a collision
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd1m-ctry-'));
  fs.copyFileSync(path.join(CTRY_LEDGER, 'ledger.jsonl'), path.join(dir, 'ledger.jsonl'));
  fs.writeFileSync(path.join(dir, 'attempts.jsonl'), `${fs.readFileSync(path.join(CTRY_LEDGER, 'attempts.jsonl'), 'utf8')}${JSON.stringify({ step: 'ct-p-us-ivv' })}\n`);
  const c = dryRunCli(ctry, dir);
  assert.equal(c.status, 2);
  assert.match(c.stderr, /step id\(s\) already in the ledger: CT-p-US-IVV/);
});

test('ctry.json: canned run over the real ledger — explains then the rung, recorded on top of today\'s 250,594; stops at ≥ 1,600 rows or no r row; a scanning plan stops at its explain; a full step at 780,000 would be refused by the day cap', () => {
  const asIs = JSON.parse(fs.readFileSync(ctry, 'utf8'));
  const sat = (responses) => withCtry(sandbox({ responses, now: SAT, d1today: SAT_TODAY }));
  const s = sat([DIAG_TREE, DIAG_TREE, d1(ctRows(1), 1540)]);
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  assert.equal(s.calls().length, 3);
  const recs = s.ledgerRecs().slice(60);
  assert.deepEqual(recs.map((x) => x.step), asIs.steps.map((x) => x.id));
  assert.ok(recs.every((x) => x.stop === null && x.projection <= x.budget));
  const q = recs[2];
  assert.deepEqual([q.projection, q.projection_basis, q.rows_in, q.row_kinds, q.running_total], [2000, 'budget (no previous rung)', 507, { r: 1, a: 1 }, CTRY_SPENT + 1540]);
  assert.equal(s.calls()[1].at(-1), `EXPLAIN QUERY PLAN ${render(fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-country.sql'), 'utf8'), ['US', 50])}`);
  assert.equal(s.calls()[2].at(-1), render(fs.readFileSync(path.join(REPO, KIT, 'statements/exposure-country-one-series.sql'), 'utf8'), CT_ONE));
  // above the per-row model: stop after the call (line written first)
  const o = sat([DIAG_TREE, DIAG_TREE, d1(ctRows(1), 1600)]);
  const ro = o.run(o.plan({ ...asIs, ledger: o.ledger }));
  assert.equal(ro.code, 3);
  assert.match(ro.err, /CT-p-US-IVV: rows_read 1600 ≥ stop_at_rows_read 1600/);
  assert.equal(o.ledgerRecs().at(-1).step, 'CT-p-US-IVV');
  // IVV shows no US weight: stop
  const n = sat([DIAG_TREE, DIAG_TREE, d1(ctRows(0), 520)]);
  const rn = n.run(n.plan({ ...asIs, ledger: n.ledger }));
  assert.equal(rn.code, 3);
  assert.match(rn.err, /CT-p-US-IVV: require_rows: 0 row\(s\) of kind "r" < 1/);
  // a plan that scans the holdings table stops at the first explain, before any read
  const sc = sat([e1dTree('SCAN h')]);
  const rs = sc.run(sc.plan({ ...asIs, ledger: sc.ledger }));
  assert.equal(rs.code, 3);
  assert.match(rs.err, /CT-M0-one-series: M-S1: forbidden "SCAN fund_holdings_monthly": SCAN h \(h = fund_holdings_monthly in the statement\)/);
  assert.equal(sc.calls().length, 1);
  // why the full step is left out: added at its budget, the tool refuses it before its call (today's 250,594 counted)
  const full = { id: 'CT-full-US', kind: 'query', statement: 'exposure-country', params: ['US', 50], budget: 780000, rows_in: 362593, d1_today_max_rows_read: 2000000, require_rows: [{ k: 'r', min: 1 }] };
  const f = sat([DIAG_TREE, DIAG_TREE, d1(ctRows(1), 1540)]);
  const rf = f.run(f.plan({ ...asIs, ledger: f.ledger, steps: [...asIs.steps, full] }));
  assert.equal(rf.code, 3);
  assert.match(rf.err, /CT-full-US: spent 252134 \+ budget 780000 > day cap 1000000/);
  assert.equal(f.calls().length, 3);
});

// =====================================================================================================================
// MA-DEC-D1TOOL.CTRY2 (DML-1219-10): plans/ctry2.json — the Exposure country search for US on a fresh day (Mon 21 Dec):
// (a) a header-only served-set check whose 'ok' row the plan requires (no 'ok' → stop before any holdings row is read),
// (b) the one-series rung on IVV, (c) the full country search at budget 780,000. No tool code change; no D1: runs use the
// fake wrangler. The ledger fixture is ctry-ledger (the real ledger at b6bec0a's tool state, 60 lines, 020bf443…).
// =====================================================================================================================
const ctry2 = path.join(TOOL, 'plans/ctry2.json');
const MON = '2026-12-21T07:30:00Z';
const MON_TODAY = { ok: true, date: '2026-12-21', rowsRead: 40000 };
const SERVED_P = [231771, 744, 1.0513, 8968];
const servedRows = (ok, over = {}) => {
  const z = { k: 'z', c1: 245, c2: 237644, c3: 744, c4: '2026-09', c5: '2026-09', c6: 0, c7: 740009, c8: 6174.2, c9: 8968, ...over };
  return ok ? [z, { ...z, k: 'ok' }] : [z];
};
// served-set-check's tree as local SQLite plans it on the live schema (measure-kit.test.mjs checks the same shape)
const SERVED_TREE = { json: [{ results: [[1, 0, 'COMPOUND QUERY'], [2, 1, 'LEFT-MOST SUBQUERY'], [5, 2, 'MATERIALIZE z'], [8, 5, 'MATERIALIZE u'],
  [10, 8, 'COMPOUND QUERY'], [11, 10, 'LEFT-MOST SUBQUERY'], [14, 11, 'MATERIALIZE nh'], [24, 14, 'SCAN s USING INDEX idx_snapshot_series'],
  [27, 14, 'SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month (snapshot_status=? AND series_id=? AND report_month=?)'],
  [70, 11, 'SCAN nh'], [79, 10, 'UNION ALL'], [81, 79, 'SCAN fund_snapshot_monthly'], [95, 5, 'SCAN u'], [157, 2, 'SCAN z'], [182, 1, 'UNION ALL'], [185, 182, 'SCAN z']]
  .map(([id, parent, detail]) => ({ id, parent, notused: 0, detail })), success: true, meta: { rows_read: 0, rows_written: 0 } }] };

test('ctry2.json: runnable; (a) served-set check, (b) IVV one-series, (c) full US at 780,000, each explained first; threshold and bound arithmetic; ids new; worst case on a fresh day ≤ 1,000,000', () => {
  const p = JSON.parse(fs.readFileSync(ctry2, 'utf8'));
  assert.deepEqual([p.plan, p.runnable, p.ledger, p.day_cap_rows, p.d1_today_max_rows_read, p.inputs, p.kit], ['ctry2', true, LEDGER_DIR, 1000000, 2500000, {}, KIT]);
  assert.deepEqual(p.m_s1, { forbid: ['SCAN fund_holdings_monthly', 'CORRELATED'], correlated_allow: ['idx_holdings_status_series_month'], inner_scan_allow: [] });
  assert.deepEqual(p.steps.map((x) => [x.id, x.kind, x.statement, x.params, x.budget, x.rows_in ?? null]), [
    ['CT2-M0-served', 'explain', 'served-set-check', SERVED_P, 0, null],
    ['CT2-served', 'query', 'served-set-check', SERVED_P, 5000, null],
    ['CT2-M0-one-series', 'explain', 'exposure-country-one-series', CT_ONE, 0, null],
    ['CT2-M0-full', 'explain', 'exposure-country', ['US', 50], 0, null],
    ['CT2-p-US-IVV', 'query', 'exposure-country-one-series', CT_ONE, 2000, 507],
    ['CT2-full-US', 'query', 'exposure-country', ['US', 50], 780000, 362593]]);
  const [, a, , , b, c] = p.steps;
  assert.deepEqual(a.require_rows, [{ k: 'ok', min: 1 }]);
  assert.deepEqual([b.stop_at_rows_read, b.require_rows], [1600, [{ k: 'r', min: 1 }]]);
  assert.deepEqual([c.d1_today_max_rows_read, c.require_rows], [2000000, [{ k: 'r', min: 1 }]]);
  for (const x of p.steps) for (const k of ['project_from', 'after_stop', 'clear_floor', 'max_ratio_rise', 'largest', 'pick', 'months_as']) assert.ok(!(k in x), `${x.id} ${k}`);
  for (const x of [p.steps[0], a, p.steps[2], p.steps[3], b]) assert.ok(!('d1_today_max_rows_read' in x), x.id);
  // the 19 Dec reference, from R0 (17 Dec, 744 header rows; no header write before Sun 20 Dec 04:00Z): Σ per-series
  // minimum 231,771 ≤ S_19 ≤ Σ per-series maximum 239,541 over the 245 served series
  const [sFloor, hdr, perRow, dMax] = SERVED_P;
  // (c)'s bound: 3.0099 × X + 5 × |g| with X ≤ 248,515 + delta and |g| ≤ 1,000 → ≤ 780,000 while delta ≤ 8,968
  assert.ok(3.0099 * (248515 + dMax) + 5 * 1000 <= 780000);
  assert.ok(3.0099 * (248515 + dMax + 1) + 5 * 1000 > 780000);
  assert.ok(3 * 248515 + 2460 <= 3.0099 * 248515, '3.0099 covers CTRY §4\'s 3 × 248,515 + 2,460');
  // an unchanged set passes whichever months were served on 19 Dec
  assert.ok(Math.max(0, 239541 - sFloor) * perRow + 2 * Math.max(0, hdr - 744) <= dMax);
  assert.equal(perRow, 1.0513);   // E-E1p-NVDA-IVV 533 / 507 (lm included)
  // the one-series bound (ctry.json): 517 + 507 + 512 + 5 = 1,541 < stop 1,600 ≤ budget 2,000
  assert.ok(517 + 507 + (1029 - 517) + 5 < b.stop_at_rows_read && b.stop_at_rows_read <= b.budget);
  // worst case on a fresh day at budget: 0 + 787,000 ≤ 1,000,000 (and 789,000 if ctry.json's rung runs the same day first)
  const total = p.steps.reduce((s, x) => s + x.budget, 0);
  assert.equal(total, 787000);
  assert.ok(total + 2000 <= p.day_cap_rows);
  // every query step has an explain of its statement before it; ids CT2-, unused anywhere
  for (const [i, s] of p.steps.entries()) if (s.kind === 'query') assert.ok(p.steps.slice(0, i).some((x) => x.kind === 'explain' && x.statement === s.statement), s.id);
  for (const x of p.steps) assert.ok(/^CT2-/.test(x.id), x.id);
  const used = new Set();
  for (const f of ['ledger.jsonl', 'attempts.jsonl']) for (const l of fs.readFileSync(path.join(CTRY_LEDGER, f), 'utf8').trim().split('\n')) used.add(JSON.parse(l).step.toLowerCase());
  for (const f of fs.readdirSync(path.join(TOOL, 'plans')).filter((f) => f.endsWith('.json') && f !== 'ctry2.json')) for (const x of JSON.parse(fs.readFileSync(path.join(TOOL, 'plans', f), 'utf8')).steps) used.add(x.id.toLowerCase());
  assert.ok(used.has('ct-p-us-ivv') && used.has('e1d-full-apple'));
  assert.ok(p.steps.every((x) => !used.has(x.id.toLowerCase())));
  validatePlan(p);
});

test('ctry2.json: dry-run against the fixture copy of the real ledger (020bf443…, 60 lines) — no collision, first rungs at budget, planned maximum 787,000 → worst case on a fresh day 787,000 ≤ 1,000,000', () => {
  assert.equal(sha256(fs.readFileSync(path.join(CTRY_LEDGER, 'ledger.jsonl'), 'utf8')), '020bf443bcf3601afaac778eb5d4f75a7025ede40dfe05054aea4395eb2181a8');
  const res = dryRunCli(ctry2, CTRY_LEDGER);
  assert.equal(res.status, 0, res.stderr);
  const out = res.stdout;
  assert.match(out, /runnable: yes/);
  assert.match(out, /ctry-ledger — 60 record\(s\); step-id collisions: none; after_stop: ok/);
  assert.match(out, /CT2-served .*\n.*\n    gates: budget 5,000 · rows_in — · require_rows ok ≥ 1 \(stop after the call if short\)/);
  assert.match(out, /CT2-p-US-IVV .*\n.*\n.*stop if rows_read ≥ 1600\n    projection: budget 2,000 \(no previous rung in the ledger\)/);
  assert.match(out, /CT2-full-US .*\n.*\n.*require_rows r ≥ 1 \(stop after the call if short\) · d1-today < 2,000,000\n    projection: budget 780,000 \(no previous rung in the ledger\)/);
  assert.ok(!/STOPS before the call|LEDGER PROBLEMS|DEFERRED/.test(out));
  const max = Number(out.match(/planned maximum \(every step at budget\): ([\d,]+) rows ≤ day cap 1,000,000/)[1].replaceAll(',', ''));
  assert.equal(max, 787000);
  assert.ok(0 + max <= 1000000, 'worst case on a fresh day (computed): Mon 21 starts at 0 + the planned maximum');
});

test('ctry2.json: canned Monday run over the real ledger — 6 calls, the full step at projection 780,000 on a fresh day total; no ok row stops after (a) before any holdings read; a short full result stops; the exact statements are sent', () => {
  const asIs = JSON.parse(fs.readFileSync(ctry2, 'utf8'));
  const mon = (responses) => withCtry(sandbox({ responses, now: MON, d1today: MON_TODAY }));
  const s = mon([SERVED_TREE, d1(servedRows(true), 3480), DIAG_TREE, DIAG_TREE, d1(ctRows(1), 1540), d1(ctRows(50), 600000)]);
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  assert.equal(s.calls().length, 6);
  const recs = s.ledgerRecs().slice(60);
  assert.deepEqual(recs.map((x) => x.step), asIs.steps.map((x) => x.id));
  assert.ok(recs.every((x) => x.stop === null && x.projection <= x.budget));
  assert.deepEqual([recs[1].projection, recs[1].row_kinds, recs[1].running_total], [5000, { z: 1, ok: 1 }, 3480]);
  assert.deepEqual([recs[4].projection, recs[4].projection_basis, recs[4].running_total], [2000, 'budget (no previous rung)', 3480 + 1540]);
  assert.deepEqual([recs[5].projection, recs[5].projection_basis, recs[5].rows_in, recs[5].row_kinds, recs[5].running_total], [780000, 'budget (no previous rung)', 362593, { r: 50, a: 1 }, 3480 + 1540 + 600000]);
  const kitSql = (n, p) => render(fs.readFileSync(path.join(REPO, KIT, `statements/${n}.sql`), 'utf8'), p);
  assert.equal(s.calls()[0].at(-1), `EXPLAIN QUERY PLAN ${kitSql('served-set-check', SERVED_P)}`);
  assert.equal(s.calls()[1].at(-1), kitSql('served-set-check', SERVED_P));
  assert.equal(s.calls()[5].at(-1), kitSql('exposure-country', ['US', 50]));
  // a material change: no 'ok' row → stop after (a), the line written first; nothing else is called
  const m = mon([SERVED_TREE, d1(servedRows(false, { c2: 252000, c8: 21268.1 }), 3600)]);
  const rm = m.run(m.plan({ ...asIs, ledger: m.ledger }));
  assert.equal(rm.code, 3);
  assert.match(rm.err, /CT2-served: require_rows: 0 row\(s\) of kind "ok" < 1/);
  assert.equal(m.calls().length, 2);
  assert.equal(m.ledgerRecs().at(-1).step, 'CT2-served');
  // the full search with no US row stops after its call
  const n = mon([SERVED_TREE, d1(servedRows(true), 3480), DIAG_TREE, DIAG_TREE, d1(ctRows(1), 1540), d1(ctRows(0), 250000)]);
  const rn = n.run(n.plan({ ...asIs, ledger: n.ledger }));
  assert.equal(rn.code, 3);
  assert.match(rn.err, /CT2-full-US: require_rows: 0 row\(s\) of kind "r" < 1/);
  // above the one-series model: stop at (b), before (c)
  const o = mon([SERVED_TREE, d1(servedRows(true), 3480), DIAG_TREE, DIAG_TREE, d1(ctRows(1), 1600)]);
  const ro = o.run(o.plan({ ...asIs, ledger: o.ledger }));
  assert.equal(ro.code, 3);
  assert.match(ro.err, /CT2-p-US-IVV: rows_read 1600 ≥ stop_at_rows_read 1600/);
  assert.equal(o.calls().length, 5);
  // a check that touched the holdings table stops at its explain
  const sc = mon([e1dTree('SCAN fund_holdings_monthly')]);
  const rs = sc.run(sc.plan({ ...asIs, ledger: sc.ledger }));
  assert.equal(rs.code, 3);
  assert.match(rs.err, /CT2-M0-served: M-S1: forbidden "SCAN fund_holdings_monthly"/);
  assert.equal(sc.calls().length, 1);
});

test('ctry2.json after ctry.json: a clean CT-p-US-IVV projects CT2-p-US-IVV from its ratio; a STOPPED CT-p-US-IVV makes the tool refuse ctry2.json before any call (a new plan is needed then)', () => {
  const ctryPlan = JSON.parse(fs.readFileSync(ctry, 'utf8'));
  const asIs = JSON.parse(fs.readFileSync(ctry2, 'utf8'));
  const after = (ctRead) => {
    const sat = withCtry(sandbox({ responses: [DIAG_TREE, DIAG_TREE, d1(ctRows(1), ctRead)], now: SAT, d1today: SAT_TODAY }));
    sat.run(sat.plan({ ...ctryPlan, ledger: sat.ledger }));
    return sat;
  };
  const clean = after(1540);
  const s = sandbox({ responses: [SERVED_TREE, d1(servedRows(true), 3480), DIAG_TREE, DIAG_TREE, d1(ctRows(1), 1530), d1(ctRows(50), 600000)], now: MON, d1today: MON_TODAY });
  fs.mkdirSync(s.ledger, { recursive: true });
  for (const f of ['ledger.jsonl', 'attempts.jsonl']) fs.copyFileSync(path.join(clean.ledger, f), path.join(s.ledger, f));
  const r = s.run(s.plan({ ...asIs, ledger: s.ledger }));
  assert.equal(r.code, 0, r.err + r.out);
  const q = s.ledgerRecs().find((x) => x.step === 'CT2-p-US-IVV');
  assert.equal(q.projection, 1540);
  assert.match(q.projection_basis, /CT-p-US-IVV/);
  const stopped = after(1600);
  assert.equal(stopped.ledgerRecs().at(-1).stop !== null, true);
  const t = sandbox({ responses: [SERVED_TREE], now: MON, d1today: MON_TODAY });
  fs.mkdirSync(t.ledger, { recursive: true });
  for (const f of ['ledger.jsonl', 'attempts.jsonl']) fs.copyFileSync(path.join(stopped.ledger, f), path.join(t.ledger, f));
  const rt = t.run(t.plan({ ...asIs, ledger: t.ledger }));
  assert.equal(rt.code, 2, rt.err + rt.out);
  assert.match(rt.err, /CT2-p-US-IVV/);
  assert.equal(t.calls().length, 0);
});
