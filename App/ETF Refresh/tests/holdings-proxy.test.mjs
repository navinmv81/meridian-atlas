// MA-DEC-HLD.COST.BUILD — meridian-proxy holdings readers under header-gated completion (review §8 items 5, 7, 8,
// 13; M2, N1). Runs the real src/index.js fetch handler against a D1-shaped adapter over node:sqlite, on the LIVE
// index set of fund_holdings_monthly / fund_snapshot_monthly (CR §3). No network, no D1.
//   node --test --no-warnings "App/ETF Refresh/tests/holdings-proxy.test.mjs"
//   PROXY_SRC=<another index.js> runs the same checks against that copy (mutation check).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadProxy } from './load-proxy.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const { worker } = await loadProxy(SRC);   // MA-DEC-DIFF.BUILD: kill switches on for the feature checks (shipped default: off)

// Live schema (CR §3, read 3 Dec from sqlite_master): 7 secondary indexes on the holdings table, header PK + idx_snapshot_series.
export const LIVE_SCHEMA = `
CREATE TABLE etf_master (ticker TEXT PRIMARY KEY, name TEXT, issuer TEXT, asset_class TEXT, index_name TEXT, cik TEXT,
  series_id TEXT, has_nport INTEGER DEFAULT 1, net_assets REAL, coverage_status TEXT DEFAULT 'deep', coverage_depth INTEGER, notes TEXT);
CREATE TABLE fund_snapshot_monthly (series_id TEXT NOT NULL, report_month TEXT NOT NULL, ticker TEXT, net_assets REAL, total_assets REAL,
  total_liabilities REAL, holdings_count INTEGER, monthly_return_1 REAL, monthly_return_2 REAL, monthly_return_3 REAL,
  derivatives_flag INTEGER DEFAULT 0, securities_lending_flag INTEGER DEFAULT 0, filing_date TEXT, period_end TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (series_id, report_month));
CREATE INDEX idx_snapshot_series ON fund_snapshot_monthly(series_id, report_month);
CREATE TABLE fund_holdings_monthly (id INTEGER PRIMARY KEY AUTOINCREMENT, series_id TEXT NOT NULL, report_month TEXT NOT NULL, ticker TEXT,
  security_name TEXT, cusip TEXT, isin TEXT, security_ticker TEXT, position_value REAL, weight_pct REAL, shares REAL, asset_cat TEXT,
  issuer_country TEXT, is_restricted INTEGER DEFAULT 0, snapshot_status TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX idx_holdings_series_month ON fund_holdings_monthly(series_id, report_month);
CREATE INDEX idx_holdings_security ON fund_holdings_monthly(security_ticker, report_month);
CREATE INDEX idx_holdings_cusip ON fund_holdings_monthly(cusip, report_month);
CREATE INDEX idx_holdings_month ON fund_holdings_monthly(report_month);
CREATE INDEX idx_holdings_status_series_month ON fund_holdings_monthly(snapshot_status, series_id, report_month);
CREATE INDEX idx_holdings_security_name ON fund_holdings_monthly(UPPER(TRIM(security_name)));
CREATE INDEX idx_fhm_isin ON fund_holdings_monthly(isin) WHERE isin IS NOT NULL;
CREATE TABLE holdings_pipeline_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')));`;
// ↑ MA-DEC-ETF.EXPOSURE2: /api/etf-exposure meters its misses in holdings_pipeline_state (live table,
//   schema-phase1-holdings.sql); without it the route fails closed with 503 by design.

// AAA: 2026-07 and 2026-08 served; 2026-09 HELD by the new writer (rows 'complete', no header yet).
// BBB: 2026-08 served; 2026-09 IN PROGRESS under the OLD writer (header written first, rows NULL).
// Each month holds different securities, so a wrong month is visible in every route.
function makeDb({ headers = true } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(LIVE_SCHEMA);
  db.exec(`INSERT INTO etf_master (ticker, name, issuer, asset_class, series_id, net_assets, coverage_depth) VALUES
    ('AAA', 'Fund A', 'Iss', 'Equity', 'SA', 2e9, 2), ('BBB', 'Fund B', 'Iss', 'Equity', 'SB', 1e9, 2)`);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, isin, security_ticker,
    weight_pct, position_value, issuer_country, asset_cat, snapshot_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'EC', ?)`);
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count, filing_date, period_end) VALUES (?, ?, ?, ?, ?, ?)`);
  const month = (series, ticker, m, names, status, header) => {
    names.forEach((n, i) => hold.run(series, m, ticker, `${n} ord`, `C${n}`.padEnd(9, '0').slice(0, 9), null, n, 50 - i, n === 'GB' ? 'GB' : 'US', status));
    if (header && headers) snap.run(series, m, ticker, names.length, `${m}-28`, `${m}-30`);
  };
  month('SA', 'AAA', '2026-07', ['OLD7', 'BOTH'], 'complete', true);
  month('SA', 'AAA', '2026-08', ['NVDA', 'BOTH', 'GB'], 'complete', true);
  month('SA', 'AAA', '2026-09', ['HELD9'], 'complete', false);
  month('SB', 'BBB', '2026-08', ['NVDA', 'GB'], 'complete', true);
  month('SB', 'BBB', '2026-09', ['INPROG9', 'NVDA'], null, true);
  return db;
}

let calls = [];
function d1(db) {
  const stmt = (sql, params = []) => ({
    bind: (...p) => stmt(sql, p),
    async all() { calls.push({ sql, params }); const rows = db.prepare(sql).all(...params); return { results: rows, meta: { rows_read: rows.length } }; },
    async first() { calls.push({ sql, params }); return db.prepare(sql).get(...params) ?? null; },
    async run() { calls.push({ sql, params }); const r = db.prepare(sql).run(...params); return { meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.all())) };
}
async function get(db, p) {
  calls = [];
  const res = await worker.fetch(new Request(`https://proxy.test${p}`), { DB: d1(db) }, { waitUntil() {} });
  return { res, body: await res.json(), calls: calls.slice() };
}
const DB = makeDb();

test('P1 /api/etf-holdings-stored: newest served month — held (no header) and old-writer in-progress months skipped', async () => {
  let r = await get(DB, '/api/etf-holdings-stored?symbol=AAA');
  assert.equal(r.res.status, 200);
  assert.equal(r.body.report_month, '2026-08');
  assert.deepEqual(r.body.holdings.map((h) => h.security_ticker), ['NVDA', 'BOTH', 'GB']);
  assert.equal(r.body.snapshot.holdings_count, 3);
  r = await get(DB, '/api/etf-holdings-stored?symbol=BBB');
  assert.equal(r.body.report_month, '2026-08');
  assert.deepEqual(r.body.holdings.map((h) => h.security_ticker), ['NVDA', 'GB']);
});

test('P2 ?month= (review N1): a month without a header → 404; a served month → 200', async () => {
  let r = await get(DB, '/api/etf-holdings-stored?symbol=AAA&month=2026-09');
  assert.equal(r.res.status, 404);
  assert.equal(r.body.month, '2026-09');
  assert.ok(!r.calls.some((c) => /FROM fund_holdings_monthly\s+WHERE series_id = \? AND report_month = \?\s+ORDER BY weight_pct DESC/.test(c.sql)), 'rows never read for it');
  r = await get(DB, '/api/etf-holdings-stored?symbol=AAA&month=2026-07');
  assert.equal(r.res.status, 200);
  assert.deepEqual(r.body.holdings.map((h) => h.security_ticker), ['OLD7', 'BOTH']);
});

test('P3 /api/etf-changes: the two newest served months', async () => {
  let r = await get(DB, '/api/etf-changes?symbol=AAA');
  assert.equal(r.body.current_month, '2026-08');
  assert.equal(r.body.previous_month, '2026-07');
  assert.deepEqual(r.body.new_positions.map((p) => p.security_ticker).sort(), ['GB', 'NVDA']);
  r = await get(DB, '/api/etf-changes?symbol=BBB');
  assert.equal(r.body.error, 'insufficient_data', 'BBB has one served month; its in-progress 2026-09 does not count');
  assert.equal(r.body.months_available, 1);
});

test('P6 /api/etf-overlap: served month per fund', async () => {
  const r = await get(DB, '/api/etf-overlap?a=AAA&b=BBB');
  assert.equal(r.res.status, 200);
  assert.equal(r.body.etf_a.report_month, '2026-08');
  assert.equal(r.body.etf_b.report_month, '2026-08');
  assert.deepEqual(r.body.shared_holdings.map((h) => h.security_ticker).sort(), ['GB', 'NVDA']);
});

test('P10–P13 /api/etf-compare: top10 / countries / concentration / pairwise overlap all from the served month', async () => {
  const r = await get(DB, '/api/etf-compare?symbols=AAA,BBB');
  const [a, b] = r.body.etfs;
  assert.deepEqual(a.top10.map((h) => h.security_ticker), ['NVDA', 'BOTH', 'GB']);
  assert.deepEqual(b.top10.map((h) => h.security_ticker), ['NVDA', 'GB'], 'not the old-writer in-progress 2026-09');
  assert.equal(b.concentration.holdings_count, 2);
  assert.deepEqual(b.countries.map((c) => c.issuer_country).sort(), ['GB', 'US']);
  assert.equal(r.body.overlap_scores.length, 1);
  assert.equal(r.body.overlap_scores[0].overlap_pct, 50 + 48, 'NVDA min(50,50) + GB min(48,49) on the two 2026-08 months');
});

test('P14/P15/P18 /api/etf-exposure: newest served month per series; P14 needs a header', async () => {
  let r = await get(DB, '/api/etf-exposure?stock=NVDA');
  assert.equal(r.res.status, 200);
  assert.deepEqual(r.body.etfs.map((e) => [e.etf_ticker, e.report_month]).sort(), [['AAA', '2026-08'], ['BBB', '2026-08']]);
  assert.equal(r.body.total_funds_exposed, 2);
  r = await get(DB, '/api/etf-exposure?stock=HELD9');
  assert.deepEqual(r.body.etfs, [], 'held month rows are never served');
  r = await get(DB, '/api/etf-exposure?stock=INPROG9');
  assert.deepEqual(r.body.etfs, [], 'old-writer in-progress rows are never served');
  r = await get(DB, '/api/etf-exposure?country=GB');
  assert.deepEqual(r.body.etfs.map((e) => [e.etf_ticker, e.report_month]).sort(), [['AAA', '2026-08'], ['BBB', '2026-08']]);
  // P14: complete rows but no header anywhere → "no holdings data" (nothing is servable).
  r = await get(makeDb({ headers: false }), '/api/etf-exposure?stock=NVDA');
  assert.equal(r.res.status, 404);
  assert.equal(r.body.error, 'No holdings data available yet');
});

test('plans (local SQLite, live index set): no changed reader scans fund_holdings_monthly; month picks are header seeks + covering EXISTS', async () => {
  const seen = [];
  for (const p of ['/api/etf-holdings-stored?symbol=AAA', '/api/etf-changes?symbol=AAA', '/api/etf-overlap?a=AAA&b=BBB',
                   '/api/etf-compare?symbols=AAA,BBB', '/api/etf-exposure?stock=NVDA', '/api/etf-exposure?country=GB']) {
    const r = await get(DB, p);
    for (const c of r.calls) {
      if (!/fund_snapshot_monthly s\b|\blm\b/.test(c.sql)) continue;   // the statements this packet changed
      const plan = DB.prepare(`EXPLAIN QUERY PLAN ${c.sql}`).all(...c.params).map((x) => x.detail);
      seen.push(plan.join(' | '));
      assert.ok(!plan.some((d) => /^SCAN (fund_holdings_monthly|h|f)\b/.test(d)), `${p}: ${plan.join(' | ')}`);
      assert.ok(plan.some((d) => /SEARCH f (EXISTS )?USING COVERING INDEX idx_holdings_status_series_month \(snapshot_status=\? AND series_id=\? AND report_month=\?\)/.test(d)), `${p}: EXISTS seek — ${plan.join(' | ')}`);
      if (/\blm\b/.test(c.sql)) assert.ok(plan.some((d) => /^SEARCH h USING INDEX idx_holdings_series_month \(series_id=\? AND report_month=\?\)/.test(d)), `${p}: holdings by (series, month) — ${plan.join(' | ')}`);
      else assert.ok(plan.some((d) => /^SEARCH s USING COVERING INDEX \w+ \(series_id=\?\)/.test(d)), `${p}: header seek — ${plan.join(' | ')}`);
    }
  }
  if (process.env.PLAN_REPORT) process.stdout.write(`PLANS ${JSON.stringify([...new Set(seen)])}\n`);
  // MA-DEC-ETF.EXPOSURE: P15 rows + agg and P18 rows + agg are now one statement each (was 9 → 7 + header picks).
  assert.ok(seen.length >= 8, `changed statements exercised: ${seen.length}`);
});
