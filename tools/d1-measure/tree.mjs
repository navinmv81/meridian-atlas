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
// blind to it. Every table reference in a FROM clause — after FROM, after JOIN, or after a comma of a comma join — of the
// form `<name> [AS] <alias>` adds alias → name; an alias used for more than one name keeps all of them (M-S1 then treats
// a scan of it as a scan of each). MA-DEC-D1TOOL.DAY2 N-3 (FIX.REVIEW R-3): the name may be quoted ("x", `x`, [x]) or
// schema-qualified (main.x, "main"."x"); the table part is what is mapped. Comma joins are read inside FROM clauses only.
const NOT_ALIAS = new Set(['ON', 'USING', 'WHERE', 'GROUP', 'ORDER', 'LIMIT', 'HAVING', 'WINDOW', 'UNION', 'EXCEPT', 'INTERSECT',
  'JOIN', 'CROSS', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'OUTER', 'NATURAL', 'INDEXED', 'NOT', 'AS', 'SELECT', 'VALUES', 'WITH', 'RETURNING']);
const FROM_END = new Set(['WHERE', 'GROUP', 'ORDER', 'LIMIT', 'HAVING', 'WINDOW', 'UNION', 'EXCEPT', 'INTERSECT', 'RETURNING', 'SELECT', 'VALUES']);
// a quoted identifier → its name ("a""b" → a"b, [x] → x); a name that is not a plain identifier gets an \u0001 mark, so it is
// never read as a table or alias of the [A-Za-z_]\w* forms below
const unquote = (s) => {
  const q = s[0];
  const name = q === '[' ? s.slice(1, -1) : s.slice(1, -1).replaceAll(q + q, q);
  return /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) ? name : `\u0001${name.replace(/\s/g, '_')}\u0001`;
};
export function aliasMap(sql) {
  const map = new Map();
  if (typeof sql !== 'string') return map;
  // the code with literals and comments blanked and quoted identifiers unquoted, as one word each
  const code = tokenize(sql).map((x) => (x.t === 'code' ? x.s : x.t === 'ident' ? ` ${unquote(x.s)} ` : ' ')).join('');
  // words and punctuation with their nesting depth
  const toks = [];
  let depth = 0;
  for (const m of code.matchAll(/[A-Za-z_][A-Za-z0-9_]*|\u0001[^\u0001]*\u0001|[(),.]|[^\sA-Za-z_(),.]+/g)) {
    const v = m[0];
    if (v === ')') depth--;
    toks.push({ v, u: v.toUpperCase(), depth, word: /^[A-Za-z_]/.test(v) });
    if (v === '(') depth++;
  }
  // MA-DEC-D1TOOL.DAY2B H-6 (DAY2.REVIEW N-3 residual): SQL names ignore case, so the alias key is kept in lower case
  // (look it up with .toLowerCase()); the table name is kept as written and matched against forbid ignoring case (mS1)
  const add = (alias, name) => {
    if (!alias || NOT_ALIAS.has(alias.toUpperCase()) || alias.toLowerCase() === name.toLowerCase()) return;
    const key = alias.toLowerCase();
    if (!map.has(key)) map.set(key, new Set());
    map.get(key).add(name);
  };
  // read one table reference starting at k: [schema .] name [[AS] alias]
  const ref = (k) => {
    let t = toks[k];
    if (!t || !t.word || NOT_ALIAS.has(t.u)) return;
    let name = t.v, j = k + 1;
    if (toks[j]?.v === '.' && toks[j + 1]?.word) { name = toks[j + 1].v; j += 2; }
    t = toks[j];
    if (t && t.u === 'AS') t = toks[j + 1];
    if (t && t.word && t.depth === toks[k].depth) add(t.v, name);
  };
  const inFrom = [];   // per depth: inside a FROM clause?
  for (let k = 0; k < toks.length; k++) {
    const t = toks[k];
    if (t.v === '(') { inFrom[t.depth + 1] = false; continue; }
    if (t.v === ')') { inFrom[t.depth + 1] = false; continue; }
    if (t.u === 'FROM') { inFrom[t.depth] = true; ref(k + 1); continue; }
    if (FROM_END.has(t.u)) { inFrom[t.depth] = false; continue; }
    if (t.u === 'JOIN') { ref(k + 1); continue; }
    if (t.v === ',' && inFrom[t.depth]) ref(k + 1);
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
    if (!m || !aliases.has(m[2].toLowerCase())) return [];
    return [...aliases.get(m[2].toLowerCase())].map((tbl) => ({ text: `${m[1]} ${tbl}${m[3]}`, alias: m[2] }));
  };
  // H-6: a forbid entry matches a node (or the node read through an alias) ignoring case
  const has = (text, f) => text.toLowerCase().includes(f.toLowerCase());
  const hits = [];
  const forbid = rules.forbid || [];
  const corrAllow = rules.correlated_allow || [];
  const allow = new Set(rules.inner_scan_allow || []);
  const kids = new Map();
  for (const n of nodes) { if (!kids.has(n.parent)) kids.set(n.parent, []); kids.get(n.parent).push(n); }
  for (const n of nodes) {
    for (const f of forbid) {
      if (has(n.text, f)) {
        if (f.toUpperCase() === 'CORRELATED' && corrAllow.length && (kids.get(n.id) || []).some((k) => corrAllow.some((a) => k.text.includes(a)))) continue;
        hits.push(`forbidden "${f}": ${n.text}`);
        continue;
      }
      const via = asTables(n.text).find((r) => has(r.text, f));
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
