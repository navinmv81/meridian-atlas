// MA-DEC-HLD.COST.BUILD — the migration / rollback files (review §8 items 9–11; M6) run on a local fixture.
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

const STRANDED = [['AVEM', '2026-05'], ['BND', '2026-06'], ['BNDX', '2026-07'], ['IGLB', '2026-08'], ['MBB', '2026-08'], ['ONEQ', '2026-08']];

function fixture({ extra = false } = {}) {
  const db = new DatabaseSync(':memory:');
  for (const s of stmts('ma-dec-hld-cost-0-live-schema.sql')) db.exec(s);
  db.exec(`CREATE TABLE holdings_pipeline_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')))`);
  // etf_master (live column set) — rollback R0b reads it (MA-DEC-ETF.EXPOSURE Part B).
  db.exec(`CREATE TABLE etf_master (ticker TEXT PRIMARY KEY, name TEXT, issuer TEXT, asset_class TEXT, index_name TEXT, cik TEXT,
    series_id TEXT, has_nport INTEGER DEFAULT 1, net_assets REAL, coverage_status TEXT DEFAULT 'deep', coverage_depth INTEGER, notes TEXT)`);
  const fund = db.prepare(`INSERT INTO etf_master (ticker, series_id) VALUES (?, ?)`);
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count) VALUES (?, ?, ?, ?)`);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES (?, ?, ?, 'x', ?)`);
  const key = db.prepare(`INSERT INTO holdings_pipeline_state (key, value) VALUES (?, ?)`);
  for (const [t, m] of STRANDED) {
    const s = `S_${t}`;
    fund.run(t, s);
    snap.run(s, '2026-04', t, 2); hold.run(s, '2026-04', t, 'complete'); hold.run(s, '2026-04', t, 'complete');   // complete month, kept
    snap.run(s, m, t, 9000); for (let i = 0; i < 3; i++) hold.run(s, m, t, null);                                   // stranded: header + NULL rows
    key.run(`offset_${t}_${m}`, '3500');
  }
  key.run('writes_today_2026-12-03', '10');
  if (extra) { snap.run('S_ZZZ', '2026-09', 'ZZZ', 5); hold.run('S_ZZZ', '2026-09', 'ZZZ', null); }   // a strand the CR did not analyse
  return db;
}
const run = (db, f) => stmts(f).map((s) => (/^\s*(SELECT|WITH)\b/i.test(s) ? db.prepare(s).all() : db.prepare(s).run()));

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

test('M6: pre-check returns exactly the 6 key months; delete removes exactly those headers; post-check 0; keys and rows kept', () => {
  const db = fixture();
  const [a, b, keys] = run(db, 'ma-dec-hld-cost-1-precheck.sql');
  assert.deepEqual(a.map((r) => [r.ticker, r.report_month]), STRANDED);
  assert.equal(b.length, 6);
  assert.ok(b.every((r) => r.holdings_count === 9000 && 'created_at' in r), '1b is the full header row (rollback R3 backup)');
  assert.deepEqual(keys.map((k) => k.key), STRANDED.map(([t, m]) => `offset_${t}_${m}`).sort());
  const rowsBefore = db.prepare(`SELECT COUNT(*) n FROM fund_holdings_monthly`).get().n;
  const [del] = run(db, 'ma-dec-hld-cost-2-delete.sql');
  assert.equal(Number(del.changes), 6);
  const [post, keysAfter] = run(db, 'ma-dec-hld-cost-3-postcheck.sql');
  assert.equal(post[0].n, 0);
  assert.deepEqual(keysAfter.map((k) => k.key), keys.map((k) => k.key), 'keys unchanged');
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM fund_snapshot_monthly`).get().n, 6, 'the complete months keep their headers');
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM fund_holdings_monthly`).get().n, rowsBefore, 'no holdings row touched');
  assert.equal(Number(run(db, 'ma-dec-hld-cost-2-delete.sql')[0].changes), 0, 're-run deletes nothing');
});

test('M6 stop rule is also enforced in SQL: a 7th strand → the delete changes nothing (fail closed)', () => {
  const db = fixture({ extra: true });
  assert.equal(run(db, 'ma-dec-hld-cost-1-precheck.sql')[0].length, 7, 'pre-check shows the unexpected month');
  assert.equal(Number(run(db, 'ma-dec-hld-cost-2-delete.sql')[0].changes), 0);
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM fund_snapshot_monthly`).get().n, 13);
});

test('rollback file: R1/R2 templates are bounded per key (series + month + status + NOT EXISTS header); R0 runs', () => {
  const src = read('ma-dec-hld-cost-rollback.sql');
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
  assert.equal(run(db, 'ma-dec-hld-cost-rollback.sql')[0].length, 6, 'R0 lists the keys');
});

// MA-DEC-ETF.EXPOSURE Part B (COST.REVIEW R1): a fund whose FIRST chunk failed has 'complete' rows, no header and
// no offset_* key. R0 cannot see it; R0b must, and R1 instantiated from R0b's pair must reset it.
test('R0b finds a keyless header-less month (first chunk failed) and R1 from its pair resets it; R2 = 0; R0b then empty', () => {
  const src = read('ma-dec-hld-cost-rollback.sql');
  const db = fixture();
  run(db, 'ma-dec-hld-cost-2-delete.sql');   // post-migration state: the 6 strands are header-less with keys (R0's job)
  db.exec(`INSERT INTO etf_master (ticker, series_id) VALUES ('NEWF', 'S_NEWF'), ('OLDF', 'S_OLDF'), ('NOSR', NULL)`);
  // NEWF: brand-new fund, first chunk failed → rows only, no header at all, no key.
  for (let i = 0; i < 3; i++) db.exec(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES ('S_NEWF', '2026-11', 'NEWF', 'x', 'complete')`);
  // OLDF: served 2026-08 (header + rows); its 2026-11 first chunk failed → newer complete rows, no header, no key.
  db.exec(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count) VALUES ('S_OLDF', '2026-08', 'OLDF', 1)`);
  db.exec(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES ('S_OLDF', '2026-08', 'OLDF', 'x', 'complete')`);
  for (let i = 0; i < 2; i++) db.exec(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES ('S_OLDF', '2026-11', 'OLDF', 'x', 'complete')`);
  const [r0, r0b] = run(db, 'ma-dec-hld-cost-rollback.sql');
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
  assert.equal(run(db, 'ma-dec-hld-cost-rollback.sql')[1].length, 0, 'R0b re-run: nothing left');
});

test('R0b plan (local, live index set): etf_master scan + covering MAX seeks only — never a scan of fund_holdings_monthly', () => {
  const db = fixture();
  const r0b = stmts('ma-dec-hld-cost-rollback.sql')[1];
  const plan = db.prepare(`EXPLAIN QUERY PLAN ${r0b}`).all().map((x) => x.detail);
  assert.ok(!plan.some((d) => /^SCAN (f|s|fund_holdings_monthly|fund_snapshot_monthly)\b/.test(d)), plan.join(' | '));
  assert.ok(plan.some((d) => /^SEARCH f USING COVERING INDEX idx_holdings_status_series_month \(snapshot_status=\? AND series_id=\?\)/.test(d)), plan.join(' | '));
  assert.ok(plan.some((d) => /^SEARCH s USING COVERING INDEX (idx_snapshot_series|sqlite_autoindex_fund_snapshot_monthly_1) \(series_id=\?\)/.test(d)), plan.join(' | '));
});
