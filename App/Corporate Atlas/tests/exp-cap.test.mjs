// MA-DEC-EXP.CAP (EXP-D2) — one plain reason for funds over the look-through caps.
// Checks that every place the exposure screen shows a 422 too_large reason shows exp_tooLargeSentence's sentence:
// row badge, header chip, "What your portfolio is made of", "What we couldn't analyse" and the compare line;
// for a row-cap body (BND-like), a size-cap body (VXUS-like) and a body without numbers; and that the ticker is
// escaped. Loads the real ma-entities.js in a vm context with a minimal DOM stub. No network, no D1.
// Run: node "App/Corporate Atlas/tests/exp-cap.test.mjs"   (EXP_SRC=<path> runs against another copy — the
// mutation check: run against the pre-packet file, it must fail)
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = readFileSync(process.env.EXP_SRC || path.join(HERE, '../../ma-entities.js'), 'utf8');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) pass++;
  else { fail++; console.log(`FAIL ${name}${extra !== undefined ? ' — ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 400) : ''}`); }
}
const T = f => { try { return f(); } catch (e) { return `THREW ${e && e.message}`; } };
const plain = x => JSON.parse(JSON.stringify(x));

function makeEl(tag = 'div') {
  return { tagName: tag, innerHTML: '', style: {}, dataset: {}, appendChild() {}, addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; } };
}
const ctx = {
  console: { ...console, error() {}, warn() {} },
  setTimeout, clearTimeout,
  location: { pathname: '/', search: '', hash: '' },
  history: { state: null, pushState() {}, replaceState() {} },
  document: { body: makeEl('body'), createElement: makeEl, addEventListener() {}, getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; } },
  fetch: async () => { throw new Error('no network in tests'); },
};
ctx.window = ctx;
ctx.addEventListener = () => {};
vm.createContext(ctx);
vm.runInContext(SRC, ctx, { filename: 'ma-entities.js' });
const { exp_compute, exp_rowStatus } = ctx;

// --- fixtures (route bodies as entities-api.js sends them) -----------------------------------------
const body = (sym, month, ents, tiers, extra = {}) => ({ symbol: sym, report_month: month, previous_month: null, filing_date: '2026-04-23',
  holdings_count: 10, tiers, entities: ents, unmapped_top: [], contract: 'exp-1', computed_at: '2026-11-18T00:00:00Z', ...extra });
const EEM = body('EEM', '2026-02', [[1, 'A Co', 60, 2, 'isin_tier1', 95, 0], [2, 'B Co', 30, 1, 'heuristic', 0, 0]], { isin_tier1: [2, 60], heuristic: [1, 30], unmapped: [1, 8] });
const ok = d => ({ ok: true, status: 200, data: d });
const er = (status, data) => ({ ok: false, status, data });
const M = obj => new Map(Object.entries(obj));

// Row cap, BND-like (A1: 10,000 holdings).
const ROWS = sym => er(422, { error: 'too_large', limit: 'rows', symbol: sym, report_month: '2026-09', holdings_count: 17368,
  max_holdings: 10000, estimated_rows_read: 86840, max_rows_read: 50000, newest_stored_month: '2026-10' });
// Size cap, VXUS-like (W1R3: 128 KiB).
const SIZE = sym => er(422, { error: 'too_large', limit: 'size', symbol: sym, report_month: '2026-09', holdings_count: 8878,
  body_bytes: 369480, max_body_bytes: 131072, newest_stored_month: '2026-10' });
// No numbers at all.
const BARE = () => er(422, { error: 'too_large' });

const ROW_S = t => `${t} holds 17,368 securities. Live look-through covers funds of up to 10,000 holdings, so this fund is not included here yet.`;
const SIZE_S = t => `${t}'s holdings list is too large to look through live, so this fund is not included here yet.`;
const CASES = [['row cap (BND-like)', 'BND', ROWS, ROW_S], ['size cap (VXUS-like)', 'VXUS', SIZE, SIZE_S], ['no numbers', 'XYZ', BARE, SIZE_S]];

// --- the helper itself ------------------------------------------------------------------------------
check('exp_tooLargeSentence is a global function', typeof ctx.exp_tooLargeSentence === 'function');
const H = (o, t) => T(() => ctx.exp_tooLargeSentence(o, t));
check('helper: row cap', H({ reason: 'too_large', limit: 'rows', holdings_count: 17368, max_holdings: 10000 }, 'BND') === ROW_S('BND'));
check('helper: size cap', H({ reason: 'too_large', limit: 'size', holdings_count: 8878, body_bytes: 369480, max_body_bytes: 131072 }, 'VXUS') === SIZE_S('VXUS'));
check('helper: no numbers', H({ reason: 'too_large' }, 'XYZ') === SIZE_S('XYZ'));
check('helper: rows without max_holdings → no-numbers sentence', H({ reason: 'too_large', limit: 'rows', holdings_count: 17368 }, 'BND') === SIZE_S('BND'));
check('helper: rows without holdings_count → no-numbers sentence', H({ reason: 'too_large', limit: 'rows', max_holdings: 10000 }, 'BND') === SIZE_S('BND'));
check('helper: rows with non-numeric / zero numbers → no-numbers sentence',
  H({ limit: 'rows', holdings_count: 'x', max_holdings: 10000 }, 'BND') === SIZE_S('BND') && H({ limit: 'rows', holdings_count: 0, max_holdings: 10000 }, 'BND') === SIZE_S('BND'));
check('helper: no ticker → "This fund"', H({ limit: 'rows', holdings_count: 17368, max_holdings: 10000 }, '') === ROW_S('This fund')
  && H({ limit: 'size' }, null) === "This fund's holdings list is too large to look through live, so this fund is not included here yet.");
check('helper: no date promised', !/\b(20\d\d|soon|next month|by )\b/i.test(H({ limit: 'rows', holdings_count: 1, max_holdings: 1 }, 'A') + H({}, 'A')));
check('helper: no banned words', !/current ownership|all holders|complete|real-?time|real time/i.test(ROW_S('A') + SIZE_S('A')));

// --- each call site, each body ------------------------------------------------------------------------
const text = html => String(html).replace(/<[^>]*>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// the row badge is rendered through _expRenderRows (needs a layer with a DOM stub and the session cache)
function rowBadgeHtml(sym, res) {
  return T(() => {
    vm.runInContext('_expLT.clear()', ctx);
    ctx.__r = res; ctx.__s = sym;
    vm.runInContext('_expLT.set(__s, __r)', ctx);
    const rowsEl = makeEl();
    const root = { ...makeEl(), contains: () => false, querySelector: sel => (sel === '.exp-rows' ? rowsEl : makeEl()) };
    // the rows markup is written first; the stub does not model the total/messages parts that follow, so a later
    // throw there is ignored — only the rows markup is checked.
    try { ctx._expRenderRows({ el: root, exp: { inputs: [{ type: 'etf', symbol: sym, allocation: '40' }] } }); } catch (e) { /* see above */ }
    return rowsEl.innerHTML;
  });
}
for (const [name, sym, mk, S] of CASES) {
  const want = S(sym);
  // 1. row badge (pure status + rendered)
  check(`${name}: row status text`, T(() => plain(exp_rowStatus({ type: 'etf', symbol: sym, allocation: '40' }, mk(sym))).text) === want);
  const rb = rowBadgeHtml(sym, mk(sym));
  check(`${name}: row badge rendered once, no separate count suffix`, text(rb).includes(want) && text(rb).split(want).length === 2 && !/\(\d[\d,]* holdings\)/.test(text(rb)), text(rb));
  // a result with the capped fund next to a computed one
  const res = T(() => exp_compute([{ type: 'etf', symbol: 'EEM', allocation: '60' }, { type: 'etf', symbol: sym, allocation: '40' }], M({ EEM: ok(EEM), [sym]: mk(sym) })));
  // 2. header chip
  check(`${name}: header chip`, text(T(() => ctx._expHeaderHtml(res))).includes(`${sym} · ${want}`), text(T(() => ctx._expHeaderHtml(res))));
  // 3. "What your portfolio is made of"
  check(`${name}: portfolio panel sentence`, text(T(() => ctx._expReconHtml(res, { exp: {} }))).includes(`Not analysed: ${sym} (40.00%) ${want}`), text(T(() => ctx._expReconHtml(res, { exp: {} }))));
  // 4. "What we couldn't analyse"
  const g = text(T(() => ctx._expGapsHtml({ id: 'L1' }, res)));
  check(`${name}: couldn't-analyse panel sentence`, g.includes(`${sym} 40.00% — ${want}`) && !/\(\d[\d,]* holdings\)/.test(g), g);
  // 5. compare line (a too-large previous month)
  const cur = body(sym, '2026-09', [[1, 'A Co', 60, 1, 'isin_tier1', 95, 0]], { isin_tier1: [1, 60] }, { previous_month: '2026-08' });
  const resC = T(() => exp_compute([{ type: 'etf', symbol: sym, allocation: '100' }], M({ [sym]: ok(cur) }), { previous: M({ [sym]: mk(sym) }) }));
  const cmp = text(T(() => ctx._expCompareHtml({ exp: { compare: true } }, resC)));
  check(`${name}: compare line`, cmp.includes(`${sym} : Aug 2026 ${want}`), cmp);
}

// --- the ticker is escaped wherever it enters HTML ------------------------------------------------------
{
  const evil = '<B>&X';
  const esc = '&lt;B&gt;&amp;X';
  const res = plain(T(() => exp_compute([{ type: 'etf', symbol: 'EEM', allocation: '60' }, { type: 'etf', symbol: 'BND', allocation: '40' }], M({ EEM: ok(EEM), BND: ROWS('BND') }))));
  for (const r of res.inputs || []) if (r.symbol === 'BND') { r.symbol = evil; r.label = evil; }
  for (const r of (res.gaps && res.gaps.unsupported) || []) { r.symbol = evil; r.label = evil; }
  const hh = String(T(() => ctx._expHeaderHtml(res))), rh = String(T(() => ctx._expReconHtml(res, { exp: {} }))), gh = String(T(() => ctx._expGapsHtml({ id: 'L1' }, res)));
  check('_esc: header chip', hh.includes(`${esc} holds 17,368 securities.`) && !hh.includes(evil), hh);
  check('_esc: portfolio panel', rh.includes(`${esc} holds 17,368 securities.`) && !rh.includes(evil), rh);
  check("_esc: couldn't-analyse panel", gh.includes(`${esc} holds 17,368 securities.`) && !gh.includes(evil), gh);
  const rb = rowBadgeHtml(evil, ROWS(evil));
  check('_esc: row badge', rb.includes(`${esc} holds 17,368 securities.`) && !rb.includes(evil), rb);
  const cur = body('BND', '2026-09', [[1, 'A Co', 60, 1, 'isin_tier1', 95, 0]], { isin_tier1: [1, 60] }, { previous_month: '2026-08' });
  const resC = plain(T(() => exp_compute([{ type: 'etf', symbol: 'BND', allocation: '100' }], M({ BND: ok(cur) }), { previous: M({ BND: ROWS('BND') }) })));
  for (const e of (resC.delta && resC.delta.etfs) || []) e.symbol = evil;
  const ch = String(T(() => ctx._expCompareHtml({ exp: { compare: true } }, resC)));
  check('_esc: compare line', ch.includes(`${esc} holds 17,368 securities.`) && !ch.includes(evil), ch);
  check('_esc: size sentence', String(T(() => ctx._esc(ctx.exp_tooLargeSentence({ limit: 'size' }, evil)))).startsWith(`${esc}'s holdings list`));
}

// --- no other change: existing outcome fields and state kept --------------------------------------------
{
  const oc = plain(T(() => ctx._expOutcome(ROWS('BND'))));
  check('outcome unchanged: unsupported / too_large / data-layer message / all fields', oc.status === 'unsupported' && oc.reason === 'too_large' && oc.limit === 'rows'
    && oc.message === 'not supported: too large for live look-through' && oc.holdings_count === 17368 && oc.max_holdings === 10000 && oc.report_month === '2026-09'
    && oc.body_bytes === null && oc.max_body_bytes === null, oc);
  check('no new request: the UI block fetches nothing new', (SRC.match(/_expuiGet\(`[^`]*`/g) || []).every(c => /\/api\/exposure\/etf\/|\/api\/entities\/search|\/api\/entities\/\$\{/.test(c)));
  check('old wording gone from the source', !SRC.includes('not supported: too large to look through here') && !SRC.includes('This fund is too large to look through here'));
}

console.log(`exp-cap: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
