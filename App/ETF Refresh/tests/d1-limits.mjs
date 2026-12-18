// MA-DEC-DIFF.BUILD — D1-limits harness library: finds every SQL statement the release proxy (src/index.js) can send,
// and checks each one against D1's published limits plus a per-row-subquery lint. Used by d1-limits.test.mjs.
//
// Limits applied (source: Cloudflare, "D1 Limits", https://developers.cloudflare.com/d1/platform/limits/ — the page as
// quoted in MA-DEC-ETF.CHANGES.REVIEW_Report.md §1, "modified 2026-11-30", and re-read by MA-DEC-DIFF.BUILD.REVIEW §2.1,
// "Last updated Nov 30, 2026"; not re-read in the HARDEN build session):
//   • Maximum SELECT terms in a compound statement: 5      → static count + SQLite `.limit compound_select 5`
//   • Maximum SQL statement length: 100,000 bytes          → static byte count + SQLite `.limit sql_length 100000`
//   • Maximum bound parameters per query: 100              → static count + SQLite `.limit variable_number 100`
//   • Maximum bytes in a LIKE or GLOB pattern: 50          → (MA-DEC-DIFF.HARDEN S-6) every literal pattern ≤ 50 bytes;
//     every bound pattern (?N) must carry a declared maximum (statement.likeBounds[N], from the route that builds it)
//     ≤ 50; any other pattern operand is refused. SQLite enforces it only at run time (`.limit like_pattern_length 50`).
// Lint (this project's rule, MA-DEC-DIFF.EST §1 H1/H2 and MA-NOV-EXP.W1R3 §1 items 4–5): no scalar subquery and no
// IN (SELECT …) / NOT IN (SELECT …) inside a row-level WHERE or ON clause, unless the subquery only reads a one-row
// MATERIALIZED CTE that is also joined into the same SELECT. Out of the lint's scope by its wording: EXISTS / NOT EXISTS (a
// correlated index probe, e.g. COMPLETE_MONTHS_SQL) and an UPSERT's ON CONFLICT … DO UPDATE … WHERE, which is evaluated
// once, on the single conflicting primary-key row (the exposure meter). Both are reported as exemptions, not passes.
// MA-DEC-DIFF.HARDEN S-6 (BUILD.REVIEW §2.2 gaps) adds:
//   • `x IN <table or CTE name>` / `NOT IN <name>` anywhere (SQLite reads it as IN (SELECT * FROM name));
//   • a subquery in the SELECT list, ORDER BY or HAVING of a SELECT that returns more than one row (one row = no FROM,
//     a FROM of one-row MATERIALIZED CTEs only, or plain aggregates with no GROUP BY), with the same joined one-row
//     CTE exemption;
//   • the one-row test no longer counts a window aggregate (MAX(w) OVER (…)) as an aggregate.
// MA-DEC-DIFF.SWITCHON W-4 (HARDEN.REVIEW §8 D): a subquery in a GROUP BY is evaluated per input row, so it is flagged
// like one in the SELECT list / ORDER BY / HAVING of a multi-row SELECT (same joined one-row CTE exemption).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

export const D1_LIMITS = { compoundTerms: 5, sqlBytes: 100000, boundParams: 100, likePatternBytes: 50 };
export const D1_LIMITS_SOURCE = 'https://developers.cloudflare.com/d1/platform/limits/ (as quoted in MA-DEC-ETF.CHANGES.REVIEW_Report.md §1)';

// ── tokenizer ────────────────────────────────────────────────────────────────────────────────────────────────────────
export function tokenize(sql) {
  const out = [];
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '-' && sql[i + 1] === '-') { while (i < sql.length && sql[i] !== '\n') i++; continue; }
    if (c === '/' && sql[i + 1] === '*') { const e = sql.indexOf('*/', i + 2); i = e < 0 ? sql.length : e + 2; continue; }
    if (c === "'" || c === '"' || c === '`' || c === '[') {
      const close = c === '[' ? ']' : c;
      let j = i + 1;
      for (;;) {
        if (j >= sql.length) break;
        if (sql[j] === close) { if (close !== ']' && sql[j + 1] === close) { j += 2; continue; } break; }
        j++;
      }
      out.push({ t: c === "'" ? 'str' : 'id', v: sql.slice(i, j + 1), pos: i });
      i = j + 1; continue;
    }
    if (c === '?') { let j = i + 1; while (/[0-9]/.test(sql[j] || '')) j++; out.push({ t: 'var', v: sql.slice(i, j), pos: i }); i = j; continue; }
    if (/[A-Za-z_]/.test(c)) { let j = i + 1; while (/[A-Za-z0-9_$]/.test(sql[j] || '')) j++; out.push({ t: 'w', v: sql.slice(i, j), u: sql.slice(i, j).toUpperCase(), pos: i }); i = j; continue; }
    if (/[0-9.]/.test(c)) { let j = i + 1; while (/[0-9.eE]/.test(sql[j] || '')) j++; out.push({ t: 'num', v: sql.slice(i, j), pos: i }); i = j; continue; }
    out.push({ t: 'p', v: c, pos: i }); i++;
  }
  // paren matching
  const stack = [];
  out.forEach((tk, k) => {
    tk.depth = stack.length;
    if (tk.v === '(' && tk.t === 'p') { stack.push(k); }
    else if (tk.v === ')' && tk.t === 'p') { const o = stack.pop(); tk.depth = stack.length; if (o !== undefined) { out[o].match = k; tk.match = o; } }
  });
  return out;
}
const isKw = (tk, ...ws) => tk && tk.t === 'w' && ws.includes(tk.u);

// ── compound terms: the largest chain of UNION / UNION ALL / INTERSECT / EXCEPT at one level ─────────────────────────
export function compoundTerms(sql) {
  const tks = tokenize(sql);
  const ops = new Map();   // enclosing '(' index (or -1) → operator count
  const encl = [];
  tks.forEach((tk, k) => {
    if (tk.t === 'p' && tk.v === '(') { encl.push(k); return; }
    if (tk.t === 'p' && tk.v === ')') { encl.pop(); return; }
    if (isKw(tk, 'UNION', 'INTERSECT', 'EXCEPT')) {
      const key = encl.length ? encl[encl.length - 1] : -1;
      ops.set(key, (ops.get(key) || 0) + 1);
    }
  });
  let max = 1;
  for (const n of ops.values()) max = Math.max(max, n + 1);
  return max;
}

// ── bound parameters: SQLite numbering (?NNN sets the index; a bare ? takes the largest so far + 1) ──────────────────
export function boundParams(sql) {
  let max = 0;
  for (const tk of tokenize(sql)) {
    if (tk.t !== 'var') continue;
    max = tk.v.length > 1 ? Math.max(max, Number(tk.v.slice(1))) : max + 1;
  }
  return max;
}

// ── lint ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const CLAUSE = ['SELECT', 'FROM', 'JOIN', 'WHERE', 'ON', 'USING', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'OFFSET', 'SET',
  'VALUES', 'WINDOW', 'RETURNING', 'UNION', 'INTERSECT', 'EXCEPT', 'WITH', 'INTO'];

// MATERIALIZED CTEs of a statement that return one row: name → true. One row = the CTE body's own SELECT has no FROM
// (a row of constants or scalar subqueries), or aggregates with no GROUP BY, or ends in LIMIT 1. Anything else is not
// one row (e.g. a fund-month CTE), so a COUNT(*) over it in a WHERE is still a per-row re-run candidate (H1).
const AGG = ['COUNT', 'SUM', 'MIN', 'MAX', 'AVG', 'TOTAL', 'GROUP_CONCAT', 'JSON_GROUP_OBJECT', 'JSON_GROUP_ARRAY'];
// An aggregate call in a ONE-LEVEL token list (inner tokens filtered out, so a call's ')' follows its '(') that is not a
// window function: AGG( … ) not followed by OVER or FILTER (…) OVER. (S-6: MAX(w) OVER () gives a value per row.)
function hasPlainAggregate(list) {
  for (let j = 0; j < list.length; j++) {
    const t = list[j];
    if (!(t.t === 'w' && AGG.includes(t.u) && list[j + 1]?.v === '(')) continue;
    let k = j + 2;
    while (k < list.length && !(list[k].t === 'p' && list[k].v === ')')) k++;
    let nx = list[k + 1];
    if (isKw(nx, 'FILTER')) nx = list[k + 4];   // FILTER ( … ) OVER
    if (isKw(nx, 'OVER')) continue;
    return true;
  }
  return false;
}
function materializedCtes(tks) {
  const s = new Map();
  for (let k = 0; k + 3 < tks.length; k++) {
    if (!(tks[k].t === 'w' && isKw(tks[k + 1], 'AS') && isKw(tks[k + 2], 'MATERIALIZED') && tks[k + 3].v === '(')) continue;
    const open = k + 3, close = tks[open].match, lvl = tks[open].depth + 1;
    const body = tks.slice(open + 1, close).filter((t) => t.depth === lvl);
    const has = (w) => body.some((t) => isKw(t, w));
    const from = body.findIndex((t) => isKw(t, 'FROM'));
    const selectList = from < 0 ? body : body.slice(0, from);
    const aggregate = hasPlainAggregate(selectList);
    const lim = body.findIndex((t) => isKw(t, 'LIMIT'));
    const oneRow = !has('UNION') && (from < 0 || (aggregate && !has('GROUP')) || (lim >= 0 && body[lim + 1]?.v === '1' && !body[lim + 2]));
    s.set(tks[k].v, oneRow);
  }
  return s;
}

// Walks back from token k (exclusive) at k's level, skipping balanced groups and leaving expression/function parens,
// to the nearest clause keyword. → { kw, at } (at = index of the keyword) or { kw: null }.
function clauseOf(tks, k) {
  let depth = 0;
  for (let i = k - 1; i >= 0; i--) {
    const tk = tks[i];
    if (tk.t === 'p' && tk.v === ')') { depth++; continue; }
    if (tk.t === 'p' && tk.v === '(') {
      if (depth > 0) { depth--; continue; }
      const nx = tks[i + 1];
      if (isKw(nx, 'SELECT', 'WITH', 'VALUES')) return { kw: null };   // reached the start of the enclosing query
      continue;                                                           // an expression or function paren: go outward
    }
    if (depth === 0 && tk.t === 'w' && CLAUSE.includes(tk.u)) return { kw: tk.u, at: i };
  }
  return { kw: null };
}

// Is the WHERE at index w an UPSERT's DO UPDATE … WHERE? (DO UPDATE SET … WHERE at the same level, no SELECT between.)
function isUpsertWhere(tks, w) {
  let depth = 0;
  for (let i = w - 1; i >= 1; i--) {
    const tk = tks[i];
    if (tk.t === 'p' && tk.v === ')') { depth++; continue; }
    if (tk.t === 'p' && tk.v === '(') { if (depth > 0) { depth--; continue; } return false; }
    if (depth) continue;
    if (isKw(tk, 'SELECT', 'FROM', 'WHERE')) return false;
    if (isKw(tk, 'UPDATE') && isKw(tks[i - 1], 'DO')) return true;
  }
  return false;
}

// Names joined in the FROM of the SELECT that owns clause keyword at index c (same level, before c).
function fromNames(tks, c) {
  let depth = 0, end = c;
  for (let i = c - 1; i >= 0; i--) {
    const tk = tks[i];
    if (tk.t === 'p' && tk.v === ')') { depth++; continue; }
    if (tk.t === 'p' && tk.v === '(') { if (depth > 0) { depth--; continue; } return new Set(); }
    if (depth) continue;
    if (isKw(tk, 'FROM')) {
      const names = new Set();
      let d = 0;
      for (let j = i + 1; j < end; j++) {
        const t = tks[j];
        if (t.t === 'p' && t.v === '(') d++; else if (t.t === 'p' && t.v === ')') d--;
        else if (!d && t.t === 'w') names.add(t.v);
      }
      return names;
    }
    if (isKw(tk, 'SELECT')) return new Set();
  }
  return new Set();
}

// Names in the FROM of the SELECT at index sel (its own level, up to WHERE / GROUP / … / the end of the query).
function forwardFromNames(tks, sel) {
  const lvl = tks[sel].depth, names = new Set();
  let inFrom = false;
  for (let i = sel + 1; i < tks.length; i++) {
    const t = tks[i];
    if (t.depth < lvl) break;
    if (t.depth !== lvl) continue;
    if (isKw(t, 'UNION', 'INTERSECT', 'EXCEPT', 'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'WINDOW')) break;
    if (isKw(t, 'FROM')) { inFrom = true; continue; }
    if (inFrom && t.t === 'w') names.add(t.v);
  }
  return names;
}
// The SELECT keyword that owns clause keyword at index c (same query level), or -1.
function owningSelect(tks, c) {
  let depth = 0;
  for (let i = c; i >= 0; i--) {
    const tk = tks[i];
    if (tk.t === 'p' && tk.v === ')') { depth++; continue; }
    if (tk.t === 'p' && tk.v === '(') {
      if (depth > 0) { depth--; continue; }
      if (isKw(tks[i + 1], 'SELECT', 'WITH', 'VALUES')) return -1;   // the start of the enclosing query, no SELECT before c
      continue;                                                        // expression / OVER paren: go outward
    }
    if (depth === 0 && isKw(tk, 'SELECT')) return i;
  }
  return -1;
}
// Does the SELECT at index sel return at most one row? No FROM; or a FROM of one-row MATERIALIZED CTEs only (no ON /
// USING / subquery); or plain aggregates with no GROUP BY. Only this SELECT's own level is looked at.
function selectIsOneRow(tks, sel, mats) {
  const lvl = tks[sel].depth;
  const own = [];
  for (let i = sel + 1; i < tks.length; i++) {
    const t = tks[i];
    if (t.depth < lvl) break;                                          // the enclosing ')' closes this query
    if (t.depth === lvl && isKw(t, 'UNION', 'INTERSECT', 'EXCEPT')) break;
    if (t.depth === lvl) own.push(t);
  }
  const from = own.findIndex((t) => isKw(t, 'FROM'));
  if (from < 0) return true;
  const tail = own.slice(from + 1);
  const stop = tail.findIndex((t) => isKw(t, 'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'WINDOW'));
  const fromList = stop < 0 ? tail : tail.slice(0, stop);
  const names = fromList.filter((t) => t.t === 'w' && !isKw(t, 'CROSS', 'JOIN', 'INNER', 'AS'));
  const onlyOneRowCtes = fromList.every((t) => t.t !== 'p' || t.v === ',') && names.length > 0 && names.every((t) => mats.get(t.v) === true);
  if (onlyOneRowCtes) return true;
  if (own.some((t) => isKw(t, 'GROUP'))) return false;
  return hasPlainAggregate(own.slice(0, from));
}

// → [{ kind, clause, at, text, exempt? }] — every subquery found inside a WHERE / ON clause, every subquery in the SELECT
// list / ORDER BY / HAVING / GROUP BY (W-4) of a multi-row SELECT, and every IN <name> (S-6).
export function lint(sql) {
  const tks = tokenize(sql);
  const mats = materializedCtes(tks);
  const found = [];
  const snippet = (from, to) => { const t = sql.slice(tks[from].pos, (tks[to]?.pos ?? sql.length) + (tks[to]?.v.length ?? 0)).replace(/\s+/g, ' '); return t.length > 140 ? `${t.slice(0, 137)}…` : t; };
  for (let k = 0; k < tks.length; k++) {
    const tk = tks[k];
    // S-6: IN <table or CTE name> — an IN list read from a table, re-probed per outer row like IN (SELECT …).
    if (isKw(tk, 'IN') && tks[k + 1] && tks[k + 1].t === 'w' && !(tks[k + 2]?.t === 'p' && tks[k + 2]?.v === '(')) {
      const ctx = clauseOf(tks, k);
      found.push({ kind: isKw(tks[k - 1], 'NOT') ? 'NOT IN <table>' : 'IN <table>', clause: ctx.kw, text: snippet(Math.max(0, k - 2), k + 1) });
      continue;
    }
    if (!(tk.t === 'p' && tk.v === '(' && isKw(tks[k + 1], 'SELECT', 'WITH'))) continue;
    const prev = tks[k - 1];
    const ctx = clauseOf(tks, k);
    const rowLevel = ['WHERE', 'ON'].includes(ctx.kw);
    const listLevel = ['SELECT', 'ORDER', 'HAVING', 'GROUP'].includes(ctx.kw);   // S-6; GROUP: MA-DEC-DIFF.SWITCHON W-4
    if (!rowLevel && !listLevel) continue;
    const end = tk.match ?? tks.length - 1;
    const text = sql.slice(tk.pos, (tks[end]?.pos ?? sql.length) + 1).replace(/\s+/g, ' ');
    let kind = 'scalar subquery';
    if (isKw(prev, 'IN')) kind = isKw(tks[k - 2], 'NOT') ? 'NOT IN (SELECT …)' : 'IN (SELECT …)';
    if (isKw(prev, 'EXISTS')) kind = isKw(tks[k - 2], 'NOT') ? 'NOT EXISTS' : 'EXISTS';
    const item = { kind, clause: ctx.kw, text: text.length > 140 ? `${text.slice(0, 137)}…` : text };
    let joined = null;
    if (listLevel) {
      const sel = owningSelect(tks, ctx.at);
      if (sel < 0 || selectIsOneRow(tks, sel, mats)) continue;          // evaluated once: one-row SELECT
      if (ctx.kw === 'SELECT') joined = forwardFromNames(tks, sel);      // the SELECT list comes before its FROM
    }
    if (kind === 'EXISTS' || kind === 'NOT EXISTS') item.exempt = 'EXISTS probe (outside the lint\'s wording)';
    else if (ctx.kw === 'WHERE' && isUpsertWhere(tks, ctx.at)) item.exempt = 'UPSERT DO UPDATE WHERE (once, on the single conflicting PK row)';
    else {
      // SELECT <cols> FROM <materialised cte> ) with that CTE joined into the owning SELECT
      const body = tks.slice(k + 1, end);
      const f = body.findIndex((t) => isKw(t, 'FROM'));
      const rest = f >= 0 ? body.slice(f + 1) : [];
      if (rest.length === 1 && rest[0].t === 'w' && mats.get(rest[0].v) === true && (joined || fromNames(tks, ctx.at)).has(rest[0].v)) {
        item.exempt = `reads one-row MATERIALIZED CTE ${rest[0].v}, joined in`;
      }
    }
    found.push(item);
  }
  return found;
}

// S-6: every LIKE / GLOB pattern operand → [{ op, kind: 'literal' | 'param' | 'other', bytes?, param?, text }].
export function likePatterns(sql) {
  const tks = tokenize(sql);
  const out = [];
  tks.forEach((tk, k) => {
    if (!isKw(tk, 'LIKE', 'GLOB')) return;
    const o = tks[k + 1];
    if (o && o.t === 'str') out.push({ op: tk.u, kind: 'literal', bytes: Buffer.byteLength(o.v.slice(1, -1).replaceAll("''", "'"), 'utf8'), text: o.v });
    else if (o && o.t === 'var') out.push({ op: tk.u, kind: 'param', param: o.v.length > 1 ? Number(o.v.slice(1)) : null, text: o.v });
    else out.push({ op: tk.u, kind: 'other', text: o ? o.v : '' });
  });
  return out;
}
// → violations of the 50-byte LIKE/GLOB pattern limit. likeBounds: { [param index]: max bytes the route can bind }.
export function likeViolations(sql, likeBounds = {}) {
  const v = [];
  for (const p of likePatterns(sql)) {
    if (p.kind === 'literal' && p.bytes > D1_LIMITS.likePatternBytes) v.push(`${p.op} ${p.text}: ${p.bytes} bytes > ${D1_LIMITS.likePatternBytes}`);
    else if (p.kind === 'param') {
      const max = p.param === null ? undefined : likeBounds[p.param];
      if (max === undefined) v.push(`${p.op} ${p.text}: bound pattern with no declared maximum`);
      else if (max > D1_LIMITS.likePatternBytes) v.push(`${p.op} ${p.text}: the route can bind ${max} bytes > ${D1_LIMITS.likePatternBytes}`);
    } else if (p.kind === 'other') v.push(`${p.op} ${p.text}: pattern is neither a literal nor a bound parameter`);
  }
  return v;
}
export const lintViolations = (sql) => lint(sql).filter((x) => !x.exempt);

// ── statements of the proxy ──────────────────────────────────────────────────────────────────────────────────────────
// Every env.DB.prepare(<arg>) site of the source: { line, arg, kind: 'literal' | 'ident' | 'expr', sql? }.
export function prepareSites(src) {
  const sites = [];
  const re = /\.prepare\(/g;
  let m;
  while ((m = re.exec(src))) {
    let i = m.index + m[0].length;
    while (/\s/.test(src[i])) i++;
    const start = i;
    let depth = 0, q = null;
    for (; i < src.length; i++) {
      const c = src[i];
      if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
      if (c === '`' || c === "'" || c === '"') { q = c; continue; }
      if (c === '(') depth++;
      else if (c === ')') { if (depth === 0) break; depth--; }
    }
    const arg = src.slice(start, i).trim();
    const line = src.slice(0, m.index).split('\n').length;
    if (/^`[^`]*`$/.test(arg) || /^'[^']*'$/.test(arg) || /^"[^"]*"$/.test(arg)) {
      if (arg.includes('${')) sites.push({ line, arg, kind: 'expr' });
      else sites.push({ line, arg, kind: 'literal', sql: arg.slice(1, -1) });
    } else if (/^[A-Z_][A-Z0-9_]*$/.test(arg)) sites.push({ line, arg, kind: 'ident' });
    else sites.push({ line, arg, kind: 'expr' });
  }
  return sites;
}

// Stub DDL for the two tables the proxy reads that the live-schema fixture does not carry (shape only).
export const EXTRA_DDL = `
CREATE TABLE IF NOT EXISTS universe_changes_monthly (current_month TEXT, previous_month TEXT, change_type TEXT, security_name TEXT,
  cusip TEXT, security_ticker TEXT, asset_cat TEXT, fund_count INTEGER, total_weight REAL, avg_weight REAL, total_change REAL, computed_at TEXT);
CREATE TABLE IF NOT EXISTS etf_aliases (alias TEXT, canonical_name TEXT);`;

// Compiles each statement in the sqlite3 shell under D1's limits (EXPLAIN: prepared, not run). → Map label → error|null.
// Returns null when no sqlite3 shell is installed.
export function compileUnderD1Limits(schemaSql, statements) {
  try { execFileSync('sqlite3', ['-version']); } catch { return null; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'd1-limits-')), file = path.join(dir, 'schema.db');
  execFileSync('sqlite3', [file], { input: schemaSql + EXTRA_DDL });
  const out = new Map();
  for (const s of statements) {
    const input = [`.limit compound_select ${D1_LIMITS.compoundTerms}`, `.limit sql_length ${D1_LIMITS.sqlBytes}`,
      `.limit variable_number ${D1_LIMITS.boundParams}`, `.limit like_pattern_length ${D1_LIMITS.likePatternBytes}`,
      `EXPLAIN ${s.sql.trim().replace(/;\s*$/, '')};`].join('\n');
    try {
      execFileSync('sqlite3', ['-bail', file], { input, stdio: ['pipe', 'ignore', 'pipe'] });
      out.set(s.label, null);
    } catch (e) {
      out.set(s.label, String(e.stderr || e.message).trim().split('\n')[0]);
    }
  }
  fs.rmSync(dir, { recursive: true });
  return out;
}

// All checks for one statement → [{ rule, detail }] (empty = passes).
export function check(s, compiled) {
  const v = [];
  const bytes = Buffer.byteLength(s.sql, 'utf8');
  const terms = compoundTerms(s.sql), params = boundParams(s.sql);
  if (terms > D1_LIMITS.compoundTerms) v.push({ rule: 'terms', detail: `${terms} compound terms > ${D1_LIMITS.compoundTerms}` });
  if (bytes > D1_LIMITS.sqlBytes) v.push({ rule: 'length', detail: `${bytes} bytes > ${D1_LIMITS.sqlBytes}` });
  if (params > D1_LIMITS.boundParams) v.push({ rule: 'params', detail: `${params} parameters > ${D1_LIMITS.boundParams}` });
  const lv = lintViolations(s.sql);
  if (lv.length) v.push({ rule: 'lint', detail: lv.map((x) => `${x.kind} in ${x.clause}: ${x.text}`).join(' | ') });
  const like = likeViolations(s.sql, s.likeBounds);
  if (like.length) v.push({ rule: 'like', detail: like.join(' | ') });
  const err = compiled?.get(s.label);
  if (err) v.push({ rule: 'sqlite', detail: err });
  return v;
}
