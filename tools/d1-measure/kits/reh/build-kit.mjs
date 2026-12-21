#!/usr/bin/env node
// MA-DEC-D1TOOL.REH — builds the statement kit for plans/reh.json (runbook v5.1 §7.1, M-1…M-6). Local only: no D1, no HTTP.
//
//   node tools/d1-measure/kits/reh/build-kit.mjs           writes statements/, rendered/ and manifest.json
//   node tools/d1-measure/kits/reh/build-kit.mjs --check   rebuilds in memory and fails if any committed file differs
//
// Every statement is the exact text the go-live sends (Control item 1):
//   - D1Q files: read from the RELEASE commit (git show), rendered as the runbook's D1Q does — lines whose first non-blank
//     characters are `--` dropped (grep -v '^[[:space:]]*--'), the rest byte-identical, trailing newlines dropped (the
//     shell's $(…)) — then split into statements with wrangler 4.96.0's own splitter (vendored, the one MA-DEC-RELEASE.BUILD
//     §8 used; it keeps `;` inside string literals). One kit statement per split statement.
//   - D1R texts: taken from the runbook line the go-live runs (v5.1 for G2; v4 1d58e8f for S6b.2/S6b.4, S7.2 G3 and S4.3 3b,
//     which v5.1 cites "as v4"), shell-expanded the way the runbook's command expands them ($ACC from ptotal-rows.tsv;
//     $PAIRS becomes the template `(?1, ?2)`, one pair — Control item 4 (b)).
//   - One helper read that the day does not send: m3-pair-read (Control item 4 (b): the 3b pair is taken from a read in the
//     plan). It is the only statement here that is not a go-live statement.
// M-6 (EXPLAIN of every apply/rollback statement) cannot run in the tool: render.mjs checkReadOnlySingle refuses an
// EXPLAIN QUERY PLAN that is not followed by SELECT/WITH or holds a write keyword. The manifest lists each such statement.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { splitSqlQuery } from './wrangler-splitter-4.96.0.mjs';
import { render, checkReadOnlySingle } from '../../render.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const REPO = path.resolve(HERE, '../../../..');
export const RELEASE = 'c99256d';          // the release commit (MA-DEC-RELEASE.BUILD); HEAD 91a36af changes no source below
export const RUNBOOK_V4 = '1d58e8f';       // runbook v4 (Sat 12 plan); v5.1 runs S6b.2, S6b.4, S7.2 and S4.3 "as v4"
export const RUNBOOK_V51 = 'claude/packets/MA-DEC-GOLIVE_Runbook.md';
export const RUNBOOK_V51_SHA256 = '6dacb30986d11e3c934d0f8f27f8ff0bed08a19f89c4a36b0329b430b423d7ff';
// the one real pair for M-3 (b): AVEM S000066454 2026-05, a member of the day's 1a set on 11 Dec
// (MA-DEC-HLD.COST.FIX.REVIEW report "Today's set"; REHEARSAL2 E5 was rendered from that set) and a header row in R0 (17 Dec)
export const M3_PAIR = ['S000066454', '2026-05'];

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const git = (args) => execFileSync('git', args, { cwd: REPO, encoding: 'utf8', maxBuffer: 1 << 26 });
const atRelease = (p) => git(['show', `${RELEASE}:${p}`]);

// the runbook's D1Q: grep -v '^[[:space:]]*--' "$1", inside "$(…)" (trailing newlines dropped)
export const d1qText = (file) => file.split('\n').filter((l) => !/^[ \t\r\f\v]*--/.test(l)).join('\n').replace(/\n+$/, '');
export const d1qStatements = (file) => splitSqlQuery(d1qText(file));

// $ACC of v4 S6b.2: tail -n +2 rows.tsv | cut -f1 | sed "s/.*/'&'/" | paste -sd, -
export function accList(tsv) {
  const lines = tsv.split('\n');
  if (lines.at(-1) === '') lines.pop();
  return lines.slice(1).map((l) => `'${l.split('\t')[0]}'`).join(',');
}

// the one D1R line of a runbook that matches `re` (capture 1 = the text between the double quotes); exactly one match
function d1r(md, re, where) {
  const all = [...md.matchAll(re)];
  if (all.length !== 1) throw new Error(`build-kit: ${where}: expected exactly one D1R match, found ${all.length}`);
  const t = all[0][1];
  // inside "…" the shell would act on \ ` $ — only the named variable may appear
  if (/[\\`]/.test(t)) throw new Error(`build-kit: ${where}: the D1R text holds a backslash or backtick (shell-special)`);
  return t;
}

// [name, group, form, source description, text]
export function statements() {
  const S = [];
  const add = (name, group, form, source, text) => S.push({ name, group, form, source, text: String(text), edge_ws: text?.edge_ws === true });
  const v51 = fs.readFileSync(path.join(REPO, RUNBOOK_V51), 'utf8');
  if (sha(v51) !== RUNBOOK_V51_SHA256) throw new Error(`build-kit: ${RUNBOOK_V51} is not runbook v5.1 (sha256 ${sha(v51)})`);
  const v4 = git(['show', `${RUNBOOK_V4}:claude/packets/MA-DEC-GOLIVE_Runbook.md`]);

  // M-1 — G2 (S10, D1R; C10-1)
  add('m1-g2', 'M-1', 'D1R', `${RUNBOOK_V51} S10 (2) G2`, d1r(v51, /D1R "(SELECT ticker, cik, series_id FROM etf_master WHERE ticker IN [^"]*)"/g, 'G2'));

  // M-2 — DAYS F2 post-check, jobs pre-check (2 statements), jobs post-check (D1Q)
  const OPS = 'App/Ops/migrations';
  // wrangler's splitter returns a one-statement text unsplit (its own leading blank line and closing `;` kept) and
  // trims each piece of a multi-statement text (no `;`). The tool sends every statement trimmed (render.mjs), so a
  // one-statement file's kit text is the D1Q text without its leading/trailing whitespace; `edge_ws` records that.
  const one = (p, n) => {
    const st = d1qStatements(atRelease(p));
    if (st.length !== n) throw new Error(`build-kit: ${p} splits into ${st.length}, expected ${n}`);
    return st.map((t) => Object.assign(new String(t.trim()), { edge_ws: t !== t.trim() }));
  };
  const days = one(`${OPS}/registry-2026-12-holdings-days-postcheck.sql`, 1);
  const pre = one(`${OPS}/registry-2026-12-jobs-precheck.sql`, 2);
  const post = one(`${OPS}/registry-2026-12-jobs-postcheck.sql`, 1);
  add('m2-days-postcheck', 'M-2', 'D1Q', `${OPS}/registry-2026-12-holdings-days-postcheck.sql@${RELEASE} statement 1 of 1 (S8.5)`, days[0]);
  add('m2-jobs-precheck-2', 'M-2', 'D1Q', `${OPS}/registry-2026-12-jobs-precheck.sql@${RELEASE} statement 2 of 2 (S8.1)`, pre[1]);
  add('m2-jobs-precheck-1', 'M-2', 'D1Q', `${OPS}/registry-2026-12-jobs-precheck.sql@${RELEASE} statement 1 of 2 (S8.1)`, pre[0]);
  add('m2-jobs-postcheck', 'M-2', 'D1Q', `${OPS}/registry-2026-12-jobs-postcheck.sql@${RELEASE} statement 1 of 1 (S8.5)`, post[0]);

  // M-3 — the pair read (helper, not a go-live statement) and COST 3b with one pair (v4 S4.3 D1R; $PAIRS → (?1, ?2))
  add('m3-pair-read', 'M-3', 'helper', 'MA-DEC-D1TOOL.REH (Control item 4 (b)): PK point read of one 1a pair; not sent by the go-live',
    'SELECT report_month FROM fund_snapshot_monthly WHERE series_id = ?1 AND report_month = ?2');
  const b3 = d1r(v4, /D1R "(SELECT COUNT\(\*\) AS n FROM fund_snapshot_monthly WHERE \(series_id, report_month\) IN \(VALUES \$PAIRS\))"/g, '3b');
  add('m3-cost-3b', 'M-3', 'D1R', `runbook v4 (${RUNBOOK_V4}) S4.3 3b, cited by v5.1 S4.3 "as v4 S4.3"; $PAIRS = one ('<series_id>', '<report_month>') tuple as its jq renders it`,
    b3.replace('$PAIRS', '(?1, ?2)'));

  // M-4 — S6b precondition 1.2.0 / 1.2.1 (v4 S6b.2) and post-check (v4 S6b.4), D1R
  const tsv = atRelease('App/Corporate Atlas/bonds/apply/ptotal-rows.tsv');
  const p120 = d1r(v4, /D1R "(SELECT COUNT\(DISTINCT accession_number\) AS n FROM bond_offering_fact WHERE tranche_seq = 0 AND parser_version = 'bonds-offering-1\.2\.0' AND accession_number IN \(\$ACC\))"/g, 'S6b 1.2.0');
  add('m4-ptotal-pre-120', 'M-4', 'D1R', `runbook v4 (${RUNBOOK_V4}) S6b.2 first D1R, cited by v5.1 S6b.2; $ACC from App/Corporate Atlas/bonds/apply/ptotal-rows.tsv@${RELEASE} (171 accessions)`,
    p120.replace('$ACC', accList(tsv)));
  add('m4-ptotal-pre-121', 'M-4', 'D1R', `runbook v4 (${RUNBOOK_V4}) S6b.2 second D1R, cited by v5.1 S6b.2`,
    d1r(v4, /D1R "(SELECT COUNT\(\*\) AS n FROM bond_offering_fact WHERE field = 'proceeds_total' AND parser_version = 'bonds-offering-1\.2\.1')"/g, 'S6b 1.2.1'));
  add('m4-ptotal-post', 'M-4', 'D1R', `runbook v4 (${RUNBOOK_V4}) S6b.4, cited by v5.1 S6b.4`,
    d1r(v4, /D1R "(SELECT COUNT\(\*\) AS n, SUM\(value_text LIKE '%before expenses%'\) AS before_exp FROM bond_offering_fact [^"]*)"/g, 'S6b post-check'));

  // M-5 — UIT P1–P5 (D1Q), G3 (v4 S7.2 D1R), Q1–Q4 (D1Q)
  const MIG = 'App/Corporate Atlas/migrations';
  const P = one(`${MIG}/ma-dec-hld-uit-link-1-precheck.sql`, 5);
  const Q = one(`${MIG}/ma-dec-hld-uit-link-3-postcheck.sql`, 4);
  P.forEach((t, i) => add(`m5-uit-p${i + 1}`, 'M-5', 'D1Q', `${MIG}/ma-dec-hld-uit-link-1-precheck.sql@${RELEASE} statement ${i + 1} of 5 (P${i + 1}, S7.1)`, t));
  add('m5-uit-g3', 'M-5', 'D1R', `runbook v4 (${RUNBOOK_V4}) S7.2 G3, cited by v5.1 S7.2`,
    d1r(v4, /D1R "(SELECT entity_id, COUNT\(\*\) n, GROUP_CONCAT\(etf_symbol\) s FROM fund_entity_link [^"]*)"/g, 'G3'));
  Q.forEach((t, i) => add(`m5-uit-q${i + 1}`, 'M-5', 'D1Q', `${MIG}/ma-dec-hld-uit-link-3-postcheck.sql@${RELEASE} statement ${i + 1} of 4 (Q${i + 1}, S7.4)`, t));

  for (const s of S) if (s.text !== s.text.trim() || !s.text) throw new Error(`build-kit: ${s.name} has leading/trailing whitespace or is empty`);
  return S;
}

// M-6: every apply / rollback statement the day runs. Each is listed with the reason the tool cannot EXPLAIN it.
export function m6List() {
  const files = [
    ['App/Ops/migrations/registry-2026-12-jobs-apply.sql', 'S8.3 registry apply'],
    ['App/Ops/migrations/registry-2026-12-jobs-apply-manual.sql', 'S8.3 registry apply-manual'],
    ['App/Ops/migrations/registry-2026-12-jobs-rollback.sql', 'S8 rollback (registry)'],
    ['App/Ops/migrations/registry-2026-12-holdings-days-apply.sql', 'S8.4 DAYS F2 apply'],
    ['App/Ops/migrations/registry-2026-12-holdings-days-rollback.sql', 'S8 / §6.2 #5 DAYS F2 rollback'],
    ['App/Corporate Atlas/bonds/apply/ptotal-apply.sql', 'S6b.3 ptotal apply'],
    ['App/Corporate Atlas/bonds/apply/ptotal-rollback.sql', 'S6b / §6.2 #7b ptotal rollback'],
    ['App/Corporate Atlas/migrations/ma-dec-hld-uit-link-2-apply.sql', 'S7.3 UIT apply'],
    ['App/Corporate Atlas/migrations/ma-dec-hld-uit-link-rollback.sql', 'S7 UIT rollback'],
  ];
  const out = [];
  for (const [f, step] of files) {
    d1qStatements(atRelease(f)).forEach((t, i, all) => {
      let refusal = null;
      try { checkReadOnlySingle(`EXPLAIN QUERY PLAN ${t}`, 'explain'); } catch (e) { refusal = e.message; }
      out.push({ file: f, step, statement: `${i + 1} of ${all.length}`, head: t.replace(/\s+/g, ' ').slice(0, 60), sha256: sha(t), reproducible: true, tool_refusal: refusal });
    });
  }
  // day-rendered: not reproducible byte-for-byte before the day (rendered from S4's own 1d/1b output)
  const del = d1qText(atRelease('App/ETF Refresh/migrations/ma-dec-hld-cost-2-delete.sql'));
  let r = null; try { checkReadOnlySingle(`EXPLAIN QUERY PLAN ${del}`, 'explain'); } catch (e) { r = e.message; }
  out.push({ file: 'App/ETF Refresh/migrations/ma-dec-hld-cost-2-delete.sql', step: 'S4.2 COST delete (E4)', statement: '1 of 1, rendered with the day\'s N ({N})', head: del.replace(/\s+/g, ' ').slice(0, 60), sha256: null, reproducible: false, tool_refusal: r });
  out.push({ file: 'App/ETF Refresh/migrations/ma-dec-hld-cost-rollback.sql', step: 'S4 rollback R3 (optional)', statement: 'R3, rendered from the day\'s 1b JSON ({ROWS_FROM_1B})', head: 'INSERT OR IGNORE INTO fund_snapshot_monthly (…) VALUES {ROWS_FROM_1B}', sha256: null, reproducible: false, tool_refusal: 'refused: EXPLAIN QUERY PLAN must be followed by SELECT or WITH (INSERT)' });
  return out;
}

export function build() {
  const S = statements();
  const files = new Map();
  const manifest = { kit: 'tools/d1-measure/kits/reh', release: RELEASE, runbook_v4: RUNBOOK_V4, runbook_v51_sha256: RUNBOOK_V51_SHA256,
    splitter: 'wrangler-splitter-4.96.0.mjs', m3_pair: M3_PAIR, statements: [], m6: m6List() };
  for (const s of S) {
    files.set(`statements/${s.name}.sql`, `${s.text}\n`);
    const params = /\?/.test(s.text) ? M3_PAIR : [];
    const body = render(s.text, params);
    checkReadOnlySingle(body, 'query');
    files.set(`rendered/${s.name}.sql`, `${body};\n`);
    files.set(`rendered/${s.name}.explain.sql`, `EXPLAIN QUERY PLAN ${body};\n`);
    manifest.statements.push({ name: s.name, group: s.group, form: s.form, source: s.source, statement_sha256: sha(s.text), day_text_edge_whitespace_trimmed: s.edge_ws, rendered_sha256: sha(body), bytes: Buffer.byteLength(body), params });
  }
  files.set('manifest.json', `${JSON.stringify(manifest, null, 2)}\n`);
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const files = build();
  if (process.argv.includes('--check')) {
    const bad = [...files].filter(([f, t]) => !fs.existsSync(path.join(HERE, f)) || fs.readFileSync(path.join(HERE, f), 'utf8') !== t).map(([f]) => f);
    for (const d of ['statements', 'rendered']) for (const f of fs.existsSync(path.join(HERE, d)) ? fs.readdirSync(path.join(HERE, d)) : []) if (!files.has(`${d}/${f}`)) bad.push(`${d}/${f} (not built)`);
    if (bad.length) { process.stderr.write(`build-kit --check: differs: ${bad.join(', ')}\n`); process.exit(1); }
    process.stdout.write(`build-kit --check: ${files.size} files identical\n`);
  } else {
    for (const d of ['statements', 'rendered']) { fs.rmSync(path.join(HERE, d), { recursive: true, force: true }); fs.mkdirSync(path.join(HERE, d), { recursive: true }); }
    for (const [f, t] of files) fs.writeFileSync(path.join(HERE, f), t);
    process.stdout.write(`build-kit: wrote ${files.size} files\n`);
  }
}
