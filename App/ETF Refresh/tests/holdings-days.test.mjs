// MA-DEC-HLD.DAYS tests — node --test --no-warnings "App/ETF Refresh/tests/holdings-days.test.mjs"
// Per-weekday write limits, the guard at the limit, tiering (top funds first) with full-pass coverage, the cron line,
// and the back-fill's skip days. Real runHoldingsPipeline() against a recording D1 over node:sqlite and a stubbed
// fetch (EFTS + primary_doc.xml). Nothing here talks to Cloudflare or SEC.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRecordingD1 } from '../uit/lib/recording-d1.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PIPELINE = process.env.PIPELINE_SRC || path.join(HERE, '../src/holdings-pipeline.js');
const P = await import(pathToFileURL(PIPELINE).href);

const at = (iso) => new Date(iso);
const SUN = at('2026-12-20T04:00:00Z'), MON = at('2026-12-21T04:00:00Z'), TUE = at('2026-12-22T04:00:00Z'),
      WED = at('2026-12-23T04:00:00Z'), THU = at('2026-12-24T04:00:00Z'), FRI = at('2026-12-25T04:00:00Z'),
      SAT = at('2026-12-26T04:00:00Z');
const counterKey = (now) => 'writes_today_' + now.toISOString().slice(0, 10);

const SCHEMA = `
CREATE TABLE etf_master (ticker TEXT PRIMARY KEY, name TEXT, cik TEXT, series_id TEXT, has_nport INTEGER DEFAULT 1,
  net_assets REAL, coverage_status TEXT DEFAULT 'deep', coverage_depth INTEGER);
CREATE TABLE holdings_pipeline_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE fund_snapshot_monthly (series_id TEXT NOT NULL, report_month TEXT NOT NULL, ticker TEXT, net_assets REAL, total_assets REAL,
  total_liabilities REAL, holdings_count INTEGER, monthly_return_1 REAL, monthly_return_2 REAL, monthly_return_3 REAL,
  derivatives_flag INTEGER DEFAULT 0, securities_lending_flag INTEGER DEFAULT 0, filing_date TEXT, period_end TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (series_id, report_month));
CREATE INDEX idx_snapshot_series ON fund_snapshot_monthly(series_id);
CREATE TABLE fund_holdings_monthly (id INTEGER PRIMARY KEY AUTOINCREMENT, series_id TEXT NOT NULL, report_month TEXT NOT NULL, ticker TEXT,
  security_name TEXT, cusip TEXT, isin TEXT, security_ticker TEXT, position_value REAL, weight_pct REAL, shares REAL, asset_cat TEXT,
  issuer_country TEXT, is_restricted INTEGER DEFAULT 0, snapshot_status TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX idx_holdings_series_month ON fund_holdings_monthly(series_id, report_month);`;

// funds: [{ticker, rows, na (etf_master.net_assets; null allowed), stored: 'YYYY-MM' | null (a complete stored month,
// header with net_assets hna), filings: ['YYYY-MM', …] (EFTS hits, newest decides; default ['2026-09'])}].
function world(funds) {
  const d1 = createRecordingD1();
  d1.backing.exec(SCHEMA);
  const filings = new Map(), efts = new Map(), rowsOf = new Map();
  for (const f of funds) {
    f.series = `S${f.ticker.padEnd(9, '0')}`;
    rowsOf.set(f.series, f.rows ?? 3);
    d1.backing.prepare(`INSERT INTO etf_master (ticker, name, cik, series_id, net_assets) VALUES (?, ?, '1000', ?, ?)`)
      .run(f.ticker, f.ticker, f.series, f.na === undefined ? null : f.na);
    if (f.stored) {
      const n = 2;
      d1.backing.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, net_assets, holdings_count) VALUES (?, ?, ?, ?, ?)`)
        .run(f.series, f.stored, f.ticker, f.hna ?? null, n);
      for (let i = 0; i < n; i++) d1.backing.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, snapshot_status) VALUES (?, ?, ?, 'complete')`).run(f.series, f.stored, f.ticker);
    }
    const hits = (f.filings || ['2026-09']).map((m) => {
      const adsh = `0000001000-26-${f.series}-${m}`.replace(/[^0-9A-Z-]/gi, '');
      filings.set(adsh.replace(/-/g, ''), f.series);
      return { _source: { adsh, file_date: `${m}-28`, period_ending: `${m}-30`, ciks: ['0000001000'] } };
    });
    efts.set(f.series, hits);
  }
  const calls = [];
  const fetchStub = async (url) => {
    url = String(url);
    if (url.startsWith('https://efts.sec.gov/')) {
      const series = decodeURIComponent(url).match(/q="([^"]+)"/)[1];
      calls.push({ kind: 'efts', series });
      return { ok: true, status: 200, json: async () => ({ hits: { hits: structuredClone(efts.get(series) || []) } }) };
    }
    const series = filings.get(url.split('/').at(-2));
    calls.push({ kind: 'xml', series });
    if (!series) return { ok: false, status: 404, text: async () => '' };
    const rows = Array.from({ length: rowsOf.get(series) }, (_, i) =>
      `<invstOrSec><name>Sec ${i}</name><cusip>${String(i).padStart(9, '0')}</cusip><balance>1</balance><valUSD>1</valUSD><pctVal>0.1</pctVal></invstOrSec>`).join('');
    return { ok: true, status: 200, text: async () => `<edgarSubmission><genInfo><seriesId>${series}</seriesId></genInfo><fundInfo><netAssets>900000000</netAssets></fundInfo><invstOrSecs>${rows}</invstOrSecs></edgarSubmission>` };
  };
  const state = () => Object.fromEntries(d1.backing.prepare(`SELECT key, value FROM holdings_pipeline_state`).all().map(r => [r.key, r.value]));
  const set = (k, v) => d1.backing.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(k, String(v));
  const newest = (series) => d1.backing.prepare(`SELECT MAX(report_month) m FROM fund_snapshot_monthly WHERE series_id = ?`).get(series).m;
  async function run(now, opts = {}) {
    const realFetch = globalThis.fetch, realTimeout = globalThis.setTimeout, realLog = console.log, realErr = console.error;
    const from = calls.length;
    globalThis.fetch = fetchStub; globalThis.setTimeout = (fn) => { fn(); return 0; };
    console.log = () => {}; console.error = () => {};
    try {
      const r = await P.runHoldingsPipeline({ DB: opts.db || d1 }, { now, ...opts });
      return { r, efts: calls.slice(from).filter(c => c.kind === 'efts').map(c => c.series), fetches: calls.length - from };
    } finally { globalThis.fetch = realFetch; globalThis.setTimeout = realTimeout; console.log = realLog; console.error = realErr; }
  }
  return { d1, run, state, set, newest };
}
const S = (t) => `S${t.padEnd(9, '0')}`;

// ── item 2: per-UTC-weekday limits ─────────────────────────────────────────────────────────────────────────────
// MA-DEC-PREFLIGHT R2: the non-cron days (Mon/Tue/Thu/Sat, manual /run only) are 15,000 (DAYS.REVIEW Q1).
test('DAYS (1) limit by UTC weekday: Sun 80,000; Wed/Fri 55,000; other days 15,000 (manual /run only, PREFLIGHT R2)', () => {
  assert.deepEqual([SUN, MON, TUE, WED, THU, FRI, SAT].map(d => P.dailyWriteLimit(d)), [80000, 15000, 15000, 55000, 15000, 55000, 15000]);
  assert.equal(P.dailyWriteLimit(at('2026-12-23T00:30:00+02:00')), 15000, 'UTC decides: Tue 22:30Z is Tuesday');
  assert.equal(P.dailyWriteLimit(at('2026-12-19T23:59:59Z')), 15000, 'Saturday 23:59:59Z');
  // Tue/Thu/Sat: the exposure back-fill can write ≈ 75k the guard does not see, others ≈ 6.3k, overshoot ≤ 2.5k.
  for (const d of [TUE, THU, SAT]) assert.ok(P.dailyWriteLimit(d) + 75000 + 6300 + 2500 < 100000, `expbf day ${d.toISOString()}`);
  for (const d of [MON, TUE, THU, SAT]) assert.equal(P.dailyWriteLimit(d), 15000);
  assert.equal(P.dailyWriteLimit(at('2026-12-20T00:00:00Z')), 80000, 'Sunday from 00:00Z');
  assert.ok(Object.isFrozen(P.DAILY_WRITE_LIMITS));
  for (const l of P.DAILY_WRITE_LIMITS) assert.ok(l + 2000 <= 82000 && (l === 80000 || l + 2000 <= 58000), `limit ${l} + overshoot`);
});

test('DAYS (2) guard at the day limit: Wed stops at 55,000 where Sunday would run; the counter key is the run day', async () => {
  for (const [now, limit] of [[WED, 55000], [FRI, 55000], [SUN, 80000]]) {
    const w = world([{ ticker: 'AAA' }, { ticker: 'BBB' }]);
    w.set(counterKey(now), limit);
    const { r, efts } = await w.run(now);
    assert.equal(r.skipped, 'budget', now.toISOString()); assert.equal(r.limit, limit); assert.equal(efts.length, 0);
    assert.equal(P.holdingsEvent(r)[1].detail.metrics.write_limit, limit);
  }
  // 60,000 already written today (e.g. entities-seed on a Monday, or an earlier run): over Wednesday's limit, under Sunday's.
  let w = world([{ ticker: 'AAA' }]);
  w.set(counterKey(WED), 60000);
  assert.equal((await w.run(WED)).r.skipped, 'budget');
  w = world([{ ticker: 'AAA' }]);
  w.set(counterKey(SUN), 60000);
  const s = await w.run(SUN);
  assert.equal(s.r.skipped, undefined); assert.deepEqual(s.efts, [S('AAA')]);
  assert.equal(+w.state()[counterKey(SUN)], 60000 + 3 + 1, 'writes counted on the run day\'s key (3 rows + header)');
  // Mid-run: the next fund does not start once Wednesday's limit is reached.
  w = world([{ ticker: 'AAA', rows: 10 }, { ticker: 'BBB', rows: 10 }]);
  w.set(counterKey(WED), 55000 - 11);
  const m = await w.run(WED);
  assert.deepEqual(m.efts, [S('AAA')]);
  assert.equal(w.state().etf_cursor_series, S('BBB'), 'cursor stays on the fund not started');
  assert.ok(+w.state()[counterKey(WED)] >= 55000);
});

test('DAYS (3) mid-fund: Wednesday stops a big fund at the 55,000 limit and resumes it next run (no new fund started)', async () => {
  const w = world([{ ticker: 'BIG', rows: 900 }, { ticker: 'NXT' }]);
  w.set(counterKey(WED), 55000 - 450);                 // room for ~4–5 batches of 100
  const { r, efts } = await w.run(WED);
  assert.deepEqual(efts, [S('BIG')]);
  assert.equal(r.held, 'BIG');
  const key = w.state()['offset_BIG_2026-09'];
  assert.ok(+key >= 400 && +key < 900, `resume key ${key}`);
  assert.ok(+w.state()[counterKey(WED)] < 55000 + 100 + 1, 'overshoot ≤ one batch');
  const n = await w.run(FRI);                          // a new day: fresh counter
  assert.deepEqual(n.efts, [S('BIG'), S('NXT')]);
  assert.equal(w.newest(S('BIG')), '2026-09');
});

// ── item 5: tiering ────────────────────────────────────────────────────────────────────────────────────────────
test('DAYS (4) tier: due top funds first, largest first (NULL net_assets → header net_assets), then the cursor; not-due and never-stored funds left to the cursor', async () => {
  const fs_ = [];
  // 60 funds. Cursor order = etf_master.net_assets DESC NULLS LAST. T05 and T07 have NULL etf_master.net_assets but a big
  // header net_assets, so they rank inside the tier although the cursor reaches them last.
  for (let i = 0; i < 60; i++) {
    const t = `T${String(i).padStart(2, '0')}`;
    const f = { ticker: t, na: 1e12 - i * 1e9, stored: '2026-06', hna: 1, filings: ['2026-06', '2026-09'] };
    if (i === 5 || i === 7) { f.na = null; f.hna = 2e12 - i; }
    if (i === 2) f.stored = '2026-09';                 // current: not due
    if (i === 3) f.stored = null;                      // never stored: left to the cursor
    fs_.push(f);
  }
  const w = world(fs_);
  const due = P.tierDue(w.d1.backing.prepare(`SELECT ticker, series_id, net_assets FROM etf_master ORDER BY net_assets DESC NULLS LAST`).all(),
    w.d1.backing.prepare(`SELECT series_id, MAX(report_month) AS m, net_assets AS na FROM fund_snapshot_monthly GROUP BY series_id`).all(),
    { c: {}, h: null }, SUN).map(e => e.ticker);
  assert.deepEqual(due, ['T05', 'T07', 'T00', 'T01', 'T04', 'T06', 'T08', 'T09', 'T10', 'T11'], 'header net_assets fallback ranks T05/T07 first; T02 not due; T03 never stored');
  const { r, efts } = await w.run(SUN);
  assert.deepEqual(r.tier, due);
  assert.deepEqual(efts.slice(0, 10), due.map(S), 'tier first');
  // Cursor phase: from position 0, passing the tier funds this run finished, starting new funds up to 20 visits in all.
  const cursorStarted = efts.slice(10);
  assert.deepEqual(cursorStarted, ['T02', 'T03', 'T12', 'T13', 'T14', 'T15', 'T16', 'T17', 'T18', 'T19'].map(S));
  assert.equal(efts.length, 20, 'PIPELINE_BATCH_SIZE funds in all: the fetch bound is unchanged');
  assert.equal(w.state().etf_cursor_series, S('T20'), 'positions 0–17 moved past: T00–T19 less T05/T07, which have NULL net_assets and sort last in the cursor order');
  assert.ok(P.holdingsEvent(r)[1].detail.tier.length === 10);
  assert.ok(new TextEncoder().encode(JSON.stringify(P.holdingsEvent(r)[1].detail)).length <= 2048, 'detail ≤ 2 KB with tier');
  assert.equal(P.holdingsEvent(r)[1].items_progressed, 20); assert.equal(P.holdingsEvent(r)[1].cursor.after, '18');
  const st = JSON.parse(w.state().etf_tier_state);
  for (const t of due) assert.equal(st.c[S(t)], '2026-12-20');
  assert.equal(st.h, null);
  for (const t of due) assert.equal(w.newest(S(t)), '2026-09');
});

test('DAYS (5) tier: a pass still visits every fund; a checked tier fund is not re-visited by the tier within 7 days; due again after', async () => {
  const fs_ = Array.from({ length: 60 }, (_, i) => ({ ticker: `T${String(i).padStart(2, '0')}`, na: 1e12 - i * 1e9, stored: '2026-06', filings: ['2026-06'] }));
  const w = world(fs_);                                // every fund due, but nothing newer on EDGAR (late filings)
  const seen = new Set();
  const days = [SUN, WED, FRI, at('2026-12-27T04:00:00Z'), at('2026-12-30T04:00:00Z')];
  const perRun = [];
  for (const d of days) {
    const { r, efts } = await w.run(d);
    efts.forEach(s => seen.add(s));
    perRun.push({ tier: r.tier.length, efts: efts.length, complete: r.complete });
    if (r.complete) break;
  }
  assert.equal(seen.size, 60, 'every fund visited in the pass');
  assert.deepEqual(perRun.map(x => x.tier).slice(0, 3), [10, 10, 10], 'Sun/Wed/Fri: 10 tier funds each (30 of the 50)');
  assert.ok(perRun.some(x => x.complete), 'the pass completes');
  // Within 7 days the tier does not re-check the first ten.
  const st = JSON.parse(w.state().etf_tier_state);
  assert.equal(st.c[S('T00')], '2026-12-20');
  const again = P.tierDue(fs_.map(f => ({ ticker: f.ticker, series_id: f.series, net_assets: f.na })), fs_.map(f => ({ series_id: f.series, m: '2026-06', na: null })),
    { c: st.c, h: null }, at('2026-12-26T23:59:00Z')).map(e => e.ticker);
  assert.ok(!again.includes('T00'), 'T00 checked 20 Dec: not due for the tier on 26 Dec');
  const later = P.tierDue(fs_.map(f => ({ ticker: f.ticker, series_id: f.series, net_assets: f.na })), fs_.map(f => ({ series_id: f.series, m: '2026-06', na: null })),
    { c: st.c, h: null }, at('2026-12-27T04:00:00Z')).map(e => e.ticker);
  assert.equal(later[0], 'T00', 'due again 7 days after the check');
});

test('DAYS (6) tier hold: a partial tier fund ends the run, keeps the cursor where it was, and is resumed first next run', async () => {
  const fs_ = [{ ticker: 'C00', na: 5e9, stored: null }, { ticker: 'C01', na: 4e9, stored: null }];
  fs_.push({ ticker: 'BIG', na: null, hna: 9e12, stored: '2026-06', rows: P.MAX_BATCHES_PER_RUN * 100 + 50, filings: ['2026-09'] });
  fs_.push({ ticker: 'MID', na: null, hna: 8e12, stored: '2026-06', filings: ['2026-09'] });
  const w = world(fs_);
  let { r, efts } = await w.run(SUN);
  assert.deepEqual(efts, [S('BIG')], 'BIG (largest, due) first; held → nothing else starts');
  assert.equal(r.held, 'BIG'); assert.deepEqual(r.tier, ['BIG']);
  let st = w.state();
  assert.equal(st.etf_cursor_series, S('C00'), 'cursor untouched by a tier hold');
  assert.equal(JSON.parse(st.etf_tier_state).h, S('BIG'));
  assert.equal(JSON.parse(st.etf_tier_state).c[S('BIG')], undefined, 'a held fund is not recorded as checked');
  // Next run: BIG first (the held tier fund, and the largest), then MID.
  ({ r, efts } = await w.run(WED));
  assert.deepEqual(efts.slice(0, 2), [S('BIG'), S('MID')]);
  assert.equal(r.held, null);
  assert.equal(w.newest(S('BIG')), '2026-09');
  st = JSON.parse(w.state().etf_tier_state);
  assert.equal(st.h, null); assert.equal(st.c[S('BIG')], '2026-12-23');
});

// The resume-key read of `ticker` sets the day's counter to the limit, so its header write is deferred: a hold with
// 0 new rows (the same device as holdings-cursor.test.mjs zeroProgressDb, with the run day's limit).
function zeroProgressDb(w, ticker, now) {
  const d1 = w.d1;
  return { ...d1, prepare: (sql) => {
    const st = d1.prepare(sql);
    return { bind: (...p) => {
      const b = st.bind(...p);
      if (p[0] === `offset_${ticker}_2026-09` && p.length === 1) return { run: () => b.run(), all: () => b.all(), first: async (c) => { const v = await b.first(c); w.set(counterKey(now), P.dailyWriteLimit(now)); return v; } };
      return b;
    }, run: () => st.run(), first: (c) => st.first(c), all: () => st.all() };
  }, batch: (s) => d1.batch(s) };
}

test('DAYS (7) tier stall: 3 zero-progress holds of a tier fund → stall_<series>, recorded as checked, cursor unchanged', async () => {
  const w = world([{ ticker: 'C00', na: 5e9, stored: null }, { ticker: 'XXX', na: null, hna: 9e12, stored: '2026-06', rows: 200, filings: ['2026-09'] }]);
  const x = S('XXX');
  // XXX 2026-09: all 200 rows in, header pending (key at the end), as after a deferred header write.
  for (let i = 0; i < 200; i++) w.d1.backing.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, snapshot_status) VALUES (?, '2026-09', 'XXX', 'complete')`).run(x);
  w.set('offset_XXX_2026-09', '200');
  const days = [SUN, WED, FRI];
  let r, efts;
  for (let n = 1; n <= 3; n++) {
    ({ r, efts } = await w.run(days[n - 1], { db: zeroProgressDb(w, 'XXX', days[n - 1]) }));
    assert.deepEqual(efts, [x], `run ${n}: the tier fund first, nothing after a hold`);
    if (n < 3) {
      assert.equal(r.held, 'XXX'); assert.equal(r.stalled, null);
      assert.deepEqual(JSON.parse(w.state().etf_cursor_stall), { s: x, n });
      assert.equal(JSON.parse(w.state().etf_tier_state).h, x);
    }
  }
  assert.deepEqual(r.stalled, { t: 'XXX', s: x });
  assert.equal(r.held, null); assert.equal(r.errors, 1);
  const st = w.state();
  assert.equal(JSON.parse(st[`stall_${x}`]).runs, 3);
  assert.equal(st.etf_cursor_series, S('C00'), 'cursor did not move: the stalled fund was the tier\'s, not the cursor\'s');
  assert.equal(st.etf_cursor_stall, '');
  const ts = JSON.parse(st.etf_tier_state);
  assert.equal(ts.h, null); assert.equal(ts.c[x], '2026-12-25', 'recorded as checked: not retried by the tier for 7 days');
});

test('DAYS (8) tier helpers: due date = end of month M+3 plus 60 days; recheck window; held fund first; unreadable state is harmless', async () => {
  assert.equal(P.tierDueDate('2026-06').toISOString().slice(0, 10), '2026-11-29');   // 30 Sep + 60
  assert.equal(P.tierDueDate('2026-09').toISOString().slice(0, 10), '2027-03-01');   // 31 Dec + 60
  assert.equal(P.tierDueDate('2026-11').toISOString().slice(0, 10), '2027-04-29');   // 28 Feb 2027 + 60
  assert.equal(P.tierDueDate('bad'), null);
  const etfs = [{ ticker: 'A', series_id: 'SA', net_assets: 2 }, { ticker: 'B', series_id: 'SB', net_assets: 1 }];
  const hdr = [{ series_id: 'SA', m: '2026-06', na: null }, { series_id: 'SB', m: '2026-06', na: null }];
  const due = (c, h, now = SUN) => P.tierDue(etfs, hdr, { c, h }, now).map(e => e.ticker);
  assert.deepEqual(due({}, null), ['A', 'B']);
  assert.deepEqual(due({ SA: '2026-12-14' }, null), ['B'], '14 Dec 00:00 → 20 Dec 04:00 = 6.2 days: suppressed');
  assert.deepEqual(due({ SA: '2026-12-13' }, null), ['A', 'B'], '7.2 days: due again');
  assert.deepEqual(due({}, 'SB'), ['B', 'A'], 'the held tier fund first');
  assert.deepEqual(P.tierDue(etfs, hdr, { c: {}, h: null }, at('2026-11-28T04:00:00Z')).map(e => e.ticker), [], 'before the due date');
  // Tier size: only the TIER_SIZE largest are candidates.
  const many = Array.from({ length: P.TIER_SIZE + 5 }, (_, i) => ({ ticker: `F${i}`, series_id: `S${i}`, net_assets: 1000 - i }));
  const mh = many.map(e => ({ series_id: e.series_id, m: '2026-06', na: null }));
  assert.equal(P.tierFunds(many, mh).length, P.TIER_SIZE);
  assert.ok(!P.tierFunds(many, mh).some(e => e.ticker === `F${P.TIER_SIZE}`));
  assert.equal(P.tierDue(many, mh, { c: {}, h: null }, SUN).length, P.TIER_MAX_PER_RUN);
  // A garbage state row does not break a run.
  const w = world([{ ticker: 'AAA', stored: '2026-06', filings: ['2026-09'] }]);
  w.set('etf_tier_state', '{not json');
  const { r, efts } = await w.run(SUN);
  assert.deepEqual(r.tier, ['AAA']); assert.deepEqual(efts, [S('AAA')]);
  assert.deepEqual(JSON.parse(w.state().etf_tier_state), { c: { [S('AAA')]: '2026-12-20' }, h: null });
});

// ── item 1: the cron line; item 4: expbf never shares a day with holdings ─────────────────────────────────────
test('DAYS (9) cron: one trigger, "0 4 * * sun,wed,fri", named days only; parses (Cloudflare semantics) to Sun, Wed, Fri 04:00 UTC', async () => {
  const toml = fs.readFileSync(path.join(HERE, '../wrangler-holdings.toml'), 'utf8');
  const lines = toml.split('\n').filter(l => /^\s*crons\s*=/.test(l));
  assert.equal(lines.length, 1, 'one crons line');
  const exprs = JSON.parse(lines[0].split('=')[1].trim());
  assert.deepEqual(exprs, ['0 4 * * sun,wed,fri'], 'one trigger (account stays 4 of 5)');
  const dow = exprs[0].split(/\s+/)[4];
  assert.ok(!/\d/.test(dow), 'no numeric day-of-week (Cloudflare numbers 1 = Sunday)');
  const { parseCfCron } = await import(pathToFileURL(path.join(HERE, '../../Ops/src/lateness.js')).href);   // the Ops lateness parser (read-only use)
  const c = parseCfCron(exprs[0]);
  assert.deepEqual([...c.dow.set].sort(), [0, 3, 5]);
  assert.equal(c.numericDow, false);
  assert.deepEqual([...c.hour.set], [4]); assert.deepEqual([...c.minute.set], [0]);
  // Each scheduled day has its limit: Sunday 80,000, Wednesday and Friday 55,000.
  assert.deepEqual([...c.dow.set].sort().map(d => P.DAILY_WRITE_LIMITS[d]), [80000, 55000, 55000]);
});

test('DAYS (10) the exposure back-fill skips every holdings day (and Monday) — it never shares a day with holdings', async () => {
  const { SKIP_UTC_DAYS, isSkipDay } = await import(pathToFileURL(path.join(HERE, '../../Corporate Atlas/src/exp-backfill.js')).href);
  assert.deepEqual([...SKIP_UTC_DAYS].sort(), [0, 1, 3, 5]);
  for (const d of [SUN, WED, FRI]) assert.equal(isSkipDay(new Date(d.getTime() + 2 * 3600e3)), true, `06:00Z ${d.toISOString().slice(0, 10)}`);
  for (const d of [TUE, THU, SAT]) assert.equal(isSkipDay(new Date(d.getTime() + 2 * 3600e3)), false);
});

// ── MA-DEC-PREFLIGHT R1: the first-visit delete of stale (orphan) rows is budget-checked and chunked ─────────────
// A killed invocation can leave up to MAX_BATCHES_PER_RUN × 100 rows of a month with no resume key and no header.
const ORPHAN_ROWS_DEL = /^DELETE FROM fund_holdings_monthly\b/;
const HDR_DELETE = /^DELETE FROM fund_snapshot_monthly\b/;
const ROW_INSERT = /^INSERT INTO fund_holdings_monthly\b/;
function orphans(w, ticker, n, month = '2026-09') {
  const st = w.d1.backing.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, snapshot_status) VALUES (?, ?, ?, 'complete')`);
  for (let i = 0; i < n; i++) st.run(S(ticker), month, ticker);
}
const rowsOfMonth = (w, ticker, month = '2026-09') => w.d1.backing.prepare(`SELECT COUNT(*) n FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?`).get(S(ticker), month).n;
// rows_written of each stale-row DELETE × k: a meter that undercounts the per-row estimate, so the between-chunk guard decides.
function inflateDeletes(d1, k) {
  const wrap = (st, sql) => ({ _st: st, bind: (...q) => wrap(st.bind(...q), sql), first: (c) => st.first(c), all: () => st.all(),
    run: async () => { const r = await st.run(); return ORPHAN_ROWS_DEL.test(sql.replace(/\s+/g, ' ').trim()) ? { ...r, meta: { ...r.meta, rows_written: r.meta.rows_written * k } } : r; } });
  return { ...d1, prepare: (q) => wrap(d1.prepare(q), q), batch: (l) => d1.batch(l.map(x => x._st)) };   // PREFLIGHT2: unwrap, so inserts run
}

test('PREFLIGHT R1 (1) the next chunk over the remaining budget: nothing deleted, no key, no hold or stall; the cursor stays', async () => {
  const w = world([{ ticker: 'ORP', rows: 3 }, { ticker: 'NXT' }]);
  orphans(w, 'ORP', 2000);                                   // first chunk 1,000 × 10 = 10,000 > the 8,000 left on Wednesday
  w.set(counterKey(WED), 55000 - 8000);
  const from = w.d1.log.length;
  const { r, efts } = await w.run(WED);
  const ops = w.d1.log.slice(from);
  assert.equal(ops.filter(o => ORPHAN_ROWS_DEL.test(o.sql)).length, 0, 'no rows DELETE issued');
  assert.equal(ops.filter(o => HDR_DELETE.test(o.sql)).length, 0, 'no header DELETE either');
  assert.equal(ops.filter(o => ROW_INSERT.test(o.sql)).length, 0, 'no insert');
  assert.equal(rowsOfMonth(w, 'ORP'), 2000, 'orphan rows untouched');
  assert.equal(+w.state()[counterKey(WED)], 47000, 'counter unchanged');
  assert.equal(w.state()['offset_ORP_2026-09'], undefined, 'no resume key saved');
  assert.equal(r.held, null); assert.equal(r.stalled, null);
  assert.equal(w.state().etf_cursor_stall ?? '', '', 'no stall count');
  assert.deepEqual(efts, [S('ORP')], 'the next fund is not started');
  assert.equal(w.state().etf_cursor_series, S('ORP'), 'cursor stays on the stopped fund');
  // A new day with room: re-counted, deleted, stored, header written last.
  const n = await w.run(FRI);
  assert.equal(n.r.held, null);
  assert.equal(rowsOfMonth(w, 'ORP'), 3);
  assert.equal(w.newest(S('ORP')), '2026-09');
});

test('PREFLIGHT R1 (2) orphan rows within budget: deleted in ≤ 1,000-row chunks, each counted before the next', async () => {
  const w = world([{ ticker: 'ORP', rows: 3 }]);
  orphans(w, 'ORP', 2500);
  const from = w.d1.log.length;
  const { r } = await w.run(WED);
  const ops = w.d1.log.slice(from);
  const dels = ops.map((o, i) => ({ o, i })).filter(x => ORPHAN_ROWS_DEL.test(x.o.sql));
  assert.equal(dels.length, 3, '2,500 rows → 3 chunks (1,000 + 1,000 + 500)');
  assert.ok(dels.every(x => /LIMIT 1000 \)$/.test(x.o.sql)), 'each chunk is limited to 1,000 rows');
  for (let k = 0; k + 1 < dels.length; k++) {
    const between = ops.slice(dels[k].i + 1, dels[k + 1].i);
    assert.ok(between.some(o => /^INSERT INTO holdings_pipeline_state\b/.test(o.sql) && o.params[0] === counterKey(WED)), `chunk ${k + 1} counted before chunk ${k + 2}`);
  }
  const hdrDel = ops.findIndex(o => HDR_DELETE.test(o.sql));
  assert.ok(hdrDel >= 0 && hdrDel < dels[0].i, 'header DELETE still before the rows DELETE');
  assert.ok(dels.at(-1).i < ops.findIndex(o => ROW_INSERT.test(o.sql)), 'rows DELETE before the first insert');
  assert.equal(r.held, null);
  assert.equal(rowsOfMonth(w, 'ORP'), 3);
  assert.equal(+w.state()[counterKey(WED)], 2500 + 3 + 1, 'every deleted row counted (recording D1: 1 per row) + inserts + header');
});

test('PREFLIGHT R1 (3) the guard is checked between chunks: stops with rows left, no key; the next run deletes the rest', async () => {
  // (a) Before each chunk: 40,000 + chunk 1 (10,000 est.) < 55,000 → deleted (real cost 10 per row → 50,000);
  //     50,000 + chunk 2 (10,000 est.) ≥ 55,000 → stop with 1,500 rows left.
  let w = world([{ ticker: 'ORP', rows: 3 }, { ticker: 'NXT' }]);
  orphans(w, 'ORP', 2500);
  w.set(counterKey(WED), 40000);
  let from = w.d1.log.length;
  assert.equal((await w.run(WED, { db: inflateDeletes(w.d1, 10) })).r.held, null);
  assert.equal(w.d1.log.slice(from).filter(o => ORPHAN_ROWS_DEL.test(o.sql)).length, 1, 'one chunk, then the pre-check stops');
  assert.equal(rowsOfMonth(w, 'ORP'), 1500);
  assert.equal(+w.state()[counterKey(WED)], 50000, 'chunk counted (orphans: no header, its delete is 0 rows)');
  assert.ok(+w.state()[counterKey(WED)] < 55000, 'never over the limit');
  // (b) After each chunk: the meter undercounts (real 60 per row) — chunk 1 alone reaches the guard → stop.
  w = world([{ ticker: 'ORP', rows: 3 }, { ticker: 'NXT' }]);
  orphans(w, 'ORP', 2500);
  w.set(counterKey(WED), 55000 - 10001);                     // pre-check passes (1,000 × 10 = 10,000 < 10,001)
  const db = inflateDeletes(w.d1, 60);
  from = w.d1.log.length;
  const { r, efts } = await w.run(WED, { db });
  const ops = w.d1.log.slice(from);
  assert.equal(ops.filter(o => ORPHAN_ROWS_DEL.test(o.sql)).length, 1, 'stopped after the chunk that reached the guard');
  assert.equal(ops.filter(o => ROW_INSERT.test(o.sql)).length, 0, 'no insert after the stop');
  assert.equal(rowsOfMonth(w, 'ORP'), 1500);
  assert.equal(+w.state()[counterKey(WED)], 44999 + 60000, 'the chunk counted at its real cost');
  assert.equal(w.state()['offset_ORP_2026-09'], undefined, 'no resume key');
  assert.equal(r.held, null);
  assert.deepEqual(efts, [S('ORP')], 'no new fund after the stop');
  assert.equal(w.state().etf_cursor_series, S('ORP'));
  const n = await w.run(FRI);
  assert.equal(n.r.held, null);
  assert.equal(rowsOfMonth(w, 'ORP'), 3, 'the remaining 1,500 deleted, the month stored');
  assert.equal(w.newest(S('ORP')), '2026-09');
});

test('PREFLIGHT R1 (4) a tier fund stopped by the stale-row pre-check is not marked checked and stays due', async () => {
  const w = world([{ ticker: 'TOP', na: 9e11, stored: '2026-03', filings: ['2026-09'], rows: 3 }, { ticker: 'SML', na: 1 }]);
  orphans(w, 'TOP', 1000);                                   // chunk 1,000 × 10 = 10,000 > the 5,000 left on Wednesday
  w.set(counterKey(WED), 50000);
  const { r } = await w.run(WED);
  assert.deepEqual(r.tier, [], 'not recorded as a tier visit');
  assert.equal(rowsOfMonth(w, 'TOP'), 1000);
  assert.ok(!(w.state().etf_tier_state || '').includes(S('TOP')), 'not marked checked: still due next run');
  const n = await w.run(FRI);
  assert.deepEqual(n.r.tier, ['TOP']);
  assert.equal(w.newest(S('TOP')), '2026-09');
});

// ── MA-DEC-PREFLIGHT2 (PREFLIGHT.REVIEW C3, N1, N2, N4): R1 ends on a re-count; boundary and post-chunk guard pinned ──
// A D1 whose stale-row DELETE reports a wrong meta.changes. noop: the DELETE does not run at all (rows stay), and
// reports rows_written 0. Bounded: a loop that never ends would throw here instead of hanging the suite.
function lyingDeletes(d1, changesOf, { noop = false } = {}) {
  let calls = 0;
  const wrap = (st, sql) => ({ _st: st, bind: (...q) => wrap(st.bind(...q), sql), first: (c) => st.first(c), all: () => st.all(),
    run: async () => {
      if (!ORPHAN_ROWS_DEL.test(sql.replace(/\s+/g, ' ').trim())) return st.run();
      if (++calls > 50) throw new Error('stale-row delete loop did not terminate');
      if (noop) return { success: true, meta: { changes: changesOf(0), rows_written: 0 } };
      const r = await st.run();
      return { ...r, meta: { ...r.meta, changes: changesOf(r.meta.changes) } };
    } });
  return { db: { ...d1, prepare: (q) => wrap(d1.prepare(q), q), batch: (l) => d1.batch(l.map(x => x._st)) }, calls: () => calls };
}
const firstIdx = (ops, re) => ops.findIndex(o => re.test(o.sql));
const lastIdx = (ops, re) => ops.reduce((a, o, i) => (re.test(o.sql) ? i : a), -1);

test('PREFLIGHT2 C3 (1) D1 under-reports changes (0): the re-count keeps deleting; no insert while stale rows remain; no duplicates', async () => {
  const w = world([{ ticker: 'ORP', rows: 3 }]);
  orphans(w, 'ORP', 2500);
  const from = w.d1.log.length;
  const { r } = await w.run(WED, { db: lyingDeletes(w.d1, () => 0).db });
  const ops = w.d1.log.slice(from);
  assert.ok(lastIdx(ops, ORPHAN_ROWS_DEL) < firstIdx(ops, ROW_INSERT), 'every stale-row DELETE before the first insert');
  assert.equal(rowsOfMonth(w, 'ORP'), 3, 'only the fresh rows: no stale row left next to them');
  assert.equal(w.newest(S('ORP')), '2026-09', 'header written once the month is clean');
  assert.equal(r.held, null);
  assert.equal(r.stale_rows_deleted, 2500, 'deleted rows counted from the re-count, not from meta.changes');
});

test('PREFLIGHT2 C3 (2) D1 over-reports changes: the re-count finds the rows left and deletes them before any insert', async () => {
  const w = world([{ ticker: 'ORP', rows: 3 }]);
  orphans(w, 'ORP', 2500);
  const from = w.d1.log.length;
  const { r } = await w.run(WED, { db: lyingDeletes(w.d1, () => 5000).db });
  const ops = w.d1.log.slice(from);
  assert.ok(lastIdx(ops, ORPHAN_ROWS_DEL) < firstIdx(ops, ROW_INSERT), 'every stale-row DELETE before the first insert');
  assert.equal(rowsOfMonth(w, 'ORP'), 3);
  assert.equal(w.newest(S('ORP')), '2026-09');
  assert.equal(r.stale_rows_deleted, 2500);
});

test('PREFLIGHT2 C3 (3) rows left after a pass that removed none (changes 0 or over-reported): no insert, no header, no key', async () => {
  for (const lie of [() => 0, () => 1000]) {
    const w = world([{ ticker: 'ORP', rows: 3 }, { ticker: 'NXT' }]);
    orphans(w, 'ORP', 2000);
    const L = lyingDeletes(w.d1, lie, { noop: true });
    const from = w.d1.log.length;
    const { r, efts } = await w.run(WED, { db: L.db });
    const ops = w.d1.log.slice(from);
    assert.ok(L.calls() >= 1 && L.calls() <= 2, `one delete pass (≤ 2,000 counted rows → ≤ 2 chunks), then the re-count shows no progress and the run stops: ${L.calls()}`);
    assert.equal(ops.filter(o => ROW_INSERT.test(o.sql)).length, 0, 'no insert');
    assert.equal(ops.filter(o => /^INSERT OR REPLACE INTO fund_snapshot_monthly\b/.test(o.sql)).length, 0, 'no header');
    assert.equal(rowsOfMonth(w, 'ORP'), 2000, 'the stale rows are still there, alone');
    assert.equal(w.newest(S('ORP')), null, 'month unserved');
    assert.equal(w.state()['offset_ORP_2026-09'], undefined, 'no resume key: the next visit is a first visit');
    assert.equal(r.held, null);
    assert.deepEqual(efts, [S('ORP')], 'treated as the write guard: no new fund started');
    assert.equal(r.stale_rows_deleted, 0);
  }
});

test('PREFLIGHT2 N1 the post-chunk guard after the LAST chunk: budget-stopped, no insert, no key (not a resume-key hold)', async () => {
  const w = world([{ ticker: 'ORP', rows: 3 }, { ticker: 'NXT' }]);
  orphans(w, 'ORP', 500);                                    // one chunk: it is also the last
  w.set(counterKey(WED), 55000 - 5001);                      // pre-check: 49,999 + 500 × 10 = 54,999 < 55,000 → delete
  const from = w.d1.log.length;
  const { r, efts } = await w.run(WED, { db: inflateDeletes(w.d1, 20) });   // real cost 10,000 → 59,999 ≥ 55,000
  const ops = w.d1.log.slice(from);
  assert.equal(ops.filter(o => ORPHAN_ROWS_DEL.test(o.sql)).length, 1);
  assert.equal(rowsOfMonth(w, 'ORP'), 0, 'the stale rows are gone');
  assert.equal(ops.filter(o => ROW_INSERT.test(o.sql)).length, 0, 'no insert batch after the guard tripped');
  assert.equal(w.state()['offset_ORP_2026-09'], undefined, 'budget-stopped, not a saved resume key');
  assert.equal(r.held, null, 'not held');
  assert.deepEqual(efts, [S('ORP')]);
  assert.equal(r.stale_rows_deleted, 500);
});

test('PREFLIGHT2 N2 R1 pre-check boundary: writes + chunk × 10 = limit stops; one below deletes', async () => {
  // Exactly at the limit: 45,000 + 1,000 × 10 = 55,000 ≥ 55,000 → nothing deleted.
  let w = world([{ ticker: 'ORP', rows: 3 }]);
  orphans(w, 'ORP', 1000);
  w.set(counterKey(WED), 45000);
  let from = w.d1.log.length;
  await w.run(WED);
  assert.equal(w.d1.log.slice(from).filter(o => ORPHAN_ROWS_DEL.test(o.sql)).length, 0, 'at the limit: stop');
  assert.equal(rowsOfMonth(w, 'ORP'), 1000);
  // One below: 44,999 + 10,000 = 54,999 < 55,000 → the chunk is deleted.
  w = world([{ ticker: 'ORP', rows: 3 }]);
  orphans(w, 'ORP', 1000);
  w.set(counterKey(WED), 44999);
  from = w.d1.log.length;
  await w.run(WED);
  assert.equal(w.d1.log.slice(from).filter(o => ORPHAN_ROWS_DEL.test(o.sql)).length, 1, 'one below: delete');
  assert.equal(rowsOfMonth(w, 'ORP'), 3);
});

test('PREFLIGHT2 N4 a run that only deleted stale rows reports detail.stale_rows_deleted (items_progressed stays 0)', async () => {
  // R1 (3)(a): one chunk deleted at its real cost, then the pre-check stops the run.
  const w = world([{ ticker: 'ORP', rows: 3 }, { ticker: 'NXT' }]);
  orphans(w, 'ORP', 2500);
  w.set(counterKey(WED), 40000);
  const { r } = await w.run(WED, { db: inflateDeletes(w.d1, 10) });
  assert.equal(r.stale_rows_deleted, 1000);
  const [type, ev] = P.holdingsEvent(r);
  assert.equal(type, 'partial');
  assert.equal(ev.items_progressed, 0, 'no fund finished');
  assert.equal(ev.detail.stale_rows_deleted, 1000, 'the delete is reported as progress');
  assert.ok(JSON.stringify(ev.detail).length <= 2048, 'detail stays ≤ 2 KB');
  // A stop before any chunk deleted nothing: no field (and so no progress claim).
  const v = world([{ ticker: 'ORP', rows: 3 }]);
  orphans(v, 'ORP', 2000);
  v.set(counterKey(WED), 55000 - 8000);
  const s = await v.run(WED);
  assert.equal(s.r.stale_rows_deleted, 0);
  assert.equal(P.holdingsEvent(s.r)[1].detail.stale_rows_deleted, undefined);
});
