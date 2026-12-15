// MA-DEC-DIFF.HARDEN — switch-on safeguards S-1…S-5 for /api/etf-changes, /api/etf-overlap and /api/etf-compare
// (MA-DEC-DIFF.BUILD.REVIEW §8). Real src/index.js (switches flipped on by the loader) over node:sqlite on the live index
// set, with an in-memory caches.default. No network, no D1. F1 (exposure) is in etf-exposure.test.mjs; S-6 in
// d1-limits.test.mjs.
//   node --test --no-warnings "App/ETF Refresh/tests/etf-diff-harden.test.mjs"
//   PROXY_SRC=<another index.js> runs the same checks against that copy (mutation check: 126d9e6 must fail).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadProxy } from './load-proxy.mjs';
import { buildFixture, d1 } from './fixtures/etf-changes/fixture.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const { worker, internals: I } = await loadProxy(SRC, { expose: ['CHANGES_SQL', 'OVERLAP_SQL', 'compareSql'] });
const oldWorker = (await import(pathToFileURL(path.join(HERE, 'fixtures/etf-changes/index-1d58e8f.js')).href)).default;

// Placeholders as shipped (MA-DEC-DIFF.MEASURE sets them).
const BUDGET = 500000, RESERVE = 100000, CALL_CAP = 250, MIN = 2000, ROWS_CAP = 20000, PAIRS_CAP = 40000;
const HEAVY = /\bWITH (cur|ha|h) AS MATERIALIZED\b/;
const METER = /holdings_pipeline_state/;

const store = new Map();
const cacheOn = { default: {
  async match(req) { const r = store.get(req.url); return r ? r.clone() : undefined; },
  async put(req, res) { store.set(req.url, res.clone()); },
} };
globalThis.caches = cacheOn;

function envWith(db, { rows, gate } = {}) {
  const calls = [];
  const real = d1(db, calls);
  const wrap = (st, sql) => ({
    bind: (...p) => wrap(st.bind(...p), sql),
    async all() {
      if (HEAVY.test(sql) && gate) await gate();
      const r = await st.all();
      if (HEAVY.test(sql) && rows) r.meta = { rows_read: rows(sql) };
      return r;
    },
    first: () => st.first(), run: () => st.run(),
  });
  return { env: { DB: { prepare: (sql) => wrap(real.prepare(sql), sql), batch: async (l) => Promise.all(l.map((s) => s.all())) } }, calls };
}
async function get(w, p, e) {
  const waits = [];
  const res = await w.fetch(new Request(`https://proxy.test${p}`), e.env, { waitUntil(x) { waits.push(x); } });
  await Promise.all(waits);
  const text = await res.text();
  let body = null; try { body = JSON.parse(text); } catch (_) { /* plain-text 500 */ }
  return { res, text, body, calls: e.calls.splice(0) };
}
const meterKey = (ms = Date.now()) => `diff_meter_${new Date(ms).toISOString().slice(0, 10)}`;
const meterRow = (db, key = meterKey()) => { const r = db.prepare(`SELECT value FROM holdings_pipeline_state WHERE key = ?`).get(key); return r ? JSON.parse(r.value) : null; };
const setMeter = (db, v, key = meterKey()) => db.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(key, JSON.stringify(v));
const totalChanges = (db) => db.prepare('SELECT total_changes() AS n').get().n;
async function atTime(iso, fn) { const real = Date.now; const t = Date.parse(iso); Date.now = () => t; try { return await fn(); } finally { Date.now = real; } }
// 1d58e8f has no cache: compare its answer with ours with no cache installed.
async function noCache(fn) { globalThis.caches = undefined; try { return await fn(); } finally { globalThis.caches = cacheOn; } }

// ── S-4 fixture: |pairs| = count_x × count_y on one repeated NULL-CUSIP name (derivative / cash lines), months far under
// DIFF_MAX_ROWS. P0: 200 × 200 = 40,000 pairs between its months (= the cap). P1: the same + one CUSIP row in both
// months = 40,001 (cap + 1). P2: 200 'DERIV' rows + that CUSIP: P0 vs P2 = 40,000, P1 vs P2 = 40,001.
function fanDb() {
  const db = buildFixture(':memory:', { only: [] });
  const master = db.prepare(`INSERT INTO etf_master (ticker, name, series_id) VALUES (?, ?, ?)`);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, security_ticker, weight_pct,
    position_value, asset_cat, issuer_country, snapshot_status) VALUES (?, ?, ?, ?, ?, NULL, ?, 1, 'DE', ?, 'complete')`);
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count, filing_date) VALUES (?, ?, ?, ?, ?)`);
  const fund = (t, s, months, extraCusip) => {
    master.run(t, `${t} fan-out`, s);
    for (const [mi, m] of months.entries()) {
      for (let i = 0; i < 200; i++) hold.run(s, m, t, 'DERIV', null, 0.001 * ((i * 7 + mi * 3) % 50 + 1), i % 2 ? 'US' : 'GB');
      if (extraCusip) hold.run(s, m, t, 'EXTRA CO', 'CUS000001', 0.5 + mi, 'US');
      snap.run(s, m, t, 200 + (extraCusip ? 1 : 0), `${m}-28`);
    }
  };
  fund('P0', 'SP0000000', ['2026-05', '2026-06'], false);
  fund('P1', 'SP0000001', ['2026-05', '2026-06'], true);
  fund('P2', 'SP0000002', ['2026-06'], true);
  return db;
}
const FAN = fanDb();
const pairCount = (sql, params) => FAN.prepare(`WITH ${sql.slice(sql.indexOf('WITH ') + 5, sql.indexOf('\nSELECT * FROM (SELECT'))} SELECT COUNT(*) AS n FROM pairs`).get(...params).n;

test('S-4 fixture: the fan-out sits exactly at the pairs cap and one above it, with every month far under DIFF_MAX_ROWS', () => {
  assert.equal(I.CHANGES_SQL.includes('LIMIT ?6'), true, 'pairs stops at ?6 = cap + 1');
  // count without the LIMIT: the true |pairs|
  const unbounded = I.CHANGES_SQL.replace('LIMIT ?6', '');
  assert.equal(pairCount(unbounded, ['SP0000000', '2026-06', '2026-05', ROWS_CAP + 1, ROWS_CAP, PAIRS_CAP + 1, PAIRS_CAP]), PAIRS_CAP);
  assert.equal(pairCount(unbounded, ['SP0000001', '2026-06', '2026-05', ROWS_CAP + 1, ROWS_CAP, PAIRS_CAP + 1, PAIRS_CAP]), PAIRS_CAP + 1);
  assert.equal(pairCount(I.CHANGES_SQL, ['SP0000001', '2026-06', '2026-05', ROWS_CAP + 1, ROWS_CAP, 101, 100]), 101, 'the LIMIT stops the pairs at cap + 1');
});

test('S-4 at the cap: Changes, Overlap and Compare answer byte for byte as 1d58e8f (the guard changes nothing under the cap)', async () => {
  await noCache(async () => {
    for (const p of ['/api/etf-changes?symbol=P0', '/api/etf-overlap?a=P0&b=P2', '/api/etf-overlap?a=P2&b=P0', '/api/etf-compare?symbols=P0,P2']) {
      store.clear();
      const o = await get(oldWorker, p, envWith(FAN));
      const n = await get(worker, p, envWith(FAN));
      assert.equal(n.res.status, 200, p);
      assert.equal(n.text, o.text, `${p}: JSON differs from 1d58e8f at the cap`);
      assert.equal(n.body.too_large, undefined, p);
    }
  });
});

test('S-4 at cap + 1: nothing is compared; too_large with a plain reason, pairs_limit, existing fields kept (empty)', async () => {
  store.clear();
  let r = await get(worker, '/api/etf-changes?symbol=P1', envWith(FAN));
  assert.equal(r.res.status, 200);
  assert.equal(r.body.too_large, true);
  assert.equal(r.body.pairs_limit, PAIRS_CAP);
  assert.equal(r.body.reason, 'P1 has too many matching holdings (more than 40,000 pairs) — too many to compare here.');
  assert.deepEqual([r.body.new_positions, r.body.exited_positions, r.body.weight_changes], [[], [], []]);
  assert.equal(r.body.current_month, '2026-06');
  const diff = r.calls.find((c) => HEAVY.test(c.sql));
  assert.deepEqual(diff.params.slice(-2), [PAIRS_CAP + 1, PAIRS_CAP], 'binds the pairs cap + 1 and the cap');

  r = await get(worker, '/api/etf-overlap?a=P1&b=P2', envWith(FAN));
  assert.equal(r.body.too_large, true);
  assert.equal(r.body.error, r.body.reason, 'the live November page shows data.error');
  assert.equal(r.body.reason, 'P1 and P2 have too many matching holdings (more than 40,000 pairs) — too many to compare here.');
  assert.deepEqual([r.body.shared_holdings, r.body.country_overlap, r.body.overlap_pct, r.body.total_weight_a, r.body.total_weight_b], [[], [], 0, 0, 0]);

  r = await get(worker, '/api/etf-compare?symbols=P1,P2', envWith(FAN));
  assert.equal(r.body.too_large, true);
  assert.equal(r.body.pairs_limit, PAIRS_CAP);
  assert.match(r.body.reason, /^P1 and P2 have too many matching holdings \(more than 40,000 pairs\)/);
  assert.deepEqual(r.body.overlap_scores, [], 'the pair is not scored');
  assert.equal(r.body.etfs.length, 2, 'fund columns are still answered');
  // P0,P1,P2: P0–P2 at the cap is scored, P1–P2 over it is not, and the call carries the reason.
  r = await get(worker, '/api/etf-compare?symbols=P0,P1,P2', envWith(FAN));
  assert.equal(r.body.too_large, true);
  assert.deepEqual(r.body.overlap_scores.map((o) => `${o.ticker_a}-${o.ticker_b}`), ['P0-P1', 'P0-P2'], 'P0–P1 and P0–P2 (40,000 pairs each) scored; P1–P2 (40,001) not');
  assert.match(r.body.reason, /^P1 and P2 have too many matching holdings/);
});

test('S-4 a too-large month never builds the pairs (the gate checks the months first; CASE is lazy)', () => {
  const big = buildFixture(':memory:', { only: ['BIG'], extra: [{ ticker: 'BIG', series: 'S000088888', size: ROWS_CAP + 400, unscaled: true }] });
  // Make every BIG row the same NULL-CUSIP name: unguarded, pairs would be (20,001)² ≈ 4 × 10⁸.
  big.exec(`UPDATE fund_holdings_monthly SET cusip = NULL, security_name = 'SAME' WHERE ticker = 'BIG'`);
  const t0 = performance.now();
  const rows = big.prepare(I.CHANGES_SQL).all('S000088888', '2026-06', '2026-05', ROWS_CAP + 1, ROWS_CAP, PAIRS_CAP + 1, PAIRS_CAP);
  const ms = performance.now() - t0;
  const z = rows.find((r) => r.k === 'z');
  assert.deepEqual([z.a, z.b, z.d], [ROWS_CAP + 1, ROWS_CAP + 1, 0]);
  assert.equal(rows.length, 1, 'only the z row');
  assert.ok(ms < 5000, `${Math.round(ms)} ms (local): the pairs were not built`);
});

// ── S-5: too_large answers are cached, keyed by the caps ─────────────────────────────────────────────────────────────
test('S-5 too_large (pairs and month) is cached: the repeat is a hit, never charged; the caps are in the key', async () => {
  store.clear();
  const big = buildFixture(':memory:', { only: ['BIG'], extra: [{ ticker: 'BIG', series: 'S000088888', size: ROWS_CAP + 400, unscaled: true }] });
  for (const [db, p] of [[FAN, '/api/etf-changes?symbol=P1'], [FAN, '/api/etf-overlap?a=P1&b=P2'], [FAN, '/api/etf-compare?symbols=P1,P2'], [big, '/api/etf-changes?symbol=BIG']]) {
    const a = await get(worker, p, envWith(db));
    assert.equal(a.body.too_large, true, p);
    assert.equal(a.res.headers.get('x-diff-cache'), 'miss', p);
    assert.equal(a.res.headers.get('cache-control'), 'public, s-maxage=86400', p);
    const c = meterRow(db).c;
    const b = await get(worker, p, envWith(db));
    assert.equal(b.res.headers.get('x-diff-cache'), 'hit', p);
    assert.equal(b.text, a.text, p);
    assert.ok(!b.calls.some((x) => HEAVY.test(x.sql) || METER.test(x.sql)), `${p}: no compute, no meter`);
    assert.equal(meterRow(db).c, c, `${p}: a hit is never charged`);
  }
  assert.ok([...store.keys()].every((k) => k.startsWith('https://meridian-cache/etf-diff/d2/r20000p40000/')), [...store.keys()].join(' '));
  // A build with another cap has other keys: the cached too_large is not served by it.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'harden-cap-'));
  const alt = path.join(tmp, 'index.js');
  const text = fs.readFileSync(SRC, 'utf8');
  assert.match(text, /^const DIFF_MAX_PAIRS = 40000;/m);
  fs.writeFileSync(alt, text.replace(/^const DIFF_MAX_PAIRS = 40000;/m, 'const DIFF_MAX_PAIRS = 50000;'));
  const { worker: w2 } = await loadProxy(alt);
  const r = await get(w2, '/api/etf-changes?symbol=P1', envWith(FAN));
  assert.equal(r.res.headers.get('x-diff-cache'), 'miss', 'cap 50,000: a new key');
  assert.equal(r.body.too_large, undefined, 'and under that cap P1 is compared');
  assert.ok([...store.keys()].some((k) => k.includes('/r20000p50000/')));
  fs.rmSync(tmp, { recursive: true });
});

// ── S-1: daily call cap + minimum charge; meter writes per call ─────────────────────────────────────────────────────
test('S-1 minimum charge: a call that reads fewer rows is charged DIFF_MIN_CHARGE; more is charged as read', async () => {
  const db = buildFixture(':memory:', { scale: 0.02 });
  await atTime('2026-12-16T10:00:00Z', async () => {
    store.clear();
    await get(worker, '/api/etf-changes?symbol=BND', envWith(db, { rows: () => 7 }));
    assert.equal(meterRow(db).c, MIN);
    store.clear();
    await get(worker, '/api/etf-changes?symbol=BND', envWith(db, { rows: () => 4321 }));
    assert.equal(meterRow(db).c, MIN + 4321);
    assert.equal(meterRow(db).n, 2);
  });
});

test('S-1 a day from 0: admitted until the rows refuse (placeholders: min(cap, (budget − reserve) ÷ min charge + 1) = 201 calls); meter writes ≤ 2 per call, 0 per refusal, ≤ 2 × cap + 1 a day', async () => {
  const db = buildFixture(':memory:', { scale: 0.02 });
  await atTime('2026-12-16T10:00:00Z', async () => {
    const e = envWith(db, { rows: () => 1 });
    let admitted = 0, refused = null, maxPerCall = 0;
    const w0 = totalChanges(db);
    for (let i = 0; i < CALL_CAP + 5; i++) {
      store.clear();   // every call a miss
      const before = totalChanges(db);
      const r = await get(worker, '/api/etf-changes?symbol=SML', e);
      const wrote = totalChanges(db) - before;
      if (r.res.status === 200) { admitted++; maxPerCall = Math.max(maxPerCall, wrote); continue; }
      refused = r;
      assert.equal(wrote, 0, 'a refusal writes 0 meter rows');
      break;
    }
    assert.equal(admitted, Math.min(CALL_CAP, Math.floor((BUDGET - RESERVE) / MIN) + 1));
    assert.equal(maxPerCall, 2, 'claim + reconcile');
    assert.ok(totalChanges(db) - w0 <= 2 * CALL_CAP + 1, `${totalChanges(db) - w0} meter rows written ≤ 2 × cap + 1`);
    assert.equal(refused.res.status, 503);
    assert.equal(refused.body.error, 'exhausted');
    assert.deepEqual([meterRow(db).n, meterRow(db).c], [admitted, admitted * MIN]);
  });
});

test('S-1 call cap: the 250th uncached call of the UTC day is admitted, the 251st is exhausted although rows are left; the next day starts at 0', async () => {
  const db = buildFixture(':memory:', { scale: 0.02 });
  await atTime('2026-12-16T10:00:00Z', async () => {
    setMeter(db, { c: 0, n: CALL_CAP - 1, f: {} });
    store.clear();
    assert.equal((await get(worker, '/api/etf-changes?symbol=SML', envWith(db))).res.status, 200);
    assert.equal(meterRow(db).n, CALL_CAP);
    store.clear();
    const before = totalChanges(db);
    const r = await get(worker, '/api/etf-changes?symbol=SML', envWith(db));
    assert.equal(r.res.status, 503);
    assert.deepEqual(r.body, { ok: false, error: 'exhausted', resumesAt: '2026-12-17T00:00:00.000Z' });
    assert.ok(!r.calls.some((c) => HEAVY.test(c.sql)), 'nothing computed');
    assert.equal(totalChanges(db), before, 'nothing written');
    assert.ok(meterRow(db).c + RESERVE <= BUDGET, 'refused by the call cap, not by rows');
  });
  await atTime('2026-12-17T00:00:01Z', async () => {
    store.clear();
    assert.equal((await get(worker, '/api/etf-changes?symbol=SML', envWith(db))).res.status, 200);
    assert.equal(meterRow(db, 'diff_meter_2026-12-17').n, 1);
  });
});

test('S-1 a meter value without an integer call count is malformed → fail closed (503 before any heavy statement)', async () => {
  const db = buildFixture(':memory:', { scale: 0.02 });
  for (const bad of [{ c: 0, f: {} }, { c: 0, n: 'x', f: {} }, { c: 0, n: -1, f: {} }, { c: 0, n: 1.5, f: {} }]) {
    store.clear();
    setMeter(db, bad);
    const r = await get(worker, '/api/etf-overlap?a=BND&b=AGG', envWith(db));
    assert.equal(r.res.status, 503, JSON.stringify(bad));
    assert.match(r.body.error, /^busy: this view is unavailable/);
    assert.ok(!r.calls.some((c) => HEAVY.test(c.sql)));
  }
});

// ── S-2: admission committed + live + reserve ≤ budget ──────────────────────────────────────────────────────────────
test('S-2 admission boundary: committed + claims + reserve ≤ budget is admitted; one row more is refused (exhausted / busy)', async () => {
  const db = buildFixture(':memory:', { scale: 0.02 });
  await atTime('2026-12-16T10:00:00Z', async () => {
    const now = Date.now();
    const claims = (k) => Object.fromEntries(Array.from({ length: k }, (_, i) => [`q${i}`, [RESERVE, now + 60000]]));
    const cases = [
      [{ c: BUDGET - RESERVE, n: 0, f: {} }, 200],
      [{ c: BUDGET - RESERVE + 1, n: 0, f: {} }, 'exhausted'],
      [{ c: 0, n: 0, f: claims(4) }, 200],
      [{ c: 1, n: 0, f: claims(4) }, 'busy'],
      [{ c: BUDGET - 2 * RESERVE, n: 0, f: claims(1) }, 200],
      [{ c: BUDGET - 2 * RESERVE + 1, n: 0, f: claims(1) }, 'busy'],
    ];
    for (const [v, want] of cases) {
      store.clear();
      setMeter(db, v);
      const r = await get(worker, '/api/etf-changes?symbol=BND', envWith(db, { rows: () => 10 }));
      if (want === 200) assert.equal(r.res.status, 200, JSON.stringify(v));
      else {
        assert.equal(r.res.status, 503, JSON.stringify(v));
        assert.equal(r.body.error, want, JSON.stringify(v));
        assert.ok(!r.calls.some((c) => HEAVY.test(c.sql)));
      }
    }
  });
});

// ── S-3: compute + reconcile under ctx.waitUntil; expired claims charged ────────────────────────────────────────────
test('S-3 compute + reconcile are handed to ctx.waitUntil before the compute finishes', async () => {
  const db = buildFixture(':memory:', { scale: 0.02 });
  store.clear();
  let release;
  const held = new Promise((r) => { release = r; });
  const waits = [];
  const e = envWith(db, { rows: () => 3000, gate: () => held });
  const p = worker.fetch(new Request('https://proxy.test/api/etf-changes?symbol=BND'), e.env, { waitUntil(x) { waits.push(x); } });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(waits.length, 1, 'registered while the compute is still running');
  release();
  await Promise.all(waits);
  assert.deepEqual(meterRow(db), { c: 3000, n: 1, f: {} }, 'reconciled inside the waitUntil promise');
  assert.equal((await p).status, 200);
});

test('S-3 a claim never reconciled is charged its reserve by the next claim; a late reconcile adds only rows above the reserve', async () => {
  for (const [actual, add] of [[50000, 0], [130000, 30000]]) {
    const db = buildFixture(':memory:', { scale: 0.02 });
    store.clear();
    const T = Date.parse('2026-12-16T10:00:00Z');
    let release, slow;
    const held = new Promise((r) => { release = r; });
    await atTime('2026-12-16T10:00:00Z', async () => {
      slow = get(worker, '/api/etf-changes?symbol=BND', envWith(db, { rows: () => actual, gate: () => held }));
      await new Promise((r) => setTimeout(r, 10));
    });
    const K = 'diff_meter_2026-12-16';
    assert.equal(Object.keys(meterRow(db, K).f).length, 1);
    await atTime(new Date(T + 121000).toISOString(), async () => {
      assert.equal((await get(worker, '/api/etf-overlap?a=BND&b=AGG', envWith(db, { rows: () => 5 }))).res.status, 200);
    });
    assert.deepEqual(meterRow(db, K), { c: RESERVE + MIN, n: 2, f: {} }, 'expired claim charged its reserve, not dropped');
    release();
    assert.equal((await slow).res.status, 200);
    assert.deepEqual(meterRow(db, K), { c: RESERVE + MIN + add, n: 2, f: {} }, `actual ${actual}: adds ${add}`);
  }
});
