// MA-DEC-DIFF.BUILD — kill switches for /api/etf-changes, /api/etf-overlap, /api/etf-compare and /api/etf-exposure.
// MA-DEC-DIFF.SWITCHON (DML-1218-7): the shipped source has Changes, Overlap and Compare ON and Exposure OFF (changed in
// this commit from all four off — the reason: MEASURE v8 measured the three on D1 at the 700 limit; Exposure is
// unmeasured). Off = HTTP 503 { unavailable: true, reason: 'temporarily unavailable' } with the route's existing fields
// (empty), before any D1 call, cache read or meter touch: env.DB and caches.default here throw on ANY access. Each
// switch is independent: turning one on leaves the other three off (the flip-off rollback of runbook v5 is `off`).
// MA-DEC-EXP.SWITCHON (DML-1219-5/-7): Exposure is now ON for stock search (measured, MEASURE.E1D) and its country search
// is on its OWN switch, EXPOSURE_COUNTRY_ENABLED, shipped OFF (unmeasured, D1TOOL.CTRY). The reason for each change here:
// SHIPPED_ON gains EXPOSURE_ENABLED; a country request (no ?stock=, a non-empty ?country=) is 503 with zero touches while
// the stock search answers; EXPOSURE_ENABLED off still refuses everything on the route, country included.
//   node --test --no-warnings "App/ETF Refresh/tests/kill-switch.test.mjs"   (PROXY_SRC=<another index.js> checks that copy)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProxy, SWITCHES } from './load-proxy.mjs';
import { buildFixture, d1 } from './fixtures/etf-changes/fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');   // PROXY_SRC: mutation check (a4a9087 must fail)
const TEXT = fs.readFileSync(SRC, 'utf8');

// Anything touched → throws (and is counted).
function trap(name, touched) {
  return new Proxy({}, { get(_, k) { touched.push(`${name}.${String(k)}`); throw new Error(`${name} touched: ${String(k)}`); },
                         has(_, k) { touched.push(`${name} has ${String(k)}`); throw new Error(`${name} probed`); } });
}

const ROUTES = {
  CHANGES_ENABLED: ['/api/etf-changes?symbol=BND', '/api/etf-changes?symbol=BND&meta=fc', '/api/etf-changes', '/api/etf-changes?symbol=nope'],
  OVERLAP_ENABLED: ['/api/etf-overlap?a=BND&b=AGG', '/api/etf-overlap?a=BND&b=AGG&meta=fc', '/api/etf-overlap?a=BND', '/api/etf-overlap?a=X&b=X'],
  COMPARE_ENABLED: ['/api/etf-compare?symbols=BND,AGG', '/api/etf-compare?symbols=BND,AGG,MBB&meta=fc', '/api/etf-compare?symbols=BND'],
  EXPOSURE_ENABLED: ['/api/etf-exposure?stock=NVIDIA', '/api/etf-exposure?country=US&meta=fc', '/api/etf-exposure?stock=%25', '/api/etf-exposure'],
  EXPOSURE_COUNTRY_ENABLED: ['/api/etf-exposure?country=US&meta=fc', '/api/etf-exposure?country=us', '/api/etf-exposure?country=%20GB%20',
    '/api/etf-exposure?country=ZZZ', '/api/etf-exposure?stock=&country=DE', '/api/etf-exposure?stock=%20%20&country=DE&limit=5'],
};
const SHAPE = {
  CHANGES_ENABLED: ['ticker', 'name', 'current_month', 'previous_month', 'new_positions', 'exited_positions', 'weight_changes', 'error', 'unavailable', 'reason'],
  OVERLAP_ENABLED: ['overlap_pct', 'shared_count', 'total_weight_a', 'total_weight_b', 'shared_holdings', 'country_overlap', 'error', 'unavailable', 'reason'],
  COMPARE_ENABLED: ['symbols', 'etfs', 'overlap_scores', 'error', 'unavailable', 'reason'],
  EXPOSURE_ENABLED: ['ok', 'error', 'unavailable', 'reason'],
  EXPOSURE_COUNTRY_ENABLED: ['ok', 'error', 'unavailable', 'reason'],
};
// A switch that works only inside another (the country search lives on the Exposure route).
const REQUIRES = { EXPOSURE_COUNTRY_ENABLED: ['EXPOSURE_ENABLED'] };

const SHIPPED_ON = ['CHANGES_ENABLED', 'OVERLAP_ENABLED', 'COMPARE_ENABLED', 'EXPOSURE_ENABLED', 'EXPOSURE_COUNTRY_ENABLED'];
test('the shipped source: each switch in src/index.js is true exactly when it is in SHIPPED_ON (the pinned shipped state)', () => {
  for (const s of SWITCHES) assert.match(TEXT, new RegExp(`^const ${s} = ${SHIPPED_ON.includes(s)};`, 'm'), s);
});

// Every route off (each one's rollback state), and the shipped source itself for Exposure.
async function assertOff(worker, routes) {
  for (const [sw, paths] of Object.entries(routes)) {
    for (const p of paths) {
      const touched = [];
      const saved = globalThis.caches;
      globalThis.caches = { default: trap('caches.default', touched) };
      let res;
      try {
        res = await worker.fetch(new Request(`https://proxy.test${p}`), { DB: trap('env.DB', touched) }, { waitUntil() { touched.push('waitUntil'); } });
      } finally { globalThis.caches = saved; }
      assert.deepEqual(touched, [], `${p}: nothing touched`);
      assert.equal(res.status, 503, p);
      assert.equal(res.headers.get('cache-control'), 'no-store', p);
      assert.equal(res.headers.get('access-control-allow-origin'), '*', p);
      assert.equal(res.headers.get('content-type'), 'application/json', p);
      const body = await res.json();
      assert.equal(body.unavailable, true, p);
      assert.equal(body.reason, 'temporarily unavailable', p);
      assert.equal(body.error, 'temporarily unavailable', `${p}: the live page shows data.error`);
      assert.deepEqual(Object.keys(body), SHAPE[sw], p);
    }
  }
}

test('off: every call is 503 unavailable with the route\'s fields, no-store, CORS — and makes ZERO D1 calls, cache or meter touches', async () => {
  const { worker, flipped } = await loadProxy(SRC, { on: [], off: SWITCHES });
  assert.deepEqual(flipped.sort(), [...SHIPPED_ON].sort(), 'the three shipped-on switches turned off');
  await assertOff(worker, ROUTES);
});

// MA-DEC-RELEASE.BUILD (E-1, runbook v5.1 §1.3): every expectation below follows from SHIPPED_ON and REQUIRES, so a
// switch-off (D-12) changes only src/index.js:31–35 and SHIPPED_ON. A switch answers (and reads D1) when it is listed
// and every switch it lives in is listed too; any other switch is 503 with zero touches.
const ANSWERS = SWITCHES.filter((s) => SHIPPED_ON.includes(s) && (REQUIRES[s] || []).every((r) => SHIPPED_ON.includes(r)));
const REFUSED = SWITCHES.filter((s) => !ANSWERS.includes(s));
const only = (names) => Object.fromEntries(names.map((s) => [s, ROUTES[s]]));
// flipped = what loadProxy changes: the shipped-on names leaving (off), plus any not-shipped name it turns on.
const expectFlipped = ({ on = [], off = [] }) =>
  [...off.filter((s) => SHIPPED_ON.includes(s)), ...on.filter((s) => !SHIPPED_ON.includes(s))].sort();

test('shipped as is: every switch in SHIPPED_ON (with what it lives in) reads D1; every other route is 503 with 0 D1 calls', async () => {
  assert.equal(ANSWERS.length + REFUSED.length, SWITCHES.length);
  const { worker, flipped } = await loadProxy(SRC, { on: [] });
  assert.deepEqual(flipped, []);
  await assertOff(worker, only(REFUSED));
  const db = buildFixture(':memory:', { scale: 0.01 });
  for (const sw of ANSWERS) {
    const calls = [];
    globalThis.caches = undefined;
    const res = await worker.fetch(new Request(`https://proxy.test${ROUTES[sw][0]}`), { DB: d1(db, calls) }, { waitUntil() {} });
    assert.equal(res.status, 200, ROUTES[sw][0]);
    assert.ok(calls.length > 0, `${ROUTES[sw][0]}: on, reads D1`);
  }
});

test('each switch is independent: one on (with the switch it lives in) → that route reads D1, the others stay off with no D1 call', async () => {
  const db = buildFixture(':memory:', { scale: 0.01 });
  for (const sw of SWITCHES) {
    const onSet = [sw, ...(REQUIRES[sw] || [])];
    const { worker } = await loadProxy(SRC, { on: onSet, off: SWITCHES.filter((x) => !onSet.includes(x)) });
    for (const [other, paths] of Object.entries(ROUTES)) {
      const calls = [];
      globalThis.caches = undefined;
      const res = await worker.fetch(new Request(`https://proxy.test${paths[0]}`), { DB: d1(db, calls) }, { waitUntil() {} });
      if (onSet.includes(other)) {
        assert.notEqual(res.status, 503, `${paths[0]} on`);
        assert.ok(calls.length > 0, `${paths[0]} on reads D1`);
      } else {
        assert.equal(res.status, 503, `${paths[0]} off while ${sw} on`);
        assert.equal(calls.length, 0, `${paths[0]} off: no D1 call`);
      }
    }
  }
});

test('other routes are not switched: /api/etf-holdings-stored still answers with every switch off', async () => {
  const { worker } = await loadProxy(SRC, { on: [], off: SWITCHES });
  const calls = [];
  const res = await worker.fetch(new Request('https://proxy.test/api/etf-holdings-stored?symbol=SML'), { DB: d1(buildFixture(':memory:', { only: ['SML'] }), calls) }, { waitUntil() {} });
  assert.equal(res.status, 200);
  assert.ok(calls.length > 0);
});

// MA-DEC-EXP.SWITCHON: the country switch does not touch the stock search, and the Exposure switch still covers it.
test('EXP.SWITCHON shipped: a stock request answers (also with a ?country= beside it) when Exposure is shipped on; a country request answers when country is shipped on, else 503 with zero touches', async () => {
  const { worker } = await loadProxy(SRC, { on: [] });
  const db = buildFixture(':memory:', { scale: 0.01 });
  const STOCK = ['/api/etf-exposure?stock=NVIDIA', '/api/etf-exposure?stock=APPLE&meta=fc', '/api/etf-exposure?stock=AAPL&country=US'];
  if (ANSWERS.includes('EXPOSURE_ENABLED')) {
    for (const p of STOCK) {
      const calls = [];
      globalThis.caches = undefined;
      const res = await worker.fetch(new Request(`https://proxy.test${p}`), { DB: d1(db, calls) }, { waitUntil() {} });
      assert.equal(res.status, 200, p);
      const body = await res.json();
      assert.equal(body.search_type, 'stock', p);
      assert.equal(body.unavailable, undefined, p);
      assert.ok(calls.length > 0, `${p}: the stock search reads D1`);
    }
  } else {
    await assertOff(worker, { EXPOSURE_ENABLED: STOCK });
  }
  if (ANSWERS.includes('EXPOSURE_COUNTRY_ENABLED')) {
    for (const p of ['/api/etf-exposure?country=US', '/api/etf-exposure?country=us&meta=fc', '/api/etf-exposure?stock=%20%20&country=DE&limit=5']) {
      const calls = [];
      globalThis.caches = undefined;
      const res = await worker.fetch(new Request(`https://proxy.test${p}`), { DB: d1(db, calls) }, { waitUntil() {} });
      assert.equal(res.status, 200, p);
      const body = await res.json();
      assert.equal(body.search_type, 'country', p);
      assert.equal(body.unavailable, undefined, p);
      assert.ok(calls.length > 0, `${p}: the country search reads D1`);
    }
  } else {
    await assertOff(worker, { EXPOSURE_COUNTRY_ENABLED: ROUTES.EXPOSURE_COUNTRY_ENABLED });
  }
});

test('EXP.SWITCHON: Exposure off refuses the whole route even with the country switch on (the flip-off rollback still covers country)', async () => {
  const flip = { on: ['EXPOSURE_COUNTRY_ENABLED'], off: ['EXPOSURE_ENABLED'] };
  const { worker, flipped } = await loadProxy(SRC, flip);
  assert.deepEqual(flipped.sort(), expectFlipped(flip));
  await assertOff(worker, { EXPOSURE_ENABLED: ROUTES.EXPOSURE_ENABLED, EXPOSURE_COUNTRY_ENABLED: ROUTES.EXPOSURE_COUNTRY_ENABLED });
});

test('EXP.SWITCHON: with the country switch turned on, a country request reads D1 and answers', async () => {
  const { worker } = await loadProxy(SRC, { on: ['EXPOSURE_COUNTRY_ENABLED', ...REQUIRES.EXPOSURE_COUNTRY_ENABLED] });
  const db = buildFixture(':memory:', { scale: 0.01 });
  const calls = [];
  globalThis.caches = undefined;
  const res = await worker.fetch(new Request('https://proxy.test/api/etf-exposure?country=US'), { DB: d1(db, calls) }, { waitUntil() {} });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).search_type, 'country');
  assert.ok(calls.length > 0);
});
