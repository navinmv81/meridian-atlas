// MA-DEC-HLD.UIT item 5 — R-EXP1 GET /api/exposure/etf/{symbol} serves a surrogate-key fund (SPY 'C0000884394')
// exactly as a series fund: a copy of fixture ETF A stored under the surrogate key returns ETF A's body.
// Real entities-api.js handler over node:sqlite (fixtures/exp). No network, no D1.
//   node --test --no-warnings "App/Corporate Atlas/tests/hld-uit-route.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const SCHEMA = readFileSync(new URL('./fixtures/exp/schema.sql', import.meta.url), 'utf8');
const SEED = readFileSync(new URL('./fixtures/exp/seed.sql', import.meta.url), 'utf8');
const worker = (await import(new URL('../src/entities-api.js', import.meta.url).href)).default;

const db = new DatabaseSync(':memory:');
db.exec(SCHEMA); db.exec(SEED);
const SPY = 'C0000884394';
db.prepare(`INSERT INTO etf_master (ticker, name, series_id) VALUES ('SPY', 'ETF A', ?)`).run(SPY);
db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, net_assets, holdings_count, filing_date, period_end)
            SELECT ?, report_month, net_assets, holdings_count, filing_date, period_end FROM fund_snapshot_monthly WHERE series_id = 'SA'`).run(SPY);
db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, security_name, cusip, isin, security_ticker, weight_pct, snapshot_status)
            SELECT ?, report_month, security_name, cusip, isin, security_ticker, weight_pct, snapshot_status FROM fund_holdings_monthly
            WHERE series_id = 'SA' ORDER BY id`).run(SPY);

function d1(database) {
  const stmt = (sql, params = []) => ({
    bind: (...p) => stmt(sql, p),
    async all() { const rows = database.prepare(sql).all(...params); return { results: rows, meta: { rows_read: rows.length } }; },
    async first() { return database.prepare(sql).get(...params) ?? null; },
    async run() { const r = database.prepare(sql).run(...params); return { meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: sql => stmt(sql), batch: async list => Promise.all(list.map(s => s.all())) };
}
const origLog = console.log;
async function get(path) {
  console.log = () => {};
  try {
    const res = await worker.fetch(new Request(`https://api.test${path}`), { DB: d1(db) }, { waitUntil() {} });
    return { status: res.status, body: JSON.parse(await res.text()) };
  } finally { console.log = origLog; }
}
const norm = (b) => { const { computed_at, symbol, series_id, ...rest } = b; return rest; };
const sortEnt = (b) => ({ ...b, entities: [...b.entities].sort((x, y) => x[0] - y[0]) });

test('R-EXP1: surrogate-key SPY = ETF A body (latest and ?month=), with its own symbol and series_id', async () => {
  for (const q of ['', '?month=2026-03']) {
    const a = await get(`/api/exposure/etf/AAA${q}`), s = await get(`/api/exposure/etf/SPY${q}`);
    assert.equal(a.status, 200); assert.equal(s.status, 200);
    assert.equal(s.body.symbol, 'SPY'); assert.equal(s.body.series_id, SPY);
    assert.deepEqual(sortEnt(norm(s.body)), sortEnt(norm(a.body)), `body ${q || 'latest'}`);
  }
  assert.equal((await get('/api/exposure/etf/SPY')).body.report_month, '2026-04', 'partial 2026-05 ignored, as for ETF A');
});
