// MA-DEC-HLD.CURSOR tests — node --test --no-warnings "App/ETF Refresh/tests/holdings-cursor.test.mjs"
// Runs the real runHoldingsPipeline() against a recording D1 over node:sqlite (uit/lib/recording-d1.mjs)
// and a stubbed fetch for EFTS + primary_doc.xml. Nothing here talks to Cloudflare or SEC.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRecordingD1 } from '../uit/lib/recording-d1.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PIPELINE = process.env.PIPELINE_SRC || path.join(HERE, '../src/holdings-pipeline.js');
const P = await import(pathToFileURL(PIPELINE).href);

const LIMIT = 80_000;
const today = () => 'writes_today_' + new Date().toISOString().slice(0, 10);

const SCHEMA = `
CREATE TABLE etf_master (ticker TEXT PRIMARY KEY, name TEXT, cik TEXT, series_id TEXT, has_nport INTEGER DEFAULT 1,
  net_assets REAL, coverage_status TEXT DEFAULT 'deep', coverage_depth INTEGER);
CREATE TABLE holdings_pipeline_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE fund_snapshot_monthly (series_id TEXT NOT NULL, report_month TEXT NOT NULL, ticker TEXT, net_assets REAL, total_assets REAL,
  total_liabilities REAL, holdings_count INTEGER, monthly_return_1 REAL, monthly_return_2 REAL, monthly_return_3 REAL,
  derivatives_flag INTEGER DEFAULT 0, securities_lending_flag INTEGER DEFAULT 0, filing_date TEXT, period_end TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (series_id, report_month));
CREATE TABLE fund_holdings_monthly (id INTEGER PRIMARY KEY AUTOINCREMENT, series_id TEXT NOT NULL, report_month TEXT NOT NULL, ticker TEXT,
  security_name TEXT, cusip TEXT, isin TEXT, security_ticker TEXT, position_value REAL, weight_pct REAL, shares REAL, asset_cat TEXT,
  issuer_country TEXT, is_restricted INTEGER DEFAULT 0, snapshot_status TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX idx_holdings_series_month ON fund_holdings_monthly(series_id, report_month);`;

// funds: [{ticker, rows, filings?: [{month, rows}], noHits?}] in net_assets order (first = largest).
function world(funds) {
  const d1 = createRecordingD1();
  d1.backing.exec(SCHEMA);
  const filings = new Map();   // accession without dashes → {series, rows}
  const efts = new Map();      // series → hits
  funds.forEach((f, i) => addFund(f, 1e12 - i * 1e9));
  function addFund(f, netAssets) {
    const series = f.series || `S${f.ticker.padEnd(9, '0')}`;
    f.series = series;
    d1.backing.prepare(`INSERT INTO etf_master (ticker, name, cik, series_id, net_assets) VALUES (?, ?, ?, ?, ?)`)
      .run(f.ticker, f.ticker, '1000', series, netAssets);
    const list = f.noHits ? [] : (f.filings || [{ month: '2026-09', rows: f.rows }]);
    efts.set(series, list.map((x, k) => {
      const adsh = `0000001000-26-${series}-${x.month}`.replace(/[^0-9A-Z-]/gi, '');
      filings.set(adsh.replace(/-/g, ''), { series, rows: x.rows });
      return { _source: { adsh, file_date: `${x.month}-28`, period_ending: `${x.month}-30`, ciks: ['0000001000'] } };
    }));
  }
  const calls = [];
  const fetchStub = async (url) => {
    url = String(url);
    if (url.startsWith('https://efts.sec.gov/')) {
      const series = decodeURIComponent(url).match(/q="([^"]+)"/)[1];
      calls.push({ kind: 'efts', series });
      return { ok: true, status: 200, json: async () => ({ hits: { hits: structuredClone(efts.get(series) || []) } }) };
    }
    const acc = url.split('/').at(-2);
    const f = filings.get(acc);
    calls.push({ kind: 'xml', series: f?.series, acc });
    if (!f) return { ok: false, status: 404, text: async () => '' };
    const rows = Array.from({ length: f.rows }, (_, i) =>
      `<invstOrSec><name>Sec ${i}</name><cusip>${String(i).padStart(9, '0')}</cusip><balance>1</balance><valUSD>1</valUSD><pctVal>0.1</pctVal><invCountry>US</invCountry></invstOrSec>`).join('');
    return { ok: true, status: 200, text: async () => `<edgarSubmission><genInfo><seriesId>${f.series}</seriesId></genInfo><fundInfo><netAssets>900000000</netAssets></fundInfo><invstOrSecs>${rows}</invstOrSecs></edgarSubmission>` };
  };
  const state = () => Object.fromEntries(d1.backing.prepare(`SELECT key, value FROM holdings_pipeline_state`).all().map(r => [r.key, r.value]));
  const set = (k, v) => d1.backing.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(k, String(v));
  const stored = (series, month = '2026-09') => ({ ...d1.backing.prepare(`SELECT COUNT(*) n, COALESCE(SUM(snapshot_status = 'complete'), 0) c FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?`).get(series, month) });
  async function run(opts) {
    const realFetch = globalThis.fetch, realTimeout = globalThis.setTimeout, realLog = console.log;
    const logStart = d1.log.length, callStart = calls.length;
    globalThis.fetch = fetchStub;
    globalThis.setTimeout = (fn) => { fn(); return 0; };
    console.log = () => {};
    try {
      const r = await P.runHoldingsPipeline({ DB: opts?.db || d1 }, opts);
      const ops = d1.log.slice(logStart);
      const batches = new Set(ops.filter(o => o.kind === 'batch').map(o => o.batch)).size;
      const runCalls = calls.slice(callStart);
      return { r, efts: runCalls.filter(c => c.kind === 'efts').map(c => c.series), xml: runCalls.filter(c => c.kind === 'xml'),
               subrequests: ops.filter(o => o.kind !== 'batch').length + batches + runCalls.length };
    } finally { globalThis.fetch = realFetch; globalThis.setTimeout = realTimeout; console.log = realLog; }
  }
  return { d1, run, state, set, stored, addFund, calls };
}
const smalls = (n, prefix = 'F') => Array.from({ length: n }, (_, i) => ({ ticker: `${prefix}${String(i).padStart(2, '0')}`, rows: 3 }));

test('(a) a partial fund holds the cursor, ends the batch, and is resumed first next run', async () => {
  const w = world([{ ticker: 'AAA', rows: 5 }, { ticker: 'BIG', rows: 4000 }, { ticker: 'CCC', rows: 5 }]);
  const big = 'SBIG000000';
  let { r, efts } = await w.run();
  assert.deepEqual(efts, ['SAAA000000', big], 'CCC is not started after BIG goes partial');
  assert.equal(r.held, 'BIG');
  assert.equal(r.completed, 1);
  let st = w.state();
  assert.equal(st.etf_cursor_series, big);
  assert.equal(st.etf_offset, '1');
  assert.equal(st['offset_BIG_2026-09'], '3500');
  assert.equal(st.etf_cursor_stall, undefined, 'a hold with progress writes no stall count');
  assert.deepEqual(w.stored(big), { n: 3500, c: 0 });
  assert.equal(P.holdingsEvent(r)[0], 'partial');
  assert.equal(P.holdingsEvent(r)[1].detail.held, 'BIG');
  assert.equal(P.holdingsEvent(r)[1].cursor.after, '1');

  ({ r, efts } = await w.run());
  assert.deepEqual(efts, [big, 'SCCC000000'], 'BIG is resumed first, then CCC');
  assert.deepEqual(w.stored(big), { n: 4000, c: 4000 });
  st = w.state();
  assert.equal(st['offset_BIG_2026-09'], undefined, 'resume key cleared');
  assert.equal(r.complete, true);
  assert.equal(st.etf_offset, '0');
  assert.equal(st.etf_cursor_series, 'SAAA000000');
});

test('(b) a fund inserted ahead in the order neither skips nor re-checks a fund', async () => {
  const funds = smalls(25);
  const w = world(funds);
  let { efts } = await w.run();
  assert.equal(efts.length, 20);
  assert.equal(w.state().etf_cursor_series, funds[20].series);
  // UIT-style load: two new funds land ahead of the cursor (higher net_assets), one behind it.
  w.addFund({ ticker: 'NEW1', rows: 3 }, 2e12);
  w.addFund({ ticker: 'NEW2', rows: 3 }, 1e12 - 5.5e9);
  w.addFund({ ticker: 'NEW3', rows: 3 }, 1);
  let r;
  ({ r, efts } = await w.run());
  assert.deepEqual(efts, [...funds.slice(20).map(f => f.series), 'SNEW300000'], 'starts at F20 exactly: nothing re-checked, nothing skipped');
  assert.equal(r.offset, 22, 'resolved position of F20 in the new order (2 funds ahead of it)');
  assert.equal(r.complete, true);
  // the old positional cursor would have started at position 20 = F18 (re-check) in the new order
  const order = w.d1.backing.prepare(`SELECT ticker FROM etf_master ORDER BY net_assets DESC NULLS LAST`).all().map(x => x.ticker);
  assert.equal(order[20], 'F18');
  // NEW1 / NEW2 are picked up at the start of the next pass
  ({ efts } = await w.run());
  assert.deepEqual(efts.slice(0, 2), ['SNEW100000', 'SF00000000']);
  assert.ok(efts.includes('SNEW200000'));
});

test('(c) cursor series removed or unset → falls back to the clamped etf_offset, logged in the summary', async () => {
  const funds = smalls(5);
  let w = world(funds);
  w.set('etf_cursor_series', 'S_GONE'); w.set('etf_offset', '2');
  let { r, efts } = await w.run();
  assert.equal(r.offset, 2);
  assert.equal(r.cursor_fallback, 'missing');
  assert.equal(efts[0], funds[2].series);
  assert.equal(P.holdingsEvent(r)[1].detail.cursor_fallback, 'missing');

  w = world(funds);
  w.set('etf_offset', '99');                       // past the end of a shrunk list → clamped to the last fund
  ({ r, efts } = await w.run());
  assert.equal(r.cursor_fallback, 'unset');
  assert.deepEqual(efts, [funds[4].series]);
  assert.equal(r.complete, true);

  assert.deepEqual(P.resolveCursor([], { etf_offset: '7' }), { offset: 0, fallback: 'unset' });
  assert.deepEqual(P.resolveCursor(funds.map(f => ({ series_id: `S${f.ticker.padEnd(9, '0')}` })), { etf_offset: '-3' }), { offset: 0, fallback: 'unset' });
  assert.deepEqual(P.resolveCursor(funds.map(f => ({ series_id: `S${f.ticker.padEnd(9, '0')}` })), { etf_cursor_series: 'SF03000000', etf_offset: '0' }), { offset: 3, fallback: null });
});

// Zero-progress partial: every row is already in, but between the per-ETF guard and the mark-complete
// pre-check another writer takes the day's budget, so mark-complete is deferred (done:false, 0 new rows).
function zeroProgressDb(w, ticker) {
  const d1 = w.d1;
  return { ...d1, prepare: (sql) => {
    const st = d1.prepare(sql);
    return { bind: (...p) => {
      const b = st.bind(...p);
      if (p[0] === `offset_${ticker}_2026-09` && p.length === 1) return { run: () => b.run(), all: () => b.all(), first: async (c) => { const v = await b.first(c); w.set(today(), LIMIT); return v; } };
      return b;
    }, run: () => st.run(), first: (c) => st.first(c), all: () => st.all() };
  }, batch: (s) => d1.batch(s) };
}

test('(d) stall breaker: 3 zero-progress partial runs → errored for the pass, cursor moves past, reported; partial with progress is no stall', async () => {
  const w = world([{ ticker: 'AAA', rows: 5 }, { ticker: 'XXX', rows: 200 }, { ticker: 'CCC', rows: 5 }]);
  const x = 'SXXX000000';
  // XXX: all 200 rows inserted earlier, mark-complete still pending.
  await w.run();                                                    // AAA done, XXX completes normally…
  w.d1.backing.prepare(`UPDATE fund_holdings_monthly SET snapshot_status = NULL WHERE series_id = ?`).run(x);
  w.set('offset_XXX_2026-09', '200'); w.set('etf_cursor_series', x); w.set('etf_offset', '1'); // …rewind to the pending state
  const db = zeroProgressDb(w, 'XXX');
  for (let n = 1; n <= 2; n++) {
    w.d1.backing.prepare(`DELETE FROM holdings_pipeline_state WHERE key = ?`).run(today());
    const { r, efts } = await w.run({ db });
    assert.deepEqual(efts, [x], `run ${n}: held on XXX, nothing after it`);
    assert.equal(r.held, 'XXX'); assert.equal(r.stalled, null);
    assert.deepEqual(JSON.parse(w.state().etf_cursor_stall), { s: x, n });
    assert.equal(w.state().etf_cursor_series, x);
  }
  w.d1.backing.prepare(`DELETE FROM holdings_pipeline_state WHERE key = ?`).run(today());
  const { r } = await w.run({ db });
  assert.deepEqual(r.stalled, { t: 'XXX', s: x });
  assert.equal(r.held, null);
  assert.equal(r.errors, 1);
  const st = w.state();
  assert.equal(JSON.parse(st[`stall_${x}`]).runs, 3);
  assert.equal(st.etf_cursor_series, 'SCCC000000', 'advanced past the stalled fund');
  assert.equal(st.etf_offset, '2');
  assert.equal(st.etf_cursor_stall, '', 'count cleared');
  const ev = P.holdingsEvent(r);
  assert.deepEqual(ev[1].detail.stalled, { t: 'XXX', s: x });
  assert.ok(new TextEncoder().encode(JSON.stringify(ev[1].detail)).length <= 2048);

  // partial WITH progress resets a running count and never stalls
  const w2 = world([{ ticker: 'BIG', rows: 7200 }]);
  w2.set('etf_cursor_stall', JSON.stringify({ s: 'SBIG000000', n: 2 }));
  const a = await w2.run();
  assert.equal(a.r.held, 'BIG'); assert.equal(a.r.stalled, null);
  assert.equal(w2.state().etf_cursor_stall, '');
  for (let i = 0; i < 2; i++) { const b = await w2.run(); assert.equal(b.r.stalled, null); }
  assert.deepEqual(w2.stored('SBIG000000'), { n: 7200, c: 7200 });
  assert.equal(Object.keys(w2.state()).filter(k => k.startsWith('stall_')).length, 0);
});

test('(e) EFTS no hit → the fund counts as done for the pass (no_filings) instead of stalling the cursor', async () => {
  const w = world([{ ticker: 'AAA', rows: 3 }, { ticker: 'SPY', series: 'C0000884394', noHits: true }, { ticker: 'CCC', rows: 3 }]);
  const { r, efts } = await w.run();
  assert.deepEqual(efts, ['SAAA000000', 'C0000884394', 'SCCC000000']);
  assert.deepEqual(r.no_filings, ['SPY']);
  assert.equal(r.completed, 3);
  assert.equal(r.complete, true);
  assert.equal(P.holdingsEvent(r)[0], 'success');
  assert.deepEqual(P.holdingsEvent(r)[1].detail.no_filings, ['SPY']);
  assert.equal(w.state().etf_cursor_series, 'SAAA000000');
});

test('(f) lookback 1 → only the newest filing is considered', async () => {
  // hits arrive oldest-first; both months are new
  const w = world([{ ticker: 'AAA', filings: [{ month: '2026-06', rows: 4 }, { month: '2026-09', rows: 6 }] }]);
  let { xml } = await w.run();
  assert.equal(xml.length, 1);
  assert.match(xml[0].acc, /202609$/);
  assert.deepEqual(w.d1.backing.prepare(`SELECT report_month FROM fund_snapshot_monthly`).all().map(x => x.report_month), ['2026-09']);
  // newest already complete → the previous filing is not fetched either
  ({ xml } = await w.run());
  assert.equal(xml.length, 0);
  assert.equal(w.stored('SAAA000000', '2026-06').n, 0);
});

test('(g) a full pass wraps to 0 and records complete', async () => {
  const funds = smalls(25);
  const w = world(funds);
  let { r } = await w.run();
  assert.equal(r.complete, false);
  assert.equal(w.state().last_run_status, 'running:20/25:partial:0');
  ({ r } = await w.run());
  assert.equal(r.complete, true);
  const st = w.state();
  assert.equal(st.etf_offset, '0');
  assert.equal(st.etf_cursor_series, funds[0].series);
  assert.equal(st.last_run_status, 'complete:5ok:0err');
  const ev = P.holdingsEvent(r);
  assert.equal(ev[1].cursor.after, 'complete:25');
  assert.equal(ev[1].detail.pass_complete, true);
  assert.deepEqual(r.next, funds.slice(0, 20).map(f => f.ticker));
});

test('(h) write guard: at the limit no new fund starts; mid-batch the next fund is not started and the cursor stays on it', async () => {
  let w = world(smalls(3));
  w.set(today(), LIMIT);
  w.set('etf_cursor_series', 'SF01000000');
  let { r, efts } = await w.run();
  assert.equal(r.skipped, 'budget');
  assert.equal(efts.length, 0);
  assert.equal(w.state().etf_cursor_series, 'SF01000000', 'cursor untouched');

  w = world([{ ticker: 'AAA', rows: 10 }, { ticker: 'BBB', rows: 10 }, { ticker: 'CCC', rows: 10 }]);
  w.set(today(), LIMIT - 15);                       // AAA's 10 inserts + 10 mark-complete cross the limit
  ({ r, efts } = await w.run());
  assert.deepEqual(efts, ['SAAA000000']);
  assert.equal(r.completed, 1); assert.equal(r.held, null);
  assert.equal(w.state().etf_cursor_series, 'SBBB000000');
  assert.equal(w.state().etf_offset, '1');
  assert.ok(+w.state()[today()] >= LIMIT);
});

test('subrequests: fixed overhead per run and the 50-subrequest limit (recorded for the report)', async () => {
  const w = world([{ ticker: 'AAA', rows: 5 }, { ticker: 'BBB', rows: 5 }]);
  const empty = world([]);
  const e = await empty.run();
  const two = await w.run();
  const again = await w.run();                      // both funds already complete: EFTS + checks only
  const big = world([{ ticker: 'BIG', rows: 4000 }, { ticker: 'CCC', rows: 5 }]);
  const b = await big.run();
  const out = { empty_run: e.subrequests, two_new_funds: two.subrequests, two_complete_funds: again.subrequests, big_partial_run: b.subrequests };
  if (process.env.SUBREQ_REPORT) process.stdout.write(`SUBREQ ${JSON.stringify(out)}\n`);
  assert.ok(e.subrequests <= 9, `fixed overhead ${e.subrequests}`);
  assert.ok(again.subrequests <= e.subrequests + 2 * 5);
});
