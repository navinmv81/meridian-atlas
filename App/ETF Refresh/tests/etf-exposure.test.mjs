// MA-DEC-ETF.EXPOSURE (COST.CR X1) — /api/etf-exposure cached and bounded. MA-DEC-ETF.EXPOSURE2: metered miss
// budget (b′), CUSIP trend bound (F1), smart apostrophes (F2). MA-DEC-ETF.EXPOSURE3: reserve-before-compute meter
// (atomic claim, reconcile, busy/exhausted, stale-claim expiry, Sunday budget), cache generation x3 (x4 since MA-DEC-DIFF.BUILD). Runs the real src/index.js handler over
// node:sqlite (live index set) with an in-memory caches.default. No network, no D1.
//   node --test --no-warnings "App/ETF Refresh/tests/etf-exposure.test.mjs"
//   PROXY_SRC=<another index.js> runs the same checks against that copy (mutation check: daae367 must fail).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { makeDb, d1, stable, GOLDEN_QUERIES } from './fixtures/etf-exposure/fixture.mjs';
import { loadProxy } from './load-proxy.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = process.env.PROXY_SRC || path.join(HERE, '../src/index.js');
const { worker } = await loadProxy(SRC);   // MA-DEC-DIFF.BUILD: kill switches on for the feature checks (shipped default: off)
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
// EXPOSURE3: the meter row is JSON {c: committed rows, f: {claimId: [reserve, expiresAtMs]}}.
// MA-DEC-DIFF.SWITCHON W-3: it also carries n (admitted calls, capped at 250 a day) and each reconcile charges at least
// 2,000 rows, as the diff meter — this suite follows: meter values gain n, and rows below 2,000 are charged 2,000.
const todayKey = (ms = Date.now()) => `exposure_meter_${new Date(ms).toISOString().slice(0, 10)}`;
const meterRow = (db, key) => { const r = db.prepare(`SELECT value FROM holdings_pipeline_state WHERE key = ?`).get(key); return r ? JSON.parse(r.value) : null; };
const meter = (db, key) => { const v = meterRow(db, key); return v ? v.c : null; };
const setMeter = (db, key, v, f = {}, n = 0) => db.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(key, JSON.stringify({ c: v, n, f }));
const MIN_CHARGE = 2000, CALL_CAP = 250;   // W-3: EXPOSURE_MIN_CHARGE, EXPOSURE_DAILY_CALL_CAP (= the diff meter's)
// MA-DEC-EXP.SWITCHON (DML-1219-5): EXPOSURE_CLAIM_RESERVE 750,000 → 780,000 (≥ the computed full-search bound 771,186,
// MEASURE.E1D §4). Every check below that used the shipped reserve now uses RESERVE; stored claim values set by a test
// (qother, qdead) are data, not the constant, and are unchanged.
const RESERVE = 780000;
const budgetToday = () => (new Date().getUTCDay() === 0 ? 1000000 : 2500000);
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
  assert.equal(a.calls.length, 5, 'meter claim + P14 + alias + one exposure statement + meter reconcile');
  assert.match(a.res.headers.get('x-exposure-budget'), new RegExp(`^\\d+/${budgetToday()}$`));
  const b = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
  assert.equal(b.res.headers.get('x-exposure-cache'), 'hit');
  assert.equal(b.calls.length, 0, 'a hit never touches D1 (nor the meter)');
  assert.equal(b.res.headers.get('x-exposure-budget'), null, 'budget header on misses only');
  assert.equal(b.text, a.text);
  assert.equal(b.res.headers.get('content-type'), 'application/json');
  assert.equal(b.res.headers.get('access-control-allow-origin'), '*');
  const c1 = await get(db, '/api/etf-exposure?country=US&meta=fc');
  assert.equal(c1.calls.length, 4, 'meter claim + P14 + one exposure statement + meter reconcile');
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
  assert.ok([...store.keys()].every((k) => k.startsWith('https://meridian-cache/etf-exposure/x4/')), 'generation-scoped keys');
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
  // D1 down altogether: the meter claim fails first → 503 (fail closed), not computed.
  const broken = { DB: { prepare() { throw new Error('D1_ERROR: boom'); } } };
  r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: broken });
  assert.equal(r.res.status, 503);
  // Meter fine, the exposure statement fails → the route's 500, and the reserve is kept (EXPOSURE3).
  const half = makeDb();
  r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: { DB: failing(half, /fund_snapshot_monthly/) } });
  assert.equal(r.res.status, 500);
  assert.equal(meter(half, todayKey()), RESERVE, 'a failed compute keeps the reserve');
  assert.deepEqual(meterRow(half, todayKey()).f, {}, 'and its claim is gone');
  assert.equal(store.size, 0, 'neither the 400, the 503 nor the 500 was cached');
});

test('abuse guard: invalid input is refused before any D1 call and never keyed; real names pass', async () => {
  store.clear();
  const db = makeDb();
  const bad = ['stock=%25', 'stock=NV_IDIA', 'stock=%22NVIDIA%22', 'stock=NV%5CIDIA', `stock=${'A'.repeat(65)}`, `stock=${'A'.repeat(49)}`, 'stock=NV%01IDIA', 'stock=NV%7FIDIA',
               'stock=%3Cscript%3E', 'stock=NVIDIA%3B', 'country=USA', 'country=U', 'country=1A', 'country=U%25', 'country=%20%20'];
  for (const p of bad) {
    const r = await get(db, `/api/etf-exposure?${p}`);
    assert.equal(r.res.status, 400, p);
    assert.equal(r.calls.length, 0, `${p}: no D1 call`);
    assert.ok(typeof body(r).error === 'string');
  }
  assert.equal(store.size, 0);
  for (const s of ['AT%26T', "L'OREAL", 'BRK.B', 'NESTL%C3%89', '3M', 'C', 'S%26P%20500', 'A'.repeat(48)]) {
    const r = await get(db, `/api/etf-exposure?stock=${s}`);
    assert.equal(r.res.status, 200, s);
  }
  // limit: a negative value no longer means "no LIMIT"; the cap is 100.
  assert.deepEqual(body(await get(db, '/api/etf-exposure?stock=C&limit=-5')).etfs, []);
});

// MA-DEC-DIFF.HARDEN F1 (BUILD.REVIEW §3.4): D1 refuses a LIKE/GLOB pattern over 50 bytes and the route binds '%term%',
// so the term AS BOUND (normalised, upper-cased) and an alias's canonical_name are capped at 48 UTF-8 bytes. Over → plain
// 400 before the meter is claimed (no claim, nothing cached).
const meterCalls = (calls) => calls.filter((c) => /holdings_pipeline_state/.test(c.sql));
const likeParam = (calls) => calls.filter((c) => /LIKE \?2/.test(c.sql)).map((c) => c.params[1]);
test('F1: the stock term is capped at 48 UTF-8 bytes as bound — ASCII, 2-, 3- and 4-byte letters, and upper-casing that grows', async () => {
  const cases = [
    ['A'.repeat(48), 200], ['A'.repeat(49), 400],
    ['É'.repeat(24), 200], ['É'.repeat(25), 400], ['é'.repeat(25), 400],      // 2 bytes each (é → É)
    ['日'.repeat(16), 200], ['日'.repeat(17), 400],                            // 3 bytes each
    ['𝐀'.repeat(12), 200], ['𝐀'.repeat(13), 400],                            // 4 bytes each (U+1D400, a letter)
    ['ß'.repeat(24), 200], ['ß'.repeat(25), 400],                              // ß → SS: 25 → 50 bytes once upper-cased
    [`${'A'.repeat(46)} É`, 400], [`${'A'.repeat(45)} É`, 200],                // 45 + 1 + 2 = 48
  ];
  for (const [term, want] of cases) {
    store.clear();
    const db = makeDb();
    const calls = [];
    const r = await get(null, `/api/etf-exposure?stock=${encodeURIComponent(term)}`, { env: { DB: d1(db, calls) } });
    assert.equal(r.res.status, want, `${term} (${Buffer.byteLength(term.toUpperCase())} bytes upper-cased)`);
    if (want === 400) {
      assert.equal(calls.length, 0, `${term}: refused before any D1 call — no claim`);
      assert.match(body(r).error, /^Invalid stock: at most 48 characters/);
      assert.equal(store.size, 0);
      assert.equal(meterRow(db, todayKey()), null, 'no meter row');
    } else {
      const pats = likeParam(calls);
      assert.equal(pats.length, 1);
      assert.ok(Buffer.byteLength(pats[0]) <= 50, `${term}: bound pattern ${Buffer.byteLength(pats[0])} bytes`);
    }
  }
});

test('F1: an alias whose canonical_name is over 48 bytes is a plain 400 with no claim; at 48 bytes it binds a 50-byte pattern', async () => {
  store.clear();
  const db = makeDb();
  db.prepare(`INSERT INTO etf_aliases (alias, canonical_name) VALUES (?, ?), (?, ?), (?, ?)`)
    .run('LONGCO', 'A'.repeat(49), 'EDGECO', 'B'.repeat(48), 'WIDECO', 'É'.repeat(25));
  for (const [alias, want] of [['LONGCO', 400], ['WIDECO', 400], ['EDGECO', 200]]) {
    store.clear();
    const calls = [];
    const r = await get(null, `/api/etf-exposure?stock=${alias}`, { env: { DB: d1(db, calls) } });
    assert.equal(r.res.status, want, alias);
    if (want === 400) {
      assert.deepEqual(meterCalls(calls), [], `${alias}: the meter is never claimed`);
      assert.deepEqual(calls.map((c) => /FROM etf_aliases/.test(c.sql)), [true], `${alias}: only the alias look-up ran`);
      assert.match(body(r).error, /resolves to a name longer than 48 bytes/);
      assert.equal(store.size, 0, 'a 400 is never cached');
    } else {
      assert.equal(body(r).resolved_to, 'B'.repeat(48));
      assert.deepEqual(likeParam(calls).map((x) => Buffer.byteLength(x)), [50]);
    }
  }
  assert.equal(meterRow(db, todayKey())?.c ?? 0, meter(db, todayKey()) ?? 0);
  assert.ok(!Object.keys(meterRow(db, todayKey())?.f || {}).length, 'no claim left behind');
});

test('bounded: no statement of any variant scans fund_holdings_monthly or its indexes (local plan, live index set)', async () => {
  store.clear();
  const db = makeDb();
  const tables = new Set(['h', 'f', 't', 'x', 'y', 'z', 'c', 'fund_holdings_monthly']);
  // EXPOSURE3: `j VIRTUAL TABLE` is json_each over the meter row's own JSON (its few in-flight claims), not a table.
  const okScan = /^SCAN (s USING INDEX idx_snapshot_series|fund_snapshot_monthly USING COVERING INDEX idx_snapshot_series|lm|hit|agg|tk|tn|tc|tcn|cand|tr|g|\(subquery-\d+\)|CONSTANT ROW|j VIRTUAL TABLE INDEX \d+:)$/;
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

// ═══ MA-DEC-ETF.EXPOSURE2 → EXPOSURE3 (reserve before compute) ═════════════════════════════════════════════════════

const MON = '2026-12-07T10:00:00Z';   // Monday: budget 2.5M; 14 h to 00:00 UTC
const SUN = '2026-12-06T10:00:00Z';   // Sunday: budget 1.0M
const SAT = '2026-12-05T10:00:00Z';   // Saturday: budget 2.5M
const isClaim = (sql) => /json_group_object/.test(sql);
const isReconcile = (sql) => /json_remove/.test(sql);
// A D1 adapter whose exposure statement reports `rows` (number or function) as meta.rows_read and, if `gate` is
// given, waits on it before running — so tests can hold computes open while other requests claim.
function envWith(db, { rows, gate, calls = [], onClaim } = {}) {
  const real = d1(db, calls);
  const wrap = (s, sql) => ({
    bind: (...p) => wrap(s.bind(...p), sql),
    async all() {
      if (gate && /AS MATERIALIZED/.test(sql)) await gate();
      const x = await s.all();
      const n = typeof rows === 'function' ? rows() : rows;
      return { results: x.results, meta: { rows_read: n === undefined ? x.meta.rows_read : n } };
    },
    async first() { const x = await s.first(); if (onClaim && isClaim(sql)) onClaim(x); return x; },
    run: () => s.run(),
  });
  return { DB: { ...real, prepare: (sql) => wrap(real.prepare(sql), sql) } };
}
const totalChanges = (db) => db.prepare('SELECT total_changes() AS n').get().n;

test('meter: under budget, claim then reconcile to meta.rows_read; one row per day; key outside offset_/writes_today_', async () => {
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    const r = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
    assert.equal(r.res.status, 200);
    const key = todayKey();
    assert.equal(key, 'exposure_meter_2026-12-07');
    assert.ok(key < 'offset_' && key < 'writes_today_', 'outside rollback R0 (offset_) and the Ops writes_today_ range');
    const used1 = meter(db, key);
    const ex = r.calls.find((c) => c.sql.includes('hit AS MATERIALIZED'));
    assert.equal(used1, Math.max(MIN_CHARGE, db.prepare(ex.sql).all(...ex.params).length), 'committed = the statement\'s rows_read, at least the 2,000 minimum (W-3)');
    assert.equal(meterRow(db, key).n, 1, 'W-3: one admitted call counted');
    assert.deepEqual(meterRow(db, key).f, {}, 'the claim is reconciled away');
    assert.equal(r.res.headers.get('x-exposure-budget'), `${used1}/2500000`);
    // MA-DEC-DIFF.HARDEN F1: the alias look-up (one index seek) runs before the claim, so an over-long alias is refused
    // without a claim; it is the only statement before it.
    const firstMeter = r.calls.findIndex((c) => /holdings_pipeline_state/.test(c.sql));
    assert.ok(isClaim(r.calls[firstMeter].sql), 'the claim is the first meter call of a miss');
    assert.deepEqual(r.calls.slice(0, firstMeter).map((c) => /FROM etf_aliases/.test(c.sql)), [true], 'only the alias look-up precedes the claim');
    assert.ok(isReconcile(r.calls.at(-1).sql), 'the reconcile is the last');
    const r2 = await get(db, '/api/etf-exposure?country=US');
    const used2 = meter(db, key);
    assert.ok(used2 > used1, 'second miss adds to the same day key');
    assert.equal(r2.res.headers.get('x-exposure-budget'), `${used2}/2500000`);
    assert.equal(r2.calls.filter((c) => /holdings_pipeline_state/.test(c.sql)).length, 2, 'claim + reconcile per admitted miss');
    assert.equal(db.prepare(`SELECT COUNT(*) n FROM holdings_pipeline_state`).get().n, 1, 'one row per day');
  });
});

test('meter: meta.rows_read absent → the reserve (780,000) is kept', async () => {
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
  assert.equal(meter(db, todayKey()), RESERVE);
});

test('meter: reconcile below and above the reserve commits the actual rows (negative and positive adjustment)', async () => {
  for (const actual of [100000, 900000]) {
    store.clear();
    const db = makeDb();
    await atTime(MON, async () => {
      setMeter(db, todayKey(), 1000000);
      let during = null;
      const r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: envWith(db, { rows: actual, gate: async () => { during = meterRow(db, todayKey()); } }) });
      assert.equal(r.res.status, 200);
      assert.equal(during.c, 1000000, 'committed unchanged while computing');
      assert.deepEqual(Object.values(during.f).map((x) => x[0]), [RESERVE], 'one live claim of the reserve');
      assert.equal(Object.values(during.f)[0][1], Date.parse(MON) + 120000, 'expires 120 s after the claim');
      assert.deepEqual(meterRow(db, todayKey()), { c: 1000000 + actual, n: 1, f: {} });
      assert.equal(r.res.headers.get('x-exposure-budget'), `${1000000 + actual}/2500000`);
    });
  }
});

test('exhausted: committed ≥ budget → 503 {error:"exhausted", resumesAt} + Retry-After to 00:00 UTC; nothing computed, written or cached', async () => {
  for (const v of [2500000, 3400000]) {
    store.clear();
    const db = makeDb();
    await atTime('2026-12-07T21:00:00Z', async () => {
      setMeter(db, todayKey(), v);
      const before = totalChanges(db);
      const r = await get(db, '/api/etf-exposure?stock=NVIDIA&meta=fc');
      assert.equal(r.res.status, 503);
      assert.deepEqual(body(r), { ok: false, error: 'exhausted', resumesAt: '2026-12-08T00:00:00.000Z' });
      assert.equal(r.res.headers.get('retry-after'), '10800', '3 h to midnight');
      assert.equal(r.res.headers.get('cache-control'), 'no-store');
      assert.equal(r.res.headers.get('x-exposure-budget'), `${v}/2500000`);
      assert.equal(r.res.headers.get('access-control-allow-origin'), '*');
      assert.equal(r.calls.length, 3, 'alias look-up (F1) + the claim (refused) + one PK read to classify — no compute');
      assert.ok(isClaim(r.calls[1].sql));
      assert.equal(totalChanges(db), before, 'a refusal writes 0 rows');
      assert.deepEqual(meterRow(db, todayKey()), { c: v, n: 0, f: {} }, 'meter unchanged');
      assert.equal(store.size, 0, 'the 503 is not cached');
    });
  }
  // Just under: computes (overshoot bounded by one reserve), then the next miss is exhausted.
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    setMeter(db, todayKey(), 2499999);
    assert.equal((await get(db, '/api/etf-exposure?stock=NVIDIA')).res.status, 200);
    assert.ok(meter(db, todayKey()) > 2500000);
    const r = await get(db, '/api/etf-exposure?stock=APPLE');
    assert.equal(r.res.status, 503);
    assert.equal(body(r).error, 'exhausted', 'the next miss is refused as exhausted');
  });
});

test('busy: only in-flight claims stand in the way → 503 {error:"busy", retryAfterSec ≤ 10} + Retry-After ≤ 10; nothing written', async () => {
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    const now = Date.now();
    setMeter(db, todayKey(), 2000000, { qother: [750000, now + 60000] });
    const before = totalChanges(db);
    const r = await get(db, '/api/etf-exposure?stock=NVIDIA');
    assert.equal(r.res.status, 503);
    assert.deepEqual(body(r), { ok: false, error: 'busy', retryAfterSec: 5 });
    assert.equal(r.res.headers.get('retry-after'), '5');
    assert.ok(Number(r.res.headers.get('retry-after')) <= 10);
    assert.equal(r.res.headers.get('cache-control'), 'no-store');
    assert.equal(r.res.headers.get('x-exposure-budget'), '2000000/2500000');
    assert.equal(r.calls.length, 3, 'alias look-up (F1) + claim + classify read, no compute');
    assert.equal(totalChanges(db), before, 'a refusal writes 0 rows');
    assert.equal(store.size, 0);
    // The other search reconciles (say 200k): the retry is admitted.
    db.prepare(`UPDATE holdings_pipeline_state SET value = ? WHERE key = ?`).run(JSON.stringify({ c: 2200000, n: 1, f: {} }), todayKey());
    assert.equal((await get(db, '/api/etf-exposure?stock=NVIDIA')).res.status, 200);
  });
});

test('Sunday budget is 1.0M; Mon–Sat 2.5M (UTC weekday)', async () => {
  for (const [iso, budget] of [[SUN, 1000000], [SAT, 2500000], [MON, 2500000], ['2026-12-06T23:59:59Z', 1000000], ['2026-12-07T00:00:00Z', 2500000]]) {
    store.clear();
    const db = makeDb();
    await atTime(iso, async () => {
      setMeter(db, todayKey(), budget - 1);
      const ok = await get(db, '/api/etf-exposure?stock=NVIDIA');
      assert.equal(ok.res.status, 200, iso);
      assert.match(ok.res.headers.get('x-exposure-budget'), new RegExp(`/${budget}$`), iso);
      setMeter(db, todayKey(), budget);
      const no = await get(db, '/api/etf-exposure?stock=APPLE');
      assert.equal(no.res.status, 503, iso);
      assert.equal(body(no).error, 'exhausted', iso);
      assert.equal(no.res.headers.get('x-exposure-budget'), `${budget}/${budget}`, iso);
    });
  }
  // 1.0M on a Sunday is exhausted even though it would be fine on Saturday.
  store.clear();
  const db = makeDb();
  await atTime(SUN, async () => { setMeter(db, todayKey(), 1200000); assert.equal(body(await get(db, '/api/etf-exposure?stock=NVIDIA')).error, 'exhausted'); });
});

test('sequential misses are never refused while committed < budget', async () => {
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    const env = envWith(db, { rows: 300000 });
    const statuses = [];
    for (let i = 0; i < 12; i++) {
      const before = meter(db, todayKey()) ?? 0;
      const r = await get(null, `/api/etf-exposure?stock=SEQ${i}`, { env });
      statuses.push(r.res.status);
      assert.equal(r.res.status, before < 2500000 ? 200 : 503, `miss ${i} at ${before}`);
    }
    assert.deepEqual(statuses, [200, 200, 200, 200, 200, 200, 200, 200, 200, 503, 503, 503], '0 … 2.4M admitted; 2.7M exhausted');
  });
});

// N concurrent distinct misses; every admitted compute is held until all N claims have run.
async function burst(db, n, rows, start) {
  setMeter(db, todayKey(), start);
  let claims = 0, release;
  const gateP = new Promise((r) => { release = r; });
  const fallback = setTimeout(() => release(), 1000);   // a build without claims never reaches n: fail, don't hang
  gateP.then(() => clearTimeout(fallback));
  const env = envWith(db, { rows, gate: () => gateP, onClaim: () => { if (++claims === n) setTimeout(release, 0); } });
  const rs = await Promise.all(Array.from({ length: n }, (_, i) => get(null, `/api/etf-exposure?stock=BURST${start}X${i}`, { env })));
  return { statuses: rs.map((r) => r.res.status), errors: rs.map((r) => (r.res.status === 503 ? body(r).error : null)), end: meter(db, todayKey()) };
}

test('concurrency: the review\'s 10 parallel broad misses (720k each) from 1,499,999 — 2 admitted, the rest busy, end ≤ budget + one reserve', async () => {
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    const r = await burst(db, 10, 720000, 1499999);
    assert.equal(r.statuses.filter((s) => s === 200).length, 2, '⌈(2.5M − 1,499,999) / 780k⌉ = 2');
    assert.deepEqual(r.errors.filter(Boolean), Array(8).fill('busy'), 'refused while claims were in flight → busy');
    assert.equal(r.end, 1499999 + 2 * 720000, '2,939,999 (1e966fe: 8,699,999)');
    assert.ok(r.end <= 2500000 + RESERVE);
    assert.deepEqual(meterRow(db, todayKey()).f, {}, 'all claims reconciled');
    const after = await get(db, '/api/etf-exposure?stock=AFTERBURST');
    assert.equal(body(after).error, 'exhausted', 'once reconciled over budget → exhausted');
  });
});

test('concurrency: admitted ≤ ⌈(budget − committed)/reserve⌉ and total ≤ budget + one reserve, for any N and start', async () => {
  for (const n of [1, 3, 10, 25]) {
    for (const start of [0, 1000000, 2249999, 2499999, 2500000]) {
      store.clear();
      const db = makeDb();
      await atTime(MON, async () => {
        const r = await burst(db, n, RESERVE, start);
        const admitted = r.statuses.filter((s) => s === 200).length;
        const bound = Math.max(0, Math.ceil((2500000 - start) / RESERVE));
        assert.equal(admitted, Math.min(n, bound), `N=${n} start=${start}`);
        assert.ok(r.end <= Math.max(start, 2500000 + RESERVE), `N=${n} start=${start}: end ${r.end}`);
        assert.ok(r.statuses.every((s) => s === 200 || s === 503));
      });
    }
  }
  // Random actuals (≤ reserve) and random compute times, three overlapping waves: the bound still holds.
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    const env = envWith(db, { rows: () => Math.floor(rnd() * (RESERVE + 1)), gate: () => new Promise((r) => setTimeout(r, Math.floor(rnd() * 5))) });
    let admitted = 0;
    for (let w = 0; w < 3; w++) {
      const rs = await Promise.all(Array.from({ length: 20 }, (_, i) => get(null, `/api/etf-exposure?stock=WAVE${w}X${i}`, { env })));
      admitted += rs.filter((r) => r.res.status === 200).length;
      assert.ok(meter(db, todayKey()) <= 2500000 + RESERVE, `wave ${w}: ${meter(db, todayKey())}`);
    }
    assert.ok(admitted >= 4, `admitted ${admitted}`);
    assert.deepEqual(meterRow(db, todayKey()).f, {});
  });
});

// MA-DEC-DIFF.HARDEN S-3 (BUILD.REVIEW §4 "unreconciled claims are never charged"): a claim that expires unreconciled
// is CHARGED (its reserve added to committed by the next claim), never dropped; a late reconcile adds only rows above it.
test('S-3 stale claims are charged: live for 120 s (busy), then its reserve is committed by the next claim, not released', async () => {
  store.clear();
  const db = makeDb();
  const T = Date.parse(MON);
  // (a) 1.8M + a dead 750k claim: busy while live; once expired the reserve counts as committed → exhausted, not admitted.
  setMeter(db, 'exposure_meter_2026-12-07', 1800000, { qdead: [750000, T + 120000] });
  for (const [dt, want] of [[60000, 'busy'], [119999, 'busy'], [120000, 'exhausted'], [120001, 'exhausted']]) {
    store.clear();
    await atTime(new Date(T + dt).toISOString(), async () => {
      const r = await get(db, `/api/etf-exposure?stock=AFTER${dt}`);
      assert.equal(r.res.status, 503, `+${dt} ms`);
      assert.equal(body(r).error, want, `+${dt} ms`);
      assert.equal(r.res.headers.get('x-exposure-budget'), `${dt < 120000 ? 1800000 : 2550000}/2500000`, `+${dt} ms`);
    });
  }
  assert.deepEqual(meterRow(db, 'exposure_meter_2026-12-07'), { c: 1800000, n: 0, f: { qdead: [750000, T + 120000] } }, 'refusals write nothing');
  // (b) 1.0M + the dead claim: the next miss after expiry is admitted and charges the dead reserve in the same write.
  setMeter(db, 'exposure_meter_2026-12-07', 1000000, { qdead: [750000, T + 120000] });
  store.clear();
  await atTime(new Date(T + 120000).toISOString(), async () => {
    const r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: envWith(db, { rows: 1234 }) });
    assert.equal(r.res.status, 200);
    assert.deepEqual(meterRow(db, 'exposure_meter_2026-12-07'), { c: 1000000 + 750000 + MIN_CHARGE, n: 1, f: {} }, 'dead reserve charged, not released (1,234 rows → the 2,000 minimum, W-3)');
  });
});

test('S-3 a crashed compute is charged: the claim of a compute that never returns is committed once it expires', async () => {
  store.clear();
  const db = makeDb();
  const T = Date.parse(MON);
  setMeter(db, 'exposure_meter_2026-12-07', 1000000);
  await atTime(MON, async () => {
    get(null, '/api/etf-exposure?stock=CRASHED', { env: envWith(db, { gate: () => new Promise(() => {}) }) });
    await new Promise((r) => setTimeout(r, 5));
  });
  assert.equal(Object.keys(meterRow(db, 'exposure_meter_2026-12-07').f).length, 1, 'the dead claim is held');
  await atTime(new Date(T + 130000).toISOString(), async () => {
    assert.equal((await get(null, '/api/etf-exposure?stock=LATER', { env: envWith(db, { rows: 10 }) })).res.status, 200);
  });
  assert.deepEqual(meterRow(db, 'exposure_meter_2026-12-07'), { c: 1000000 + RESERVE + MIN_CHARGE, n: 2, f: {} });
});

test('S-3 a late reconcile of a charged claim adds only the rows above its reserve (no double charge)', async () => {
  for (const [actual, add] of [[100000, 0], [900000, 900000 - RESERVE]]) {
    store.clear();
    const db = makeDb();
    const T = Date.parse(MON);
    setMeter(db, 'exposure_meter_2026-12-07', 0);
    let release;
    const held = new Promise((r) => { release = r; });
    let slow;
    await atTime(MON, async () => {
      slow = get(null, '/api/etf-exposure?stock=SLOW', { env: envWith(db, { rows: actual, gate: () => held }) });
      await new Promise((r) => setTimeout(r, 5));
    });
    await atTime(new Date(T + 121000).toISOString(), async () => {
      assert.equal((await get(null, '/api/etf-exposure?stock=OTHER', { env: envWith(db, { rows: 5 }) })).res.status, 200);
    });
    assert.deepEqual(meterRow(db, 'exposure_meter_2026-12-07'), { c: RESERVE + MIN_CHARGE, n: 2, f: {} }, 'the expired claim was charged its reserve');
    release();
    assert.equal((await slow).res.status, 200);
    assert.deepEqual(meterRow(db, 'exposure_meter_2026-12-07'), { c: RESERVE + MIN_CHARGE + add, n: 2, f: {} }, `actual ${actual}: adds ${add}`);
  }
});

test('S-3 compute + reconcile are handed to ctx.waitUntil before the compute finishes (a client that leaves cannot stop the reconcile)', async () => {
  store.clear();
  const db = makeDb();
  let release;
  const held = new Promise((r) => { release = r; });
  const waits = [];
  const p = worker.fetch(new Request('https://proxy.test/api/etf-exposure?stock=NVIDIA'), envWith(db, { rows: 77, gate: () => held }),
                         { waitUntil(x) { waits.push(x); } });
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(waits.length, 1, 'the work promise is registered while the compute is still running');
  assert.equal(Object.keys(meterRow(db, todayKey()).f).length, 1, 'claim held');
  release();
  await Promise.all(waits);   // the runtime keeps this alive even if the response is never read
  assert.deepEqual(meterRow(db, todayKey()), { c: MIN_CHARGE, n: 1, f: {} }, 'reconciled inside the waitUntil promise (77 rows → the 2,000 minimum, W-3)');
  assert.equal((await p).status, 200);
});

test('fail closed: claim error, classify error and malformed meter values → 503 before any compute', async () => {
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    // Claim throws.
    let calls = [];
    let r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: { DB: failing(db, /json_group_object/, calls) } });
    assert.equal(r.res.status, 503);
    assert.match(body(r).error, /^busy: exposure search is unavailable/);
    assert.equal(r.res.headers.get('retry-after'), '60');
    assert.deepEqual(calls.map((c) => /FROM etf_aliases/.test(c.sql)), [true], 'nothing computed (only the F1 alias look-up ran)');
    // Claim refused, classify read throws.
    setMeter(db, todayKey(), 2600000);
    calls = [];
    r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: { DB: failing(db, /^SELECT value FROM holdings_pipeline_state/, calls) } });
    assert.equal(r.res.status, 503);
    assert.match(body(r).error, /^busy: exposure search is unavailable/);
    assert.equal(calls.length, 2, 'only the alias look-up (F1) and the (refused) claim ran');
    // Malformed stored values.
    for (const bad of ['abc', '', '123', 'null', '[]', '{"c":"x","f":{}}', '{"c":-5,"f":{}}', '{"c":1.5e7}', '{"f":{}}', '{"c":0,"f":"x"}', '{"c":0,"f":[1]}']) {
      db.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(todayKey(), bad);
      calls = [];
      r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: { DB: d1(db, calls) } });
      assert.equal(r.res.status, 503, `value ${JSON.stringify(bad)}`);
      assert.ok(!calls.some((c) => /AS MATERIALIZED/.test(c.sql)), `value ${JSON.stringify(bad)}: not computed`);
      if (bad !== '{"c":1.5e7}') assert.match(body(r).error, /^busy: exposure search is unavailable/, `value ${JSON.stringify(bad)}`);
    }
    assert.equal(store.size, 0);
  });
});

test('a cache hit is served even when over budget or when the meter cannot be read', async () => {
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
  assert.deepEqual(calls.map((c) => /FROM etf_aliases/.test(c.sql)), [true], 'nothing computed (only the F1 alias look-up ran)');
  assert.equal(store.size, 1, 'only the earlier 200 is cached');
});

test('reconcile failure: 503, nothing served or cached; this isolate refuses misses until 00:00 UTC, then recovers', async () => {
  store.clear();
  const db = makeDb();
  await atTime('2026-01-10T12:00:00Z', async () => {
    const r = await get(null, '/api/etf-exposure?stock=NVIDIA', { env: { DB: failing(db, /json_remove/) } });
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
    assert.ok(meter(db, 'exposure_meter_2026-01-11') > 0);
  });
});

test('day rollover: a new UTC day uses a new key, so yesterday\'s exhausted budget no longer applies', async () => {
  store.clear();
  const db = makeDb();
  await atTime('2026-03-01T23:59:59Z', async () => {   // a Sunday (1.0M)
    setMeter(db, 'exposure_meter_2026-03-01', 1600000);
    const r = await get(db, '/api/etf-exposure?stock=NVIDIA');
    assert.equal(r.res.status, 503);
    assert.equal(body(r).error, 'exhausted');
    assert.equal(body(r).resumesAt, '2026-03-02T00:00:00.000Z');
    assert.equal(r.res.headers.get('retry-after'), '1');
  });
  await atTime('2026-03-02T00:00:01Z', async () => {
    const r = await get(db, '/api/etf-exposure?stock=NVIDIA');
    assert.equal(r.res.status, 200);
    const used = meter(db, 'exposure_meter_2026-03-02');
    assert.equal(used, MIN_CHARGE, 'a fresh day: one small search, charged the 2,000 minimum (W-3)');
    assert.equal(r.res.headers.get('x-exposure-budget'), `${used}/2500000`);
  });
  assert.equal(meter(db, 'exposure_meter_2026-03-01'), 1600000, 'yesterday untouched');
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
  assert.deepEqual([...store.keys()], ["https://meridian-cache/etf-exposure/x4/stock/L'OREAL/50/plain"]);
  for (const s of ["L'OREAL", 'l‘oreal', 'LʼOREAL']) {
    const r = await get(db, `/api/etf-exposure?stock=${encodeURIComponent(s)}`);
    assert.equal(r.res.headers.get('x-exposure-cache'), 'hit', s);
  }
  const o = await get(db, `/api/etf-exposure?stock=${encodeURIComponent('O’REILLY')}`);
  assert.equal(o.res.status, 200);
  assert.equal(body(o).query, "O'REILLY");
  assert.ok(store.has("https://meridian-cache/etf-exposure/x4/stock/O'REILLY/50/plain"));
  assert.equal(store.size, 2);
  // Other typographic quotes stay refused.
  assert.equal((await get(db, `/api/etf-exposure?stock=${encodeURIComponent('“NVIDIA”')}`)).res.status, 400);
});

// ── MA-DEC-DIFF.SWITCHON W-3 (HARDEN.REVIEW §8 C): the exposure meter's call cap and minimum charge ──────────────────
test('W-3 exposure call cap: the 250th uncached search of the UTC day is admitted, the 251st is exhausted although rows are left; nothing written', async () => {
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    setMeter(db, todayKey(), 0, {}, CALL_CAP - 1);
    assert.equal((await get(db, '/api/etf-exposure?stock=NVIDIA')).res.status, 200);
    assert.equal(meterRow(db, todayKey()).n, CALL_CAP);
    const before = totalChanges(db);
    const r = await get(db, '/api/etf-exposure?stock=APPLE');
    assert.equal(r.res.status, 503);
    assert.deepEqual(body(r), { ok: false, error: 'exhausted', resumesAt: '2026-12-08T00:00:00.000Z' });
    assert.ok(!r.calls.some((c) => c.sql.includes('hit AS MATERIALIZED')), 'nothing computed');
    assert.equal(totalChanges(db), before, 'a refusal writes 0 rows');
    assert.ok(meterRow(db, todayKey()).c + RESERVE < 2500000, 'refused by the call cap, not by rows');
  });
});

test('W-3 exposure minimum charge, and a day from 0: ≤ 2 meter writes per search, so ≤ 2 × 250 + 1 a day', async () => {
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    const env = envWith(db, { rows: 3 });
    const w0 = totalChanges(db);
    let admitted = 0;
    for (let i = 0; i < CALL_CAP + 3; i++) {
      store.clear();
      const r = await get(null, `/api/etf-exposure?stock=CAP${i}`, { env });
      if (r.res.status === 200) { admitted++; continue; }
      assert.equal(body(r).error, 'exhausted');
    }
    assert.equal(admitted, CALL_CAP, 'the cap binds: 250 × 2,000 = 500,000 < the 2.5M budget');
    assert.deepEqual(meterRow(db, todayKey()), { c: CALL_CAP * MIN_CHARGE, n: CALL_CAP, f: {} }, '3 rows read → 2,000 charged each');
    assert.ok(totalChanges(db) - w0 <= 2 * CALL_CAP + 1, `${totalChanges(db) - w0} meter rows written`);
  });
});

test('W-3 a meter value without an integer call count is malformed → fail closed (503 before any compute)', async () => {
  store.clear();
  const db = makeDb();
  await atTime(MON, async () => {
    db.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(todayKey(), JSON.stringify({ c: 0, f: {} }));
    const r = await get(db, '/api/etf-exposure?stock=NVIDIA');
    assert.equal(r.res.status, 503);
    assert.match(body(r).error, /^busy: exposure search is unavailable/);
    assert.ok(!r.calls.some((c) => c.sql.includes('hit AS MATERIALIZED')));
  });
});

// MA-DEC-EXP.SWITCHON (DML-1219-5) — reserve 780,000. The exposure admission rule (EXPOSURE_CLAIM_SQL, ?6 = the day's
// budget) is: admit iff committed + every standing claim < budget. The new claim's own reserve is NOT added (unlike the
// diff meter's S-2 bound, budget − reserve + 1), so no "reserve ≤ budget ÷ 2" rule applies and the first search of a day
// is admitted on Sunday too (780,000 ≤ 1,000,000 is not needed for that, but holds). The day's total stays ≤ budget +
// one reserve whenever each search reads ≤ the reserve (the computed bound 771,186 does).
test('EXP.SWITCHON: the shipped reserve is 780,000, ≥ the computed bound 771,186 and ≤ both daily budgets', () => {
  const text = fs.readFileSync(SRC, 'utf8');
  assert.match(text, /^const EXPOSURE_CLAIM_RESERVE = 780000;/m);
  assert.ok(RESERVE >= 771186 && RESERVE <= 1000000 && RESERVE <= 2500000);
});

test('EXP.SWITCHON reserve boundaries: committed budget − 1 is admitted (claim = 780,000), committed = budget is exhausted — Sunday and Mon–Sat', async () => {
  for (const [iso, budget] of [[SUN, 1000000], [SAT, 2500000], [MON, 2500000]]) {
    for (const [start, want] of [[budget - 1, 200], [budget, 503]]) {
      store.clear();
      const db = makeDb();
      await atTime(iso, async () => {
        setMeter(db, todayKey(), start);
        let during = null;
        const r = await get(null, `/api/etf-exposure?stock=EDGE${start}`, { env: envWith(db, { rows: 248515, gate: async () => { during = meterRow(db, todayKey()); } }) });
        assert.equal(r.res.status, want, `${iso} start ${start}`);
        if (want === 200) {
          assert.deepEqual(Object.values(during.f).map((x) => x[0]), [RESERVE], `${iso}: the claim holds the 780,000 reserve`);
          assert.equal(meter(db, todayKey()), start + 248515, `${iso}: reconciled to the measured rows`);
          assert.ok(meter(db, todayKey()) <= budget + RESERVE, `${iso}: ≤ budget + one reserve`);
        } else {
          assert.equal(body(r).error, 'exhausted', `${iso} start ${start}`);
          assert.ok(!r.calls.some((c) => c.sql.includes('hit AS MATERIALIZED')), 'nothing computed');
        }
      });
    }
  }
});

test('EXP.SWITCHON in flight: a live 780,000 claim with 0 committed still admits a second search on Sunday (780,000 < 1,000,000); two live claims (1,560,000) → busy', async () => {
  store.clear();
  const db = makeDb();
  await atTime(SUN, async () => {
    const now = Date.now();
    setMeter(db, todayKey(), 0, { qa: [RESERVE, now + 60000] });
    assert.equal((await get(null, '/api/etf-exposure?stock=SECOND', { env: envWith(db, { rows: 248515 }) })).res.status, 200);
    setMeter(db, todayKey(), 0, { qa: [RESERVE, now + 60000], qb: [RESERVE, now + 60000] });
    const r = await get(db, '/api/etf-exposure?stock=THIRD');
    assert.equal(r.res.status, 503);
    assert.equal(body(r).error, 'busy');
  });
});

test('EXP.SWITCHON arithmetic: one-at-a-time searches of the measured 248,515 rows — Sunday admits 5, Mon–Sat admits 11, then exhausted', async () => {
  for (const [iso, budget, want] of [[SUN, 1000000, 5], [MON, 2500000, 11]]) {
    store.clear();
    const db = makeDb();
    await atTime(iso, async () => {
      let admitted = 0;
      for (let i = 0; i < 20; i++) {
        const r = await get(null, `/api/etf-exposure?stock=SEQ${i}`, { env: envWith(db, { rows: 248515 }) });
        if (r.res.status !== 200) { assert.equal(body(r).error, 'exhausted'); break; }
        admitted++;
      }
      assert.equal(admitted, want, iso);
      assert.equal(admitted, Math.ceil(budget / 248515), `${iso}: admitted while committed < budget`);
      assert.equal(meter(db, todayKey()), want * 248515);
      assert.ok(meter(db, todayKey()) <= budget + RESERVE);
    });
  }
});
