// MA-DEC-BND.BUILD — builds the guarded apply + rollback SQL for the offering-level `proceeds_total` facts at the current
// OFFERING_VERSION, and the changed-row list against a baseline run. Builds only; never runs SQL.
//
//   node ptotal-build.mjs --run=<offer-dryrun.mjs output, new version> --base=<offer-dryrun.mjs output, 1.2.0> --out=<dir> --generated=<ISO time>
//
// Why only this field: the corpus diff (base 1.2.0 → new) changes no field but `proceeds_total` (the build refuses otherwise), and
// November's apply (BOND.APPLY, 25 Nov) wrote every other offering row at bonds-offering-1.2.0 and no `proceeds_total` row
// (WITHHELD_FIELDS). So the un-withhold needs exactly these rows, nothing re-written.
// The SQL is inert for readers while `proceeds_total` is in WITHHELD_FIELDS: the Worker never serves a 'row'-withheld field
// (entities-api F2). It goes with apply/ptotal-withheld.patch, which a release applies only after MA-DEC-BND.BUILD.REVIEW.
//
// Statements: INSERT OR IGNORE INTO bond_offering_fact (cols) SELECT * FROM (VALUES (…), …) AS v WHERE <guard on v.column1>.
//   Guard: the filing's November offering is in D1 (a tranche-0 fact at bonds-offering-1.2.0). If not, that row is not inserted,
//   the statement's change count falls short of its expected number, and the run stops (vector).
//   ≤ 40 rows per statement, ≤ 100 statements per batch, one run (≤ 8,000 row-writes). WITHOUT ROWID, PK only: one write per
//   row. INSERT OR IGNORE on the PK: a re-run changes 0 rows.
// Rollback: DELETE … WHERE field = 'proceeds_total' AND parser_version = <new version> AND accession_number IN (…) per batch.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { FACT_COLS, OFFERING_VERSION, WITHHELD_FIELDS } from '../bonds-offering.mjs';

const arg = Object.fromEntries(process.argv.slice(2).map(s => s.match(/^--([a-z-]+)=(.*)$/)).filter(Boolean).map(m => [m[1], m[2]]));
for (const k of ['run', 'base', 'out', 'generated']) if (!arg[k]) throw new Error(`--${k}= is required`);
const FIELD = 'proceeds_total', APPLIED = 'bonds-offering-1.2.0';
const NOV_ROW = new Set(['use_of_proceeds', 'proceeds_total']);   // FIX3's 'row' list, as BOND.APPLY wrote on 25 Nov
const BATCH = 100, CHUNK = 40, RUN_CAP = 8000;
const sha = s => createHash('sha256').update(s).digest('hex');
const lit = v => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);

const runText = readFileSync(arg.run, 'utf8'), baseText = readFileSync(arg.base, 'utf8');
const run = JSON.parse(runText), base = JSON.parse(baseText);
const version = run.offering_version;
if (version !== OFFERING_VERSION) throw new Error(`run is ${version}, the extractor is ${OFFERING_VERSION}`);
if (base.offering_version !== APPLIED) throw new Error(`base must be ${APPLIED} (what November applied), got ${base.offering_version}`);
if (version === APPLIED) throw new Error('the run must be at the new version');
if (WITHHELD_FIELDS[FIELD] !== 'row' && WITHHELD_FIELDS[FIELD] !== undefined) throw new Error(`unexpected WITHHELD_FIELDS.${FIELD}`);

// Corpus diff: every fact and party, all columns but the two stamps (parser_version, ingested_at). Only FIELD may change.
const key = x => `${x.accession_number}|${x.tranche_seq}|${x.field ?? 'P' + x.party_seq}`;
const strip = x => { const { parser_version, ingested_at, ...r } = x; return JSON.stringify(r); };   // stamps, not values
const all = r => { const m = new Map(); for (const f of r.filings) { for (const x of f.facts || []) m.set('F|' + key(x), x); for (const x of f.parties || []) m.set('P|' + key(x), x); } return m; };
const A = all(base), B = all(run);
const changed = [];
for (const k of [...new Set([...A.keys(), ...B.keys()])].sort()) {
  const x = A.get(k), y = B.get(k);
  if (x && y && strip(x) === strip(y)) continue;
  const field = (x || y).field ?? 'party';
  if (field !== FIELD) throw new Error(`corpus diff changes ${field} (${k}); this build may change ${FIELD} only`);
  changed.push({ x, y });
}
const meta = r => JSON.stringify(r.filings.map(f => [f.accession, f.status, f.reason ?? null]));
if (meta(base) !== meta(run)) throw new Error('filing set or status differs between base and run');

const filings = run.filings.filter(f => f.status === 'debt').sort((a, b) => (a.accession < b.accession ? -1 : 1));
const rows = [];
for (const f of filings) {
  const t = f.facts.filter(x => x.field === FIELD);
  if (!t.length) continue;
  if (t.length !== 1 || t[0].tranche_seq !== 0) throw new Error(`${f.accession}: ${FIELD} must be one offering-level (tranche 0) row`);
  // The guard row: November wrote every fact but the 'row'-withheld ones of its list (NOV_ROW) at APPLIED; a tranche-0 row must be
  // among them. Fixed here, not read from WITHHELD_FIELDS, so the build is the same before and after ptotal-withheld.patch.
  if (!f.facts.some(x => x.tranche_seq === 0 && !NOV_ROW.has(x.field))) throw new Error(`${f.accession}: no tranche-0 fact to guard on`);
  rows.push(t[0]);
}
if (rows.length > RUN_CAP) throw new Error('more than one run');

const guard = `EXISTS (SELECT 1 FROM bond_offering_fact o WHERE o.accession_number = v.column1 AND o.tranche_seq = 0 AND o.parser_version = '${APPLIED}')`;
const stmts = [];
for (let i = 0; i < rows.length; i += CHUNK) {
  const part = rows.slice(i, i + CHUNK);
  stmts.push({ rows: part, sql: `INSERT OR IGNORE INTO bond_offering_fact (${FACT_COLS.join(', ')}) SELECT * FROM (VALUES ${part.map(r => `(${FACT_COLS.map(c => lit(r[c])).join(', ')})`).join(', ')}) AS v WHERE ${guard};` });
}
const batches = [];
for (let i = 0; i < stmts.length; i += BATCH) batches.push(stmts.slice(i, i + BATCH));

const head = (what, extra) => [
  `-- MA-DEC-BND.BUILD ${FIELD} ${what}. Built by ptotal-build.mjs; NOT RUN. For the release that applies ptotal-withheld.patch, after MA-DEC-BND.BUILD.REVIEW.`,
  `-- Offering ${version} (${FIELD} rows only; every other offering row stays at ${APPLIED}, unchanged by the corpus diff). Generated ${arg.generated} from ${path.basename(arg.run)} (${sha(runText).slice(0, 16)}…).`,
  `-- Inert while ${FIELD} is in WITHHELD_FIELDS: the Worker never serves a 'row'-withheld field.`,
  `-- ${batches.length} batch(es), ${stmts.length} statements, ${rows.length} rows (${extra}). Stop on the first mismatch against the batch vector.`, ''];
const ap = head('apply', `est. ${rows.length} row-writes; one per row, PK only`);
const rb = head('rollback', 'deletes exactly the rows the apply inserted');
batches.forEach((b, i) => {
  ap.push(`-- batch ${i + 1}: ${b.length} statements, expected [${b.map(s => s.rows.length).join(',')}]`);
  b.forEach(s => ap.push(s.sql));
  ap.push('');
  rb.push(`-- batch ${i + 1}: ${b.length} statements, expected [${b.map(s => s.rows.length).join(',')}]`);
  b.forEach(s => rb.push(`DELETE FROM bond_offering_fact WHERE field = '${FIELD}' AND parser_version = ${lit(version)} AND accession_number IN (${s.rows.map(r => lit(r.accession_number)).join(', ')});`));
  rb.push('');
});
const apText = ap.join('\n'), rbText = rb.join('\n');

// Changed rows (corpus diff), and the full list of rows the apply writes.
const fmt = x => (x ? `${x.state} · ${x.value_text ?? ''} · ${x.value_num ?? ''}` : '—');
const issuer = new Map(run.filings.map(f => [f.accession, f.issuer || '']));
const diff = ['accession_number\tissuer\tbefore (bonds-offering-1.2.0)\tafter (' + version + ')\tsource'];
for (const { x, y } of changed) diff.push([(x || y).accession_number, issuer.get((x || y).accession_number), fmt(x), fmt(y), `${(y || x).source_part} ${(y || x).source_page ?? ''} @${(y || x).char_offset}`].join('\t'));
const list = ['accession_number\tissuer\tstate\tvalue_text\tvalue_num\tsource_part\tsource_page\tchar_offset'];
for (const r of rows) list.push([r.accession_number, issuer.get(r.accession_number), r.state, r.value_text ?? '', r.value_num ?? '', r.source_part, r.source_page ?? '', r.char_offset ?? ''].join('\t'));
const diffText = diff.join('\n') + '\n', listText = list.join('\n') + '\n';

mkdirSync(arg.out, { recursive: true });
writeFileSync(path.join(arg.out, 'ptotal-apply.sql'), apText);
writeFileSync(path.join(arg.out, 'ptotal-rollback.sql'), rbText);
writeFileSync(path.join(arg.out, 'ptotal-diff.tsv'), diffText);
writeFileSync(path.join(arg.out, 'ptotal-rows.tsv'), listText);
const basis = {};
for (const r of rows) { const b = String(r.value_text).replace(/^[A-Z]{3} · /, ''); basis[b] = (basis[b] || 0) + 1; }
const summary = { generated: arg.generated, field: FIELD, offering_version: version, applied_version: APPLIED,
  input: { run: { file: path.basename(arg.run), sha256: sha(runText) }, base: { file: path.basename(arg.base), sha256: sha(baseText) } },
  corpus_diff: { compared: A.size, changed: changed.length, fields: [...new Set(changed.map(c => (c.x || c.y).field))] },
  rows: rows.length, by_basis: basis, statements: stmts.length, batches: batches.length, est_writes: rows.length,
  files: { apply: { file: 'ptotal-apply.sql', sha256: sha(apText) }, rollback: { file: 'ptotal-rollback.sql', sha256: sha(rbText) },
    diff: { file: 'ptotal-diff.tsv', sha256: sha(diffText) }, rows: { file: 'ptotal-rows.tsv', sha256: sha(listText) } } };
writeFileSync(path.join(arg.out, 'ptotal-summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({ changed: changed.length, rows: rows.length, statements: stmts.length, batches: batches.length, est_writes: rows.length, by_basis: basis }));
