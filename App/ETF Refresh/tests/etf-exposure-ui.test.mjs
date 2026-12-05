// MA-DEC-ETF.EXPOSURE3 — the ETF tab's handling of the exposure budget refusals (App/ma-etf.js, runExposureSearch).
// busy → keep "Searching…", retry automatically ≤ 2 times after retryAfterSec (≤ 10 s), then a short "busy" note;
// exhausted → friendly message, live countdown to 00:00 UTC, and the terms this browser searched today (localStorage,
// UTC day). Loads the real ma-etf.js in a vm context with a minimal DOM, fetch, storage and timer stubs. No network.
//   node --test --no-warnings "App/ETF Refresh/tests/etf-exposure-ui.test.mjs"   (ETF_SRC=<path> runs another copy)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = fs.readFileSync(process.env.ETF_SRC || path.join(HERE, '../../ma-etf.js'), 'utf8');
const NOW = Date.parse('2026-12-07T10:00:00Z');
const MIDNIGHT = '2026-12-08T00:00:00.000Z';

function makeEl(tag = 'div') {
  return { tagName: tag, innerHTML: '', textContent: '', value: '', style: { cssText: '' }, dataset: {}, children: [],
           appendChild(c) { this.children.push(c); }, remove() {}, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } };
}

// replies: array of { status, body } (or a function(url, i) → reply). storage: initial localStorage map, or 'throw'.
function load({ replies = [], storage = {}, query = 'NVIDIA', mode = 'stock' } = {}) {
  const panel = makeEl(); panel._expMode = mode;
  const input = makeEl('input'); input.value = query;
  const results = makeEl();
  const countdown = makeEl('span');
  const els = { etfExposurePanel: panel, exposureQuery: input, exposureResults: results };
  const fetches = [], timeouts = [], intervals = new Map(), snapshots = [];
  let nextId = 1;
  const store = storage === 'throw' ? null : new Map(Object.entries(storage));
  const ctx = {
    console: { ...console, error() {}, warn() {}, log() {} },
    MY_WORKER_URL: 'https://proxy.test',
    document: {
      body: makeEl('body'), createElement: makeEl, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; },
      getElementById(id) {
        if (id === 'expCountdown') return results.innerHTML.includes('id="expCountdown"') ? countdown : null;
        return els[id] || null;
      },
    },
    localStorage: {
      getItem(k) { if (!store) throw new Error('SecurityError'); return store.has(k) ? store.get(k) : null; },
      setItem(k, v) { if (!store) throw new Error('SecurityError'); store.set(k, String(v)); },
      removeItem(k) { if (store) store.delete(k); },
    },
    // Timers: setTimeout fires on the next macrotask (no real wait) and records its delay and the screen at that moment.
    setTimeout(fn, ms) { timeouts.push(ms); snapshots.push(results.innerHTML); setImmediate(fn); return nextId++; },
    clearTimeout() {},
    setInterval(fn, ms) { const id = nextId++; intervals.set(id, { fn, ms }); return id; },
    clearInterval(id) { intervals.delete(id); },
    async fetch(url) {
      const i = fetches.length;
      fetches.push(url);
      const r = typeof replies === 'function' ? replies(url, i) : replies[Math.min(i, replies.length - 1)];
      return { status: r.status, ok: r.status === 200, async json() { return r.body; } };
    },
  };
  ctx.window = ctx;
  ctx.addEventListener = () => {};
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'ma-etf.js' });
  ctx.__now = NOW;
  vm.runInContext('Date.now = () => globalThis.__now;', ctx);
  return { ctx, panel, input, results, countdown, fetches, timeouts, intervals, snapshots, store };
}

const BUSY = { status: 503, body: { ok: false, error: 'busy', retryAfterSec: 5 } };
const EXHAUSTED = { status: 503, body: { ok: false, error: 'exhausted', resumesAt: MIDNIGHT } };
const OK = { status: 200, body: { search_type: 'stock', query: 'NVIDIA', alias_used: false, resolved_to: null, total_funds_exposed: 1,
  total_assets_exposed: 1e9, report_month: '2026-08', trend: [],
  etfs: [{ etf_ticker: 'QQQX', etf_name: 'Test Fund', net_assets: 1e9, asset_class: 'Equity', weight_pct: 8.1 }] } };
const today = (terms) => JSON.stringify({ day: '2026-12-07', terms });
const KEY = 'maEtfExposureTermsToday';

test('busy → keeps "Searching…", retries after retryAfterSec, and shows the answer when a retry succeeds', async () => {
  const t = load({ replies: [BUSY, BUSY, OK] });
  await t.ctx.runExposureSearch();
  assert.equal(t.fetches.length, 3, 'first try + 2 automatic retries');
  assert.ok(t.fetches.every((u) => u === 'https://proxy.test/api/etf-exposure?stock=NVIDIA&meta=fc'));
  assert.deepEqual(t.timeouts, [5000, 5000], 'waits retryAfterSec each time');
  assert.ok(t.snapshots.every((h) => h.includes('Searching…')), 'the normal searching state stays up while waiting');
  assert.ok(t.results.innerHTML.includes('QQQX') && t.results.innerHTML.includes('ETFs Exposed'), 'results rendered');
  assert.deepEqual(JSON.parse(t.store.get(KEY)), { day: '2026-12-07', terms: [{ mode: 'stock', q: 'NVIDIA' }] }, 'term remembered');
});

test('busy three times → stops after 2 retries with a short "busy, try again" note', async () => {
  const t = load({ replies: [BUSY] });
  await t.ctx.runExposureSearch();
  assert.equal(t.fetches.length, 3);
  assert.deepEqual(t.timeouts, [5000, 5000]);
  assert.match(t.results.innerHTML, /Exposure search is busy right now — please try again in a few seconds\./);
  assert.ok(!t.store.has(KEY), 'nothing remembered');
});

test('busy wait is clamped to 1–10 s; a missing retryAfterSec waits 5 s', async () => {
  for (const [ras, want] of [[30, 10000], [0.2, 1000], [undefined, 5000], ['x', 5000], [10, 10000]]) {
    const t = load({ replies: [{ status: 503, body: { ok: false, error: 'busy', retryAfterSec: ras } }, OK] });
    await t.ctx.runExposureSearch();
    assert.deepEqual(t.timeouts, [want], String(ras));
  }
});

test('exhausted → friendly message, live countdown to 00:00 UTC, and the terms searched in this browser today', async () => {
  const t = load({ replies: [EXHAUSTED], storage: { [KEY]: today([{ mode: 'stock', q: 'APPLE' }, { mode: 'country', q: 'US' }, { mode: 'stock', q: '<B>&"' }]) } });
  await t.ctx.runExposureSearch();
  assert.equal(t.fetches.length, 1, 'exhausted is not retried');
  assert.deepEqual(t.timeouts, []);
  const h = t.results.innerHTML;
  assert.match(h, /Today's limit for new exposure searches has been reached/);
  assert.match(h, /Searches already made today still return instantly\. New searches resume at 00:00 UTC/);
  assert.match(h, /id="expCountdown">in 14h 00m 00s</);
  assert.match(h, /Searched in this browser today/);
  assert.ok(h.includes('>APPLE</button>') && h.includes('>US (country)</button>'), 'today\'s terms listed');
  assert.ok(h.includes('&lt;B&gt;&amp;&quot;') && !h.includes('<B>'), 'terms are escaped');
  // Live countdown: one interval, updates each second, stops at 00:00 UTC.
  assert.equal(t.intervals.size, 1);
  const [{ fn, ms }] = [...t.intervals.values()];
  assert.equal(ms, 1000);
  t.ctx.__now = NOW + 61000; fn();
  assert.equal(t.countdown.textContent, 'in 13h 58m 59s');
  t.ctx.__now = Date.parse(MIDNIGHT); fn();
  assert.equal(t.countdown.textContent, 'now — search again');
  assert.equal(t.intervals.size, 0, 'countdown stopped');
});

test('exhausted: a listed term reruns the search (switching to its mode) — it is served from the edge cache', async () => {
  const t = load({ replies: [EXHAUSTED, OK], storage: { [KEY]: today([{ mode: 'country', q: 'US' }]) } });
  await t.ctx.runExposureSearch();
  assert.match(t.results.innerHTML, /onclick="etfExpRerun\(0\)"/);
  t.ctx.etfExpRerun(0);
  await new Promise((r) => setImmediate(r));
  assert.equal(t.panel._expMode, 'country');
  assert.equal(t.input.value, 'US');
  assert.equal(t.fetches[1], 'https://proxy.test/api/etf-exposure?country=US&meta=fc');
  assert.equal(t.intervals.size, 0, 'a new search stops the countdown');
});

test('terms are kept per UTC day: an earlier day\'s list is not shown and is replaced on the next answer', async () => {
  const stale = JSON.stringify({ day: '2026-12-06', terms: [{ mode: 'stock', q: 'OLDTERM' }] });
  let t = load({ replies: [EXHAUSTED], storage: { [KEY]: stale } });
  await t.ctx.runExposureSearch();
  assert.ok(!t.results.innerHTML.includes('OLDTERM'));
  assert.match(t.results.innerHTML, /No searches from this browser today\./);
  t = load({ replies: [OK], storage: { [KEY]: stale } });
  await t.ctx.runExposureSearch();
  assert.deepEqual(JSON.parse(t.store.get(KEY)), { day: '2026-12-07', terms: [{ mode: 'stock', q: 'NVIDIA' }] });
  // Duplicates move to the front; the list is capped at 50.
  const many = Array.from({ length: 60 }, (_, i) => ({ mode: 'stock', q: `T${i}` }));
  t = load({ replies: [OK], storage: { [KEY]: today([...many, { mode: 'stock', q: 'NVIDIA' }]) } });
  await t.ctx.runExposureSearch();
  const saved = JSON.parse(t.store.get(KEY)).terms;
  assert.equal(saved.length, 50);
  assert.deepEqual(saved[0], { mode: 'stock', q: 'NVIDIA' });
  assert.equal(saved.filter((x) => x.q === 'NVIDIA').length, 1);
});

test('storage unavailable (throws): no error, the list falls back to this page\'s memory', async () => {
  const t = load({ replies: [OK, EXHAUSTED], storage: 'throw' });
  await t.ctx.runExposureSearch();
  assert.ok(t.results.innerHTML.includes('QQQX'));
  t.input.value = 'APPLE';
  await t.ctx.runExposureSearch();
  assert.match(t.results.innerHTML, /Today's limit for new exposure searches has been reached/);
  assert.ok(t.results.innerHTML.includes('>NVIDIA</button>'), 'remembered in memory');
});

test('a newer search during a busy wait ends the older one (it never overwrites the screen)', async () => {
  let calls = 0;
  const t = load({ replies: (url) => (url.includes('OLD') ? BUSY : (calls++, OK)) , query: 'OLD' });
  const older = t.ctx.runExposureSearch();
  await Promise.resolve(); await Promise.resolve();
  t.input.value = 'NEW';
  await t.ctx.runExposureSearch();
  await older;
  assert.equal(t.fetches.filter((u) => u.includes('OLD')).length, 1, 'the older search did not retry');
  assert.ok(t.results.innerHTML.includes('QQQX'), 'the newer answer stays on screen');
  assert.equal(calls, 1);
});

test('other errors are shown as before (no change): 400 text and the fail-closed meter message', async () => {
  for (const msg of ['Invalid stock: 1–64 letters', 'busy: exposure search is unavailable right now — try a recent search or later']) {
    const t = load({ replies: [{ status: msg.startsWith('busy') ? 503 : 400, body: { ok: false, error: msg } }] });
    await t.ctx.runExposureSearch();
    assert.equal(t.fetches.length, 1, 'not retried');
    assert.ok(t.results.innerHTML.includes(msg));
  }
});
