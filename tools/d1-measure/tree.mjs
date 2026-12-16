// MA-DEC-D1TOOL — EXPLAIN QUERY PLAN trees from D1's rows ({id, parent, detail}) and the M-S1 plan rules.
// Tree text format = the MEASURE v2 run's `out/<step>.tree.txt` (report 0b7fc8b2… §6): one line per node, two spaces of
// indent per depth, subquery numbers normalised, whitespace collapsed, trailing newline. So its sha256 can be compared
// with the sha256 values recorded there (Control v3 amendment 4).
import { sha256 } from './render.mjs';

export const normDetail = (t) => String(t).replace(/\(subquery-\d+\)/g, '(subquery-N)').replace(/SUBQUERY \d+/g, 'SUBQUERY N').replace(/\s+/g, ' ').trim();
const isBloom = (t) => /^BLOOM FILTER\b/.test(t);

// rows → [{ depth, text, id, parent }] in tree order
export function planNodes(rows) {
  if (!Array.isArray(rows) || rows.some((r) => typeof r?.id !== 'number' || typeof r?.parent !== 'number' || typeof r?.detail !== 'string')) {
    throw new Error('plan: EXPLAIN QUERY PLAN rows must have numeric id, parent and string detail');
  }
  const kids = new Map();
  for (const r of rows) { if (!kids.has(r.parent)) kids.set(r.parent, []); kids.get(r.parent).push(r); }
  const out = [];
  const walk = (p, d) => { for (const r of kids.get(p) || []) { out.push({ depth: d, text: normDetail(r.detail), id: r.id, parent: r.parent }); walk(r.id, d + 1); } };
  walk(0, 0);
  if (out.length !== rows.length) throw new Error(`plan: ${rows.length - out.length} row(s) not reachable from parent 0`);
  return out;
}

export const treeText = (nodes) => `${nodes.map((n) => '  '.repeat(n.depth) + n.text).join('\n')}\n`;
export const treeSha = (nodes) => sha256(treeText(nodes));
const noBloom = (nodes) => nodes.filter((n) => !isBloom(n.text));

// Compare with a baseline tree text (same format). BLOOM FILTER notes are ignored on both sides (Control v3 amendment 3).
export function compareBaseline(nodes, baselineText) {
  const a = noBloom(nodes).map((n) => '  '.repeat(n.depth) + n.text);
  const b = String(baselineText).split('\n').filter((l) => l.trim() !== '').filter((l) => !isBloom(l.trim()));
  const diffs = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) diffs.push({ line: i, d1: a[i] ?? null, baseline: b[i] ?? null });
  return diffs;
}

const tableOf = (t) => {
  const m = t.match(/^(?:SCAN|SEARCH) (\(subquery-N\)|\S+)/);
  return m ? m[1] : null;
};

// M-S1 (HARDEN.REVIEW §6 M0, refined; Control v3 amendment 3). Returns a list of hits (empty = pass).
//   rules.forbid             substrings that may not appear in any node (e.g. "SCAN fund_holdings_monthly", "CORRELATED")
//   rules.correlated_allow   a CORRELATED node is allowed only if one of its direct children contains one of these
//   rules.inner_scan_allow   "outer -> inner" pairs: an inner-loop SCAN (a SCAN after an earlier SCAN/SEARCH sibling under
//                            the same parent; BLOOM notes ignored, SCAN CONSTANT ROW is not a loop) must be listed here
export function mS1(nodes, rules) {
  const hits = [];
  const forbid = rules.forbid || [];
  const corrAllow = rules.correlated_allow || [];
  const allow = new Set(rules.inner_scan_allow || []);
  const kids = new Map();
  for (const n of nodes) { if (!kids.has(n.parent)) kids.set(n.parent, []); kids.get(n.parent).push(n); }
  for (const n of nodes) {
    for (const f of forbid) {
      if (!n.text.includes(f)) continue;
      if (f === 'CORRELATED' && corrAllow.length && (kids.get(n.id) || []).some((k) => corrAllow.some((a) => k.text.includes(a)))) continue;
      hits.push(`forbidden "${f}": ${n.text}`);
    }
  }
  for (const [, sib] of kids) {
    let outer = null;
    for (const n of sib) {
      if (isBloom(n.text)) continue;
      const loop = /^(SCAN|SEARCH) /.test(n.text) && !/^SCAN CONSTANT ROW/.test(n.text);
      if (!loop) continue;
      if (outer && /^SCAN /.test(n.text)) {
        const pair = `${tableOf(outer)} -> ${tableOf(n.text)}`;
        if (!allow.has(pair)) hits.push(`inner-loop SCAN not on the exemption list: ${outer} -> ${n.text}`);
      }
      outer = n.text;
    }
  }
  return hits;
}
