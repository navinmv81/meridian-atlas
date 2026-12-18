// MA-DEC-DIFF.BUILD — the ETF tab's plain messages for Changes, Overlap, Compare and Exposure (App/ma-etf.js):
// switched off (503 {unavailable}), too_large/reason, and day-budget refusals (busy / exhausted / fail-closed error).
// Also: the three tool panels no longer auto-run a fetch when opened with prefilled tickers (explicit action only).
// Loads the real ma-etf.js in a vm context with a minimal DOM and a fetch stub. No network.
//   node --test --no-warnings "App/ETF Refresh/tests/etf-diff-ui.test.mjs"   (ETF_SRC=<path> runs another copy)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = fs.readFileSync(process.env.ETF_SRC || path.join(HERE, '../../ma-etf.js'), 'utf8');

function makeEl(tag = 'div') {
  return { tagName: tag, innerHTML: '', textContent: '', value: '', style: { cssText: '' }, dataset: {}, children: [],
           appendChild(c) { this.children.push(c); }, remove() {}, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } };
}

function load(reply) {
  const els = {};
  const el = (id, tag) => (els[id] ||= makeEl(tag));
  for (const id of ['etfHoldingsContent', 'overlapResults', 'compareResults', 'exposureResults']) el(id);
  el('overlapTickerA', 'input').value = 'BND'; el('overlapTickerB', 'input').value = 'AGG';
  el('compareT1', 'input').value = 'BND'; el('compareT2', 'input').value = 'BIG'; el('compareT3', 'input').value = '';
  el('exposureQuery', 'input').value = 'NVIDIA';
  const panel = el('etfExposurePanel'); panel._expMode = 'stock';
  const fetches = [], timeouts = [];
  const ctx = {
    console: { ...console, error() {}, warn() {}, log() {} },
    MY_WORKER_URL: 'https://proxy.test',
    document: {
      body: makeEl('body'), createElement: makeEl, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; },
      getElementById: (id) => els[id] || null,
    },
    localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} },
    setTimeout(fn, ms) { timeouts.push(ms); return 1; },
    clearTimeout() {}, setInterval() { return 1; }, clearInterval() {},
    async fetch(url) {
      fetches.push(url);
      const r = typeof reply === 'function' ? reply(url) : reply;
      return { status: r.status, ok: r.status === 200, async json() { return r.body; } };
    },
  };
  ctx.window = ctx;
  ctx.addEventListener = () => {};
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'ma-etf.js' });
  return { ctx, els, fetches, timeouts };
}
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const OFF = (fields = {}) => ({ status: 503, body: { ...fields, error: 'temporarily unavailable', unavailable: true, reason: 'temporarily unavailable' } });
const BUSY = { status: 503, body: { ok: false, error: 'busy', retryAfterSec: 5 } };
const EXHAUSTED = { status: 503, body: { ok: false, error: 'exhausted', resumesAt: '2026-12-16T00:00:00.000Z' } };
const FAILCLOSED = { status: 503, body: { ok: false, error: 'busy: this view is unavailable right now — try again later' } };

const VIEWS = {
  Changes: async (t) => { await t.ctx._renderChangesTab('BND'); return t.els.etfHoldingsContent.innerHTML; },
  Overlap: async (t) => { await t.ctx.runEtfOverlap(); return t.els.overlapResults.innerHTML; },
  Compare: async (t) => { await t.ctx.runEtfCompare(); return t.els.compareResults.innerHTML; },
  'Exposure search': async (t) => { await t.ctx.runExposureSearch(); return t.els.exposureResults.innerHTML; },
};

test('switched off (503 unavailable): one plain sentence on all four views, one fetch, no retry', async () => {
  for (const [what, run] of Object.entries(VIEWS)) {
    const t = load(OFF());
    const html = await run(t);
    assert.equal(text(html), `${what} is temporarily unavailable. Please try again later.`, what);
    assert.equal(t.fetches.length, 1, `${what}: one fetch`);
  }
});

test('day budget refused: busy and exhausted are plain sentences on Changes, Overlap and Compare; fail-closed text is shown as sent', async () => {
  for (const what of ['Changes', 'Overlap', 'Compare']) {
    let html = await VIEWS[what](load(BUSY));
    assert.equal(text(html), `${what} is busy right now — please try again in a few seconds.`, what);
    html = await VIEWS[what](load(EXHAUSTED));
    assert.equal(text(html), `${what} has reached today's limit. It will be available again after 00:00 UTC.`, what);
    html = await VIEWS[what](load(FAILCLOSED));
    assert.equal(text(html), FAILCLOSED.body.error, what);
  }
});

test('too_large: Changes and Overlap show the reason instead of empty tables; Compare shows it above the grid', async () => {
  // MA-DEC-DIFF.SWITCHON item 4: the proxy's reason at the 700 limit (was 20,000).
  const reason = "BIG has more than 700 holdings in a month. Funds with more than 700 holdings in a month can't be compared yet.";
  let html = await VIEWS.Changes(load({ status: 200, body: { ticker: 'BIG', name: 'Big', current_month: '2026-06', previous_month: '2026-05',
    new_positions: [], exited_positions: [], weight_changes: [], too_large: true, limit: 700, reason } }));
  assert.equal(text(html), reason);
  html = await VIEWS.Overlap(load({ status: 200, body: { overlap_pct: 0, shared_count: 0, shared_holdings: [], country_overlap: [], too_large: true, limit: 700, reason, error: reason } }));
  assert.equal(text(html), reason);
  const fund = (ticker, extra = {}) => ({ ticker, name: `${ticker} fund`, snapshot: null, top10: [], countries: [], concentration: null, ...extra });
  html = await VIEWS.Compare(load({ status: 200, body: { symbols: ['BND', 'BIG'], overlap_scores: [],
    etfs: [fund('BND'), fund('BIG', { too_large: true, limit: 700, reason })] } }));
  assert.ok(text(html).startsWith(reason), 'reason first, then the grid');
  assert.ok(html.includes('BND'), 'the other fund is still shown');
});

test('too_large without a reason: the page names the limit in plain words (SWITCHON item 4); no limit → the generic line', async () => {
  let html = await VIEWS.Changes(load({ status: 200, body: { too_large: true, limit: 700 } }));
  assert.equal(text(html), "Funds with more than 700 holdings in a month can't be compared yet.");
  html = await VIEWS.Changes(load({ status: 200, body: { too_large: true, limit: 1500 } }));
  assert.equal(text(html), "Funds with more than 1,500 holdings in a month can't be compared yet.");
  html = await VIEWS.Changes(load({ status: 200, body: { too_large: true } }));
  assert.equal(text(html), 'Too many holdings to compare here.');
});

test('a reason is escaped (ticker text from the URL is never HTML)', async () => {
  const html = await VIEWS.Changes(load({ status: 200, body: { too_large: true, reason: '<img src=x onerror=alert(1)> has more than 700 holdings' } }));
  assert.ok(!html.includes('<img'), html);
  assert.ok(html.includes('&lt;img'), html);
});

test('explicit action only: opening Overlap, Compare or Exposure with prefilled tickers fetches nothing and schedules no run', async () => {
  const t = load({ status: 200, body: {} });
  t.ctx.openEtfOverlapTool('BND', 'AGG');
  t.ctx.openEtfCompareTool(['BND', 'AGG', 'MBB']);
  t.ctx.openExposureExplorer('NVIDIA');
  await new Promise((r) => setImmediate(r));
  assert.deepEqual(t.fetches, []);
  assert.deepEqual(t.timeouts, [], 'no setTimeout(run…) on open');
  assert.ok(!/setTimeout\(\s*run(EtfOverlap|EtfCompare|ExposureSearch)/.test(SRC), 'no auto-run left in the source');
});
