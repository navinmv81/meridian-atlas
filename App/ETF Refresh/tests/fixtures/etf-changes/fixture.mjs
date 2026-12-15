// MA-DEC-ETF.CHANGES — production-sized fixture for /api/etf-changes, /api/etf-overlap and /api/etf-compare.
// Live DDL (read from holdings-proxy.test.mjs, the CR §3 index set) over node:sqlite; deterministic (seeded PRNG).
// Two served months per fund (header + 'complete' rows):
//   BND-like  ≈ 17,400 rows/month · AGG-like ≈ 13,300 · MBB-like ≈ 11,200 · SML ≈ 30
// BND and AGG draw from one shared bond pool (real overlap); MBB from a mortgage pool that shares a slice with both.
// Every month carries the matching edge cases the old SQL treats specially, so old-vs-new equality covers them:
// duplicate CUSIPs in a month, CUSIP '000000000', NULL and '' CUSIPs, repeated and NULL security names, the same name
// under a NULL CUSIP in one month and a real CUSIP in the other, weights ≤ 0, NULL issuer_country, tied weights.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const proxyTest = fs.readFileSync(path.join(HERE, '../../holdings-proxy.test.mjs'), 'utf8');
export const LIVE_SCHEMA = proxyTest.slice(proxyTest.indexOf('export const LIVE_SCHEMA = `') + 'export const LIVE_SCHEMA = `'.length).split('`;')[0];

export const FUNDS = [
  { ticker: 'BND', series: 'S000002564', size: 17400, pool: 'core' },
  { ticker: 'AGG', series: 'S000004362', size: 13300, pool: 'core' },
  { ticker: 'MBB', series: 'S000017342', size: 11200, pool: 'mbs' },
  { ticker: 'SML', series: 'S000099999', size: 30,    pool: 'core' },
];
export const MONTHS = ['2026-05', '2026-06'];   // previous, current

function rng(seed) {   // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const COUNTRIES = ['US', 'US', 'US', 'US', 'US', 'US', 'CA', 'GB', 'JP', 'DE', 'FR', 'AU', 'MX', null];
const ODD_NAMES = ['CASH', 'US DOLLAR', 'FUTURES MARGIN', 'REPO', 'TBA COMMITMENT'];

// One security in a pool: a CUSIP (or one of the special forms) and a name.
function poolOf(kind, n, r) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const base = kind === 'core' ? `${(100000 + i).toString(36).toUpperCase()}` : `M${(200000 + i).toString(36).toUpperCase()}`;
    const cusip = base.padEnd(8, '7').slice(0, 8) + String(i % 10);
    out.push({ cusip, name: `${kind.toUpperCase()} ISSUER ${i % 4000} ${(i * 7919) % 100000}`, country: COUNTRIES[Math.floor(r() * COUNTRIES.length)], ticker: i % 9 === 0 ? `T${i}` : null });
  }
  return out;
}

function weight(r) {
  const x = r() < 0.15 ? Math.round(r() * 200) / 1000 : r() * 0.2;   // 15% quantised → many ties
  return r() < 0.01 ? (r() < 0.5 ? 0 : -x) : x;                         // ~1% ≤ 0
}

// Rows of one month for one fund: picks `size` securities from its pool, then layers the edge cases on.
function monthRows(fund, pool, shared, monthIdx, r) {
  const rows = [];
  const want = fund.size;
  const nOdd = Math.max(4, Math.round(want * 0.03));
  const start = fund.pool === 'core' ? (fund.ticker === 'AGG' ? Math.floor(pool.length * 0.10) : 0) : 0;
  // previous month: [start, start+want); current: drop ~4% and add ~4% from just past the window.
  for (let i = 0; rows.length < want - nOdd && i < pool.length; i++) {
    const s = pool[(start + i) % pool.length];
    const keep = monthIdx === 0 ? true : r() > 0.04;
    if (!keep) continue;
    rows.push({ ...s, w: weight(r) });
  }
  if (monthIdx === 1) for (let i = 0; i < want * 0.04; i++) { const s = pool[(start + want + i) % pool.length]; rows.push({ ...s, w: weight(r) }); }
  if (shared) for (let i = 0; i < Math.min(300, want * 0.05); i++) rows.push({ ...shared[i], w: weight(r) });   // cross-pool slice
  // Edge cases.
  for (let i = 0; i < nOdd; i++) {
    const k = i % 10, name = ODD_NAMES[i % ODD_NAMES.length];
    const pick = rows[Math.floor(r() * rows.length)];
    if (k === 0) rows.push({ cusip: '000000000', name, country: 'US', ticker: null, w: weight(r) });
    else if (k === 1) rows.push({ cusip: null, name, country: null, ticker: null, w: weight(r) });
    else if (k === 2) rows.push({ cusip: '', name, country: 'US', ticker: null, w: weight(r) });
    else if (k === 3) rows.push({ ...pick, w: weight(r) });                                    // duplicate CUSIP + name
    else if (k === 4) rows.push({ ...pick, name: `${pick.name} LOT B`, w: weight(r) });        // duplicate CUSIP, other name
    else if (k === 5) rows.push({ cusip: null, name: pick.name, country: pick.country, ticker: null, w: weight(r) });  // name only
    else if (k === 6) rows.push({ cusip: monthIdx ? '000000000' : null, name: `SWAP ${i % 7}`, country: 'US', ticker: null, w: weight(r) });
    else if (k === 7) rows.push({ cusip: null, name: null, country: null, ticker: null, w: weight(r) });                // NULL name
    else if (k === 8) rows.push({ cusip: monthIdx ? `NC${i % 5}`.padEnd(9, '0') : null, name: `NAMEONLY ${i % 5}`, country: 'CA', ticker: null, w: weight(r) });
    else rows.push({ cusip: '000000000', name: `DERIV ${i % 3}`, country: null, ticker: null, w: weight(r) });
  }
  // Shuffle insertion order (ids are then not in pool order).
  for (let i = rows.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [rows[i], rows[j]] = [rows[j], rows[i]]; }
  return rows;
}

// scale < 1 shrinks the three large funds (the suite uses 0.1 so the quadratic 1d58e8f SQL stays fast); extra adds
// funds (ticker, series, size) e.g. one over DIFF_MAX_ROWS for the guard tests.
export function buildFixture(file = ':memory:', { only, scale = 1, extra = [] } = {}) {
  if (file !== ':memory:' && fs.existsSync(file)) fs.rmSync(file);
  const db = new DatabaseSync(file);
  db.exec(LIVE_SCHEMA);
  const r = rng(20261212);
  const pools = { core: poolOf('core', 40000, r), mbs: poolOf('mbs', 16000, r) };
  const em = db.prepare(`INSERT INTO etf_master (ticker, name, issuer, asset_class, series_id, net_assets, coverage_depth) VALUES (?, ?, 'Iss', 'Fixed Income', ?, 1e9, 2)`);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, isin, security_ticker,
    position_value, weight_pct, asset_cat, issuer_country, snapshot_status) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, 'DBT', ?, 'complete')`);
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count, filing_date, period_end) VALUES (?, ?, ?, ?, ?, ?)`);
  db.exec('BEGIN');
  for (const f0 of [...FUNDS, ...extra]) {
    if (only && !only.includes(f0.ticker)) continue;
    const f = { pool: 'core', ...f0, size: Math.max(Math.min(f0.size, 30), Math.round(f0.size * (f0.unscaled ? 1 : scale))) };
    em.run(f.ticker, `${f.ticker} fund`, f.series);
    const shared = f.pool === 'mbs' ? pools.core.slice(9000) : pools.mbs;
    MONTHS.forEach((m, mi) => {
      const rows = monthRows(f, pools[f.pool], shared, mi, r);
      for (const x of rows) hold.run(f.series, m, f.ticker, x.name, x.cusip, x.ticker, Math.round(x.w * 1e7), x.w, x.country);
      snap.run(f.series, m, f.ticker, rows.length, `${m}-28`, `${m}-30`);
    });
  }
  db.exec('COMMIT');
  return db;
}

export function monthCounts(db) {
  return db.prepare(`SELECT e.ticker, h.report_month, COUNT(*) n FROM fund_holdings_monthly h JOIN etf_master e ON e.series_id = h.series_id
                     GROUP BY e.ticker, h.report_month ORDER BY e.ticker, h.report_month`).all();
}

// D1-shaped adapter that records every statement (sql, params, ms).
export function d1(db, calls = []) {
  const run = (kind, sql, params, fn) => { const t0 = performance.now(); const v = fn(); calls.push({ kind, sql, params, ms: performance.now() - t0 }); return v; };
  const stmt = (sql, params = []) => ({
    bind: (...p) => stmt(sql, p),
    async all() { return run('all', sql, params, () => { const rows = db.prepare(sql).all(...params); return { results: rows, meta: { rows_read: rows.length } }; }); },
    async first() { return run('first', sql, params, () => db.prepare(sql).get(...params) ?? null); },
    async run() { return run('run', sql, params, () => { const r = db.prepare(sql).run(...params); return { meta: { changes: Number(r.changes) } }; }); },
  });
  // batch (MA-DEC-DIFF.BUILD): each statement is recorded with the batch's number, so a test can see one D1 call.
  let batches = 0;
  return { prepare: (sql) => stmt(sql), batch: async (list) => {
    const b = ++batches, from = calls.length;
    const out = await Promise.all(list.map((s) => s.all()));
    for (let i = from; i < calls.length; i++) calls[i].batch = b;
    return out;
  } };
}

export async function call(worker, db, p) {
  const calls = [];
  const t0 = performance.now();
  const res = await worker.fetch(new Request(`https://proxy.test${p}`), { DB: d1(db, calls) }, { waitUntil() {} });
  const text = await res.text();
  const ms = performance.now() - t0;
  return { status: res.status, text, body: JSON.parse(text), calls, ms, sqlMs: calls.reduce((s, c) => s + c.ms, 0) };
}

// The route calls the packet measures (Control item 3).
export const ROUTE_CALLS = [
  ...FUNDS.map((f) => `/api/etf-changes?symbol=${f.ticker}`),
  `/api/etf-changes?symbol=BND&meta=fc`,
  `/api/etf-overlap?a=BND&b=AGG`, `/api/etf-overlap?a=AGG&b=BND`, `/api/etf-overlap?a=BND&b=MBB`, `/api/etf-overlap?a=MBB&b=SML`,
  `/api/etf-overlap?a=SML&b=AGG&meta=fc`,
  `/api/etf-compare?symbols=BND,AGG`, `/api/etf-compare?symbols=BND,AGG,MBB`, `/api/etf-compare?symbols=SML,MBB&meta=fc`,
];
