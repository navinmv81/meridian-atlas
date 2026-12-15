// MA-DEC-HLD.UIT item 5 — meridian-proxy holdings routes serve a surrogate-key fund (SPY 'C0000884394') exactly as a
// series fund once its header exists: a twin fund with identical data under an S… key gets the same answers.
// Real src/index.js fetch handler over node:sqlite on the live index set (schema read from holdings-proxy.test.mjs).
//   node --test --no-warnings "App/ETF Refresh/tests/holdings-uit-routes.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadProxy } from './load-proxy.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const { worker } = await loadProxy(SRC);   // MA-DEC-DIFF.BUILD: kill switches on for the feature checks (shipped default: off)
const proxyTest = fs.readFileSync(path.join(HERE, 'holdings-proxy.test.mjs'), 'utf8');
const LIVE_SCHEMA = proxyTest.slice(proxyTest.indexOf('export const LIVE_SCHEMA = `') + 'export const LIVE_SCHEMA = `'.length).split('`;')[0];

const SPY = 'C0000884394', TWN = 'STWIN00000';
function makeDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(LIVE_SCHEMA);
  const em = db.prepare(`INSERT INTO etf_master (ticker, name, issuer, asset_class, cik, series_id, has_nport, net_assets, coverage_status, coverage_depth)
                         VALUES (?, ?, 'Iss', 'Equity', ?, ?, 1, NULL, 'deep', 2)`);
  em.run('SPY', 'Twin Trust', '0000884394', SPY);
  em.run('TWN', 'Twin Trust', '0001000000', TWN);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, isin, security_ticker,
    weight_pct, position_value, issuer_country, asset_cat, snapshot_status) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, 1, ?, 'EC', 'complete')`);
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count, filing_date, period_end) VALUES (?, ?, ?, ?, ?, ?)`);
  for (const [series, t] of [[SPY, 'SPY'], [TWN, 'TWN']]) {
    const month = (m, names, header) => {
      names.forEach((n, i) => hold.run(series, m, t, `${n} ord`, `C${n}`.padEnd(9, '0').slice(0, 9), n, 50 - i, n === 'GB' ? 'GB' : 'US'));
      if (header) snap.run(series, m, t, names.length, `${m}-28`, `${m}-30`);
    };
    month('2026-06', ['OLD6', 'NVDA'], true);
    month('2026-09', ['NVDA', 'AAPL', 'GB'], true);
    month('2026-10', ['HELD'], false);          // rows in, no header: never served
  }
  return db;
}
function d1(db) {
  const stmt = (sql, params = []) => ({
    bind: (...p) => stmt(sql, p),
    async all() { const rows = db.prepare(sql).all(...params); return { results: rows, meta: { rows_read: rows.length } }; },
    async first() { return db.prepare(sql).get(...params) ?? null; },
    async run() { const r = db.prepare(sql).run(...params); return { meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.all())) };
}
const DB = makeDb();
async function get(p) {
  const res = await worker.fetch(new Request(`https://proxy.test${p}`), { DB: d1(DB) }, { waitUntil() {} });
  return { status: res.status, body: await res.json() };
}
// The SPY answer with SPY's identifiers swapped for the twin's must equal the twin's answer.
const asTwin = (x) => JSON.parse(JSON.stringify(x).replaceAll(SPY, TWN).replaceAll('"SPY"', '"TWN"').replaceAll('0000884394', '0001000000'));
const volatile = (x) => JSON.parse(JSON.stringify(x, (k, v) => (/^(computed_at|generated_at|served_at|cached_at|ts)$/.test(k) ? undefined : v)));

test('UIT routes: stored holdings, changes and ?month= serve the surrogate-key fund exactly like a series fund', async () => {
  for (const q of ['/api/etf-holdings-stored?symbol=', '/api/etf-changes?symbol=']) {
    const a = await get(q + 'SPY'), b = await get(q + 'TWN');
    assert.equal(a.status, 200, q); assert.equal(b.status, 200, q);
    assert.deepEqual(volatile(asTwin(a.body)), volatile(b.body), q);
  }
  const s = await get('/api/etf-holdings-stored?symbol=SPY');
  assert.equal(s.body.report_month, '2026-09', 'newest served month; the no-header 2026-10 is skipped');
  assert.equal((await get('/api/etf-holdings-stored?symbol=SPY&month=2026-10')).status, 404);
  assert.equal((await get('/api/etf-holdings-stored?symbol=SPY&month=2026-06')).status, 200);
});

test('UIT routes: overlap / compare treat SPY and its twin as identical funds; reverse exposure lists both', async () => {
  const o = await get('/api/etf-overlap?a=SPY&b=TWN');
  assert.equal(o.status, 200);
  assert.equal(o.body.etf_a.report_month, '2026-09'); assert.equal(o.body.etf_b.report_month, '2026-09');
  assert.equal(o.body.shared_count, 3);
  assert.equal(o.body.total_weight_a, o.body.total_weight_b);
  assert.ok(o.body.shared_holdings.every((h) => h.weight_a === h.weight_b));
  const c = await get('/api/etf-compare?symbols=SPY,TWN');
  assert.equal(c.status, 200);
  const [cs, ct] = c.body.etfs;
  assert.equal(cs.ticker, 'SPY'); assert.equal(ct.ticker, 'TWN');
  const { ticker: _a, ...restS } = cs, { ticker: _b, ...restT } = ct;
  assert.deepEqual(restS, restT, 'compare: snapshot, top10, countries, concentration identical');
  const e = await get('/api/etf-exposure?stock=NVDA');
  assert.equal(e.status, 200);
  const txt = JSON.stringify(e.body);
  assert.ok(txt.includes('"SPY"') && txt.includes('"TWN"'), 'both funds hold NVDA in their served month');
  const h = await get('/api/etf-exposure?stock=HELD');
  assert.ok(!JSON.stringify(h.body).includes('"SPY"'), 'a no-header month is not served for the surrogate fund either');
});
