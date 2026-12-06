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
// MA-DEC-HLD.DAYS item 6: rows one fund can insert per run = MAX_BATCHES_PER_RUN × 100 (88 → 8,800; was 35 → 3,500).
// Fund sizes below are derived from it so the hold / resume tests keep their shape (1 hold, or 2 holds, then done).
const CAP = (P.MAX_BATCHES_PER_RUN ?? 35) * 100;
const BIG_ROWS = CAP + 500;          // held once, done on the next run (was 4000)
const BIG2_ROWS = 2 * CAP + 200;     // held twice, done on the third run (was 7200)
// MA-DEC-HLD.DAYS: the write limit depends on the UTC weekday, so the harness runs on a fixed Sunday (80,000) and
// the counter key is that day's. Tests of other weekdays pass their own `now` (holdings-days.test.mjs).
const NOW = new Date('2026-12-20T04:00:00Z');   // Sunday
const today = () => 'writes_today_' + NOW.toISOString().slice(0, 10);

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

// funds: [{ticker, rows, filings?: [{month, rows}], noHits?, series?, etfCik?, xml?}] in net_assets order (first = largest).
// MA-DEC-HLD.UIT: a fund whose series is a surrogate 'C' + 10-digit CIK is served by a stubbed EDGAR submissions feed
// (data.sec.gov/submissions/CIK##########.json) instead of EFTS; its XML carries regCik and no seriesId.
const surrogate = (s) => /^C\d{10}$/.test(s);
function world(funds) {
  const d1 = createRecordingD1();
  d1.backing.exec(SCHEMA);
  const filings = new Map();   // accession without dashes → {series, rows, xml?}
  const efts = new Map();      // series → hits
  const subs = new Map();      // 10-digit CIK → submissions JSON
  funds.forEach((f, i) => addFund(f, 1e12 - i * 1e9));
  function addFund(f, netAssets) {
    const series = f.series || `S${f.ticker.padEnd(9, '0')}`;
    f.series = series;
    const cik = surrogate(series) ? series.slice(1) : '1000';
    d1.backing.prepare(`INSERT INTO etf_master (ticker, name, cik, series_id, net_assets) VALUES (?, ?, ?, ?, ?)`)
      .run(f.ticker, f.ticker, f.etfCik ?? cik, series, netAssets);
    const list = f.noHits ? [] : (f.filings || [{ month: '2026-09', rows: f.rows }]);
    const recs = list.map((x) => {
      const adsh = `0000001000-26-${series}-${x.month}`.replace(/[^0-9A-Z-]/gi, '');
      filings.set(adsh.replace(/-/g, ''), { series, rows: x.rows, xml: x.xml ?? f.xml });
      return { adsh, file_date: `${x.month}-28`, period_ending: `${x.month}-30` };
    });
    if (surrogate(series)) {
      // Columnar like the real feed, with other forms mixed in (they must be ignored).
      const rows = [{ form: 'N-CEN', adsh: `0000001000-26-NCEN${cik}`, file_date: '2026-10-01', period_ending: '2026-06-30' },
                    ...recs.map(r => ({ form: 'NPORT-P', ...r })), { form: '24F-2NT', adsh: `0000001000-26-F2${cik}`, file_date: '2026-11-01', period_ending: '' }];
      subs.set(cik, { cik, filings: { recent: { accessionNumber: rows.map(r => r.adsh), form: rows.map(r => r.form),
        filingDate: rows.map(r => r.file_date), reportDate: rows.map(r => r.period_ending) } } });
    } else {
      efts.set(series, recs.map(r => ({ _source: { ...r, ciks: ['0000001000'] } })));
    }
  }
  const calls = [];
  let subsStatus = 0;           // ≠ 0 → the submissions feed answers with this HTTP status
  const fetchStub = async (url) => {
    url = String(url);
    if (url.startsWith('https://efts.sec.gov/')) {
      const series = decodeURIComponent(url).match(/q="([^"]+)"/)[1];
      calls.push({ kind: 'efts', series });
      return { ok: true, status: 200, json: async () => ({ hits: { hits: structuredClone(efts.get(series) || []) } }) };
    }
    if (url.startsWith('https://data.sec.gov/submissions/')) {
      const cik = url.match(/\/CIK(\d{10})\.json$/)?.[1];
      calls.push({ kind: 'subs', cik, url });
      if (subsStatus) return { ok: false, status: subsStatus, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => structuredClone(subs.get(cik) || { cik, filings: { recent: { accessionNumber: [], form: [], filingDate: [], reportDate: [] } } }) };
    }
    const acc = url.split('/').at(-2);
    const f = filings.get(acc);
    calls.push({ kind: 'xml', series: f?.series, acc, url });
    if (!f) return { ok: false, status: 404, text: async () => '' };
    const rows = Array.from({ length: f.rows }, (_, i) =>
      `<invstOrSec><name>Sec ${i}</name><cusip>${String(i).padStart(9, '0')}</cusip><identifiers><isin value="US${String(i).padStart(10, '0')}"/></identifiers><balance>1</balance><valUSD>1</valUSD><pctVal>0.1</pctVal><invCountry>US</invCountry></invstOrSec>`).join('');
    const gen = f.xml?.genInfo ?? (surrogate(f.series) ? `<regCik>${f.series.slice(1)}</regCik><seriesName>N/A</seriesName>` : `<seriesId>${f.series}</seriesId>`);
    return { ok: true, status: 200, text: async () => `<edgarSubmission><genInfo>${gen}</genInfo><fundInfo><netAssets>900000000</netAssets></fundInfo><invstOrSecs>${rows}</invstOrSecs></edgarSubmission>` };
  };
  const state = () => Object.fromEntries(d1.backing.prepare(`SELECT key, value FROM holdings_pipeline_state`).all().map(r => [r.key, r.value]));
  const set = (k, v) => d1.backing.prepare(`INSERT OR REPLACE INTO holdings_pipeline_state (key, value) VALUES (?, ?)`).run(k, String(v));
  const header = (series, month = '2026-09') => d1.backing.prepare(`SELECT * FROM fund_snapshot_monthly WHERE series_id = ? AND report_month = ?`).get(series, month) ?? null;
  const stored = (series, month = '2026-09') => ({ ...d1.backing.prepare(`SELECT COUNT(*) n, COALESCE(SUM(snapshot_status = 'complete'), 0) c FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?`).get(series, month) });
  async function run(opts) {
    const realFetch = globalThis.fetch, realTimeout = globalThis.setTimeout, realLog = console.log;
    const logStart = d1.log.length, callStart = calls.length;
    globalThis.fetch = fetchStub;
    globalThis.setTimeout = (fn) => { fn(); return 0; };
    console.log = () => {};
    try {
      const r = await P.runHoldingsPipeline({ DB: opts?.db || d1 }, { now: NOW, ...opts });
      const ops = d1.log.slice(logStart);
      const batches = new Set(ops.filter(o => o.kind === 'batch').map(o => o.batch)).size;
      const runCalls = calls.slice(callStart);
      return { r, efts: runCalls.filter(c => c.kind === 'efts').map(c => c.series), xml: runCalls.filter(c => c.kind === 'xml'),
               subs: runCalls.filter(c => c.kind === 'subs').map(c => c.cik), fetches: runCalls.length, ops,
               subrequests: ops.filter(o => o.kind !== 'batch').length + batches + runCalls.length };
    } finally { globalThis.fetch = realFetch; globalThis.setTimeout = realTimeout; console.log = realLog; }
  }
  return { d1, run, state, set, stored, header, addFund, calls, failSubs: (st) => { subsStatus = st; } };
}
const smalls = (n, prefix = 'F') => Array.from({ length: n }, (_, i) => ({ ticker: `${prefix}${String(i).padStart(2, '0')}`, rows: 3 }));

test('(a) a partial fund holds the cursor, ends the batch, and is resumed first next run', async () => {
  const w = world([{ ticker: 'AAA', rows: 5 }, { ticker: 'BIG', rows: BIG_ROWS }, { ticker: 'CCC', rows: 5 }]);
  const big = 'SBIG000000';
  let { r, efts } = await w.run();
  assert.deepEqual(efts, ['SAAA000000', big], 'CCC is not started after BIG goes partial');
  assert.equal(r.held, 'BIG');
  assert.equal(r.completed, 1);
  let st = w.state();
  assert.equal(st.etf_cursor_series, big);
  assert.equal(st.etf_offset, '1');
  assert.equal(st['offset_BIG_2026-09'], String(CAP));
  assert.equal(st.etf_cursor_stall, undefined, 'a hold with progress writes no stall count');
  // MA-DEC-HLD.COST: rows go in as 'complete'; the held month is invisible because it has no header.
  assert.deepEqual(w.stored(big), { n: CAP, c: CAP });
  assert.equal(w.header(big), null, 'a held fund has no header');
  assert.equal(P.holdingsEvent(r)[0], 'partial');
  assert.equal(P.holdingsEvent(r)[1].detail.held, 'BIG');
  assert.equal(P.holdingsEvent(r)[1].cursor.after, '1');

  ({ r, efts } = await w.run());
  assert.deepEqual(efts, [big, 'SCCC000000'], 'BIG is resumed first, then CCC');
  assert.deepEqual(w.stored(big), { n: BIG_ROWS, c: BIG_ROWS });
  assert.equal(w.header(big).holdings_count, BIG_ROWS, 'header written once the last row is in');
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

// Zero-progress partial: every row is already in, but between the per-ETF guard and the header-write
// pre-check another writer takes the day's budget, so the header write is deferred (done:false, 0 new rows).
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
  // XXX: all 200 rows inserted earlier, header write still pending (MA-DEC-HLD.COST: no header, rows complete).
  await w.run();                                                    // AAA done, XXX completes normally…
  w.d1.backing.prepare(`DELETE FROM fund_snapshot_monthly WHERE series_id = ?`).run(x);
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
  const w2 = world([{ ticker: 'BIG', rows: BIG2_ROWS }]);
  w2.set('etf_cursor_stall', JSON.stringify({ s: 'SBIG000000', n: 2 }));
  const a = await w2.run();
  assert.equal(a.r.held, 'BIG'); assert.equal(a.r.stalled, null);
  assert.equal(w2.state().etf_cursor_stall, '');
  for (let i = 0; i < 2; i++) { const b = await w2.run(); assert.equal(b.r.stalled, null); }
  assert.deepEqual(w2.stored('SBIG000000'), { n: BIG2_ROWS, c: BIG2_ROWS });
  assert.equal(Object.keys(w2.state()).filter(k => k.startsWith('stall_')).length, 0);
});

test('(e) no NPORT-P found → the fund counts as done for the pass (no_filings) instead of stalling the cursor', async () => {
  // MA-DEC-HLD.UIT: a surrogate C… key no longer searches EFTS (was: SPY C0000884394 → 0 EFTS hits). no_filings now
  // means "EFTS has no hit" for a series key, or "the CIK's submissions feed has no NPORT-P" for a surrogate key.
  const w = world([{ ticker: 'AAA', rows: 3 }, { ticker: 'NOH', noHits: true }, { ticker: 'SPY', series: 'C0000884394', noHits: true }, { ticker: 'CCC', rows: 3 }]);
  const { r, efts, subs, xml } = await w.run();
  assert.deepEqual(efts, ['SAAA000000', 'SNOH000000', 'SCCC000000'], 'the surrogate key never reaches EFTS');
  assert.deepEqual(subs, ['0000884394'], 'SPY: one submissions-feed fetch, which lists no NPORT-P');
  assert.equal(xml.filter(x => x.series === 'C0000884394').length, 0);
  assert.deepEqual(r.no_filings, ['NOH', 'SPY']);
  assert.equal(r.completed, 4);
  assert.equal(r.complete, true);
  assert.equal(P.holdingsEvent(r)[0], 'success');
  assert.deepEqual(P.holdingsEvent(r)[1].detail.no_filings, ['NOH', 'SPY']);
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
  w.set(today(), LIMIT - 11);                       // AAA's 10 inserts + 1 header write reach the limit (MA-DEC-HLD.COST)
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
  const big = world([{ ticker: 'BIG', rows: BIG_ROWS }, { ticker: 'CCC', rows: 5 }]);
  const b = await big.run();
  const out = { empty_run: e.subrequests, two_new_funds: two.subrequests, two_complete_funds: again.subrequests, big_partial_run: b.subrequests };
  if (process.env.SUBREQ_REPORT) process.stdout.write(`SUBREQ ${JSON.stringify(out)}\n`);
  assert.ok(e.subrequests <= 9, `fixed overhead ${e.subrequests}`);
  // MA-DEC-HLD.DAYS: + 1 tier read (fund_snapshot_monthly headers) and + 1 tier-state write when it changed, on a
  // run with funds (an empty list skips both). D1 calls count against the 1,000 internal limit (CURSOR.REVIEW Q2);
  // fetches stay 1 discovery + 1 XML per fund: the big partial run (88 batches) is 2 fetches.
  assert.ok(again.subrequests <= e.subrequests + 2 * 5 + 2, `two complete funds ${again.subrequests}`);
  assert.ok(b.subrequests < 1000, `big partial run ${b.subrequests} D1 calls + fetches`);
  assert.equal(b.fetches, 2);
});

// ── MA-DEC-HLD.COST (option 2): header-gated completion — review §8 items 1–4, 12; M1, M3, N4 ──────────────
// Contract: a month is served only when its fund_snapshot_monthly header exists (and it has 'complete' rows).
// The writer deletes the header first on a (re-)fetch, inserts rows as 'complete', and writes the header LAST:
// pre-check → legacy sweep (only if NULL rows) → header → key delete.

const writes = (ops, re) => ops.filter(o => re.test(o.sql));
const opsOf = (w, from) => w.d1.log.slice(from);
const firstIdx = (ops, re) => ops.findIndex(o => re.test(o.sql));
const lastIdx = (ops, re) => ops.map(o => re.test(o.sql)).lastIndexOf(true);
const HDR_INS = /^INSERT OR REPLACE INTO fund_snapshot_monthly\b/;
const HDR_DEL = /^DELETE FROM fund_snapshot_monthly\b/;
const ROWS_DEL = /^DELETE FROM fund_holdings_monthly\b/;
const ROW_INS = /^INSERT INTO fund_holdings_monthly\b/;
const SWEEP = /^UPDATE fund_holdings_monthly SET snapshot_status = 'complete' WHERE snapshot_status IS NULL\b/;
const ANY_STATUS_UPDATE = /^UPDATE fund_holdings_monthly\b/;
const KEY_DEL = /^DELETE FROM holdings_pipeline_state WHERE key = \?$/;

test('COST (1) fresh month: header deleted first, rows inserted complete, header written LAST, then the key; no sweep issued', async () => {
  const w = world([{ ticker: 'AAA', rows: 250 }]);
  const from = w.d1.log.length;
  await w.run();
  const ops = opsOf(w, from);
  assert.ok(firstIdx(ops, HDR_DEL) >= 0 && firstIdx(ops, HDR_DEL) < firstIdx(ops, ROWS_DEL), 'header DELETE before rows DELETE');
  assert.ok(firstIdx(ops, ROWS_DEL) < firstIdx(ops, ROW_INS), 'rows DELETE before the first insert');
  assert.ok(writes(ops, ROW_INS).every(o => /'complete'\)$/.test(o.sql)), 'rows inserted as complete');
  assert.equal(writes(ops, HDR_INS).length, 1, 'one header write');
  assert.ok(firstIdx(ops, HDR_INS) > lastIdx(ops, ROW_INS), 'header after the last row batch');
  assert.equal(writes(ops, ANY_STATUS_UPDATE).length, 0, 'fresh month: no mark-complete UPDATE and no sweep (0 legacy rows)');
  assert.deepEqual(w.stored('SAAA000000'), { n: 250, c: 250 });
  assert.equal(w.header('SAAA000000').holdings_count, 250);
});

test('COST (2) held fund: rows in, no header; the header appears only on the run that inserts the last row', async () => {
  const w = world([{ ticker: 'BIG', rows: BIG2_ROWS }]);
  const s = 'SBIG000000';
  let from = w.d1.log.length;
  let { r } = await w.run();
  assert.equal(r.held, 'BIG');
  assert.equal(w.header(s), null, 'held after run 1: no header');
  assert.equal(writes(opsOf(w, from), HDR_INS).length, 0);
  ({ r } = await w.run());
  assert.equal(r.held, 'BIG');
  assert.equal(w.header(s), null, 'held after run 2: no header');
  from = w.d1.log.length;
  ({ r } = await w.run());
  assert.equal(r.held, null);
  const ops = opsOf(w, from);
  assert.ok(firstIdx(ops, HDR_INS) > lastIdx(ops, ROW_INS) && firstIdx(ops, HDR_INS) < lastIdx(ops, KEY_DEL), 'header after rows, before the key delete');
  assert.equal(writes(ops, HDR_DEL).length + writes(ops, ROWS_DEL).length, 0, 'resume runs never delete');
  assert.deepEqual(w.stored(s), { n: BIG2_ROWS, c: BIG2_ROWS });
  assert.equal(w.header(s).holdings_count, BIG2_ROWS);
});

test('COST (3) legacy month (old writer NULL prefix + key, header deleted by the migration): sweep BEFORE header, ends all complete with a header', async () => {
  const w = world([{ ticker: 'LEG', rows: 300 }]);
  const s = 'SLEG000000';
  await w.run();                                      // completes normally …
  // … rewind to the migrated legacy state: rows 0..119 NULL (old writer), 120..299 not yet in, key 120, no header.
  w.d1.backing.prepare(`DELETE FROM fund_holdings_monthly WHERE series_id = ? AND id > (SELECT MIN(id) + 119 FROM fund_holdings_monthly WHERE series_id = ?)`).run(s, s);
  w.d1.backing.prepare(`UPDATE fund_holdings_monthly SET snapshot_status = NULL WHERE series_id = ?`).run(s);
  w.d1.backing.prepare(`DELETE FROM fund_snapshot_monthly WHERE series_id = ?`).run(s);
  w.set('offset_LEG_2026-09', '120'); w.set('etf_cursor_series', s); w.set('etf_offset', '0');
  assert.deepEqual(w.stored(s), { n: 120, c: 0 });
  const from = w.d1.log.length;
  const { r } = await w.run();
  assert.equal(r.held, null);
  const ops = opsOf(w, from);
  const sweep = firstIdx(ops, SWEEP);
  assert.ok(sweep > lastIdx(ops, ROW_INS), 'sweep after the last insert');
  assert.ok(sweep < firstIdx(ops, HDR_INS), 'M1: sweep BEFORE the header');
  assert.equal(writes(ops, SWEEP).length, 1);
  assert.deepEqual(w.stored(s), { n: 300, c: 300 }, 'legacy prefix swept, tail inserted complete');
  assert.equal(w.header(s).holdings_count, 300);
  assert.equal(w.state()['offset_LEG_2026-09'], undefined);
});

test('COST (4) M3: crash after the header write and before the key delete → next run clears the key, inserts nothing, fetches no XML', async () => {
  const w = world([{ ticker: 'CRS', rows: BIG_ROWS }, { ticker: 'NXT', rows: 3 }]);
  const s = 'SCRS000000';
  await w.run();                                      // CRS held at CAP rows
  // Next run dies on the key DELETE (after the header write).
  const d1 = w.d1;
  const dying = { ...d1, batch: (x) => d1.batch(x), prepare: (sql) => {
    const st = d1.prepare(sql);
    if (!KEY_DEL.test(sql.replace(/\s+/g, ' ').trim())) return st;
    return { bind: (...p) => (p[0] === 'offset_CRS_2026-09' ? { run: async () => { throw new Error('worker died'); } } : st.bind(...p)) };
  } };
  let { r } = await w.run({ db: dying });
  assert.equal(r.errors, 1, 'the throw is caught as a fund error (cursor moves past)');
  assert.equal(w.header(s).holdings_count, BIG_ROWS, 'header was written');
  assert.equal(w.state()['offset_CRS_2026-09'], String(CAP), 'key survived the crash');
  assert.deepEqual(w.stored(s), { n: BIG_ROWS, c: BIG_ROWS });
  // The cursor comes back to CRS (next pass); the resume path must see the header and stop.
  w.set('etf_cursor_series', s);
  const from = w.d1.log.length;
  let xml;
  ({ r, xml } = await w.run());
  const ops = opsOf(w, from);
  assert.equal(w.state()['offset_CRS_2026-09'], undefined, 'key cleared');
  assert.equal(xml.filter(x => x.series === s).length, 0, 'no XML fetched for CRS');
  assert.equal(writes(ops, ROW_INS).filter(o => o.params[0] === s).length, 0, 'nothing re-inserted');
  assert.deepEqual(w.stored(s), { n: BIG_ROWS, c: BIG_ROWS }, 'no duplicates');
  assert.equal(r.held, null);
});

test('COST (5) deferred header write: budget gone after the last row → no header, key = row count; next day header only', async () => {
  const w = world([{ ticker: 'DEF', rows: 150 }]);
  const s = 'SDEF000000';
  w.set(today(), LIMIT - 120);                        // the 150 inserts cross the limit on the last batch
  let { r } = await w.run();
  assert.equal(r.held, 'DEF');
  assert.equal(w.header(s), null, 'deferred: no header');
  assert.equal(w.state()['offset_DEF_2026-09'], '150');
  assert.deepEqual(w.stored(s), { n: 150, c: 150 });
  w.d1.backing.prepare(`DELETE FROM holdings_pipeline_state WHERE key = ?`).run(today());   // UTC reset
  const from = w.d1.log.length;
  ({ r } = await w.run());
  const ops = opsOf(w, from);
  assert.equal(r.held, null);
  assert.equal(writes(ops, ROW_INS).length, 0, 'no inserts on the deferred step');
  assert.equal(writes(ops, HDR_INS).length, 1);
  assert.equal(w.header(s).holdings_count, 150);
  assert.equal(w.state()['offset_DEF_2026-09'], undefined);
});

test('COST (6) N4: the sweep pre-check needs 2 × NULL rows of headroom; the first-chunk DELETE is counted by the guard', async () => {
  // Legacy month with 100 NULL rows and all rows in: sweep needs 200 writes of headroom.
  const w = world([{ ticker: 'SWP', rows: 100 }]);
  const s = 'SSWP000000';
  await w.run();
  w.d1.backing.prepare(`UPDATE fund_holdings_monthly SET snapshot_status = NULL WHERE series_id = ?`).run(s);
  w.d1.backing.prepare(`DELETE FROM fund_snapshot_monthly WHERE series_id = ?`).run(s);
  w.set('offset_SWP_2026-09', '100'); w.set('etf_cursor_series', s);
  w.set(today(), LIMIT - 199);                        // 199 < 2 × 100 → defer
  let { r } = await w.run();
  assert.equal(r.held, 'SWP');
  assert.equal(w.header(s), null);
  assert.deepEqual(w.stored(s), { n: 100, c: 0 }, 'sweep not run');
  w.set(today(), LIMIT - 201);                        // 201 ≥ 200 → sweep (100) + header (1)
  ({ r } = await w.run());
  assert.equal(r.held, null);
  assert.deepEqual(w.stored(s), { n: 100, c: 100 });
  assert.equal(+w.state()[today()], LIMIT - 201 + 100 + 1, 'sweep and header counted');

  // Re-fetch of an incomplete header month: the first-chunk DELETEs are counted (header 1 + 40 stale rows).
  const w2 = world([{ ticker: 'RFT', rows: 60 }]);
  const s2 = 'SRFT000000';
  await w2.run();
  w2.d1.backing.prepare(`DELETE FROM fund_holdings_monthly WHERE series_id = ? AND id > (SELECT MIN(id) + 39 FROM fund_holdings_monthly WHERE series_id = ?)`).run(s2, s2);
  w2.d1.backing.prepare(`DELETE FROM holdings_pipeline_state WHERE key = ?`).run(today());
  w2.set('etf_cursor_series', s2);
  await w2.run();                                     // completeness check 40/60 → re-fetch from 0
  assert.equal(+w2.state()[today()], 1 + 40 + 60 + 1, 'header DELETE 1 + rows DELETE 40 + inserts 60 + header 1');
  assert.deepEqual(w2.stored(s2), { n: 60, c: 60 });
});

// D1 write-cost meter over the recording D1: rows_written as D1 bills it on the LIVE schema (7 secondary
// indexes on fund_holdings_monthly, one of them partial on isin; AUTOINCREMENT → sqlite_sequence; header PK
// autoindex + idx_snapshot_series). Per-statement model = CR §3 write model, which matches DATA2's measured
// 9.0 per insert and 2.0 per status UPDATE. Everything else costs its changed rows.
function meteredD1(d1) {
  const norm = (q) => q.replace(/\s+/g, ' ').trim();
  const B = d1.backing;
  const model = (sql, p, res, pre) => {
    const ch = res?.meta?.changes ?? 0;
    if (/^INSERT INTO fund_holdings_monthly\b/.test(sql)) return ch * (1 + 6 + (p[5] != null ? 1 : 0) + 1);
    if (/^DELETE FROM fund_holdings_monthly\b/.test(sql)) {
      if (!Number.isFinite(pre.n)) throw new Error(`meter: unmodelled rows DELETE: ${sql}`);
      return pre.n * 7 + pre.isin;
    }
    if (/^UPDATE fund_holdings_monthly SET snapshot_status\b/.test(sql)) return ch * 2;
    if (/^INSERT OR REPLACE INTO fund_snapshot_monthly\b/.test(sql)) return pre.exists ? 6 : 3;
    if (/^DELETE FROM fund_snapshot_monthly\b/.test(sql)) return ch * 3;
    return ch;
  };
  const preOf = (sql, p) => {
    if (/^DELETE FROM fund_holdings_monthly WHERE series_id = \? AND report_month = \?$/.test(sql))
      return B.prepare(`SELECT COUNT(*) n, COUNT(isin) isin FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ?`).get(...p);
    // MA-DEC-PREFLIGHT R1: the chunked stale-row delete (rowid IN (… LIMIT k)) costs the rows its subquery selects.
    const chunk = /^DELETE FROM fund_holdings_monthly WHERE rowid IN \( SELECT rowid FROM fund_holdings_monthly WHERE series_id = \? AND report_month = \? LIMIT (\d+) \)$/.exec(sql);
    if (chunk)
      return B.prepare(`SELECT COUNT(*) n, COUNT(isin) isin FROM (SELECT isin FROM fund_holdings_monthly WHERE series_id = ? AND report_month = ? LIMIT ${chunk[1]})`).get(...p);
    if (/^INSERT OR REPLACE INTO fund_snapshot_monthly\b/.test(sql))
      return { exists: !!B.prepare(`SELECT 1 FROM fund_snapshot_monthly WHERE series_id = ? AND report_month = ?`).get(p[0], p[1]) };
    return {};
  };
  const wrap = (st, sql, p = []) => ({
    _st: st, _sql: sql, _p: p,
    bind: (...q) => wrap(st.bind(...q), sql, q),
    first: (c) => st.first(c), all: () => st.all(),
    run: async () => { const pre = preOf(sql, p); const r = await st.run(); return { ...r, meta: { ...r.meta, rows_written: model(sql, p, r, pre) } }; },
  });
  return { ...d1, prepare: (q) => wrap(d1.prepare(q), norm(q)),
    batch: async (list) => { const pres = list.map(s => preOf(s._sql, s._p)); const out = await d1.batch(list.map(s => s._st));
      return out.map((r, i) => ({ ...r, meta: { ...r.meta, rows_written: model(list[i]._sql, list[i]._p, r, pres[i]) } })); } };
}

test('COST (7) writes per holding on the live-schema cost model: w / rows ≈ 9.0 (review §8 item 17; was 11.0)', async () => {
  const out = {};
  for (const n of [1000, 3000]) {
    const w = world([{ ticker: 'MSR', rows: n }]);
    const { r } = await w.run({ db: meteredD1(w.d1), measure: true });
    assert.equal(r.per_etf[0].t, 'MSR');
    out[n] = r.per_etf[0].w / n;
  }
  if (process.env.SUBREQ_REPORT) process.stdout.write(`WPH ${JSON.stringify(out)}\n`);
  for (const v of Object.values(out)) assert.ok(v >= 9.0 && v < 9.01, `w/rows = ${v}`);
});

// ── MA-DEC-HLD.UIT: CIK path for series-less trusts (SPY, DIA, MDY) — Control v1 items 1–2 ──────────────────────
// A surrogate key 'C' + 10-digit CIK finds its NPORT-P filings in data.sec.gov/submissions/CIK##########.json and
// stores them under the same key through the same storeHoldings(). QQQ (S000101292) keeps EFTS.

const WRITE_RE = /^(INSERT|UPDATE|DELETE)\b/;
const writeShapes = (ops, key) => [...new Set(ops.filter(o => WRITE_RE.test(o.sql) && o.params[0] === key).map(o => o.sql))].sort();

test('UIT (1) surrogate key → CIK submissions feed (newest NPORT-P), XML from the archive, stored under C<CIK> via storeHoldings, header last; QQQ stays on EFTS', async () => {
  const w = world([
    { ticker: 'SPY', series: 'C0000884394', filings: [{ month: '2026-06', rows: 7 }, { month: '2026-09', rows: 12 }] },
    { ticker: 'QQQ', series: 'S000101292', rows: 9 },
    { ticker: 'REF', rows: 12 },
  ]);
  const from = w.d1.log.length;
  const { r, efts, subs, xml } = await w.run();
  assert.deepEqual(subs, ['0000884394'], 'one submissions fetch, for SPY only');
  assert.deepEqual(efts, ['S000101292', 'SREF000000'], 'QQQ and the reference fund search EFTS; SPY does not');
  const spyXml = xml.filter(x => x.series === 'C0000884394');
  assert.equal(spyXml.length, 1, 'latest filing only (D1a)');
  assert.match(spyXml[0].url, /^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\/884394\/\d+[0-9A-Z]*\/primary_doc\.xml$/i);
  assert.match(spyXml[0].acc, /202609$/, 'the newest NPORT-P (2026-09), not the older one or a non-NPORT form');
  assert.deepEqual(w.stored('C0000884394'), { n: 12, c: 12 });
  assert.equal(w.header('C0000884394').holdings_count, 12);
  assert.equal(w.header('C0000884394').ticker, 'SPY');
  assert.equal(w.stored('C0000884394', '2026-06').n, 0);
  assert.equal(w.header('S000101292').holdings_count, 9);
  assert.equal(r.completed, 3); assert.deepEqual(r.no_filings, []); assert.equal(r.errors, 0);
  // Same writer: the surrogate fund issues exactly the write statements a series fund does (no new write statement).
  const ops = opsOf(w, from);
  assert.deepEqual(writeShapes(ops, 'C0000884394'), writeShapes(ops, 'SREF000000'));
  const spyOps = ops.filter(o => o.params[0] === 'C0000884394');
  assert.ok(firstIdx(spyOps, HDR_DEL) < firstIdx(spyOps, ROW_INS) && firstIdx(spyOps, HDR_INS) > lastIdx(spyOps, ROW_INS), 'header deleted first, written last');
  // Second run: newest month complete → no XML, no writes for SPY.
  const again = await w.run();
  assert.equal(again.xml.length, 0);
  assert.deepEqual(again.subs, ['0000884394']);
  assert.equal(again.ops.filter(o => WRITE_RE.test(o.sql) && o.params[0] === 'C0000884394').length, 0);
});

test('UIT (2) surrogate CIK feed with no NPORT-P → no_filings (done for the pass); a feed with one → not no_filings', async () => {
  const w = world([{ ticker: 'DIA', series: 'C0001041130', noHits: true }, { ticker: 'MDY', series: 'C0000936958', rows: 4 }]);
  const { r, efts, subs } = await w.run();
  assert.deepEqual(efts, []);
  assert.deepEqual(subs, ['0001041130', '0000936958']);
  assert.deepEqual(r.no_filings, ['DIA'], 'DIA has no NPORT-P in its feed; MDY resolved and is not no_filings');
  assert.equal(w.header('C0000936958').holdings_count, 4);
  assert.equal(r.complete, true);
  const detail = P.holdingsEvent(r)[1].detail;
  assert.deepEqual(detail.no_filings, ['DIA']);
  // Heartbeat detail stays ≤ 2 KB even with 20 no-filing surrogate funds (the list is capped at 20).
  const many = world(Array.from({ length: 25 }, (_, i) => ({ ticker: `U${String(i).padStart(3, '0')}`, series: `C${String(9000000000 + i)}`, noHits: true })));
  const m = await many.run();
  assert.equal(m.r.no_filings.length, 20);
  assert.ok(new TextEncoder().encode(JSON.stringify(P.holdingsEvent(m.r)[1].detail)).length <= 2048);
});

test('UIT (3) a held surrogate fund: cursor holds on it, resumes through the CIK path, header on the last run; stall rules unchanged', async () => {
  const w = world([{ ticker: 'SPY', series: 'C0000884394', rows: BIG_ROWS }, { ticker: 'NXT', rows: 3 }]);
  const s = 'C0000884394';
  let { r, efts, subs } = await w.run();
  assert.equal(r.held, 'SPY');
  assert.deepEqual(subs, ['0000884394']); assert.deepEqual(efts, [], 'NXT not started after a partial fund');
  assert.equal(w.state().etf_cursor_series, s);
  assert.equal(w.state()['offset_SPY_2026-09'], String(CAP));
  assert.equal(w.header(s), null, 'held: no header');
  assert.equal(w.state().etf_cursor_stall, undefined, 'a hold with progress writes no stall count');
  ({ r, efts, subs } = await w.run());
  assert.deepEqual(subs, ['0000884394']); assert.deepEqual(efts, ['SNXT000000']);
  assert.equal(r.held, null);
  assert.deepEqual(w.stored(s), { n: BIG_ROWS, c: BIG_ROWS });
  assert.equal(w.header(s).holdings_count, BIG_ROWS);
  assert.equal(w.state()['offset_SPY_2026-09'], undefined);
  assert.equal(r.complete, true);

  // Zero-progress holds on a surrogate fund stall after 3 runs, exactly as for a series fund (test (d)).
  const z = world([{ ticker: 'AAA', rows: 5 }, { ticker: 'XXX', series: 'C0000000777', rows: 200 }, { ticker: 'CCC', rows: 5 }]);
  await z.run();
  z.d1.backing.prepare(`DELETE FROM fund_snapshot_monthly WHERE series_id = ?`).run('C0000000777');
  z.set('offset_XXX_2026-09', '200'); z.set('etf_cursor_series', 'C0000000777'); z.set('etf_offset', '1');
  const db = zeroProgressDb(z, 'XXX');
  for (let n = 1; n <= 2; n++) {
    z.d1.backing.prepare(`DELETE FROM holdings_pipeline_state WHERE key = ?`).run(today());
    const a = await z.run({ db });
    assert.equal(a.r.held, 'XXX'); assert.deepEqual(JSON.parse(z.state().etf_cursor_stall), { s: 'C0000000777', n });
  }
  z.d1.backing.prepare(`DELETE FROM holdings_pipeline_state WHERE key = ?`).run(today());
  const last = await z.run({ db });
  assert.deepEqual(last.r.stalled, { t: 'XXX', s: 'C0000000777' });
  assert.equal(z.state().etf_cursor_series, 'SCCC000000');
});

test('UIT (4) fail closed: XML of another registrant or with a real series id is not stored; etf_master.cik ≠ key CIK or a feed error → errored, cursor moves on', async () => {
  // regCik of another trust → skipped like an XML that does not name the series (done, 0 rows, not no_filings).
  let w = world([{ ticker: 'SPY', series: 'C0000884394', rows: 5, xml: { genInfo: '<regCik>0000000001</regCik>' } }]);
  let { r } = await w.run();
  assert.equal(w.stored('C0000884394').n, 0); assert.equal(w.header('C0000884394'), null);
  assert.deepEqual(r.no_filings, []); assert.equal(r.errors, 0); assert.equal(r.completed, 1);
  // The trust now files under a real series id → that is a different key: not stored under C<CIK>.
  w = world([{ ticker: 'SPY', series: 'C0000884394', rows: 5, xml: { genInfo: '<regCik>0000884394</regCik><seriesId>S000099999</seriesId>' } }]);
  ({ r } = await w.run());
  assert.equal(w.stored('C0000884394').n, 0);
  // No regCik at all → not stored.
  w = world([{ ticker: 'SPY', series: 'C0000884394', rows: 5, xml: { genInfo: '<seriesName>N/A</seriesName>' } }]);
  await w.run();
  assert.equal(w.stored('C0000884394').n, 0);
  // Unpadded regCik is the same CIK → stored.
  w = world([{ ticker: 'SPY', series: 'C0000884394', rows: 5, xml: { genInfo: '<regCik>884394</regCik><seriesId>N/A</seriesId>' } }]);
  await w.run();
  assert.equal(w.header('C0000884394').holdings_count, 5);
  // etf_master.cik moved away from the key's CIK → error before any fetch; cursor moves past it.
  w = world([{ ticker: 'SPY', series: 'C0000884394', rows: 5, etfCik: '0000999999' }, { ticker: 'NXT', rows: 2 }]);
  let subs, efts;
  ({ r, subs, efts } = await w.run());
  assert.deepEqual(subs, []); assert.deepEqual(efts, ['SNXT000000']);
  assert.equal(r.errors, 1); assert.equal(r.completed, 2); assert.equal(w.stored('C0000884394').n, 0);
  // Feed error (e.g. 403/503) → errored like an EFTS failure; cursor moves past.
  w = world([{ ticker: 'SPY', series: 'C0000884394', rows: 5 }, { ticker: 'NXT', rows: 2 }]);
  w.failSubs(503);
  ({ r } = await w.run());
  assert.equal(r.errors, 1); assert.equal(r.completed, 2); assert.equal(r.complete, true);
  // Key recognition: only 'C' + exactly 10 digits.
  for (const k of ['C0000884394', 'C9999999999']) assert.ok(P.surrogateCik(k));
  for (const k of ['S000101292', 'C884394', 'C00008843940', 'c0000884394', 'X0000884394', '', null, undefined]) assert.equal(P.surrogateCik(k), null, String(k));
});

test('UIT (5) subrequests: a surrogate fund costs the same as a series fund (1 discovery + 1 XML fetch + the same D1 calls)', async () => {
  const mk = (series) => world([{ ticker: 'ONE', series, rows: 250 }]);
  const a = await mk('C0000884394').run();
  const b = await mk('SONE000000').run();
  assert.equal(a.fetches, 2); assert.equal(b.fetches, 2);
  assert.equal(a.subrequests, b.subrequests, `surrogate ${a.subrequests} vs series ${b.subrequests}`);
  const noA = await world([{ ticker: 'ONE', series: 'C0000884394', noHits: true }]).run();
  const noB = await world([{ ticker: 'ONE', noHits: true }]).run();
  assert.equal(noA.subrequests, noB.subrequests);
  if (process.env.SUBREQ_REPORT) process.stdout.write(`UIT_SUBREQ ${JSON.stringify({ surrogate_new_fund: a.subrequests, series_new_fund: b.subrequests, surrogate_no_filings: noA.subrequests, series_no_filings: noB.subrequests })}\n`);
  assert.ok(a.subrequests < 50);
});

// MA-DEC-PREFLIGHT R1: on the live-schema meter (≈ 7 per deleted row here: no isin), an orphan month at cap 88
// (8,800 rows). The pre-check is per chunk: an all-at-once check (8,800 × 10 = 88,000) would exceed every day's limit
// and stop on this fund on every run. Wednesday: 7 chunks fit under 55,000, the rest waits; the next day finishes.
// Sunday from 0: all 9 chunks, then the month is stored. The counter never passes the limit.
test('PREFLIGHT R1 (5) live-schema meter: an 8,800-row orphan month is deleted chunk by chunk across days, never over the limit', async () => {
  const WED = new Date('2026-12-23T04:00:00Z'), THU = new Date('2026-12-24T04:00:00Z'), SUN = new Date('2026-12-20T04:00:00Z');
  const key = (d) => 'writes_today_' + d.toISOString().slice(0, 10);
  const seed = (w) => { const st = w.d1.backing.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, snapshot_status) VALUES ('SORP000000', '2026-09', 'ORP', 'complete')`); for (let i = 0; i < 8800; i++) st.run(); };
  const n = (w) => w.d1.backing.prepare(`SELECT COUNT(*) n FROM fund_holdings_monthly WHERE series_id = 'SORP000000' AND report_month = '2026-09'`).get().n;
  const dels = (w, from) => w.d1.log.slice(from).filter(o => /^DELETE FROM fund_holdings_monthly\b/.test(o.sql)).length;
  let w = world([{ ticker: 'ORP', rows: 5 }]);
  seed(w);
  let from = w.d1.log.length;
  let { r } = await w.run({ db: meteredD1(w.d1), now: WED });
  assert.equal(dels(w, from), 7, '7 chunks: 6 × 7,000 + 10,000 < 55,000; the 8th would not fit');
  assert.equal(n(w), 1800);
  assert.equal(+w.state()[key(WED)], 7 * 7000, '7 chunks metered (orphans: no header to delete)');
  assert.ok(+w.state()[key(WED)] < 55000);
  assert.equal(r.held, null); assert.equal(w.state()['offset_ORP_2026-09'], undefined);
  from = w.d1.log.length;
  ({ r } = await w.run({ db: meteredD1(w.d1), now: THU }));   // Thursday limit 15,000: 1,000 rows (10,000 est.) fit, then 800 (8,000 est.) do not
  assert.equal(dels(w, from), 1);
  assert.equal(n(w), 800);
  ({ r } = await w.run({ db: meteredD1(w.d1), now: SUN }));
  assert.equal(n(w), 5, 'rest deleted, the month stored');
  assert.ok(w.header('SORP000000'));
  w = world([{ ticker: 'ORP', rows: 5 }]);
  seed(w);
  from = w.d1.log.length;
  await w.run({ db: meteredD1(w.d1), now: SUN });
  assert.equal(dels(w, from), 9, 'Sunday from 0: 8,800 rows → 9 chunks in one run');
  assert.equal(n(w), 5);
  assert.ok(+w.state()[key(SUN)] >= 8800 * 7 && +w.state()[key(SUN)] < 80000);
});
