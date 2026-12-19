// MA-DEC-DIFF.BUILD — edge cache and shared daily meter for /api/etf-changes, /api/etf-overlap and /api/etf-compare
// (EXPOSURE3 pattern, key diff_meter_YYYY-MM-DD, budget 500,000; MA-DEC-DIFF.HARDEN: S-2 admission, call count n, min
// charge 2,000, expired claims charged — the S-1…S-5 checks are in etf-diff-harden.test.mjs). MA-DEC-DIFF.SWITCHON: the
// reserve is 165,000 (2 × the measured worst call 81,438, ≤ budget ÷ 2), caps 700 / 1,400 and cache generation d3 —
// this suite follows those new values (was 100,000 placeholder, 20,000 / 40,000, d2).
// MA-DEC-EXP.SWITCHON (DML-1219-5): the pairs cap is 2,000 (IVV measured 1,260 against 1,400) — the cap-scoped key follows.
// Real src/index.js (switches flipped on by the loader)
// over node:sqlite on the live index set, with an in-memory caches.default. No network, no D1.
//   node --test --no-warnings "App/ETF Refresh/tests/etf-diff-cache-meter.test.mjs"
//   PROXY_SRC=<another index.js> runs the same checks against that copy (mutation check: a4a9087 must fail).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProxy } from './load-proxy.mjs';
import { buildFixture, d1 } from './fixtures/etf-changes/fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const { worker } = await loadProxy(SRC);
const BUDGET = 500000, RESERVE = 165000, MIN = 2000;   // DIFF_DAILY_ROWS_BUDGET; DIFF_CLAIM_RESERVE, DIFF_MIN_CHARGE (SWITCHON, measured)
const PARALLEL = Math.floor(BUDGET / RESERVE);           // S-2: at most 3 claims stand at once from an empty day
const HEAVY = /\bWITH (cur|ha|h) AS MATERIALIZED\b/;
const METER = /holdings_pipeline_state/;
const ROUTES = ['/api/etf-changes?symbol=BND', '/api/etf-overlap?a=BND&b=AGG', '/api/etf-compare?symbols=BND,AGG,MBB'];

const store = new Map();
globalThis.caches = { default: {
  async match(req) { const r = store.get(req.url); return r ? r.clone() : undefined; },
  async put(req, res) { store.set(req.url, res.clone()); },
} };

// D1 adapter over the fixture: rows(sql) overrides meta.rows_read of heavy statements; gate() delays them;
// fail = RegExp of statements whose prepare() throws; noMeta drops meta on heavy statements.
function envWith(db, { rows, gate, fail, noMeta } = {}) {
  const calls = [];
  const real = d1(db, calls);
  const wrap = (st, sql) => ({
    bind: (...p) => wrap(st.bind(...p), sql),
    async all() {
      if (HEAVY.test(sql) && gate) await gate();
      const r = await st.all();
      if (HEAVY.test(sql)) r.meta = noMeta ? {} : { rows_read: rows ? rows(sql) : r.meta.rows_read };
      return r;
    },
    first: () => st.first(), run: () => st.run(),
  });
  const DB = {
    prepare(sql) { if (fail && fail.test(sql)) throw new Error('D1_ERROR: injected'); return wrap(real.prepare(sql), sql); },
    batch: async (list) => Promise.all(list.map((s) => s.all())),
  };
  return { env: { DB }, calls };
}
async function get(p, e) {
  const waits = [];
  const res = await worker.fetch(new Request(`https://proxy.test${p}`), e.env, { waitUntil(x) { waits.push(x); } });
  await Promise.all(waits);
  const text = await res.text();
  let body = null; try { body = JSON.parse(text); } catch (_) { /* the route's 500 is plain text */ }
  return { res, text, body, calls: e.calls.splice(0) };
}
const meterKey = (ms = Date.now()) => `diff_meter_${new Date(ms).toISOString().slice(0, 10)}`;
const meterRow = (db, key = meterKey()) => { const r = db.prepare(`SELECT value FROM holdings_pipeline_state WHERE key = ?`).get(key); return r ? JSON.parse(r.value) : null; };
const setMeter = (db, c, f = {}, key = meterKey(), n = 0) => db.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(key, JSON.stringify({ c, n, f }));
async function atTime(iso, fn) { const real = Date.now; const t = Date.parse(iso); Date.now = () => t; try { return await fn(); } finally { Date.now = real; } }
const fresh = () => { store.clear(); return buildFixture(':memory:', { scale: 0.02 }); };

test('cache: miss computes and meters; the repeat is a hit — same bytes, no heavy statement, no meter touch, never charged', async () => {
  const db = fresh();
  for (const p of ROUTES) {
    const e = envWith(db);
    const a = await get(p, e);
    assert.equal(a.res.status, 200, p);
    assert.equal(a.res.headers.get('x-diff-cache'), 'miss', p);
    assert.equal(a.res.headers.get('cache-control'), 'public, s-maxage=86400', `${p}: TTL 24 h`);
    assert.equal(a.res.headers.get('access-control-allow-origin'), '*');
    assert.ok(a.calls.some((c) => HEAVY.test(c.sql)) && a.calls.filter((c) => METER.test(c.sql)).length === 2, `${p}: claim + reconcile`);
    const before = meterRow(db).c;
    const b = await get(p, e);
    assert.equal(b.res.headers.get('x-diff-cache'), 'hit', p);
    assert.equal(b.text, a.text, p);
    assert.ok(!b.calls.some((c) => HEAVY.test(c.sql) || METER.test(c.sql)), `${p}: a hit runs no heavy statement and no meter statement`);
    assert.equal(b.res.headers.get('x-diff-budget'), null);
    assert.equal(meterRow(db).c, before, `${p}: a hit is never charged`);
  }
  assert.ok([...store.keys()].every((k) => k.startsWith('https://meridian-cache/etf-diff/d3/r700p2000/')), 'generation- and cap-scoped keys (S-5)');
});

test('cache key: normalised symbols, request order, meta, and the resolved months', async () => {
  const db = fresh();
  const e = envWith(db);
  await get('/api/etf-changes?symbol=BND', e);
  assert.equal((await get('/api/etf-changes?symbol=%20bnd%20&x=1', e)).res.headers.get('x-diff-cache'), 'hit', 'case, spaces, unknown params');
  assert.equal((await get('/api/etf-changes?symbol=BND&meta=fc', e)).res.headers.get('x-diff-cache'), 'miss', 'meta=fc is its own entry');
  await get('/api/etf-overlap?a=BND&b=AGG', e);
  assert.equal((await get('/api/etf-overlap?a=AGG&b=BND', e)).res.headers.get('x-diff-cache'), 'miss', 'overlap order matters (etf_a / etf_b)');
  await get('/api/etf-compare?symbols=BND,AGG', e);
  assert.equal((await get('/api/etf-compare?symbols=bnd,agg', e)).res.headers.get('x-diff-cache'), 'hit');
  assert.ok([...store.keys()].some((k) => k.includes('/changes/BND/2026-06/2026-05/plain')), [...store.keys()].join(' '));
  // A new served month (header + complete rows) is a new key: the cached answer for the old pair is not served.
  db.exec(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, isin, security_ticker, position_value, weight_pct, asset_cat, issuer_country, snapshot_status)
           SELECT series_id, '2026-07', ticker, security_name, cusip, isin, security_ticker, position_value, weight_pct, asset_cat, issuer_country, 'complete'
           FROM fund_holdings_monthly WHERE ticker = 'BND' AND report_month = '2026-06'`);
  db.exec(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count, filing_date, period_end)
           SELECT series_id, '2026-07', ticker, holdings_count, '2026-07-28', '2026-07-31' FROM fund_snapshot_monthly WHERE ticker = 'BND' AND report_month = '2026-06'`);
  const n = await get('/api/etf-changes?symbol=BND', e);
  assert.equal(n.res.headers.get('x-diff-cache'), 'miss');
  assert.equal(n.body.current_month, '2026-07');
});

test('never cached: errors, 404s, insufficient data, refusals (too_large IS cached since S-5: etf-diff-harden.test.mjs)', async () => {
  const db = fresh();
  db.exec(`INSERT INTO etf_master (ticker, name, series_id) VALUES ('ONE', 'One month', 'S000011111')`);
  const e = envWith(db);
  for (const p of ['/api/etf-changes', '/api/etf-changes?symbol=NOPE', '/api/etf-changes?symbol=ONE', '/api/etf-overlap?a=BND&b=BND',
                   '/api/etf-overlap?a=BND&b=NOPE', '/api/etf-compare?symbols=BND', '/api/etf-compare?symbols=NOPE,NADA']) {
    await get(p, e);
  }
  assert.deepEqual([...store.keys()], [], 'nothing cached');
  // exhausted refusal
  setMeter(db, BUDGET);
  const x = await get('/api/etf-overlap?a=BND&b=AGG', e);
  assert.equal(x.res.status, 503);
  assert.deepEqual([...store.keys()], []);
});

test('meter: one row per UTC day shared by the three routes; claim then reconcile to the heavy statements\' rows_read (Compare: the batch sum), at least the minimum charge', async () => {
  const db = fresh();
  await atTime('2026-12-16T10:00:00Z', async () => {
    const e = envWith(db, { rows: () => 1000 });
    let r = await get(ROUTES[0], e);
    assert.equal(r.res.headers.get('x-diff-budget'), `${MIN}/${BUDGET}`, '1,000 rows read → the 2,000 minimum charge (S-1)');
    r = await get(ROUTES[1], e);
    assert.equal(r.res.headers.get('x-diff-budget'), `${2 * MIN}/${BUDGET}`);
    r = await get(ROUTES[2], e);
    assert.equal(r.res.headers.get('x-diff-budget'), `${2 * MIN + 6 * 1000}/${BUDGET}`, '3 funds: 3 fund statements + 3 pair statements');
    assert.deepEqual(meterRow(db, 'diff_meter_2026-12-16'), { c: 2 * MIN + 6000, n: 3, f: {} });
    const keys = db.prepare(`SELECT key FROM holdings_pipeline_state ORDER BY key`).all().map((x) => x.key);
    assert.deepEqual(keys, ['diff_meter_2026-12-16']);
    assert.ok('diff_meter_' < 'exposure_meter_' && 'diff_meter_' < 'offset_' && 'diff_meter_' < 'writes_today_', 'outside the offset_/writes_today_ ranges');
  });
});

test('meter: no meta.rows_read → the reserve is kept', async () => {
  const db = fresh();
  const r = await get(ROUTES[0], envWith(db, { noMeta: true }));
  assert.equal(r.res.status, 200);
  assert.equal(meterRow(db).c, RESERVE);
});

test('exhausted: committed ≥ budget → 503 {error:"exhausted", resumesAt} + Retry-After to 00:00 UTC; nothing computed, written or cached', async () => {
  const db = fresh();
  await atTime('2026-12-16T22:00:00Z', async () => {
    setMeter(db, BUDGET, {}, 'diff_meter_2026-12-16');
    for (const p of ROUTES) {
      const r = await get(p, envWith(db));
      assert.equal(r.res.status, 503, p);
      assert.deepEqual(r.body, { ok: false, error: 'exhausted', resumesAt: '2026-12-17T00:00:00.000Z' }, p);
      assert.equal(r.res.headers.get('retry-after'), String(2 * 3600));
      assert.equal(r.res.headers.get('cache-control'), 'no-store');
      assert.equal(r.res.headers.get('x-diff-budget'), `${BUDGET}/${BUDGET}`);
    }
    assert.deepEqual(meterRow(db, 'diff_meter_2026-12-16'), { c: BUDGET, n: 0, f: {} });
    assert.deepEqual([...store.keys()], []);
  });
});

test('busy: in-flight claims stand in the way → 503 {error:"busy", retryAfterSec} with no compute; admitted once one reconciles; charged (not released) once expired', async () => {
  const db = fresh();
  const live = (now) => Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`q${i}`, [RESERVE, now + 60000]]));
  const K = Math.floor((BUDGET - 2 * MIN - RESERVE) / RESERVE);   // claims that still leave room for one more: 2
  await atTime('2026-12-16T10:00:00Z', async () => {
    const now = Date.now();
    setMeter(db, 0, live(now), 'diff_meter_2026-12-16');   // 0 + 5 × 165k + 165k > 500k
    const e = envWith(db);
    const r = await get(ROUTES[0], e);
    assert.equal(r.res.status, 503);
    assert.deepEqual(r.body, { ok: false, error: 'busy', retryAfterSec: 5 });
    assert.ok(!r.calls.some((c) => HEAVY.test(c.sql)), 'nothing computed');
    const f = live(now); for (let i = K + 1; i <= 5; i++) delete f[`q${i}`];   // the others reconcile: the retry is admitted
    setMeter(db, 2 * MIN, f, 'diff_meter_2026-12-16');   // 4,000 + 2 × 165k + 165k = 499,000 ≤ 500k
    assert.equal((await get(ROUTES[0], envWith(db))).res.status, 200);
  });
  await atTime('2026-12-16T10:02:01Z', async () => {
    const all = meterRow(db, 'diff_meter_2026-12-16');
    assert.equal(Object.keys(all.f).length, K, `${K} claims never reconciled`);
    // SWITCHON: with the 165,000 reserve, c + K expired reserves + one more reserve no longer fits the budget (that
    // refusal is S-2 working), so this step keeps ONE of the expired claims to show it is charged, not released.
    setMeter(db, all.c, Object.fromEntries(Object.entries(all.f).slice(0, 1)), 'diff_meter_2026-12-16', all.n);
    const before = meterRow(db, 'diff_meter_2026-12-16');
    const r = await get(ROUTES[1], envWith(db, { rows: () => 1 }));
    assert.equal(r.res.status, 200);
    assert.deepEqual(meterRow(db, 'diff_meter_2026-12-16'), { c: before.c + RESERVE + MIN, n: before.n + 1, f: {} },
      'the stale claims are charged their reserve (S-3), not released');
  });
});

test('concurrency: with the measured reserve (165,000) at most ⌊budget ÷ reserve⌋ = 3 of N parallel misses compute; the rest are busy; nothing is left claimed', async () => {
  for (const n of [2, 5, 6, 12]) {
    const db = fresh();
    await atTime('2026-12-16T10:00:00Z', async () => {
      const e = envWith(db, { rows: () => 1234, gate: () => new Promise((r) => setTimeout(r, 5)) });
      const paths = Array.from({ length: n }, (_, i) => ROUTES[i % 3]);
      const rs = await Promise.all(paths.map((p) => worker.fetch(new Request(`https://proxy.test${p}`), e.env, { waitUntil() {} })
        .then(async (res) => ({ status: res.status, body: await res.json() }))));
      const ok = Math.min(n, PARALLEL);   // S-2: committed + claims + reserve ≤ budget
      assert.equal(rs.filter((r) => r.status === 200).length, ok, `N=${n}`);
      assert.deepEqual(rs.filter((r) => r.status === 503).map((r) => r.body.error), Array(n - ok).fill('busy'), `N=${n}`);
      const v = meterRow(db, 'diff_meter_2026-12-16');
      assert.deepEqual(v.f, {});
      assert.equal(v.n, ok);
      assert.ok(v.c <= BUDGET, 'S-2: never past the budget while each call stays within its reserve');
    });
  }
});

test('fail closed: claim error, classify error and malformed meter → 503 before any heavy statement', async () => {
  const db = fresh();
  let r = await get(ROUTES[0], envWith(db, { fail: /^\s*INSERT INTO holdings_pipeline_state/ }));
  assert.equal(r.res.status, 503);
  assert.match(r.body.error, /^busy: this view is unavailable/);
  assert.ok(!r.calls.some((c) => HEAVY.test(c.sql)));
  setMeter(db, 0, Object.fromEntries([1, 2, 3, 4, 5].map((i) => [`q${i}`, [RESERVE, Date.now() + 60000]])));   // refused (S-2)
  r = await get(ROUTES[1], envWith(db, { fail: /^SELECT value FROM holdings_pipeline_state/ }));
  assert.equal(r.res.status, 503);
  assert.match(r.body.error, /^busy: this view is unavailable/);
  db.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(meterKey(), '{"c":"x","f":{}}');
  r = await get(ROUTES[2], envWith(db));
  assert.equal(r.res.status, 503);
  assert.ok(!r.calls.some((c) => HEAVY.test(c.sql)));
  assert.deepEqual([...store.keys()], []);
});

test('reconcile failure: 503, nothing served or cached; this isolate refuses misses until 00:00 UTC, then recovers', async () => {
  const { worker: w } = await loadProxy(SRC);   // own module instance (per-isolate state)
  const db = fresh();
  const call = async (p, e) => { const res = await w.fetch(new Request(`https://proxy.test${p}`), e.env, { waitUntil() {} }); return { res, body: await res.json(), calls: e.calls.splice(0) }; };
  await atTime('2026-12-16T23:00:00Z', async () => {
    let r = await call(ROUTES[0], envWith(db, { fail: /RETURNING json_extract\(value, '\$\.c'\)/ }));
    assert.equal(r.res.status, 503);
    assert.deepEqual([...store.keys()], []);
    r = await call(ROUTES[1], envWith(db));
    assert.equal(r.res.status, 503, 'refused for the rest of the UTC day');
    assert.equal(r.calls.length > 0 && r.calls.some((c) => HEAVY.test(c.sql) || METER.test(c.sql)), false, 'no meter, no compute');
  });
  await atTime('2026-12-17T00:00:01Z', async () => {
    const r = await call(ROUTES[1], envWith(db));
    assert.equal(r.res.status, 200, 'recovers at 00:00 UTC');
  });
});

test('a cache hit is served when the day is exhausted or the meter cannot be read', async () => {
  const db = fresh();
  const e = envWith(db);
  for (const p of ROUTES) await get(p, e);
  setMeter(db, BUDGET);
  for (const p of ROUTES) assert.equal((await get(p, e)).res.headers.get('x-diff-cache'), 'hit', p);
  for (const p of ROUTES) assert.equal((await get(p, envWith(db, { fail: METER }))).res.status, 200, p);
});

test('a compute error keeps the reserve and returns the route\'s 500 (not cached)', async () => {
  const db = fresh();
  const r = await get(ROUTES[0], envWith(db, { fail: /\bWITH cur AS MATERIALIZED\b/ }));
  assert.equal(r.res.status, 500);
  assert.equal(meterRow(db).c, RESERVE);
  assert.deepEqual(meterRow(db).f, {});
  assert.deepEqual([...store.keys()], []);
});
