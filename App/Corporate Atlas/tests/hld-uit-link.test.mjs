// MA-DEC-HLD.UIT items 3–4 (HLD-05, EXP-D3) — the fund_entity_link migration files on a local fixture, and the
// exposure back-fill picking up the 4 UIT funds once their links carry the stored holdings key. No D1, no network.
//   node --test --no-warnings "App/Corporate Atlas/tests/hld-uit-link.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeDb, enable, d1 } from './exp-backfill-fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MIG = path.join(HERE, '..', 'migrations');
const read = (f) => fs.readFileSync(path.join(MIG, f), 'utf8');
// Statements of a file, comment lines stripped.
const stmts = (f) => read(f).split('\n').filter((l) => !/^\s*--/.test(l)).join('\n').split(';').map((s) => s.trim()).filter(Boolean);
const BF = await import(new URL('../src/exp-backfill.js', import.meta.url).href);

const PRE = 'ma-dec-hld-uit-link-1-precheck.sql';
const APPLY = 'ma-dec-hld-uit-link-2-apply.sql';
const POST = 'ma-dec-hld-uit-link-3-postcheck.sql';
const RB = 'ma-dec-hld-uit-link-rollback.sql';
const KEYS = { SPY: 'C0000884394', QQQ: 'S000101292', DIA: 'C0001041130', MDY: 'C0000936958' };
const HOLDER = { SPY: 501, QQQ: 502, DIA: 503, MDY: 504 };
const TUE = new Date('2026-11-24T06:00:20Z');

// etf_master: the live column set (as tests/holdings-proxy.test.mjs and hld-cost-migration.test.mjs use).
const ETF_MASTER = `CREATE TABLE etf_master (ticker TEXT PRIMARY KEY, name TEXT, issuer TEXT, asset_class TEXT, index_name TEXT, cik TEXT,
  series_id TEXT, has_nport INTEGER DEFAULT 1, net_assets REAL, coverage_status TEXT DEFAULT 'deep', coverage_depth INTEGER, notes TEXT)`;

// The exp-backfill fixture (12 funds × 4 months) plus the 4 UIT funds as live after MA-NOV-UIT: etf_master keyed,
// headers + complete holdings stored under the key, fund_entity_link rows with series_id NULL (MA-NOV-UIT.REVIEW F5).
function world({ months = { SPY: '2026-05', QQQ: '2026-06', DIA: '2026-05', MDY: '2026-06' }, header = () => true, status = () => 'complete' } = {}) {
  const db = makeDb();
  db.exec(ETF_MASTER);
  const em = db.prepare(`INSERT INTO etf_master (ticker, name, cik, series_id, has_nport, coverage_status, coverage_depth) VALUES (?, ?, ?, ?, 1, 'deep', 1)`);
  const link = db.prepare(`INSERT INTO fund_entity_link (etf_symbol, series_id, entity_id, source, created_at) VALUES (?, NULL, ?, 'auto', '2026-06-01 20:15:00')`);
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, holdings_count) VALUES (?, ?, ?)`);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, security_name, isin, weight_pct, snapshot_status) VALUES (?, ?, 'x', ?, ?, ?)`);
  em.run('AAA', 'ETF A', '1000', 'S01');            // an ordinary fund, for the "other rows untouched" check
  for (const [t, k] of Object.entries(KEYS)) {
    em.run(t, `${t} Trust`, k.startsWith('C') ? k.slice(1) : '0001067839', k);
    link.run(t, HOLDER[t]);
    const m = months[t];
    if (header(t)) snap.run(k, m, 3);
    // Two mapped ISINs from the fixture pool (entity 1000; 1001 → redirect 1002) and one unmapped.
    hold.run(k, m, 'US0000000001', 50, status(t)); hold.run(k, m, 'US0000000011', 30, status(t)); hold.run(k, m, 'XX0000000000', 20, status(t));
  }
  return db;
}
const run = (db, f) => stmts(f).map((s) => (/^\s*(SELECT|WITH)\b/i.test(s) ? db.prepare(s).all() : Number(db.prepare(s).run().changes)));
const links = (db) => db.prepare(`SELECT etf_symbol, series_id, entity_id, source, created_at FROM fund_entity_link ORDER BY etf_symbol`).all();
const plain = (x) => JSON.parse(JSON.stringify(x));

test('files: pre/post-checks are read-only; apply and rollback are one UPDATE each, of fund_entity_link.series_id only', () => {
  for (const f of [PRE, POST]) assert.ok(stmts(f).every((s) => /^SELECT\b/i.test(s)), `${f} read-only`);
  for (const f of [APPLY, RB]) {
    const s = stmts(f);
    assert.equal(s.length, 1, `${f}: one statement`);
    assert.match(s[0], /^UPDATE fund_entity_link\s+SET series_id = /);
    assert.ok(!/\b(INSERT|DELETE|DROP|ALTER|CREATE|PRAGMA)\b/i.test(s[0]));
    assert.ok(!/entity_id\s*=|source\s*=|created_at\s*=|etf_symbol\s*=\s*(?!')/.test(s[0].split(/\bWHERE\b/)[0]), `${f}: SET touches series_id only`);
  }
});

test('pre-check on the live shape: n 4 / nulls 4, keys in etf_master 4, no link carries a key', () => {
  const db = world();
  const [p1, p2, p3, p4, p5] = run(db, PRE);
  assert.deepEqual(plain(p1), [{ n: 4, nulls: 4 }]);
  assert.deepEqual(p2.map((r) => [r.etf_symbol, r.series_id]), [['DIA', null], ['MDY', null], ['QQQ', null], ['SPY', null]]);
  assert.deepEqual(plain(p3), [{ n: 4 }]);
  assert.deepEqual(plain(p4), [{ n: 0 }]);
  assert.ok(Array.isArray(p5));   // index list (fixture: PK autoindex only; live list recorded by the go-live)
});

test('apply: 4 rows get their stored key, everything else byte-identical; re-apply 0; post-check; rollback restores; rollback twice 0', () => {
  const db = world();
  const before = links(db);
  assert.deepEqual(run(db, APPLY), [4]);
  const after = links(db);
  for (const r of after) {
    const b = before.find((x) => x.etf_symbol === r.etf_symbol);
    assert.deepEqual([r.entity_id, r.source, r.created_at], [b.entity_id, b.source, b.created_at], `${r.etf_symbol}: other columns untouched`);
    assert.equal(r.series_id, KEYS[r.etf_symbol] ?? b.series_id, `${r.etf_symbol}: series_id`);
  }
  assert.equal(after.length, before.length, 'no row added or removed (PK etf_symbol untouched)');
  assert.deepEqual(run(db, APPLY), [0], 're-apply changes nothing');
  const [q1, q2, q3] = run(db, POST);
  assert.deepEqual(plain(q1), [{ n: 4 }]);
  assert.deepEqual(q2.map((r) => [r.etf_symbol, r.series_id]), [['DIA', KEYS.DIA], ['MDY', KEYS.MDY], ['QQQ', KEYS.QQQ], ['SPY', KEYS.SPY]]);
  assert.ok(q3.length === 4 && q3.every((r) => r.n === 1));
  assert.deepEqual(run(db, RB), [4]);
  assert.deepEqual(plain(links(db)), plain(before), 'rollback = the pre-apply table');
  assert.deepEqual(run(db, RB), [0]);
});

test('apply is all-or-nothing: any pre-check shape difference → 0 rows changed', () => {
  const cases = {
    'one link already set': (db) => db.prepare(`UPDATE fund_entity_link SET series_id = 'S000000001' WHERE etf_symbol = 'DIA'`).run(),
    'one link missing': (db) => db.prepare(`DELETE FROM fund_entity_link WHERE etf_symbol = 'MDY'`).run(),
    'etf_master key differs': (db) => db.prepare(`UPDATE etf_master SET series_id = 'S000099999' WHERE ticker = 'QQQ'`).run(),
    'etf_master row missing': (db) => db.prepare(`DELETE FROM etf_master WHERE ticker = 'SPY'`).run(),
    'another link carries a key': (db) => db.prepare(`INSERT INTO fund_entity_link (etf_symbol, series_id, entity_id) VALUES ('SPYX', 'C0000884394', 777)`).run(),
  };
  for (const [name, mutate] of Object.entries(cases)) {
    const db = world();
    mutate(db);
    const before = links(db);
    assert.deepEqual(run(db, APPLY), [0], name);
    assert.deepEqual(plain(links(db)), plain(before), `${name}: table unchanged`);
    const [p1, , p3, p4] = run(db, PRE);
    assert.ok(p1[0].n !== 4 || p1[0].nulls !== 4 || p3[0].n !== 4 || p4[0].n !== 0, `${name}: the pre-check shows it`);
  }
});

test('EXP-D3: no back-fill code change — after the apply the 4 holders are candidates and get coverage + exposure rows', async () => {
  const db = world(); enable(db);
  const holders = Object.values(HOLDER);
  const cand = () => db.prepare(BF.SQL.candidates).all().filter((c) => holders.includes(c.holder));
  assert.deepEqual(cand(), [], 'before the apply: series_id NULL → not candidates (MA-NOV-UIT.REVIEW F5)');
  run(db, APPLY);
  assert.deepEqual(plain(cand()).map((c) => [c.m, c.holder, c.n]).sort(),
    [['2026-05', 501, 3], ['2026-05', 503, 3], ['2026-06', 502, 3], ['2026-06', 504, 3]].sort());
  const env = { DB: d1(db) };
  for (let d = 0; d < 10; d++) {
    const r = await BF.runExpBackfill(env, { U: 0, now: new Date(TUE.getTime() + d * 7 * 86400000), log: () => {} });
    if (r.event !== 'partial') break;
  }
  const cov = db.prepare(`SELECT report_month, holder_entity_id, round(total_weight, 6) t, round(mapped_weight, 6) m FROM fund_exposure_coverage
                          WHERE holder_entity_id BETWEEN 501 AND 504 ORDER BY holder_entity_id`).all();
  assert.deepEqual(plain(cov), [
    { report_month: '2026-05', holder_entity_id: 501, t: 100, m: 80 }, { report_month: '2026-06', holder_entity_id: 502, t: 100, m: 80 },
    { report_month: '2026-05', holder_entity_id: 503, t: 100, m: 80 }, { report_month: '2026-06', holder_entity_id: 504, t: 100, m: 80 },
  ]);
  const exp = db.prepare(`SELECT holder_entity_id h, entity_id e, round(weight_sum, 6) w FROM entity_exposure_monthly WHERE holder_entity_id = 501 ORDER BY e`).all();
  assert.deepEqual(plain(exp), [{ h: 501, e: 1000, w: 50 }, { h: 501, e: 1002, w: 30 }], 'redirect 1001 → 1002 applied as for any fund');
  assert.deepEqual(cand(), [], 'done: no candidate left for the 4');
});

test('EXP-D3: the header + EXISTS rule still applies to the 4 (no header, or only NULL-status rows → not a candidate)', () => {
  const db = world({ header: (t) => t !== 'DIA', status: (t) => (t === 'MDY' ? null : 'complete') });
  run(db, APPLY);
  const got = db.prepare(BF.SQL.candidates).all().filter((c) => c.holder >= 501 && c.holder <= 504).map((c) => c.holder).sort();
  assert.deepEqual(got, [501, 502], 'DIA (no header) and MDY (no complete rows) are not candidates');
  const [, , , q4] = run(db, POST);
  assert.deepEqual(q4.map((r) => r.etf_symbol), ['QQQ', 'SPY'], 'post-check Q4 uses the same rule');
});
