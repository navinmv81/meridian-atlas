#!/usr/bin/env node
// MA-DEC-BND.SHOW — the deal total (`proceeds_total`) row in the bond view, the remaining withholding, and the #/fi header wording (N1).
// The REAL App/ma-entities.js in a vm with a minimal DOM stub (as bond-ui / fi-010); the REAL WITHHELD_FIELDS. No network, no D1.
//   node "App/Corporate Atlas/tests/bnd-show.test.mjs"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CA = path.resolve(HERE, '..');
const APP = path.resolve(CA, '..');
const SRC = readFileSync(process.env.MA_ENTITIES_SRC || path.join(APP, 'ma-entities.js'), 'utf8');
const { WITHHELD_FIELDS, applyWithheld } = await import(pathToFileURL(path.join(CA, 'bonds', 'bonds-offering.mjs')).href);

function makeEl(tag = 'div') {
  return { tagName: tag, innerHTML: '', className: '', id: '', dataset: {}, style: { cssText: '', display: '' }, isConnected: false, textContent: '',
    remove() {}, querySelector() { return null; }, querySelectorAll() { return []; }, insertAdjacentHTML() {}, addEventListener() {}, closest() { return null; } };
}
const head = { appendChild(e) { head.kids.push(e); }, kids: [] };
const ctx = {
  console: { ...console, error() {}, warn() {}, log() {} }, CSS: { escape: s => s }, URLSearchParams, setTimeout, clearTimeout,
  CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
  location: { pathname: '/', search: '', hash: '' },
  history: { state: null, pushState() {}, replaceState() {}, back() {}, go() {} },
  document: { body: { ...makeEl('body'), appendChild() {} }, head, createElement: makeEl, addEventListener() {}, dispatchEvent() {},
    getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; } },
  _nextAtlasOverlayZ: () => 1600,
  data_entitiesGet: async () => ({ ok: false, status: 500, data: null }),
};
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(SRC, ctx, { filename: 'ma-entities.js' });
const ui = (fn, ...args) => { ctx.__args = args; return vm.runInContext(`${fn}(...__args)`, ctx); };
const dec = h => h.replace(/&#39;/g, "'").replace(/&amp;/g, '&');

const URL_A = 'https://www.sec.gov/Archives/edgar/data/1/a.htm';
const SRC_UOP = { doc: '424b', url: URL_A, part: 'use of proceeds', heading: 'USE OF PROCEEDS', anchor: 'uop1', page: 'S-13' };
const bond = { principal_amount: 5e8, currency: 'USD', maturity_date: '2030-06-15', rate_type: 'fixed', coupon_rate: 5, source_url: URL_A };
const total = (value_text, value_num, o = {}) => ({ field: 'proceeds_total', state: 'disclosed', value_text, value_num, value_date: null, source: SRC_UOP, ...o });
const page = (facts, withheld = {}) => dec(ui('_fiOfferingHtml', { bond, offering: { facts, parties: [], withheld, document: 'prospectus supplement' } }, 'ISSUER A INC'));
const LABEL = '<div class="fi-k">Proceeds, whole deal</div>';
const rowOf = h => { const i = h.indexOf(LABEL); return i < 0 ? null : h.slice(i, h.indexOf('<div class="fi-kv">', i + 1) < 0 ? undefined : h.indexOf('<div class="fi-kv">', i + 1)); };

// ── the four basis strings → exact text, with a source link ──
for (const [vt, num, want] of [
  ['USD · approximately, after expenses', 36.78e9, '$36.78bn (about; after the bank fee and expenses)'],      // Amazon
  ['EUR · approximately, before expenses', 1.29e9, '€1.29bn (about; after the bank fee, before other expenses)'], // Realty Income
  ['USD · before expenses', 11.9e9, '$11.9bn (before expenses)'],                                                 // UNH
  ['GBP · approximately', 742.5e6, '£742.5m (about)'],
]) test(`basis "${vt.split(' · ')[1]}" → "${want}" with a source link`, () => {
  const r = rowOf(page([total(vt, num)]));
  assert.ok(r, 'row shown');
  assert.match(r, new RegExp(`<div class="fi-v"><span>${want.replace(/[()$.]/g, '\\$&')}</span>`));
  assert.ok(r.includes(`href="${URL_A}`) || r.includes('href="https://www.sec.gov/'), r);
});

test('placed directly after "Proceeds to the issuer before expenses"', () => {
  const h = page([total('USD · before expenses', 1e9), { field: 'proceeds_pct', state: 'disclosed', value_num: 99.1, source: SRC_UOP }]);
  const a = h.indexOf('<div class="fi-k">Proceeds to the issuer before expenses</div>'), b = h.indexOf(LABEL);
  assert.ok(a > 0 && b > a, `${a} ${b}`);
  assert.equal(h.slice(a, b).split('<div class="fi-kv">').length, 2, 'no row between them');
});

test('unknown basis (or none) → "Not read yet", never an unlabelled number', () => {
  for (const vt of ['USD · roughly', 'USD', null]) {
    const r = rowOf(page([total(vt, 2e9)]));
    assert.ok(r, `row shown for ${vt}`);
    assert.ok(r.includes('<div class="fi-v">Not read yet</div>'), r);
    assert.ok(!/2(\.0)?bn|2,000,000,000/.test(r), r);
  }
});

test('withheld "row" → no row, even with the fact present', () => {
  assert.equal(rowOf(page([total('USD · before expenses', 1e9)], { proceeds_total: 'row' })), null);
});

test('no fact, or not disclosed → no row ("Show where found")', () => {
  assert.equal(rowOf(page([])), null);
  assert.equal(rowOf(page([total(null, null, { state: 'not_disclosed' })])), null);
});

test('values are escaped (_esc)', () => {
  const raw = ui('_fiOfferingHtml', { bond, offering: { facts: [total('<b>X · before expenses', 1e9)], parties: [], withheld: {}, document: 'x' } }, 'I');
  assert.ok(!raw.includes('<b>X'), 'raw markup not passed through');
  assert.ok(raw.includes('&lt;b&gt;X 1bn (before expenses)'), raw.slice(raw.indexOf('whole deal')));
});

// ── the other two fields stay withheld; proceeds_total is released ──
test('WITHHELD_FIELDS: use_of_proceeds (row) and the place list (value_text) still withheld; proceeds_total released', () => {
  assert.deepEqual({ ...WITHHELD_FIELDS }, { use_of_proceeds: 'row', selling_restrictions: 'value_text' });
  const facts = [
    { field: 'use_of_proceeds', value_text: '["general corporate purposes"]' },
    { field: 'selling_restrictions', value_text: 'EEA, UK' },
    { field: 'proceeds_total', value_text: 'USD · before expenses', value_num: 1e9 },
  ];
  const w = applyWithheld(facts);
  assert.equal(w.filter(f => f.field === 'use_of_proceeds').length, 0);
  assert.equal(w.find(f => f.field === 'selling_restrictions').value_text, null);
  assert.equal(w.find(f => f.field === 'proceeds_total').value_num, 1e9);
});

test('UI: withheld use_of_proceeds still reads "Not read yet"; the place list is not shown', () => {
  const h = page([{ field: 'selling_restrictions', state: 'disclosed', value_text: null, source: { ...SRC_UOP, part: 'underwriting', heading: 'Selling Restrictions', page: 'S-23' } }], WITHHELD_FIELDS);
  assert.ok(/<div class="fi-k">What the money is for<\/div><div class="fi-v">Not read yet<\/div>/.test(h), h);
  assert.ok(!h.includes('EEA'));
});

// ── N1: #/fi header "N SEC filings · B bonds shown · <filing classes>" (no colon); rows unchanged ──
test('N1: directory header has no colon; bonds shown sits beside the filing count', () => {
  const c = { filings: 37, shown: 3, drafts_replaced: 1, drafts_open: 1, could_not_read: 1, not_covered: 31, unknown_reason: 1 };
  assert.equal(ui('_fiDirDocsText', c), "37 SEC filings · 3 bonds shown · 1 draft replaced · 1 draft open · 1 filing we couldn't read · 31 not covered · 1 reason unknown");
  assert.equal(ui('_fiDirDocsText', { filings: 1, shown: 0 }), '1 SEC filing · 0 bonds shown · 0 drafts replaced · 0 drafts open · 0 filings we couldn\'t read · 0 not covered · 0 reason unknown');
  assert.equal(ui('_fiDirDocsText', c, true), "37 SEC filings · 1 draft replaced · 1 draft open · 1 filing we couldn't read · 31 not covered · 1 reason unknown");
  assert.equal(ui('_fiDirDocsText', { filings: 0 }, true), '0 SEC filings');
});
