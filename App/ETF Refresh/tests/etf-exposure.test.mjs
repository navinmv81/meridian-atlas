// MA-DEC-ETF.EXPOSURE (COST.CR X1) — /api/etf-exposure cached and bounded. Runs the real src/index.js handler over
// node:sqlite (live index set) with an in-memory caches.default. No network, no D1.
//   node --test --no-warnings "App/ETF Refresh/tests/etf-exposure.test.mjs"
//   PROXY_SRC=<another index.js> runs the same checks against that copy (mutation check: daae367 must fail).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeDb, d1, stable, GOLDEN_QUERIES } from './fixtures/etf-exposure/fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const worker = (await import(pathToFileURL(SRC).href)).default;
const GOLDEN = JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures/etf-exposure/golden-daae367.json'), 'utf8'));

// In-memory stand-in for the Workers Cache API (match/put by URL).
const store = new Map();
globalThis.caches = { default: {
  async match(req) { const r = store.get(req.url); return r ? r.clone() : undefined; },
  async put(req, res) { store.set(req.url, res.clone()); },
} };

async function get(db, p, { env } = {}) {
  const calls = [];
  const waits = [];
  const res = await worker.fetch(new Request(`https://proxy.test${p}`), env || { DB: d1(db, calls) }, { waitUntil(x) { waits.push(x); } });
  await Promise.all(waits);
  return { res, text: await res.text(), calls };
}
const body = (r) => JSON.parse(r.text);

test('same answers: every golden query returns the daae367 body byte for byte (complete data)', async () => {
  store.clear();
  const db = makeDb();
  for (const q of GOLDEN_QUERIES) {
    const r = await get(db, q);
    assert.equal(r.res.status, GOLDEN[q].status, q);
    assert.equal(JSON.stringify(stable(body(r))), JSON.stringify(GOLDEN[q].body), q);
  }
});

test('cache: miss reads D1 once, the repeat is a hit with no D1 call, same bytes and headers', async () => {
  store.clear();
  const db = makeDb();
  const a = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
  assert.equal(a.res.headers.get('x-exposure-cache'), 'miss');
  assert.equal(a.res.headers.get('cache-control'), 'public, s-maxage=43200');
  assert.equal(a.res.headers.get('access-control-allow-origin'), '*');
  assert.equal(a.calls.length, 3, 'P14 + alias + one exposure statement');
  const b = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
  assert.equal(b.res.headers.get('x-exposure-cache'), 'hit');
  assert.equal(b.calls.length, 0, 'a hit never touches D1');
  assert.equal(b.text, a.text);
  assert.equal(b.res.headers.get('content-type'), 'application/json');
  assert.equal(b.res.headers.get('access-control-allow-origin'), '*');
  const c1 = await get(db, '/api/etf-exposure?country=US&meta=fc');
  assert.equal(c1.calls.length, 2, 'P14 + one exposure statement');
  const c2 = await get(db, '/api/etf-exposure?country=US&meta=fc');
  assert.equal(c2.res.headers.get('x-exposure-cache'), 'hit');
  assert.equal(c2.calls.length, 0);
});

test('cache key is normalised: case, outer and repeated whitespace, unknown params and non-fc meta share one entry', async () => {
  store.clear();
  const db = makeDb();
  await get(db, '/api/etf-exposure?stock=NVIDIA%20CORP');
  for (const p of ['/api/etf-exposure?stock=nvidia%20corp', '/api/etf-exposure?stock=%20%20Nvidia%20%20%20Corp%20',
                   '/api/etf-exposure?stock=NVIDIA%20CORP&x=1', '/api/etf-exposure?stock=NVIDIA%20CORP&meta=zz',
                   '/api/etf-exposure?stock=NVIDIA%20CORP&limit=50']) {
    const r = await get(db, p);
    assert.equal(r.res.headers.get('x-exposure-cache'), 'hit', p);
    assert.equal(body(r).query, 'NVIDIA CORP');
  }
  assert.equal(store.size, 1);
  // Different answers → different keys: limit, meta=fc, kind.
  for (const p of ['/api/etf-exposure?stock=NVIDIA%20CORP&limit=2', '/api/etf-exposure?stock=NVIDIA%20CORP&meta=fc',
                   '/api/etf-exposure?country=US', '/api/etf-exposure?country=us&meta=fc']) {
    assert.equal((await get(db, p)).res.headers.get('x-exposure-cache'), 'miss', p);
  }
  assert.equal(store.size, 5);
  assert.ok([...store.keys()].every((k) => k.startsWith('https://meridian-cache/etf-exposure/x1/')), 'generation-scoped keys');
  // limit is clamped before keying: limit=1000 and limit=100 are one entry; garbage → the default 50.
  await get(db, '/api/etf-exposure?country=US&limit=1000');
  assert.equal((await get(db, '/api/etf-exposure?country=US&limit=100')).res.headers.get('x-exposure-cache'), 'hit');
  assert.equal((await get(db, '/api/etf-exposure?country=US&limit=abc')).res.headers.get('x-exposure-cache'), 'hit', 'same as the plain key (50)');
});

test('TTL: results 12 h; empty results and no-data 404 5 min; 400s and errors never cached', async () => {
  store.clear();
  const db = makeDb();
  let r = await get(db, '/api/etf-exposure?stock=ZZZNOTHING&meta=fc');
  assert.equal(r.res.status, 200);
  assert.deepEqual(body(r).etfs, []);
  assert.equal(r.res.headers.get('cache-control'), 'public, s-maxage=300');
  assert.equal((await get(db, '/api/etf-exposure?stock=ZZZNOTHING&meta=fc')).res.headers.get('x-exposure-cache'), 'hit');
  r = await get(db, '/api/etf-exposure?country=FR');
  assert.equal(r.res.headers.get('cache-control'), 'public, s-maxage=300');

  store.clear();
  const empty = makeDb();
  empty.exec('DELETE FROM fund_snapshot_monthly');
  r = await get(empty, '/api/etf-exposure?stock=NVIDIA');
  assert.equal(r.res.status, 404);
  assert.equal(body(r).error, 'No holdings data available yet');
  assert.equal(r.res.headers.get('cache-control'), 'public, s-maxage=300');
  assert.equal(store.size, 1);

  store.clear();
  r = await get(db, '/api/etf-exposure');
  assert.equal(r.res.status, 400);
  assert.equal(body(r).error, 'Provide ?stock=NVDA or ?country=US');
  assert.equal(r.res.headers.get('cache-control'), 'no-store');
  const broken = { DB: { prepare() { throw new Error('D1_ERROR: boom'); } } };
  r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: broken });
  assert.equal(r.res.status, 500);
  assert.equal(store.size, 0, 'neither the 400 nor the 500 was cached');
});

test('abuse guard: invalid input is refused before any D1 call and never keyed; real names pass', async () => {
  store.clear();
  const db = makeDb();
  const bad = ['stock=%25', 'stock=NV_IDIA', 'stock=%22NVIDIA%22', 'stock=NV%5CIDIA', `stock=${'A'.repeat(65)}`, 'stock=NV%01IDIA', 'stock=NV%7FIDIA',
               'stock=%3Cscript%3E', 'stock=NVIDIA%3B', 'country=USA', 'country=U', 'country=1A', 'country=U%25', 'country=%20%20'];
  for (const p of bad) {
    const r = await get(db, `/api/etf-exposure?${p}`);
    assert.equal(r.res.status, 400, p);
    assert.equal(r.calls.length, 0, `${p}: no D1 call`);
    assert.ok(typeof body(r).error === 'string');
  }
  assert.equal(store.size, 0);
  for (const s of ['AT%26T', "L'OREAL", 'BRK.B', 'NESTL%C3%89', '3M', 'C', 'S%26P%20500', 'A'.repeat(64)]) {
    const r = await get(db, `/api/etf-exposure?stock=${s}`);
    assert.equal(r.res.status, 200, s);
  }
  // limit: a negative value no longer means "no LIMIT"; the cap is 100.
  assert.deepEqual(body(await get(db, '/api/etf-exposure?stock=C&limit=-5')).etfs, []);
});

test('bounded: no statement of any variant scans fund_holdings_monthly or its indexes (local plan, live index set)', async () => {
  store.clear();
  const db = makeDb();
  const tables = new Set(['h', 'f', 't', 'x', 'y', 'z', 'fund_holdings_monthly']);
  const okScan = /^SCAN (s USING INDEX idx_snapshot_series|fund_snapshot_monthly USING COVERING INDEX idx_snapshot_series|lm|hit|agg|tk|tn|tc|cand|tr|g|\(subquery-\d+\)|CONSTANT ROW)$/;
  let n = 0;
  for (const p of ['/api/etf-exposure?stock=NVIDIA&meta=fc', '/api/etf-exposure?stock=NVDA', '/api/etf-exposure?stock=CORP&limit=2',
                   '/api/etf-exposure?country=US&meta=fc', '/api/etf-exposure?country=GB']) {
    store.clear();
    const r = await get(db, p);
    for (const c of r.calls) {
      const plan = db.prepare(`EXPLAIN QUERY PLAN ${c.sql}`).all(...c.params).map((x) => x.detail);
      n++;
      for (const d of plan) {
        if (/^SCAN /.test(d)) assert.match(d, okScan, `${p}: ${d}`);
        const m = d.match(/^SEARCH (\w+) /);
        if (m && tables.has(m[1])) assert.match(d, /USING (COVERING )?INDEX \w+ \(.*=\?.*\)|USING INTEGER PRIMARY KEY \(rowid=\?\)/, `${p}: ${d}`);
      }
      if (/\bhit\b|\bg AS\b/.test(c.sql)) {
        assert.ok(plan.includes('SEARCH h USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)'), `${p}: newest-month rows by (series, month)`);
        assert.ok(plan.some((d) => /^SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month/.test(d)), `${p}: served-month EXISTS`);
      }
      if (/\bcand\b/.test(c.sql)) {
        for (const ix of ['idx_holdings_security (security_ticker=?)', 'idx_holdings_security_name (<expr>=?)', 'idx_holdings_cusip (cusip=?)']) {
          assert.ok(plan.some((d) => d.includes(`USING COVERING INDEX ${ix}`)), `${p}: trend seek ${ix}`);
        }
      }
    }
  }
  assert.ok(n >= 12, `statements checked: ${n}`);
});

test('trend: computed from identity seeks (all months) when ≤ 1000 matches; a broader match returns trend [] and the rest unchanged', async () => {
  store.clear();
  const db = makeDb();
  const ins = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, security_ticker, weight_pct, issuer_country, snapshot_status)
    VALUES ('S5', '2026-08', 'SMLX', ?, NULL, 0.01, 'US', 'complete')`);
  for (let i = 0; i < 1001; i++) ins.run(`BULK CO ${i}`);
  db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, security_ticker, weight_pct, issuer_country, snapshot_status)
    VALUES ('S4', '2026-06', 'ACWX', 'BULK CO 7', NULL, 0.5, 'US', 'complete')`).run();   // an older month of another fund
  let r = body(await get(db, '/api/etf-exposure?stock=BULK'));
  assert.equal(r.total_funds_exposed, 1);
  assert.equal(r.etfs.length, 50);
  assert.equal(r.total_assets_exposed, db.prepare(`SELECT SUM(m.net_assets) v FROM fund_holdings_monthly h JOIN etf_master m ON m.ticker = h.ticker
    WHERE h.series_id = 'S5' AND h.report_month = '2026-08' AND h.security_name LIKE '%BULK%'`).get().v);
  assert.deepEqual(r.trend, [], '1,001 matches > cap: no trend');
  r = body(await get(db, '/api/etf-exposure?stock=BULK%20CO%207'));   // 111 matches in the newest month
  assert.deepEqual(r.trend.map((t) => [t.report_month, t.fund_count]), [['2026-08', 1], ['2026-06', 1]]);
  assert.equal(r.trend[1].avg_weight, 0.5, 'older month of another fund found through the name index');
});

test('documented narrowing (D2): trend and meta come from the identities and funds matched in the newest served months', async () => {
  store.clear();
  const db = makeDb();
  // A different security that matches APPLE, held only in an OLD month (ACWX 2026-06; its newest is 2026-07).
  db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, security_ticker, weight_pct, issuer_country, snapshot_status)
    VALUES ('S4', '2026-06', 'ACWX', 'APPLE HOSPITALITY REIT', '03784Y200', 'APLE', 1.5, 'US', 'complete')`).run();
  const r = body(await get(db, '/api/etf-exposure?stock=APPLE&meta=fc'));
  assert.deepEqual(r.etfs.map((e) => e.security_name), ['APPLE INC', 'APPLE INC'], 'list unchanged (newest months only, as daae367)');
  // daae367 would count it in 2026-06 (QQQX 7.7 + ACWX 1.5 → 2 funds, avg 4.6); the bounded trend sees APPLE INC only.
  assert.deepEqual(r.trend.find((t) => t.report_month === '2026-06'), { report_month: '2026-06', fund_count: 1, avg_weight: 7.7 });
  assert.equal(r.meta.freshness.asOfDate, '2026-08-27');
});
