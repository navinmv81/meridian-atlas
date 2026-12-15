// MA-DEC-DIFF.BUILD — kill switches for /api/etf-changes, /api/etf-overlap, /api/etf-compare and /api/etf-exposure.
// The shipped source has all four off. Off = HTTP 503 { unavailable: true, reason: 'temporarily unavailable' } with the
// route's existing fields (empty), before any D1 call, cache read or meter touch: env.DB and caches.default here throw
// on ANY access. Each switch is independent: turning one on leaves the other three off.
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
};
const SHAPE = {
  CHANGES_ENABLED: ['ticker', 'name', 'current_month', 'previous_month', 'new_positions', 'exited_positions', 'weight_changes', 'error', 'unavailable', 'reason'],
  OVERLAP_ENABLED: ['overlap_pct', 'shared_count', 'total_weight_a', 'total_weight_b', 'shared_holdings', 'country_overlap', 'error', 'unavailable', 'reason'],
  COMPARE_ENABLED: ['symbols', 'etfs', 'overlap_scores', 'error', 'unavailable', 'reason'],
  EXPOSURE_ENABLED: ['ok', 'error', 'unavailable', 'reason'],
};

test('the shipped source has all four switches off (release default)', () => {
  for (const s of SWITCHES) assert.match(TEXT, new RegExp(`^const ${s} = false;`, 'm'), s);
});

test('off: every call is 503 unavailable with the route\'s fields, no-store, CORS — and makes ZERO D1 calls, cache or meter touches', async () => {
  const { worker, flipped } = await loadProxy(SRC, { on: [] });
  assert.deepEqual(flipped, []);
  for (const [sw, paths] of Object.entries(ROUTES)) {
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
});

test('each switch is independent: one on → that route reads D1, the other three stay off with no D1 call', async () => {
  const db = buildFixture(':memory:', { scale: 0.01 });
  for (const sw of SWITCHES) {
    const { worker, flipped } = await loadProxy(SRC, { on: [sw] });
    assert.deepEqual(flipped, [sw]);
    for (const [other, paths] of Object.entries(ROUTES)) {
      const calls = [];
      globalThis.caches = undefined;
      const res = await worker.fetch(new Request(`https://proxy.test${paths[0]}`), { DB: d1(db, calls) }, { waitUntil() {} });
      if (other === sw) {
        assert.notEqual(res.status, 503, `${paths[0]} on`);
        assert.ok(calls.length > 0, `${paths[0]} on reads D1`);
      } else {
        assert.equal(res.status, 503, `${paths[0]} off while ${sw} on`);
        assert.equal(calls.length, 0, `${paths[0]} off: no D1 call`);
      }
    }
  }
});

test('other routes are not switched: /api/etf-holdings-stored still answers with all four off', async () => {
  const { worker } = await loadProxy(SRC, { on: [] });
  const calls = [];
  const res = await worker.fetch(new Request('https://proxy.test/api/etf-holdings-stored?symbol=SML'), { DB: d1(buildFixture(':memory:', { only: ['SML'] }), calls) }, { waitUntil() {} });
  assert.equal(res.status, 200);
  assert.ok(calls.length > 0);
});
