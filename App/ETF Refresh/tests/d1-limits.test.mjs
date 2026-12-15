// MA-DEC-DIFF.BUILD — D1-limits harness. Every SQL statement the release proxy (src/index.js) can send is checked against
// D1's published limits (≤ 5 compound SELECT terms, ≤ 100,000 bytes, ≤ 100 bound parameters) and the per-row-subquery
// lint; see d1-limits.mjs for the limits, their source and the lint's exact scope. Statements come from every
// env.DB.prepare(…) site of the source (literal SQL, named constants, and compareSql for every fund combination), and a
// recorded run of the Changes / Overlap / Compare / Exposure fixtures proves the route calls send nothing else.
// No D1 and no network: local SQLite (node:sqlite, and the sqlite3 shell for SQLite's own limit enforcement).
//   node --test --no-warnings "App/ETF Refresh/tests/d1-limits.test.mjs"
//   PROXY_SRC=<another index.js> checks that copy instead (e.g. a4a9087: its known failures are listed below).
//   D1_LIMITS_REPORT=1 prints the per-statement table (terms, bytes, params, lint) used in the build report.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProxy } from './load-proxy.mjs';
import { prepareSites, compoundTerms, boundParams, lint, check, compileUnderD1Limits, D1_LIMITS } from './d1-limits.mjs';
import { buildFixture, d1 as changesD1, ROUTE_CALLS, LIVE_SCHEMA } from './fixtures/etf-changes/fixture.mjs';
import { makeDb as exposureDb, d1 as exposureD1, GOLDEN_QUERIES } from './fixtures/etf-exposure/fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const TEXT = fs.readFileSync(SRC, 'utf8');

// prepare() sites whose argument is an expression: which statement builder supplies it.
const EXPR_SITES = [
  { re: /^q\.sql$/, builder: 'compareSql' },
];

// KNOWN FAILURES — statements that fail a rule today and are fixed by a later commit. Format: '<label> :: <rule>'.
// Commit 1 of MA-DEC-DIFF.BUILD (a4a9087's diff SQL): Compare on terms (and SQLite's own compound limit); Changes,
// Overlap, Compare and Exposure (stock) on the lint. Commit 2 rewrites them and empties this list.
const KNOWN_FAILURES = new Set([
  'CHANGES_SQL :: lint',
  'OVERLAP_SQL :: lint',
  'EXPOSURE_STOCK_SQL :: lint',
  ...['0', '1', '2'].map((i) => `compareSql(i=${i}) :: lint`),
  ...['0,1', '0,2', '1,2', '0,1,2'].flatMap((i) => [`compareSql(i=${i}) :: terms`, `compareSql(i=${i}) :: lint`, `compareSql(i=${i}) :: sqlite`]),
]);

// ── collect ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const sites = prepareSites(TEXT);
const idents = [...new Set(sites.filter((s) => s.kind === 'ident').map((s) => s.arg))];
const builders = [...new Set(EXPR_SITES.map((e) => e.builder))];
const { worker, internals } = await loadProxy(SRC, { expose: [...idents, ...builders] });

const subsets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
const asList = (out) => (Array.isArray(out) ? out : out && Array.isArray(out.statements) ? out.statements : [out]);
const STATEMENTS = [];
const add = (label, sql, origin) => { if (!STATEMENTS.some((s) => s.label === label)) STATEMENTS.push({ label, sql, origin }); };
for (const s of sites) {
  if (s.kind === 'literal') add(`index.js:${s.line} ${s.sql.trim().replace(/\s+/g, ' ').slice(0, 48)}`, s.sql, `prepare literal, line ${s.line}`);
  else if (s.kind === 'ident' && typeof internals[s.arg] === 'string') add(s.arg, internals[s.arg], `constant, line ${s.line}`);
}
for (const b of builders) {
  if (typeof internals[b] !== 'function') continue;
  for (const sub of subsets) {
    const list = asList(internals[b](sub.map((i) => ({ i, series: `S00000000${i}`, month: '2026-06' }))));
    list.forEach((x, j) => add(`${b}(i=${sub.join(',')})${list.length > 1 ? `[${j}]` : ''}`, x.sql, `${b}, ${sub.length} fund(s)`));
  }
}

// Recorded fixture run: everything the four routes send.
const store = new Map();
globalThis.caches = { default: {
  async match(req) { const r = store.get(req.url); return r ? r.clone() : undefined; },
  async put(req, res) { store.set(req.url, res.clone()); },
} };
async function record(db, d1f, paths) {
  const calls = [];
  for (const p of paths) {
    const waits = [];
    const res = await worker.fetch(new Request(`https://proxy.test${p}`), { DB: d1f(db, calls) }, { waitUntil(x) { waits.push(x); } });
    await Promise.all(waits); await res.text();
  }
  return calls;
}
const SENT = [
  ...(await record(buildFixture(':memory:', { scale: 0.02 }), changesD1, [...ROUTE_CALLS, '/api/etf-compare?symbols=BND,NOPE,AGG', '/api/etf-compare?symbols=NOPE,BND,AGG'])),
  ...(await record(exposureDb(), exposureD1, GOLDEN_QUERIES)),
];
const compiled = compileUnderD1Limits(LIVE_SCHEMA, STATEMENTS);
const RESULTS = STATEMENTS.map((s) => ({ ...s, violations: check(s, compiled) }));

if (process.env.D1_LIMITS_REPORT) {
  console.log('| Statement | Terms | Bytes | Params | Lint (findings; exempt in brackets) | Result |');
  console.log('|---|---|---|---|---|---|');
  for (const r of RESULTS) {
    const l = lint(r.sql);
    const lt = l.length ? l.map((x) => (x.exempt ? `[${x.kind}: ${x.exempt}]` : `${x.kind} in ${x.clause}`)).join('; ') : '—';
    console.log(`| ${r.label} | ${compoundTerms(r.sql)} | ${Buffer.byteLength(r.sql)} | ${boundParams(r.sql)} | ${lt} | ${r.violations.length ? r.violations.map((v) => v.rule).join(', ') : 'pass'} |`);
  }
}

// ── tests ────────────────────────────────────────────────────────────────────────────────────────────────────────────
test('collection: every prepare() site is resolved to a statement, and the route calls send nothing else', () => {
  const unresolved = sites.filter((s) => (s.kind === 'ident' && typeof internals[s.arg] !== 'string')
    || (s.kind === 'expr' && !EXPR_SITES.some((e) => e.re.test(s.arg) && typeof internals[e.builder] === 'function')));
  assert.deepEqual(unresolved.map((s) => `line ${s.line}: ${s.arg}`), [], 'every site is a literal, a named constant or a known builder');
  assert.ok(sites.length >= 40, `${sites.length} prepare() sites found`);
  const known = new Set(STATEMENTS.map((s) => s.sql));
  const stray = [...new Set(SENT.map((c) => c.sql))].filter((q) => !known.has(q));
  assert.deepEqual(stray.map((q) => q.trim().slice(0, 100)), [], 'a recorded statement that the harness does not check');
  for (const r of ['/api/etf-changes', '/api/etf-overlap', '/api/etf-compare', '/api/etf-exposure']) assert.ok(SENT.length > 0, r);
});

test('the sqlite3 shell enforces the same limits (compound_select 5, sql_length 100000, variable_number 100)', { skip: compiled === null && 'sqlite3 shell not found' }, () => {
  const probe = compileUnderD1Limits(LIVE_SCHEMA, [
    { label: '5', sql: 'SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5' },
    { label: '6', sql: 'SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6' },
    { label: 'p100', sql: 'SELECT ?100' }, { label: 'p101', sql: 'SELECT ?101' },
    { label: 'len', sql: `SELECT '${'x'.repeat(D1_LIMITS.sqlBytes)}'` },
  ]);
  assert.equal(probe.get('5'), null);
  assert.match(probe.get('6'), /too many terms in compound SELECT/);
  assert.equal(probe.get('p100'), null);
  assert.match(probe.get('p101'), /variable number must be between/);
  assert.match(probe.get('len'), /statement too long|too big/);
});

test('static counters agree with SQLite on hand-made cases; lint flags the H1/H2 shapes and passes the fixed ones', () => {
  assert.equal(compoundTerms('SELECT 1 UNION ALL SELECT 2 UNION SELECT 3'), 3);
  assert.equal(compoundTerms('WITH a AS (SELECT 1 UNION ALL SELECT 2) SELECT * FROM a UNION ALL SELECT 3'), 2);
  assert.equal(boundParams('SELECT ?1, ?, ?7, ?'), 8);
  assert.equal(lint('WITH f AS (SELECT 1 AS ok) SELECT x FROM t WHERE (SELECT ok FROM f)').filter((x) => !x.exempt).length, 1, 'H1: scalar gate');
  assert.equal(lint('SELECT x FROM t WHERE t.c NOT IN (SELECT c FROM u)').filter((x) => !x.exempt).length, 1, 'H2: NOT IN list');
  assert.equal(lint('SELECT x FROM t JOIN u ON u.k IN (SELECT k FROM v)').filter((x) => !x.exempt).length, 1, 'ON clause');
  assert.equal(lint('SELECT x FROM t WHERE (t.a = 1 OR t.b IN (SELECT b FROM u))').filter((x) => !x.exempt).length, 1, 'inside an expression paren');
  assert.equal(lint('SELECT (SELECT COUNT(*) FROM t) FROM u').length, 0, 'select-list subquery is out of scope');
  assert.equal(lint('WITH f AS MATERIALIZED (SELECT 1 AS ok) SELECT x FROM t CROSS JOIN f WHERE f.ok').length, 0, 'joined gate');
  assert.equal(lint('WITH f AS MATERIALIZED (SELECT 1 AS ok) SELECT x FROM t CROSS JOIN f WHERE (SELECT ok FROM f)').filter((x) => !x.exempt).length, 0, 'reads a joined MATERIALIZED CTE');
  assert.equal(lint('WITH f AS MATERIALIZED (SELECT 1 AS ok) SELECT x FROM t WHERE (SELECT ok FROM f)').filter((x) => !x.exempt).length, 1, 'MATERIALIZED but not joined');
  assert.equal(lint('WITH h AS MATERIALIZED (SELECT * FROM t LIMIT 9) SELECT x FROM h WHERE (SELECT COUNT(*) FROM h) < 5').filter((x) => !x.exempt).length, 1, 'joined but not one row');
  assert.equal(lint('WITH a AS MATERIALIZED (SELECT COUNT(*) AS n FROM t) SELECT x FROM u CROSS JOIN a WHERE (SELECT n FROM a) < 5').filter((x) => !x.exempt).length, 0, 'aggregate CTE is one row');
  assert.equal(lint('SELECT x FROM t WHERE EXISTS (SELECT 1 FROM u WHERE u.k = t.k)')[0].exempt.startsWith('EXISTS'), true);
  assert.match(lint(`INSERT INTO s (k, v) VALUES (?1, 1) ON CONFLICT(k) DO UPDATE SET v = 2 WHERE (SELECT 1 FROM json_each(s.v)) < ?2`)[0].exempt, /UPSERT/);
  assert.equal(lint("SELECT x FROM t WHERE t.c NOT IN ('000000000', '')").length, 0, 'literal list');
});

for (const r of RESULTS) {
  const rules = ['terms', 'length', 'params', 'lint', 'sqlite'];
  for (const rule of rules) {
    const v = r.violations.find((x) => x.rule === rule);
    const key = `${r.label} :: ${rule}`;
    if (!v && !KNOWN_FAILURES.has(key)) continue;   // passes; one summary test per statement below
    if (KNOWN_FAILURES.has(key)) {
      test(`${key} — KNOWN FAILURE (fixed by MA-DEC-DIFF.BUILD commit 2)`, { todo: v ? v.detail : 'no longer fails: remove it from KNOWN_FAILURES' }, () => {
        assert.fail(v ? v.detail : 'passes now');
      });
    } else {
      test(`${key}`, () => assert.fail(v.detail));
    }
  }
  if (!r.violations.length && ![...KNOWN_FAILURES].some((k) => k.startsWith(`${r.label} ::`))) {
    test(`${r.label} — within D1 limits, lint clean (${r.origin})`, () => {});
  }
}

test('known-failure list is exact: every listed failure still fails, nothing else fails', () => {
  const actual = new Set(RESULTS.flatMap((r) => r.violations.map((v) => `${r.label} :: ${v.rule}`)));
  const stale = [...KNOWN_FAILURES].filter((k) => !actual.has(k));
  const unknown = [...actual].filter((k) => !KNOWN_FAILURES.has(k));
  assert.deepEqual(unknown, [], 'a statement fails a D1 limit or the lint and is not a known failure');
  assert.deepEqual(stale, [], 'a known failure no longer fails: take it off the list');
});
