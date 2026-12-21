// MA-DEC-D1TOOL — the ONE SQL renderer shared by the measurement kit (App/ETF Refresh/tests/fixtures/measure-d1/build-kit.mjs)
// and the measurement tool (tools/d1-measure/d1m.mjs), so the two cannot drift. Plain Node, no dependencies, no I/O.
//
// `wrangler d1 execute --command` cannot bind parameters, so every placeholder is replaced by an SQL literal:
//   - numbered `?N` and bare `?` are both handled, numbered the way SQLite numbers them (a bare `?` takes the largest
//     number seen so far + 1; DML-1216-3 — COMPLETE_MONTHS_SQL uses bare `?`, which the old kit render() left in place);
//   - text inside '…' literals, "…" / `…` / […] identifiers and -- / /* */ comments is never touched;
//   - named placeholders (:x, @x, $x) are refused (nothing here binds them);
//   - every parameter must be used, and every placeholder must have a parameter;
//   - after rendering, the output is re-tokenised: any placeholder left over is refused, and the output must equal the
//     statement with only the literals put in (checkRendered).
import crypto from 'node:crypto';

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

// SQL literal for one parameter. Strings are single-quoted with '' doubling; numbers must be finite and not negative
// (MA-DEC-D1TOOL.FIX D-5 / review F-5: a negative number after a '-' in the statement, as in `-?1`, renders `--1`, which
// turns the rest of the line into a comment).
export function lit(v) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw new Error(`render: parameter ${v} is not a finite number`);
    if (v < 0) throw new Error(`render: parameter ${v} is negative — refused (a literal cannot start with '-')`);
    return String(v);
  }
  if (typeof v === 'string') {
    if (v.includes('\u0000')) throw new Error('render: a string parameter contains NUL');
    return `'${v.replaceAll("'", "''")}'`;
  }
  throw new Error(`render: parameter of type ${v === null ? 'null' : typeof v} cannot be a literal`);
}

// Split SQL into tokens: { t: 'code' | 'str' | 'ident' | 'comment' | 'ph', s, n? }. 'ph' = placeholder; n = its
// SQLite parameter number (named placeholders get n = null and name set).
export function tokenize(sql) {
  const out = [];
  let i = 0, code = '', max = 0;
  const flush = () => { if (code) { out.push({ t: 'code', s: code }); code = ''; } };
  const until = (j, close) => { const k = sql.indexOf(close, j); if (k < 0) throw new Error(`render: unterminated ${close} at ${i}`); return k + close.length; };
  while (i < sql.length) {
    const c = sql[i], d = sql[i + 1];
    if (c === "'") {               // string literal; '' is an escaped quote
      let j = i + 1;
      for (;;) { const k = sql.indexOf("'", j); if (k < 0) throw new Error(`render: unterminated string at ${i}`); if (sql[k + 1] === "'") { j = k + 2; continue; } j = k + 1; break; }
      flush(); out.push({ t: 'str', s: sql.slice(i, j) }); i = j; continue;
    }
    if (c === '"' || c === '`') {
      let j = i + 1;
      for (;;) { const k = sql.indexOf(c, j); if (k < 0) throw new Error(`render: unterminated identifier at ${i}`); if (sql[k + 1] === c) { j = k + 2; continue; } j = k + 1; break; }
      flush(); out.push({ t: 'ident', s: sql.slice(i, j) }); i = j; continue;
    }
    if (c === '[') { const j = until(i + 1, ']'); flush(); out.push({ t: 'ident', s: sql.slice(i, j) }); i = j; continue; }
    if (c === '-' && d === '-') { const k = sql.indexOf('\n', i); const j = k < 0 ? sql.length : k; flush(); out.push({ t: 'comment', s: sql.slice(i, j) }); i = j; continue; }
    if (c === '/' && d === '*') { const j = until(i + 2, '*/'); flush(); out.push({ t: 'comment', s: sql.slice(i, j) }); i = j; continue; }
    if (c === '?') {
      let j = i + 1; while (j < sql.length && sql[j] >= '0' && sql[j] <= '9') j++;
      const n = j > i + 1 ? Number(sql.slice(i + 1, j)) : max + 1;
      if (!(n >= 1)) throw new Error(`render: invalid placeholder ${sql.slice(i, j)}`);
      max = Math.max(max, n);
      flush(); out.push({ t: 'ph', s: sql.slice(i, j), n }); i = j; continue;
    }
    if ((c === ':' || c === '@' || c === '$') && /[A-Za-z_]/.test(d || '')) {
      let j = i + 1; while (j < sql.length && /[A-Za-z0-9_]/.test(sql[j])) j++;
      flush(); out.push({ t: 'ph', s: sql.slice(i, j), n: null, name: sql.slice(i, j) }); i = j; continue;
    }
    code += c; i++;
  }
  flush();
  return out;
}

export const placeholders = (sql) => tokenize(sql).filter((x) => x.t === 'ph').map((x) => x.s);

// Render `sql` with `params` (index 0 = ?1). Returns the trimmed text (the kit's historical behaviour).
export function render(sql, params) {
  if (!Array.isArray(params)) throw new Error('render: params must be an array');
  const toks = tokenize(sql);
  const used = new Set();
  let out = '';
  for (const [i, x] of toks.entries()) {
    if (x.t !== 'ph') { out += x.s; continue; }
    if (x.n === null) throw new Error(`render: named placeholder ${x.name} is not supported`);
    // D-5 (review F-5): a placeholder straight after an identifier character would fuse with it (`X?1` + '41' → the BLOB
    // literal X'41'; `a?1` → a different token). Refused.
    const prev = toks[i - 1];
    if (prev && prev.t === 'code' && /[A-Za-z0-9_$]$/.test(prev.s)) throw new Error(`render: placeholder ${x.s} directly after an identifier character ("${prev.s.slice(-10)}") — refused`);
    // MA-DEC-D1TOOL.DAY2 N-2 (FIX.REVIEW R-2): a placeholder touching a string, a quoted identifier or another
    // placeholder fuses with it (`?1?2` + 'a','b' → 'a''b', one string a'b; `'x'?1` → 'x''y'; `?1?2` + 1,2 → 12); so does
    // one followed straight by a quote or an identifier character (`?1x`, `?1'x'`). Refused, whatever the parameters.
    const next = toks[i + 1];
    if (prev && ['str', 'ident', 'ph'].includes(prev.t)) throw new Error(`render: placeholder ${x.s} directly after a ${prev.t === 'ph' ? 'placeholder' : prev.t === 'str' ? 'string' : 'quoted identifier'} (${prev.s.slice(-10)}) — refused`);
    if (next && ['str', 'ident', 'ph'].includes(next.t)) throw new Error(`render: placeholder ${x.s} directly before a ${next.t === 'ph' ? 'placeholder' : next.t === 'str' ? 'string' : 'quoted identifier'} (${next.s.slice(0, 10)}) — refused`);
    if (next && next.t === 'code' && /^['"`[A-Za-z0-9_$]/.test(next.s)) throw new Error(`render: placeholder ${x.s} directly before "${next.s.slice(0, 10)}" (a quote or an identifier character) — refused`);
    // MA-DEC-D1TOOL.DAY2B H-5 (DAY2.REVIEW N-2 residual): a '.' touching a placeholder fuses a number with it (`?1.5` + 3 →
    // 3.5; `1.?1` + 3 → 1.3) or makes a qualified name; refused on either side, as an identifier character is.
    if (prev && prev.t === 'code' && prev.s.endsWith('.')) throw new Error(`render: placeholder ${x.s} directly after "." ("${prev.s.slice(-10)}") — refused`);
    if (next && next.t === 'code' && next.s.startsWith('.')) throw new Error(`render: placeholder ${x.s} directly before "." ("${next.s.slice(0, 10)}") — refused`);
    const v = params[x.n - 1];
    if (v === undefined) throw new Error(`render: no parameter for ?${x.n} (${x.s})`);
    used.add(x.n);
    out += lit(v);
  }
  for (let k = 1; k <= params.length; k++) if (!used.has(k)) throw new Error(`render: parameter ${k} (${JSON.stringify(params[k - 1])}) is not used`);
  out = out.trim();
  const left = placeholders(out);
  if (left.length) throw new Error(`render: leftover placeholder(s) ${left.join(', ')}`);
  checkRendered(sql, params, out);
  return out;
}

// Independent re-check: walk the statement's tokens and consume the rendered text — every non-placeholder token must
// appear verbatim, every placeholder must be exactly lit(its parameter), and nothing may be left over.
export function checkRendered(sql, params, rendered) {
  const toks = tokenize(sql.trim());
  let pos = 0;
  for (const x of toks) {
    const want = x.t === 'ph' ? lit(params[x.n - 1]) : x.s;
    if (rendered.slice(pos, pos + want.length) !== want) throw new Error(`render: rendered text differs from the statement at offset ${pos}`);
    pos += want.length;
  }
  if (pos !== rendered.length) throw new Error('render: rendered text has extra content after the statement');
  return true;
}

// Read-only, single-statement check on rendered text. kind 'explain' must start with EXPLAIN QUERY PLAN; kind 'query'
// with SELECT or WITH. No ';' except one at the very end; no write / schema / transaction keyword outside literals
// (replace(...) as a function is allowed).
// MA-DEC-D1TOOL.REH v2 (DML-1221-9 decision 3, runbook M-6): an EXPLAIN step may carry ONE write statement — and only as
// `EXPLAIN QUERY PLAN INSERT|REPLACE|UPDATE|DELETE …`, the verb straight after the prefix. EXPLAIN QUERY PLAN only plans
// the statement; it never runs it. For such a step the DML words INSERT, UPDATE, DELETE and REPLACE are allowed; every
// schema / transaction / PRAGMA word, RETURNING and UPSERT stay refused, and so does a second statement. A query step, an
// explain of SELECT/WITH (so WITH … DELETE too) and anything without the prefix keep the read-only rule unchanged. The
// run's stops (rows_read > 0 for an explain, rows_written > 0) are not touched.
const FORBIDDEN = ['INSERT', 'UPDATE', 'DELETE', 'UPSERT', 'REPLACE', 'CREATE', 'DROP', 'ALTER', 'ATTACH', 'DETACH',
  'PRAGMA', 'VACUUM', 'REINDEX', 'ANALYZE', 'BEGIN', 'COMMIT', 'ROLLBACK', 'SAVEPOINT', 'RELEASE', 'RETURNING', 'TRANSACTION'];
export const EXPLAIN_WRITE_VERBS = ['INSERT', 'REPLACE', 'UPDATE', 'DELETE'];
const EXPLAIN_WRITE_ALLOWED = new Set(EXPLAIN_WRITE_VERBS);
export function checkReadOnlySingle(text, kind) {
  const toks = tokenize(text);
  if (toks.some((x) => x.t === 'ph')) throw new Error('refused: placeholder left in the statement');
  const code = toks.map((x) => (x.t === 'code' ? x.s : x.t === 'comment' ? ' ' : ' _ ')).join('');
  const semi = code.indexOf(';');
  if (semi >= 0 && code.slice(semi + 1).trim() !== '') throw new Error('refused: more than one statement (a ; before the end)');
  const words = code.toUpperCase().match(/[A-Z_][A-Z0-9_]*/g) || [];
  const head = words.slice(0, 3).join(' ');
  let explainWrite = false;
  if (kind === 'explain') {
    if (!head.startsWith('EXPLAIN QUERY PLAN')) throw new Error('refused: an explain step must start with EXPLAIN QUERY PLAN');
    explainWrite = EXPLAIN_WRITE_ALLOWED.has(words[3]);
    if (!['SELECT', 'WITH'].includes(words[3]) && !explainWrite) throw new Error(`refused: EXPLAIN QUERY PLAN must be followed by SELECT, WITH, ${EXPLAIN_WRITE_VERBS.join(', ')}`);
  } else if (kind === 'query') {
    if (!['SELECT', 'WITH'].includes(words[0])) throw new Error(`refused: statement starts with ${words[0] || '(nothing)'}, not SELECT or WITH`);
  } else throw new Error(`refused: unknown kind ${kind}`);
  const upper = code.toUpperCase();
  for (const w of FORBIDDEN) {
    const re = new RegExp(`\\b${w}\\b(\\s*\\()?`, 'g');
    for (const m of upper.matchAll(re)) {
      if (w === 'REPLACE' && m[1]) continue;   // replace(x, y, z) is a function
      if (explainWrite && EXPLAIN_WRITE_ALLOWED.has(w)) continue;   // REH v2: the explained write statement's own DML words
      throw new Error(`refused: ${w} is not allowed in a read-only measurement`);
    }
  }
  return true;
}
