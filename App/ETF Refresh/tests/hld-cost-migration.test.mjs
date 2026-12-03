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
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count) VALUES (?, ?, ?, ?)`);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, snapshot_status) VALUES (?, ?, ?, 'x', ?)`);
  const key = db.prepare(`INSERT INTO holdings_pipeline_state (key, value) VALUES (?, ?)`);
  for (const [t, m] of STRANDED) {
    const s = `S_${t}`;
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
