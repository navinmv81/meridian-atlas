// MA-DEC-D1TOOL — EXPLAIN QUERY PLAN trees from D1's rows ({id, parent, detail}) and the M-S1 plan rules.
// Tree text format = the MEASURE v2 run's `out/<step>.tree.txt` (report 0b7fc8b2… §6): one line per node, two spaces of
// indent per depth, subquery numbers normalised, whitespace collapsed, trailing newline. So its sha256 can be compared
// with the sha256 values recorded there (Control v3 amendment 4).
import { sha256, tokenize } from './render.mjs';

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

// Alias → table map derived from the statement text (MA-DEC-D1TOOL.FIX D-7 / review F-7). SQLite prints a scan of an
// aliased table under its alias (`SCAN h`, not `SCAN fund_holdings_monthly`), so a forbid entry "SCAN <table>" alone is
// blind to it. Every `FROM|JOIN <name> [AS] <alias>` in the code (literals and comments skipped) adds alias → name; an
// alias used for more than one name keeps all of them (M-S1 then treats a scan of it as a scan of each).
const NOT_ALIAS = new Set(['ON', 'USING', 'WHERE', 'GROUP', 'ORDER', 'LIMIT', 'HAVING', 'WINDOW', 'UNION', 'EXCEPT', 'INTERSECT',
  'JOIN', 'CROSS', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'NATURAL', 'INDEXED', 'NOT', 'AS', 'SELECT', 'VALUES', 'WITH', 'RETURNING']);
export function aliasMap(sql) {
  const map = new Map();
  if (typeof sql !== 'string') return map;
  const code = tokenize(sql).map((x) => (x.t === 'code' ? x.s : ' ')).join('');
  // the alias is read in a look-ahead, so a keyword after the name (`FROM a JOIN b x`) is not consumed. Comma joins
  // (`FROM a x, b y`) are not read: no kit statement uses one.
  for (const m of code.matchAll(/\b(?:FROM|JOIN)\s+([A-Za-z_][A-Za-z0-9_]*)(?=(?:\s+(?:AS\s+)?([A-Za-z_][A-Za-z0-9_]*))?)/gi)) {
    const [, name, alias] = m;
    if (!alias || NOT_ALIAS.has(alias.toUpperCase()) || alias === name) continue;
    if (!map.has(alias)) map.set(alias, new Set());
    map.get(alias).add(name);
  }
  return map;
}

// M-S1 (HARDEN.REVIEW §6 M0, refined; Control v3 amendment 3). Returns a list of hits (empty = pass).
//   rules.forbid             substrings that may not appear in any node (e.g. "SCAN fund_holdings_monthly", "CORRELATED")
//   rules.correlated_allow   a CORRELATED node is allowed only if one of its direct children contains one of these
//   rules.inner_scan_allow   "outer -> inner" pairs: an inner-loop SCAN (a SCAN after an earlier SCAN/SEARCH sibling under
//                            the same parent; BLOOM notes ignored, SCAN CONSTANT ROW is not a loop) must be listed here
//   sql (D-7)                the statement the plan is for: a SCAN/SEARCH of an alias is also checked against `forbid`
//                            as a SCAN/SEARCH of the table(s) the statement gives that alias (aliasMap)
export function mS1(nodes, rules, sql) {
  const aliases = aliasMap(sql);
  const asTables = (t) => {
    const m = t.match(/^(SCAN|SEARCH) (\S+)(.*)$/);
    if (!m || !aliases.has(m[2])) return [];
    return [...aliases.get(m[2])].map((tbl) => ({ text: `${m[1]} ${tbl}${m[3]}`, alias: m[2] }));
  };
  const hits = [];
  const forbid = rules.forbid || [];
  const corrAllow = rules.correlated_allow || [];
  const allow = new Set(rules.inner_scan_allow || []);
  const kids = new Map();
  for (const n of nodes) { if (!kids.has(n.parent)) kids.set(n.parent, []); kids.get(n.parent).push(n); }
  for (const n of nodes) {
    for (const f of forbid) {
      if (n.text.includes(f)) {
        if (f === 'CORRELATED' && corrAllow.length && (kids.get(n.id) || []).some((k) => corrAllow.some((a) => k.text.includes(a)))) continue;
        hits.push(`forbidden "${f}": ${n.text}`);
        continue;
      }
      const via = asTables(n.text).find((r) => r.text.includes(f));
      if (via) hits.push(`forbidden "${f}": ${n.text} (${via.alias} = ${via.text.split(' ')[1]} in the statement)`);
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
