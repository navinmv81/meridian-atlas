// MA-DEC-HLD.COST.BUILD — the migration / rollback files (review §8 items 9–11; M6) run on a local fixture.
// MA-DEC-HLD.COST.FIX — the set size N comes from the day's pre-check (1d), not a fixed 6: the delete ({N}),
// post-check 3b ({PAIRS}) and rollback R3 ({ROWS_FROM_1B}) are templates rendered from step 1's output.
// No D1.   node --test --no-warnings "App/ETF Refresh/tests/hld-cost-migration.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const MIG = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations');
const read = (f) => fs.readFileSync(path.join(MIG, f), 'utf8');
// Statements of a file, comments stripped (commented-out templates are not statements).
const stmts = (f) => read(f).split('\n').filter((l) => !/^\s*--/.test(l)).join('\n').split(';').map((s) => s.trim()).filter(Boolean);

const PRE = 'ma-dec-hld-cost-1-precheck.sql';
const DEL = 'ma-dec-hld-cost-2-delete.sql';
const POST = 'ma-dec-hld-cost-3-postcheck.sql';
const RB = 'ma-dec-hld-cost-rollback.sql';

// The CR's six (3 Dec), + SPAB/SPDW 2026-09 (Sun 6 Dec, REHEARSAL.ONLINE F1), + one more as a Sun 13 run could add
// (SPEM is a stand-in: any next-cursor fund left partial at the write guard has the same shape).
const SIX = [['AVEM', '2026-05'], ['BND', '2026-06'], ['BNDX', '2026-07'], ['IGLB', '2026-08'], ['MBB', '2026-08'], ['ONEQ', '2026-08']];
const EIGHT = [...SIX, ['SPAB', '2026-09'], ['SPDW', '2026-09']];
const NINE = [...EIGHT, ['SPEM', '2026-09']];

function fixture({ strands = SIX } = {}) {
  const db = new DatabaseSync(':memory:');
  for (const s of stmts('ma-dec-hld-cost-0-live-schema.sql')) db.exec(s);
  db.exec(`CREATE TABLE holdings_pipeline_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')))`);
  // etf_master (live column set) — rollback R0b reads it (MA-DEC-ETF.EXPOSURE Part B).
  db.exec(`CREATE TABLE etf_master (ticker TEXT PRIMARY KEY, name TEXT, issuer TEXT, asset_class TEXT, index_name TEXT, cik TEXT,
    series_id TEXT, has_nport INTEGER DEFAULT 1, net_assets REAL, coverage_status TEXT DEFAULT 'deep', coverage_depth INTEGER, notes TEXT)`);
  db.exec(`INSERT INTO holdings_pipeline_state (key, value) VALUES ('writes_today_2026-12-03', '10'), ('etf_offset', '169')`);
  strands.forEach(([t, m], i) => {
    const s = `S_${t}`;
    db.prepare(`INSERT INTO etf_master (ticker, series_id) VALUES (?, ?)`).run(t, s);
    header(db, s, '2026-04', t, 2); rows(db, s, '2026-04', t, 'complete', 2);                 // complete month, kept
    // stranded: header (every column set, so R3's restore can be checked exactly) + NULL rows + resume key
    db.prepare(`INSERT INTO fund_snapshot_monthly VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      s, m, t, 1e9 + i + 0.125, 1.5e9, i === 0 ? null : 12.75, 9000 + i, -0.0123, 0.5, null, i % 2, 1,
      i === 1 ? null : `2026-${m.slice(5)}-28`, `${m}-31 O'Neil`, `2026-0${(i % 9) + 1}-03 04:00:0${i % 10}`);
    rows(db, s, m, t, null, 3);
    key(db, t, m, i === 0 ? '800' : '3500');
  });
  return db;
}
function header(db, s, m, t, n) { db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count) VALUES (?, ?, ?, ?)`).run(s, m, t, n); }
function rows(db, s, m, t, st, n) { for (let i = 0; i < n; i++) db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES (?, ?, ?, 'x', ?)`).run(s, m, t, st); }
function key(db, t, m, v = '3500') { db.prepare(`INSERT INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(`offset_${t}_${m}`, v); }

const exec = (db, s) => (/^\s*(SELECT|WITH\b[\s\S]*\)\s*SELECT)\b/i.test(s) && !/\bDELETE\b/i.test(s) ? db.prepare(s).all() : db.prepare(s).run());
const run = (db, f) => stmts(f).map((s) => exec(db, s));

// ── The renderings the runbook does by hand on the day, from step 1's JSON output (the reference implementation).
const renderDelete = (n) => { const [s, ...rest] = stmts(DEL); assert.equal(rest.length, 0, 'step 2 is one statement'); return s.replaceAll('{N}', String(n)); };
const sqlLit = (v) => (v === null ? 'NULL' : typeof v === 'number' || typeof v === 'bigint' ? String(v) : `'${String(v).replaceAll("'", "''")}'`);
const renderPairs = (a) => a.map((r) => `(${sqlLit(r.series_id)}, ${sqlLit(r.report_month)})`).join(', ');
const postStmts = (a) => stmts(POST).map((s) => s.replace('{PAIRS}', renderPairs(a)));
const R3_TMPL = () => read(RB).match(/-- (INSERT OR IGNORE INTO fund_snapshot_monthly[\s\S]*?;)/)[1].replace(/\n-- ?/g, '\n');
const R3_COLS = () => R3_TMPL().match(/\(([^)]*)\)\s*VALUES/)[1].split(',').map((c) => c.trim());
const renderR3 = (b) => R3_TMPL().replace('{ROWS_FROM_1B}', b.map((r) => `(${R3_COLS().map((c) => sqlLit(r[c])).join(', ')})`).join(', '));

const headers = (db) => db.prepare(`SELECT * FROM fund_snapshot_monthly ORDER BY series_id, report_month`).all();
const holdingsCount = (db) => db.prepare(`SELECT COUNT(*) n FROM fund_holdings_monthly`).get().n;
const pre = (db) => { const [a, b, c, [d]] = run(db, PRE); return { a, b, c, d }; };

test('live-schema record: IF NOT EXISTS only, no DROP, all 7 holdings indexes + idx_snapshot_series; a no-op on a live-shaped db', () => {
  const src = read('ma-dec-hld-cost-0-live-schema.sql');
  assert.doesNotMatch(src.split('\n').filter((l) => !/^\s*--/.test(l)).join('\n'), /\bDROP\b/i);
  assert.ok(stmts('ma-dec-hld-cost-0-live-schema.sql').every((s) => /^CREATE (TABLE|INDEX) IF NOT EXISTS\b/.test(s)));
  const db = fixture();
  const idx = db.prepare(`SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'fund_holdings_monthly' AND sql IS NOT NULL ORDER BY name`).all().map((r) => r.name);
  assert.deepEqual(idx, ['idx_fhm_isin', 'idx_holdings_cusip', 'idx_holdings_month', 'idx_holdings_security', 'idx_holdings_security_name',
    'idx_holdings_series_month', 'idx_holdings_status_series_month']);
  const before = db.prepare(`SELECT COUNT(*) n FROM sqlite_master`).get().n;
  for (const s of stmts('ma-dec-hld-cost-0-live-schema.sql')) db.exec(s);
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM sqlite_master`).get().n, before, 're-applying it changes nothing');
});

test('FIX: no fixed 6 left in the migration SQL; the delete is one {N} template; R3 lists every header column', () => {
  for (const f of [PRE, DEL, POST]) assert.doesNotMatch(stmts(f).join(';'), /=\s*6\b/, `${f}: no literal = 6`);
  assert.equal(stmts(DEL).length, 1);
  assert.equal((stmts(DEL)[0].match(/\{N\}/g) || []).length, 3, 'set size, distinct keys, key count');
  const db = fixture();
  const cols = db.prepare(`PRAGMA table_info(fund_snapshot_monthly)`).all().map((c) => c.name);
  assert.deepEqual(R3_COLS(), cols, 'R3 restores every column, in table order');
});

for (const [label, set] of [['N = 6 (the CR set)', SIX], ['N = 8 (+ SPAB, SPDW 2026-09)', EIGHT], ['N = 9 (+ one from a Sun 13 run)', NINE]]) {
  test(`M6/FIX ${label}: 1d ok and N; delete removes exactly those headers; post-check 0; keys and rows kept; R3 restores exactly`, () => {
    const N = set.length;
    const db = fixture({ strands: set });
    const image = headers(db);
    const { a, b, c, d } = pre(db);
    assert.deepEqual(a.map((r) => [r.ticker, r.report_month]), set);
    assert.equal(b.length, N);
    assert.ok(b.every((r) => r.holdings_count >= 9000 && 'created_at' in r), '1b is the full header row (rollback R3 backup)');
    assert.deepEqual(c.map((k) => k.key), set.map(([t, m]) => `offset_${t}_${m}`).sort());
    assert.deepEqual({ ...d }, { n_headers: N, n_header_keys: N, n_headers_without_key: 0, n_keys: N, ok: 1 });
    const rowsBefore = holdingsCount(db);
    const del = db.prepare(renderDelete(d.n_headers)).run();
    assert.equal(Number(del.changes), N);
    const [post, pairs, keysAfter] = postStmts(a).map((s) => db.prepare(s).all());
    assert.equal(post[0].n, 0, '3a');
    assert.equal(pairs[0].n, 0, '3b with the N pairs from 1a');
    assert.deepEqual(keysAfter, c, '3c: keys and values unchanged');
    assert.equal(db.prepare(`SELECT COUNT(*) n FROM fund_snapshot_monthly`).get().n, N, 'the complete months keep their headers');
    assert.equal(holdingsCount(db), rowsBefore, 'no holdings row touched');
    assert.equal(Number(db.prepare(renderDelete(N)).run().changes), 0, 're-run deletes nothing');
    // Rollback R3 from the 1b backup: one statement, N rows back, byte-for-byte the pre-image.
    assert.equal(Number(db.prepare(renderR3(b)).run().changes), N);
    assert.deepEqual(headers(db), image, 'R3 restores the deleted headers exactly');
    assert.equal(Number(db.prepare(renderR3(b)).run().changes), 0, 'R3 re-run changes nothing');
  });
}

// Each case: the state on the day (built on the 8-month set), the Ns the delete could be rendered with, and 1d's verdict.
const MISMATCH = {
  'a header month with NULL rows but no key (a strand the CR did not analyse)': (db) => { header(db, 'S_ZZZ', '2026-09', 'ZZZ', 5); rows(db, 'S_ZZZ', '2026-09', 'ZZZ', null, 1); },
  'a key with no header at all': (db) => key(db, 'KEYO', '2026-10'),
  'a key whose month has a header but no NULL rows': (db) => { header(db, 'S_DONE', '2026-10', 'DONE', 1); rows(db, 'S_DONE', '2026-10', 'DONE', 'complete', 1); key(db, 'DONE', '2026-10'); },
  'two headers on one key (two series, same ticker and month)': (db) => { header(db, 'S_BND2', '2026-06', 'BND', 4); rows(db, 'S_BND2', '2026-06', 'BND', null, 1); },
  'a header with a NULL ticker': (db) => { header(db, 'S_NOTK', '2026-09', null, 4); rows(db, 'S_NOTK', '2026-09', null, null, 1); key(db, 'NOTK', '2026-09'); },
};
for (const [label, spoil] of Object.entries(MISMATCH)) {
  test(`FIX fail-closed: ${label} → 1d ok = 0 and the delete changes nothing at any N; R3 leaves the headers exact`, () => {
    const db = fixture({ strands: EIGHT });
    spoil(db);
    const image = headers(db);
    const { b, d } = pre(db);
    assert.equal(d.ok, 0, JSON.stringify(d));
    for (const n of new Set([6, 7, 8, 9, 10, d.n_headers, d.n_keys])) assert.equal(Number(db.prepare(renderDelete(n)).run().changes), 0, `N = ${n}`);
    assert.deepEqual(headers(db), image);
    assert.equal(Number(db.prepare(renderR3(b)).run().changes), 0, 'nothing was deleted, so R3 inserts nothing');
    assert.deepEqual(headers(db), image, 'rollback leaves the table exactly as it was');
  });
}

test('FIX fail-closed: {N} differs from the actual count → delete nothing (6 rendered on 8, 8 on 6, 8 on 9, 9 on 8)', () => {
  for (const [set, n] of [[EIGHT, 6], [SIX, 8], [NINE, 8], [EIGHT, 9], [EIGHT, 7], [SIX, 0]]) {
    const db = fixture({ strands: set });
    const image = headers(db);
    const { b, d } = pre(db);
    assert.equal(d.ok, 1);
    assert.equal(Number(db.prepare(renderDelete(n)).run().changes), 0, `N = ${n} on ${set.length}`);
    assert.deepEqual(headers(db), image);
    assert.equal(Number(db.prepare(renderR3(b)).run().changes), 0);
    assert.deepEqual(headers(db), image);
  }
});

test('FIX fail-closed: the set changes between step 1 and step 2 (a 9th strand with its key appears) → delete nothing', () => {
  const db = fixture({ strands: EIGHT });
  const { d } = pre(db);
  assert.equal(d.n_headers, 8);
  header(db, 'S_LATE', '2026-09', 'LATE', 7); rows(db, 'S_LATE', '2026-09', 'LATE', null, 1); key(db, 'LATE', '2026-09');
  const image = headers(db);
  assert.equal(Number(db.prepare(renderDelete(d.n_headers)).run().changes), 0);
  assert.deepEqual(headers(db), image);
});

test('FIX: the unrendered templates are syntax errors — they never run (step 2 {N}, 3b {PAIRS}, R3 {ROWS_FROM_1B})', () => {
  const db = fixture({ strands: EIGHT });
  const image = headers(db);
  assert.throws(() => db.prepare(stmts(DEL)[0]).run());
  assert.throws(() => db.prepare(stmts(POST)[1]).all());
  assert.throws(() => db.prepare(R3_TMPL()).run());
  assert.deepEqual(headers(db), image);
});

test('FIX plan: the delete reads the set once (materialised) — never a SCAN of fund_holdings_monthly', () => {
  const db = fixture({ strands: EIGHT });
  const plan = db.prepare(`EXPLAIN QUERY PLAN ${renderDelete(8)}`).all().map((x) => x.detail);
  assert.ok(!plan.some((d) => /^SCAN (f|fund_holdings_monthly)\b/.test(d)), plan.join(' | '));
  assert.ok(plan.some((d) => /^MATERIALIZE st\b/.test(d)), plan.join(' | '));
  assert.ok(plan.some((d) => /^SEARCH k USING (INDEX|PRIMARY KEY|COVERING INDEX) .*\(key=\?\)/.test(d)), plan.join(' | '));
});

test('rollback file: R1/R2 templates are bounded per key (series + month + status + NOT EXISTS header); R0 runs', () => {
  const src = read(RB);
  assert.match(src, /-- UPDATE fund_holdings_monthly SET snapshot_status = NULL\n-- WHERE series_id = '<series_id>' AND report_month = '<YYYY-MM>' AND snapshot_status = 'complete'\n--   AND NOT EXISTS \(SELECT 1 FROM fund_snapshot_monthly s/);
  assert.match(src, /meridian-holdings to the pre-COST version FIRST/);
  // R1 instantiated for one held month: only the header-less month's rows are reset.
  const db = fixture();
  db.exec(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES ('S_NEW', '2026-10', 'NEW', 'x', 'complete')`);
  const r1 = src.match(/-- (UPDATE fund_holdings_monthly SET snapshot_status = NULL[\s\S]*?\);)/)[1].replace(/\n-- ?/g, '\n')
    .replaceAll('<series_id>', 'S_NEW').replaceAll('<YYYY-MM>', '2026-10');
  assert.equal(Number(db.prepare(r1).run().changes), 1);
  const r1b = r1.replaceAll('S_NEW', 'S_BND').replaceAll('2026-10', '2026-04');
  assert.equal(Number(db.prepare(r1b).run().changes), 0, 'a month with a header is never reset');
  assert.equal(run(db, RB)[0].length, 6, 'R0 lists the keys');
});

// MA-DEC-ETF.EXPOSURE Part B (COST.REVIEW R1): a fund whose FIRST chunk failed has 'complete' rows, no header and
// no offset_* key. R0 cannot see it; R0b must, and R1 instantiated from R0b's pair must reset it.
test('R0b finds a keyless header-less month (first chunk failed) and R1 from its pair resets it; R2 = 0; R0b then empty', () => {
  const src = read(RB);
  const db = fixture();
  db.prepare(renderDelete(6)).run();   // post-migration state: the 6 strands are header-less with keys (R0's job)
  db.exec(`INSERT INTO etf_master (ticker, series_id) VALUES ('NEWF', 'S_NEWF'), ('OLDF', 'S_OLDF'), ('NOSR', NULL)`);
  // NEWF: brand-new fund, first chunk failed → rows only, no header at all, no key.
  for (let i = 0; i < 3; i++) db.exec(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES ('S_NEWF', '2026-11', 'NEWF', 'x', 'complete')`);
  // OLDF: served 2026-08 (header + rows); its 2026-11 first chunk failed → newer complete rows, no header, no key.
  db.exec(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count) VALUES ('S_OLDF', '2026-08', 'OLDF', 1)`);
  db.exec(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES ('S_OLDF', '2026-08', 'OLDF', 'x', 'complete')`);
  for (let i = 0; i < 2; i++) db.exec(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES ('S_OLDF', '2026-11', 'OLDF', 'x', 'complete')`);
  const [r0, r0b] = run(db, RB);
  assert.equal(r0.length, 6, 'R0: the 6 keys only — neither failed fund has a key');
  assert.deepEqual(r0b.map((r) => [r.ticker, r.series_id, r.report_month, r.mh]),
    [['NEWF', 'S_NEWF', '2026-11', null], ['OLDF', 'S_OLDF', '2026-11', '2026-08']], 'R0b: exactly the two keyless held months');
  const tmpl = src.match(/-- (UPDATE fund_holdings_monthly SET snapshot_status = NULL[\s\S]*?\);)/)[1].replace(/\n-- ?/g, '\n');
  const r2t = src.match(/-- (SELECT COUNT\(\*\) AS n FROM fund_holdings_monthly[\s\S]*?\);)/)[1].replace(/\n-- ?/g, '\n');
  const inst = (t, s, m) => t.replaceAll('<series_id>', s).replaceAll('<YYYY-MM>', m);
  // The union: R0 keys (ticker → series via etf_master) + R0b pairs, each pair once.
  const pairs = new Map();
  for (const k of r0) { const [, t, m] = k.key.match(/^offset_(.+)_(\d{4}-\d{2})$/); pairs.set(`S_${t}|${m}`, [`S_${t}`, m]); }
  for (const r of r0b) pairs.set(`${r.series_id}|${r.report_month}`, [r.series_id, r.report_month]);
  assert.equal(pairs.size, 8);
  const changes = Object.fromEntries([...pairs.values()].map(([s, m]) => [s, Number(db.prepare(inst(tmpl, s, m)).run().changes)]));
  assert.equal(changes.S_NEWF, 3);
  assert.equal(changes.S_OLDF, 2);
  for (const [s, m] of pairs.values()) assert.equal(db.prepare(inst(r2t, s, m)).get().n, 0, `R2 ${s} ${m}`);
  assert.equal(db.prepare(`SELECT snapshot_status st FROM fund_holdings_monthly WHERE series_id = 'S_OLDF' AND report_month = '2026-08'`).get().st, 'complete', 'the served month is untouched');
  assert.equal(run(db, RB)[1].length, 0, 'R0b re-run: nothing left');
});

test('R0b plan (local, live index set): etf_master scan + covering MAX seeks only — never a scan of fund_holdings_monthly', () => {
  const db = fixture();
  const r0b = stmts(RB)[1];
  const plan = db.prepare(`EXPLAIN QUERY PLAN ${r0b}`).all().map((x) => x.detail);
  assert.ok(!plan.some((d) => /^SCAN (f|s|fund_holdings_monthly|fund_snapshot_monthly)\b/.test(d)), plan.join(' | '));
  assert.ok(plan.some((d) => /^SEARCH f USING COVERING INDEX idx_holdings_status_series_month \(snapshot_status=\? AND series_id=\?\)/.test(d)), plan.join(' | '));
  assert.ok(plan.some((d) => /^SEARCH s USING COVERING INDEX (idx_snapshot_series|sqlite_autoindex_fund_snapshot_monthly_1) \(series_id=\?\)/.test(d)), plan.join(' | '));
});
