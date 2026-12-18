// MA-DEC-DIFF.BUILD — D1-limits harness. Every SQL statement the release proxy (src/index.js) can send is checked against
// D1's published limits (≤ 5 compound SELECT terms, ≤ 100,000 bytes, ≤ 100 bound parameters, LIKE/GLOB patterns ≤ 50
// bytes — the last added by MA-DEC-DIFF.HARDEN S-6) and the per-row-subquery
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
import { execFileSync } from 'node:child_process';
import { prepareSites, compoundTerms, boundParams, lint, check, compileUnderD1Limits, likePatterns, likeViolations, D1_LIMITS } from './d1-limits.mjs';
import { buildFixture, d1 as changesD1, ROUTE_CALLS, LIVE_SCHEMA } from './fixtures/etf-changes/fixture.mjs';
import { makeDb as exposureDb, d1 as exposureD1, GOLDEN_QUERIES } from './fixtures/etf-exposure/fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const TEXT = fs.readFileSync(SRC, 'utf8');

// prepare() sites whose argument is an expression: which statement builder supplies it.
const EXPR_SITES = [
  { re: /^q\.sql$/, builder: 'compareSql' },
];

// KNOWN FAILURES — statements that fail a rule and are fixed by a later commit. Format: '<label> :: <rule>'.
// MA-DEC-DIFF.BUILD commit 1 listed 18 (a4a9087's diff SQL): Compare on terms (and SQLite's own compound limit) and the
// lint, for every fund combination; Changes, Overlap and Exposure (stock) on the lint. Commit 2 fixed all of them, so
// the list is empty and any failure is a real one. (PROXY_SRC=<a4a9087 copy> still reports those 18 as unknown fails.)
const KNOWN_FAILURES = new Set([]);

// ── collect ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const sites = prepareSites(TEXT);
const idents = [...new Set(sites.filter((s) => s.kind === 'ident').map((s) => s.arg))];
const builders = [...new Set(EXPR_SITES.map((e) => e.builder))];
const { worker, internals } = await loadProxy(SRC, { expose: [...idents, ...builders, 'EXPOSURE_TERM_MAX_BYTES', 'exposureLikePattern'] });

// S-6: every bound LIKE/GLOB pattern a route can build, with the largest it can bind (bytes). Exposure binds
// exposureLikePattern(term) as ?2, term (and alias canonical_name) ≤ EXPOSURE_TERM_MAX_BYTES (F1). A source with no
// such cap (e.g. 126d9e6) declares nothing, so its LIKE ?2 fails "no declared maximum".
const LIKE_BOUNDS = {};
if (Number.isInteger(internals.EXPOSURE_TERM_MAX_BYTES) && typeof internals.exposureLikePattern === 'function') {
  LIKE_BOUNDS.EXPOSURE_STOCK_SQL = { 2: Buffer.byteLength(internals.exposureLikePattern('x'.repeat(internals.EXPOSURE_TERM_MAX_BYTES))) };
}

const subsets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
const asList = (out) => (Array.isArray(out) ? out : out && Array.isArray(out.statements) ? out.statements : [out]);
const STATEMENTS = [];
const add = (label, sql, origin) => { if (!STATEMENTS.some((s) => s.label === label)) STATEMENTS.push({ label, sql, origin, likeBounds: LIKE_BOUNDS[label] }); };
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
  // S-6: LIKE/GLOB pattern bytes are checked when the statement RUNS (not at prepare): 50 bytes run, 51 fail.
  const runLike = (pat) => { try { execFileSync('sqlite3', ['-bail', ':memory:'], { input: `.limit like_pattern_length ${D1_LIMITS.likePatternBytes}\nSELECT 'x' LIKE '${pat}';\n`, stdio: ['pipe', 'ignore', 'pipe'] }); return null; } catch (e) { return String(e.stderr); } };
  assert.equal(runLike('%'.padEnd(50, 'A')), null, '50-byte pattern runs');
  assert.match(runLike('%'.padEnd(51, 'A')), /LIKE or GLOB pattern too complex/, '51-byte pattern fails');
  assert.match(runLike(`%${'É'.repeat(25)}`), /LIKE or GLOB pattern too complex/, '1 + 25 × 2 = 51 bytes fails (bytes, not characters)');
});

test('static counters agree with SQLite on hand-made cases; lint flags the H1/H2 shapes and passes the fixed ones', () => {
  assert.equal(compoundTerms('SELECT 1 UNION ALL SELECT 2 UNION SELECT 3'), 3);
  assert.equal(compoundTerms('WITH a AS (SELECT 1 UNION ALL SELECT 2) SELECT * FROM a UNION ALL SELECT 3'), 2);
  assert.equal(boundParams('SELECT ?1, ?, ?7, ?'), 8);
  assert.equal(lint('WITH f AS (SELECT 1 AS ok) SELECT x FROM t WHERE (SELECT ok FROM f)').filter((x) => !x.exempt).length, 1, 'H1: scalar gate');
  assert.equal(lint('SELECT x FROM t WHERE t.c NOT IN (SELECT c FROM u)').filter((x) => !x.exempt).length, 1, 'H2: NOT IN list');
  assert.equal(lint('SELECT x FROM t JOIN u ON u.k IN (SELECT k FROM v)').filter((x) => !x.exempt).length, 1, 'ON clause');
  assert.equal(lint('SELECT x FROM t WHERE (t.a = 1 OR t.b IN (SELECT b FROM u))').filter((x) => !x.exempt).length, 1, 'inside an expression paren');
  // S-6 (BUILD.REVIEW §2.2 gaps): IN <table>, list-level subqueries of a multi-row SELECT, window aggregates.
  const bad = (q) => lint(q).filter((x) => !x.exempt).map((x) => `${x.kind}@${x.clause}`);
  assert.deepEqual(bad('SELECT x FROM t WHERE t.c NOT IN k'), ['NOT IN <table>@WHERE'], 'IN with a table/CTE name');
  assert.deepEqual(bad('SELECT x FROM t JOIN u ON u.k IN v'), ['IN <table>@ON']);
  assert.deepEqual(bad("SELECT x FROM t WHERE t.c IN ('a', 'b')"), [], 'literal IN list');
  assert.deepEqual(bad('SELECT (SELECT COUNT(*) FROM t) FROM u'), ['scalar subquery@SELECT'], 'multi-row SELECT list');
  assert.deepEqual(bad('SELECT x FROM u ORDER BY (SELECT COUNT(*) FROM t)'), ['scalar subquery@ORDER']);
  assert.deepEqual(bad('SELECT x, COUNT(*) FROM u GROUP BY x HAVING COUNT(*) > (SELECT 1 FROM t)'), ['scalar subquery@HAVING']);
  assert.deepEqual(bad('SELECT x, x IN (SELECT k FROM t) FROM u'), ['IN (SELECT …)@SELECT']);
  assert.deepEqual(bad('SELECT 1, (SELECT COUNT(*) FROM t)'), [], 'FROM-less: one row');
  assert.deepEqual(bad('SELECT COUNT(*), (SELECT MAX(a) FROM t) FROM u'), [], 'plain aggregate, no GROUP BY: one row');
  assert.deepEqual(bad('SELECT COUNT(*) OVER (), (SELECT MAX(a) FROM t) FROM u'), ['scalar subquery@SELECT'], 'window aggregate is per row');
  assert.deepEqual(bad('WITH f AS MATERIALIZED (SELECT 1 AS ok) SELECT x, (SELECT ok FROM f) FROM u CROSS JOIN f'), [], 'reads a joined one-row CTE');
  assert.deepEqual(bad('WITH f AS MATERIALIZED (SELECT 1 AS ok) SELECT (SELECT COUNT(*) FROM t) FROM f'), [], 'FROM only one-row CTEs: one row');
  assert.deepEqual(bad('WITH w AS MATERIALIZED (SELECT MAX(v) OVER () AS m FROM t) SELECT x FROM u CROSS JOIN w WHERE (SELECT m FROM w) > 1'),
    ['scalar subquery@WHERE'], 'a MAX() OVER () CTE is not one row');
  assert.deepEqual(bad('WITH w AS MATERIALIZED (SELECT MAX(v) AS m FROM t) SELECT x FROM u CROSS JOIN w WHERE (SELECT m FROM w) > 1'), [], 'plain MAX(): one row');
  // MA-DEC-DIFF.SWITCHON W-4 (HARDEN.REVIEW §8 D): a subquery in GROUP BY is per input row — flagged (it was not seen).
  assert.deepEqual(bad('SELECT COUNT(*) FROM u GROUP BY (SELECT k FROM t WHERE t.id = u.id)'), ['scalar subquery@GROUP'], 'GROUP BY subquery');
  assert.deepEqual(bad('SELECT a, COUNT(*) FROM u GROUP BY a, (SELECT 1 FROM t)'), ['scalar subquery@GROUP'], 'second GROUP BY term');
  assert.deepEqual(bad('SELECT COUNT(*) FROM u GROUP BY u.a IN (SELECT k FROM t)'), ['IN (SELECT …)@GROUP'], 'IN (SELECT …) in GROUP BY');
  assert.deepEqual(bad('SELECT a, COUNT(*) FROM u GROUP BY a HAVING COUNT(*) > 1'), [], 'plain GROUP BY');
  assert.deepEqual(bad('WITH f AS MATERIALIZED (SELECT 1 AS ok) SELECT COUNT(*) FROM u CROSS JOIN f GROUP BY (SELECT ok FROM f)'), [], 'reads a joined one-row CTE');
  // S-6: LIKE / GLOB pattern operands.
  assert.deepEqual(likePatterns("SELECT 1 WHERE a LIKE ?2 AND b NOT GLOB '*[^0-9]*' AND c LIKE d").map((p) => p.kind), ['param', 'literal', 'other']);
  assert.deepEqual(likeViolations("SELECT 1 WHERE a LIKE ?2", { 2: 50 }), []);
  assert.equal(likeViolations("SELECT 1 WHERE a LIKE ?2", { 2: 51 }).length, 1);
  assert.equal(likeViolations("SELECT 1 WHERE a LIKE ?2", {}).length, 1, 'no declared maximum');
  assert.equal(likeViolations(`SELECT 1 WHERE a GLOB '${'x'.repeat(51)}'`).length, 1);
  assert.equal(likeViolations(`SELECT 1 WHERE a GLOB '${'x'.repeat(50)}'`).length, 0);
  assert.equal(likeViolations('SELECT 1 WHERE a LIKE b').length, 1, 'a column as the pattern is refused');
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
  const rules = ['terms', 'length', 'params', 'lint', 'like', 'sqlite'];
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

test('S-6 every LIKE/GLOB pattern the recorded route calls bound is ≤ 50 bytes, and every bound pattern has a declared maximum', () => {
  let n = 0;
  for (const c of SENT) {
    for (const p of likePatterns(c.sql)) {
      if (p.kind !== 'param') continue;
      const v = c.params[p.param - 1];
      assert.ok(Buffer.byteLength(String(v)) <= D1_LIMITS.likePatternBytes, `${p.op} ${p.text} bound ${Buffer.byteLength(String(v))} bytes`);
      n++;
    }
  }
  assert.ok(n > 0, 'the exposure golden queries bind LIKE ?2');
  const withParam = STATEMENTS.filter((s) => likePatterns(s.sql).some((p) => p.kind === 'param')).map((s) => s.label);
  assert.deepEqual(withParam, ['EXPOSURE_STOCK_SQL'], 'only the exposure stock statement binds a pattern');
  assert.deepEqual(LIKE_BOUNDS, { EXPOSURE_STOCK_SQL: { 2: 50 } }, "'%' + 48 bytes + '%'");
});

test('known-failure list is exact: every listed failure still fails, nothing else fails', () => {
  const actual = new Set(RESULTS.flatMap((r) => r.violations.map((v) => `${r.label} :: ${v.rule}`)));
  const stale = [...KNOWN_FAILURES].filter((k) => !actual.has(k));
  const unknown = [...actual].filter((k) => !KNOWN_FAILURES.has(k));
  assert.deepEqual(unknown, [], 'a statement fails a D1 limit or the lint and is not a known failure');
  assert.deepEqual(stale, [], 'a known failure no longer fails: take it off the list');
});
