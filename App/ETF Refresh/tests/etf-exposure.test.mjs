// MA-DEC-ETF.EXPOSURE (COST.CR X1) — /api/etf-exposure cached and bounded. MA-DEC-ETF.EXPOSURE2: metered miss
// budget (b′), CUSIP trend bound (F1), smart apostrophes (F2), cache generation x2. Runs the real src/index.js handler over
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

// EXPOSURE2 helpers: the meter key for a time, the meter value, a D1 adapter that throws for matching SQL.
const todayKey = (ms = Date.now()) => `exposure_rows_${new Date(ms).toISOString().slice(0, 10)}`;
const meter = (db, key) => { const r = db.prepare(`SELECT value FROM holdings_pipeline_state WHERE key = ?`).get(key); return r ? Number(r.value) : null; };
const setMeter = (db, key, v) => db.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(key, String(v));
function failing(db, re, calls = []) {
  const real = d1(db, calls);
  return { ...real, prepare(sql) { if (re.test(sql)) throw new Error('D1_ERROR: injected'); return real.prepare(sql); } };
}
async function atTime(iso, fn) {
  const real = Date.now;
  const t = Date.parse(iso);
  Date.now = () => t;
  try { return await fn(); } finally { Date.now = real; }
}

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
  assert.equal(a.calls.length, 5, 'meter read + P14 + alias + one exposure statement + meter UPSERT');
  assert.match(a.res.headers.get('x-exposure-budget'), /^\d+\/1500000$/);
  const b = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
  assert.equal(b.res.headers.get('x-exposure-cache'), 'hit');
  assert.equal(b.calls.length, 0, 'a hit never touches D1 (nor the meter)');
  assert.equal(b.res.headers.get('x-exposure-budget'), null, 'budget header on misses only');
  assert.equal(b.text, a.text);
  assert.equal(b.res.headers.get('content-type'), 'application/json');
  assert.equal(b.res.headers.get('access-control-allow-origin'), '*');
  const c1 = await get(db, '/api/etf-exposure?country=US&meta=fc');
  assert.equal(c1.calls.length, 4, 'meter read + P14 + one exposure statement + meter UPSERT');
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
  assert.ok([...store.keys()].every((k) => k.startsWith('https://meridian-cache/etf-exposure/x2/')), 'generation-scoped keys');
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
  // D1 down altogether: the meter read fails first → 503 (fail closed, EXPOSURE2), not computed.
  const broken = { DB: { prepare() { throw new Error('D1_ERROR: boom'); } } };
  r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: broken });
  assert.equal(r.res.status, 503);
  // Meter fine, the exposure statement fails → the route's 500, and the fallback estimate is charged.
  const half = makeDb();
  r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: { DB: failing(half, /fund_snapshot_monthly/) } });
  assert.equal(r.res.status, 500);
  assert.equal(meter(half, todayKey()), 250000, 'a failed compute is charged the fixed estimate');
  assert.equal(store.size, 0, 'neither the 400, the 503 nor the 500 was cached');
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
  const tables = new Set(['h', 'f', 't', 'x', 'y', 'z', 'c', 'fund_holdings_monthly']);
  const okScan = /^SCAN (s USING INDEX idx_snapshot_series|fund_snapshot_monthly USING COVERING INDEX idx_snapshot_series|lm|hit|agg|tk|tn|tc|tcn|cand|tr|g|\(subquery-\d+\)|CONSTANT ROW)$/;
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
        assert.ok(plan.includes('SEARCH c USING COVERING INDEX idx_holdings_cusip (cusip=?)'), `${p}: F1 CUSIP row count is an index seek`);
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

// ═══ MA-DEC-ETF.EXPOSURE2 ═══════════════════════════════════════════════════════════════════════════════════════

test('(b′) under budget: computes, adds the statement\'s meta.rows_read to today\'s counter, reports used/budget', async () => {
  store.clear();
  const db = makeDb();
  const r = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
  assert.equal(r.res.status, 200);
  const key = todayKey();
  assert.ok(key < 'offset_', 'the meter key sorts before offset_ (invisible to rollback R0)');
  const used1 = meter(db, key);
  assert.ok(used1 > 0, 'counter created');
  // The fixture adapter reports rows_read = result rows of the exposure statement.
  const ex = r.calls.find((c) => c.sql.includes('hit AS MATERIALIZED'));
  assert.equal(used1, db.prepare(ex.sql).all(...ex.params).length);
  assert.equal(r.res.headers.get('x-exposure-budget'), `${used1}/1500000`);
  const r2 = await get(db, '/api/etf-exposure?country=US');
  const used2 = meter(db, key);
  assert.ok(used2 > used1, 'second miss adds to the same day key');
  assert.equal(r2.res.headers.get('x-exposure-budget'), `${used2}/1500000`);
  assert.equal(r2.calls.filter((c) => /holdings_pipeline_state/.test(c.sql)).length, 2, 'one PK read + one UPSERT per miss');
  assert.equal(db.prepare(`SELECT COUNT(*) n FROM holdings_pipeline_state`).get().n, 1, 'one row per day');
});

test('(b′) meta.rows_read absent → the fixed 250,000 estimate is charged', async () => {
  store.clear();
  const db = makeDb();
  const calls = [];
  const real = d1(db, calls);
  const noMeta = { ...real, prepare(sql) {
    const st = real.prepare(sql);
    const wrap = (s) => ({ ...s, bind: (...p) => wrap(s.bind(...p)), async all() { const x = await s.all(); return { results: x.results }; } });
    return wrap(st);
  } };
  const r = await get(null, '/api/etf-exposure?stock=AAPL', { env: { DB: noMeta } });
  assert.equal(r.res.status, 200);
  assert.equal(meter(db, todayKey()), 250000);
});

test('(b′) at or over budget: 503 + Retry-After to 00:00 UTC, nothing computed, nothing cached', async () => {
  for (const v of [1500000, 2400000]) {
    store.clear();
    const db = makeDb();
    await atTime('2026-12-07T21:00:00Z', async () => {
      setMeter(db, todayKey(), v);
      const r = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
      assert.equal(r.res.status, 503);
      assert.deepEqual(body(r), { ok: false, error: 'busy: exposure search is resting until 00:00 UTC — try a recent search or later' });
      assert.equal(r.res.headers.get('retry-after'), '10800', '3 h to midnight');
      assert.equal(r.res.headers.get('cache-control'), 'no-store');
      assert.equal(r.res.headers.get('x-exposure-budget'), `${v}/1500000`);
      assert.equal(r.res.headers.get('access-control-allow-origin'), '*');
      assert.equal(r.calls.length, 1, 'only the counter read — no compute');
      assert.equal(meter(db, todayKey()), v, 'counter unchanged');
      assert.equal(store.size, 0, 'the 503 is not cached');
    });
  }
  // Just under: computes (overshoot is bounded by one call).
  store.clear();
  const db = makeDb();
  setMeter(db, todayKey(), 1499999);
  assert.equal((await get(db, '/api/etf-exposure?stock=NVIDIA')).res.status, 200);
  assert.ok(meter(db, todayKey()) > 1500000);
  assert.equal((await get(db, '/api/etf-exposure?stock=APPLE')).res.status, 503, 'the next miss is refused');
});

test('(b′) a cache hit is served even when over budget or when the counter cannot be read', async () => {
  store.clear();
  const db = makeDb();
  const a = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
  assert.equal(a.res.status, 200);
  setMeter(db, todayKey(), 9e6);
  const b = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
  assert.equal(b.res.status, 200);
  assert.equal(b.res.headers.get('x-exposure-cache'), 'hit');
  assert.equal(b.text, a.text);
  assert.equal(b.calls.length, 0);
  // Counter unreadable: hit still served; a miss is refused with 503 before any compute.
  const calls = [];
  const env = { DB: failing(db, /holdings_pipeline_state/, calls) };
  const c = await get(null, '/api/etf-exposure?stock=NVIDIA&meta=fc', { env });
  assert.equal(c.res.status, 200);
  assert.equal(c.res.headers.get('x-exposure-cache'), 'hit');
  const d = await get(null, '/api/etf-exposure?stock=APPLE', { env });
  assert.equal(d.res.status, 503);
  assert.equal(body(d).ok, false);
  assert.match(body(d).error, /^busy: /);
  assert.equal(d.res.headers.get('retry-after'), '60');
  assert.equal(calls.length, 0, 'nothing computed');
  assert.equal(store.size, 1, 'only the earlier 200 is cached');
});

test('(b′) UPSERT failure: 503, nothing served or cached; this isolate refuses misses until 00:00 UTC, then recovers', async () => {
  store.clear();
  const db = makeDb();
  await atTime('2026-01-10T12:00:00Z', async () => {
    const r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: { DB: failing(db, /^\s*INSERT INTO holdings_pipeline_state/) } });
    assert.equal(r.res.status, 503);
    assert.equal(r.res.headers.get('retry-after'), String(12 * 3600));
    assert.equal(store.size, 0);
    const calls = [];
    const r2 = await get(null, '/api/etf-exposure?stock=APPLE', { env: { DB: d1(db, calls) } });
    assert.equal(r2.res.status, 503, 'latched: no compute even though D1 is healthy now');
    assert.equal(calls.length, 0);
  });
  await atTime('2026-01-11T00:00:01Z', async () => {
    const r = await get(db, '/api/etf-exposure?stock=APPLE');
    assert.equal(r.res.status, 200, 'the latch ends at 00:00 UTC');
    assert.ok(meter(db, 'exposure_rows_2026-01-11') > 0);
  });
});

test('(b′) day rollover: a new UTC day uses a new key, so yesterday\'s exhausted budget no longer applies', async () => {
  store.clear();
  const db = makeDb();
  await atTime('2026-03-01T23:59:59Z', async () => {
    setMeter(db, 'exposure_rows_2026-03-01', 1600000);
    const r = await get(db, '/api/etf-exposure?stock=NVIDIA');
    assert.equal(r.res.status, 503);
    assert.equal(r.res.headers.get('retry-after'), '1');
  });
  await atTime('2026-03-02T00:00:01Z', async () => {
    const r = await get(db, '/api/etf-exposure?stock=NVIDIA');
    assert.equal(r.res.status, 200);
    const used = meter(db, 'exposure_rows_2026-03-02');
    assert.ok(used > 0 && used < 1000);
    assert.equal(r.res.headers.get('x-exposure-budget'), `${used}/1500000`);
  });
  assert.equal(meter(db, 'exposure_rows_2026-03-01'), 1600000, 'yesterday untouched');
});

// F1: count the trend candidates the statement the handler issued would read (its CTEs up to cand).
function candCount(db, calls) {
  const c = calls.find((x) => /\bcand AS\b/.test(x.sql));
  const head = c.sql.split("\nSELECT 'r' AS k")[0];
  return db.prepare(`${head}\nSELECT COUNT(*) AS n FROM cand`).get(...c.params).n;
}

test('F1: the review\'s E3 case (1 hit sharing a CUSIP with 20,000 older rows) no longer reads those rows', async () => {
  for (const cusip of ['999999999', 'ABC123XY9']) {   // a placeholder, and a valid-looking shared CUSIP over the cap
    store.clear();
    const db = makeDb();
    const ins = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, security_ticker, weight_pct, issuer_country, snapshot_status)
      VALUES (?, ?, ?, ?, ?, NULL, ?, 'US', 'complete')`);
    db.exec('BEGIN');
    for (let i = 0; i < 20000; i++) ins.run('S4', '2026-06', 'ACWX', `FILLER ${i}`, cusip, 0.01);
    db.exec('COMMIT');
    ins.run('S1', '2026-08', 'QQQX', 'TINYMATCH CORP', cusip, 0.2);   // newest served month of S1
    const r = await get(db, '/api/etf-exposure?stock=TINYMATCH');
    assert.equal(r.res.status, 200);
    assert.equal(body(r).total_funds_exposed, 1);
    assert.deepEqual(body(r).trend.map((t) => t.report_month), ['2026-08']);
    const n = candCount(db, r.calls);
    assert.ok(n <= 13000, `${cusip}: trend candidates ${n} (0d0ff32: 20,001)`);
    assert.equal(n, 1, `${cusip}: only the hit itself (by name)`);
  }
});

test('F1: placeholder CUSIPs are ignored even when few; a real CUSIP under the cap still feeds the trend', async () => {
  store.clear();
  const db = makeDb();
  const ins = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, security_ticker, weight_pct, issuer_country, snapshot_status)
    VALUES (?, ?, ?, ?, ?, NULL, ?, 'US', 'complete')`);
  const placeholders = ['999999999', '111111111', 'AAAAAAAAA', 'N/A      ', '12345-678'];
  placeholders.forEach((c, i) => {
    ins.run('S1', '2026-08', 'QQQX', `PLACEHOLDCO ${i}`, c, 0.2);                 // the hit (newest month)
    ins.run('S4', '2026-06', 'ACWX', `PLACEHOLDCO OLD NAME ${i}`, c, 0.3);        // older row: same CUSIP, matches the term
  });
  let r = await get(db, '/api/etf-exposure?stock=PLACEHOLDCO');
  assert.equal(body(r).etfs.length, 5);
  assert.deepEqual(body(r).trend.map((t) => t.report_month), ['2026-08'], 'older rows not reached through placeholder CUSIPs');
  assert.equal(candCount(db, r.calls), 5);
  // Control: a valid CUSIP with an older differently-named row is still followed (as NVIDIA CORPORATION in the golden).
  ins.run('S1', '2026-08', 'QQQX', 'REALCO INC', '12345R678', 0.2);
  ins.run('S4', '2026-06', 'ACWX', 'REALCO INCORPORATED', '12345R678', 0.3);
  r = await get(db, '/api/etf-exposure?stock=REALCO');
  assert.deepEqual(body(r).trend.map((t) => [t.report_month, t.avg_weight]), [['2026-08', 0.2], ['2026-06', 0.3]]);
});

test('F2: smart apostrophes (U+2018, U+2019, U+02BC) are accepted and keyed as \'', async () => {
  store.clear();
  const db = makeDb();
  const a = await get(db, `/api/etf-exposure?stock=${encodeURIComponent('L’OREAL')}`);
  assert.equal(a.res.status, 200);
  assert.equal(body(a).query, "L'OREAL");
  assert.deepEqual([...store.keys()], ["https://meridian-cache/etf-exposure/x2/stock/L'OREAL/50/plain"]);
  for (const s of ["L'OREAL", 'l‘oreal', 'LʼOREAL']) {
    const r = await get(db, `/api/etf-exposure?stock=${encodeURIComponent(s)}`);
    assert.equal(r.res.headers.get('x-exposure-cache'), 'hit', s);
  }
  const o = await get(db, `/api/etf-exposure?stock=${encodeURIComponent('O’REILLY')}`);
  assert.equal(o.res.status, 200);
  assert.equal(body(o).query, "O'REILLY");
  assert.ok(store.has("https://meridian-cache/etf-exposure/x2/stock/O'REILLY/50/plain"));
  assert.equal(store.size, 2);
  // Other typographic quotes stay refused.
  assert.equal((await get(db, `/api/etf-exposure?stock=${encodeURIComponent('“NVIDIA”')}`)).res.status, 400);
});
