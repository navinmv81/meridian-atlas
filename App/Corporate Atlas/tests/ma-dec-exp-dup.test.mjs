#!/usr/bin/env node
// MA-DEC-EXP.DUP — rehearsal of the committed SQL files on a node:sqlite replica of the affected rows (no network, no D1).
// Replica = the live DDL (sqlite_master) + the live pre-image rows (tests/fixtures/ma-dec-exp-dup-preimage.json) + decoys.
//   apply A→D → post-checks → re-run (0 changes) → rollback D→A → byte-identical to before; plus race/guard/seed cases.
//   node "App/Corporate Atlas/tests/ma-dec-exp-dup.test.mjs"            (VERBOSE=1 prints every check; EVIDENCE=1 prints the effects)
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const P = await import(pathToFileURL(path.join(HERE, 'ma-dec-exp-dup-plan.mjs')).href);
const MIG = path.join(P.CA, 'migrations');
const fx = P.loadFixture();
const plan = P.buildPlan(fx);
const SETS = ['A', 'B', 'C', 'D'];

let pass = 0, fail = 0;
const check = (name, ok, got) => { ok ? pass++ : fail++; if (!ok || process.env.VERBOSE) console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : '  → ' + String(JSON.stringify(got)).slice(0, 600)}`); };
const ev = (...a) => { if (process.env.EVIDENCE) console.log(...a); };

// ── the committed files are exactly what the renderer produces from the committed fixture ──
const { files, summary } = P.render(plan, fx);
for (const [f, t] of Object.entries(files)) check(`[F] ${f} matches the renderer`, readFileSync(path.join(MIG, f), 'utf8') === t);
const total = Object.values(summary).reduce((n, x) => n + x.writes, 0);
check(`[F] estimated write total ${total} ≤ 2,000`, total <= 2000, total);

// ── replica ──
const DECOY = [
  { entity_id: 5, name: 'Decoy Operating Co', normalized_name: 'DECOY OPERATING', type: 'operating', lei: null, country: 'US', created_at: '2026-01-01 00:00:00', updated_at: '2026-01-01 00:00:00' },
  { entity_id: 6, name: 'Taiwan Semiconductor Manufacturing Company Limited', normalized_name: 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY', type: 'holding', lei: 'DECOYLEI000000000001', country: 'TW', created_at: '2026-01-01 00:00:00', updated_at: '2026-01-01 00:00:00' },
];
function mkDb() {
  const db = new DatabaseSync(':memory:');
  for (const s of [...fx.ddl, ...fx.ddl_extra_from_013_fixture]) db.exec(s);
  const ins = (t, r) => { const k = Object.keys(r); db.prepare(`INSERT INTO ${t} (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')})`).run(...k.map(x => r[x])); };
  for (const r of fx.entity_master) ins('entity_master', r);
  for (const r of DECOY) ins('entity_master', r);
  db.exec(`UPDATE sqlite_sequence SET seq = 711387 WHERE name = 'entity_master'`);
  for (const r of fx.instrument_entity_map) ins('instrument_entity_map', r);
  for (const r of fx.entity_enrichment_queue) ins('entity_enrichment_queue', r);
  for (const r of fx.entity_exposure_monthly) ins('entity_exposure_monthly', r);
  for (const r of fx.entity_merge_redirect) ins('entity_merge_redirect', r);
  // decoys the SQL must never touch: survivor exposure in another month, an unrelated iem row, a decoy redirect
  ins('entity_exposure_monthly', { report_month: '2026-07', entity_id: 413, holder_entity_id: 33, weight_sum: 9.5, aum_weighted: null, computed_at: 'decoy' });
  ins('instrument_entity_map', { instrument_key: 'DECOY0000001', entity_id: 5, source: 'heuristic', confidence: 75, created_at: '2026-01-01 00:00:00' });
  return db;
}
const TABLES = ['entity_master', 'instrument_entity_map', 'entity_enrichment_queue', 'entity_exposure_monthly', 'entity_merge_redirect', 'sqlite_sequence'];
function dump(db) {
  let s = '';
  for (const t of TABLES) {
    const cols = db.prepare(`SELECT name FROM pragma_table_info('${t}')`).all().map(r => r.name);
    const rows = db.prepare(`SELECT ${cols.map(c => `quote(${c})`).join(" || '|' || ")} AS r FROM ${t} ORDER BY ${cols.join(', ')}`).all();
    s += `## ${t}\n` + rows.map(r => r.r).join('\n') + '\n';
  }
  return s;
}
const sha = s => createHash('sha256').update(s).digest('hex');
function statements(file) {
  const t = readFileSync(path.join(MIG, file), 'utf8');
  const parts = t.split(/^-- \[(.+?)\] expect changes = (\d+)\n/m);
  const out = [];
  for (let i = 1; i < parts.length; i += 3) out.push({ tag: parts[i], expect: Number(parts[i + 1]), sql: parts[i + 2].replace(/\n-- ── case:.*$/ms, '').trim() });
  return out;
}
const run = (db, file) => statements(file).map(s => ({ tag: s.tag, expect: s.expect, got: Number(db.prepare(s.sql).run().changes) }));
const readOnly = (db, file) => readFileSync(path.join(MIG, file), 'utf8').split(/\n\n(?=-- )/).filter(b => /SELECT/.test(b)).map(b => db.prepare(b.replace(/^--.*\n/gm, '')).all());
const SEARCH = `SELECT entity_id FROM entity_master WHERE normalized_name LIKE '%' || UPPER(?) || '%' OR UPPER(name) LIKE '%' || UPPER(?) || '%'
  ORDER BY CASE WHEN type = 'operating' THEN 0 ELSE 1 END, isin_match_count DESC, etf_holding_count DESC LIMIT 20`; // src/entities-api.js handleSearch
const search = (db, q) => db.prepare(SEARCH).all(q, q).map(r => r.entity_id).sort((a, b) => a - b);
const QUERIES = { A: ['Taiwan Semiconductor Manufacturing', 'TSMC'], B: ['Taiwan Semiconductor Co'], C: ['Toyota Motor', 'OTP Bank'], D: ['Ferrovial', 'Taiwan Speciality'] };
const expo = db => db.prepare(`SELECT entity_id, COUNT(*) n, ROUND(SUM(weight_sum), 9) w FROM entity_exposure_monthly GROUP BY entity_id ORDER BY entity_id`).all().map(r => ({ ...r }));

// ═══ R-1: pre-check, apply A→D, post-check, effects ═══
const db = mkDb();
const before = dump(db);
const pre = readOnly(db, 'ma-dec-exp-dup-1-precheck.sql')[0];
check('[R-1] pre-check: every merge ok = 1 (106 rows)', pre.length === 106 && pre.every(r => r.ok === 1), pre.filter(r => r.ok !== 1));
const sBefore = Object.fromEntries(Object.entries(QUERIES).map(([k, qs]) => [k, qs.map(q => search(db, q))]));
const eBefore = expo(db);
for (const k of SETS) {
  const r = run(db, `ma-dec-exp-dup-2-apply-${k}.sql`);
  check(`[R-1] apply ${k}: ${r.length} statements, changes vector as expected`, r.every(x => x.got === x.expect), r.filter(x => x.got !== x.expect));
}
const [q1, q2] = readOnly(db, 'ma-dec-exp-dup-3-postcheck.sql');
check('[R-1] post-check Q1: 106 merges, all merged = 1', q1.length === 106 && q1.every(r => r.merged === 1), q1.filter(r => r.merged !== 1));
check('[R-1] post-check Q2: 56 survivors, key + CIK as planned', q2.length === 56 && q2.every(r => r.ok === 1), q2.filter(r => r.ok !== 1));
const tsmc = db.prepare('SELECT entity_id, normalized_name, cik, lei FROM entity_master WHERE entity_id = 413').get();
check('[R-1] TSMC #413: LEI kept, CIK 0001046179 filled, key = …MANUFACTURING COMPANY', tsmc.lei === '549300KB6NK5SBD14S87' && tsmc.cik === '0001046179' && tsmc.normalized_name === 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY', tsmc);
check('[R-1] R-EXP1/UAT id #2191 resolves to #413 through the redirect (single hop)', db.prepare('SELECT survivor_id FROM entity_merge_redirect WHERE duplicate_id = 2191').get()?.survivor_id === 413
  && !db.prepare('SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 413').get());
check('[R-1] #244792 still → #114511 and #95111 → #114511 (no chain)', db.prepare('SELECT survivor_id s FROM entity_merge_redirect WHERE duplicate_id = 244792').get().s === 114511
  && db.prepare('SELECT survivor_id s FROM entity_merge_redirect WHERE duplicate_id = 95111').get().s === 114511);
const cross = db.prepare(`SELECT COUNT(*) n FROM entity_merge_redirect WHERE (duplicate_id IN (413, 2191, 97144, 259478) AND survivor_id IN (95111, 114511))
  OR (duplicate_id IN (95111, 114511, 244792) AND survivor_id IN (413, 2191, 97144, 259478))`).get().n;
check('[R-1] no redirect crosses the TSMC / Taiwan Semiconductor Co boundary', cross === 0, cross);
const orix = db.prepare(`SELECT weight_sum FROM entity_exposure_monthly WHERE report_month = '2026-06' AND entity_id = 25556 AND holder_entity_id = 143`).get();
check('[R-1] ORIX PK collision folded by merge-sum (0.100551578448 + 0.022461506713), no plain UPDATE', orix.weight_sum === 0.100551578448 + 0.022461506713, orix);
const eAfter = expo(db);
const tot = a => Math.round(a.reduce((n, r) => n + r.w, 0) * 1e6) / 1e6;
check('[R-1] exposure: total weight unchanged, 0 rows left on any duplicate', tot(eBefore) === tot(eAfter) && !eAfter.some(r => plan.sets.A.cases.concat(plan.sets.B.cases, plan.sets.C.cases, plan.sets.D.cases).some(c => c.merges.some(m => m.d === r.entity_id))), { b: tot(eBefore), a: tot(eAfter) });
const decoyOk = db.prepare(`SELECT COUNT(*) n FROM entity_exposure_monthly WHERE computed_at = 'decoy' AND weight_sum = 9.5 AND entity_id = 413`).get().n === 1
  && db.prepare(`SELECT entity_id FROM instrument_entity_map WHERE instrument_key = 'DECOY0000001'`).get().entity_id === 5
  && db.prepare('SELECT COUNT(*) n FROM entity_master WHERE entity_id IN (5, 6)').get().n === 2;
check('[R-1] decoys untouched', decoyOk);
{
  const ch = fx.entity_master.find(r => r.entity_id === 223774); const cs = fx.entity_master.find(r => r.entity_id === 27580);
  const nowCh = db.prepare('SELECT normalized_name, updated_at FROM entity_master WHERE entity_id = 223774').get();
  const nowCs = db.prepare('SELECT normalized_name, updated_at FROM entity_master WHERE entity_id = 27580').get();
  check('[R-1] HOLD: Charter Hall #223774 and #27580 untouched, no redirect row (D105 held)', !!nowCh && nowCh.normalized_name === ch.normalized_name && nowCh.updated_at === ch.updated_at
    && nowCs.normalized_name === cs.normalized_name && nowCs.updated_at === cs.updated_at
    && !db.prepare('SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (223774, 27580)').get(), { nowCh, nowCs });
}
const sAfter = Object.fromEntries(Object.entries(QUERIES).map(([k, qs]) => [k, qs.map(q => search(db, q))]));
check('[A search] "Taiwan Semiconductor Manufacturing" → only #413 (+ the decoy holding row), was the 3 duplicates', JSON.stringify(sAfter.A[0]) === JSON.stringify([6, 413]) && JSON.stringify(sBefore.A[0]) === JSON.stringify([6, 2191, 97144, 259478]), { before: sBefore.A[0], after: sAfter.A[0] });
check('[A search] "TSMC" still finds #413 (by name)', sAfter.A[1].includes(413), sAfter.A[1]);
check('[B search] "Taiwan Semiconductor Co" → #114511 only; no TSMC row returned', !sAfter.B[0].includes(95111) && sAfter.B[0].includes(114511) && !sAfter.B[0].includes(413), sAfter.B[0]);
check('[C search] "Toyota Motor" → the LEI holder #25501 now matches (key re-keyed), twins gone', JSON.stringify(sAfter.C[0]) === '[25501]' && sBefore.C[0].includes(2848) && !sBefore.C[0].includes(25501), { before: sBefore.C[0], after: sAfter.C[0] });
check('[C search] "OTP Bank" → #467290 only', JSON.stringify(sAfter.C[1]) === '[467290]', sAfter.C[1]);
check('[D search] "Ferrovial" → #27067 only; "Taiwan Speciality" → #92126 only', JSON.stringify(sAfter.D[0]) === '[27067]' && JSON.stringify(sAfter.D[1]) === '[92126]', sAfter.D);
ev('search before', JSON.stringify(sBefore), '\nsearch after', JSON.stringify(sAfter));
ev('exposure moved', JSON.stringify(eBefore.filter(r => !eAfter.some(x => x.entity_id === r.entity_id && x.n === r.n && x.w === r.w))), '→', JSON.stringify(eAfter.filter(r => !eBefore.some(x => x.entity_id === r.entity_id && x.n === r.n && x.w === r.w))));

// ═══ R-2: re-run is a 0-change no-op ═══
const mid = dump(db);
const rerun = SETS.flatMap(k => run(db, `ma-dec-exp-dup-2-apply-${k}.sql`));
check('[R-2] re-run of every apply file: 0 changes, database unchanged', rerun.every(x => x.got === 0) && dump(db) === mid, rerun.filter(x => x.got));

// ═══ R-3: seed after the merge (the live seed's ON CONFLICT(normalized_name, type) upsert, every in-holdings name, type operating) ═══
{
  const names = fx.holdings_name_present.filter(r => r.inh).map(r => r.nm);
  const em0 = new Map(fx.entity_master.map(r => [r.name.trim().toUpperCase(), r]));
  db.exec('SAVEPOINT seed');
  const maxBefore = db.prepare('SELECT MAX(entity_id) m FROM entity_master WHERE entity_id < 711388').get().m;
  let created = 0; const keys = [];
  for (const nm of names) {
    const r = em0.get(nm); if (!r || r.type === 'holding') continue;
    const k = P.seedKey(r.name);
    const c = db.prepare(`INSERT INTO entity_master (name, normalized_name, type, country) VALUES (?, ?, 'operating', ?) ON CONFLICT(normalized_name, type) DO UPDATE SET updated_at = CURRENT_TIMESTAMP WHERE name IS NOT excluded.name OR country IS NOT excluded.country`).run(r.name, k, r.country);
    if (db.prepare('SELECT entity_id FROM entity_master WHERE normalized_name = ? AND type = ?').get(k, 'operating').entity_id > 711387) { created++; keys.push(k); }
  }
  const uniq = [...new Set(keys)].sort();
  const predicted = Object.values(summary).flatMap(x => x.seed_recreated_keys.map(s => s.split(':').slice(1).join(':'))).sort();
  check(`[R-3] next seed re-creates exactly the ${predicted.length} predicted keys (TSMC 2, Taiwan Semiconductor Co 1, Cheesecake 1, OTP 1, Gladstone 1)`, JSON.stringify(uniq) === JSON.stringify(predicted), { uniq, predicted });
  db.exec('ROLLBACK TO seed'); db.exec('RELEASE seed');
  check('[R-3] (seed simulation rolled back)', dump(db) === mid);
}

// ═══ R-4: rollback D→A, byte-identical ═══
for (const k of [...SETS].reverse()) {
  const r = run(db, `ma-dec-exp-dup-rollback-${k}.sql`);
  check(`[R-4] rollback ${k}: ${r.length} statements, changes vector as expected`, r.every(x => x.got === x.expect), r.filter(x => x.got !== x.expect));
}
const after = dump(db);
check(`[R-4] database byte-identical to before (sha ${sha(before).slice(0, 16)})`, after === before, { before: sha(before), after: sha(after) });
const pre2 = readOnly(db, 'ma-dec-exp-dup-1-precheck.sql')[0];
check('[R-4] pre-check after rollback: every merge ok = 1 again', pre2.every(r => r.ok === 1));
const rb2 = SETS.flatMap(k => run(db, `ma-dec-exp-dup-rollback-${k}.sql`));
check('[R-4] repeat rollback: 0 changes', rb2.every(x => x.got === 0) && dump(db) === before);

// ═══ R-5: races and unplanned references → that merge changes nothing; nothing half-done ═══
{
  const d2 = mkDb();
  d2.exec(`UPDATE entity_master SET updated_at = '2026-12-14 04:00:00' WHERE entity_id = 97144`); // seed touched a duplicate
  d2.exec(`INSERT INTO entity_isin_map (isin, lei, entity_id) VALUES ('TW0002330008', 'X', 2191)`); // unplanned reference
  const b2 = dump(d2);
  const r = run(d2, 'ma-dec-exp-dup-2-apply-A.sql');
  const merged = d2.prepare(`SELECT duplicate_id FROM entity_merge_redirect WHERE packet = 'MA-DEC-EXP.DUP' ORDER BY 1`).all().map(x => x.duplicate_id);
  check('[R-5] raced #97144 and referenced #2191: only #259478 merges; #413 not re-keyed, no CIK fill', JSON.stringify(merged) === '[259478]'
    && d2.prepare('SELECT normalized_name k, cik FROM entity_master WHERE entity_id = 413').get().k === 'TSMC' && d2.prepare('SELECT cik FROM entity_master WHERE entity_id = 413').get().cik === null
    && d2.prepare('SELECT COUNT(*) n FROM entity_exposure_monthly WHERE entity_id = 2191').get().n === fx.entity_exposure_monthly.filter(x => x.entity_id === 2191).length, { merged, r: r.map(x => x.got) });
  const rb = run(d2, 'ma-dec-exp-dup-rollback-A.sql');
  check('[R-5] rollback A restores the partial apply byte-identically', dump(d2) === b2, rb.map(x => x.got));
  const d3 = mkDb();
  d3.exec(`UPDATE entity_exposure_monthly SET weight_sum = 0.5 WHERE report_month = '2026-06' AND entity_id = 25556 AND holder_entity_id = 143`); // exposure recomputed
  run(d3, 'ma-dec-exp-dup-2-apply-C.sql');
  const orix3 = d3.prepare(`SELECT entity_id, weight_sum FROM entity_exposure_monthly WHERE report_month = '2026-06' AND holder_entity_id = 143 AND entity_id IN (2885, 25556) ORDER BY 1`).all();
  check('[R-5] survivor exposure changed after the pre-image → #2885 merge misses at step 1 (no redirect, row and exposure kept); twin #245688 merges; #25556 not re-keyed, no CIK fill', orix3.length === 2 && orix3[1].weight_sum === 0.5
    && d3.prepare('SELECT 1 FROM entity_master WHERE entity_id = 2885').get() && !d3.prepare('SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885').get()
    && !d3.prepare('SELECT 1 FROM entity_master WHERE entity_id = 245688').get()
    && d3.prepare('SELECT normalized_name k FROM entity_master WHERE entity_id = 25556').get().k !== 'ORIX' && d3.prepare('SELECT cik FROM entity_master WHERE entity_id = 25556').get().cik === null, orix3);
  const breach = d3.prepare(`SELECT COUNT(*) n FROM entity_merge_redirect r WHERE packet = 'MA-DEC-EXP.DUP' AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = r.duplicate_id)`).get().n;
  check('[R-5] no breach class: no redirect row with a live duplicate', breach === 0, breach);
}

// ═══ R-6: S-4 rollback pre-step — rollback AFTER the Monday seed (MA-DEC-EXP.DUP.REVIEW N3) ═══
{
  const prestep = () => readFileSync(path.join(MIG, 'ma-dec-exp-dup-rollback-0-seed-prestep.sql'), 'utf8')
    .split(/^-- \[(S4[ab][^\]]*)\] expect changes = .*\n/m).slice(1).reduce((a, x, i, arr) => (i % 2 ? a : a.concat({ tag: x, sql: arr[i + 1].trim() })), []);
  const runPre = d => prestep().map(s => Number(d.prepare(s.sql).run().changes));
  const names = fx.holdings_name_present.filter(r => r.inh).map(r => r.nm);
  const em0 = new Map(fx.entity_master.map(r => [r.name.trim().toUpperCase(), r]));
  // the live seed: Step 3 upsert (src/entities-seed.js, verbatim) then Step 4 queue populate (verbatim)
  const seed = d => {
    for (const nm of names) {
      const r = em0.get(nm); if (!r || r.type === 'holding') continue;
      d.prepare(`INSERT INTO entity_master (name, normalized_name, type, country) VALUES (?, ?, ?, ?) ON CONFLICT(normalized_name, type) DO UPDATE SET updated_at = CURRENT_TIMESTAMP WHERE name IS NOT excluded.name OR country IS NOT excluded.country`).run(r.name, P.seedKey(r.name), 'operating', r.country);
    }
    d.exec(`INSERT INTO entity_enrichment_queue (entity_id, name, type_hint, lookup_method, isin_hint)
      SELECT em.entity_id, em.name, em.type, CASE WHEN em.type = 'fund' THEN NULL ELSE 'name_search' END, NULL
      FROM entity_master em WHERE em.lei IS NULL AND em.type != 'fund' AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue eq WHERE eq.entity_id = em.entity_id)`);
  };
  // compare without the seed's harmless churn (N4: updated_at on re-keyed survivors; sqlite_sequence advances)
  const emNoUpd = d => d.prepare(`SELECT * FROM entity_master ORDER BY entity_id`).all().map(r => { const { updated_at, ...o } = r; return JSON.stringify(o); }).join('\n');
  const otherTables = d => ['instrument_entity_map', 'entity_enrichment_queue', 'entity_exposure_monthly', 'entity_merge_redirect']
    .map(t => d.prepare(`SELECT * FROM ${t}`).all().map(r => JSON.stringify(r)).sort().join('\n')).join('\n##\n');

  const d6 = mkDb(); const em6 = emNoUpd(d6); const ot6 = otherTables(d6);
  for (const k of SETS) run(d6, `ma-dec-exp-dup-2-apply-${k}.sql`);
  check('[R-6] pre-step before any seed: 0 / 0 changes', JSON.stringify(runPre(d6)) === '[0,0]');
  seed(d6);
  const created = d6.prepare(`SELECT entity_id, normalized_name FROM entity_master WHERE entity_id > ${P.PRE_IMAGE_SEQ} ORDER BY normalized_name`).all();
  check('[R-6] seed re-creates the 6 keys, each queued pending with isin_hint NULL', created.length === 6
    && created.every(r => d6.prepare(`SELECT 1 FROM entity_enrichment_queue WHERE entity_id = ? AND status = 'pending' AND isin_hint IS NULL`).get(r.entity_id)), created);
  const noPre = mkDb(); for (const k of SETS) run(noPre, `ma-dec-exp-dup-2-apply-${k}.sql`); seed(noPre);
  const missNoPre = [...SETS].reverse().flatMap(k => run(noPre, `ma-dec-exp-dup-rollback-${k}.sql`)).filter(x => x.got !== x.expect).length;
  check('[R-6] without the pre-step the rollback misses (N3 reproduced: 17 statements)', missNoPre === 17, missNoPre);
  check('[R-6] pre-step after the seed: 6 queue rows, then 6 empty rows deleted', JSON.stringify(runPre(d6)) === '[6,6]');
  const rb6 = [...SETS].reverse().map(k => ({ k, r: run(d6, `ma-dec-exp-dup-rollback-${k}.sql`) }));
  check('[R-6] rollback D→A after pre-step: every changes vector as expected', rb6.every(x => x.r.every(y => y.got === y.expect)), rb6.map(x => [x.k, x.r.filter(y => y.got !== y.expect)]));
  // the replica's decoy #5 (lei NULL, never queued) is queued by the simulated Step 4; it is not live data, and the pre-step must keep it
  const decoyQ = !!d6.prepare(`SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 5 AND status = 'pending'`).get();
  d6.exec('SAVEPOINT cmp'); d6.exec('DELETE FROM entity_enrichment_queue WHERE entity_id = 5');
  const em6b = emNoUpd(d6), ot6b = otherTables(d6); d6.exec('ROLLBACK TO cmp'); d6.exec('RELEASE cmp');
  check('[R-6] restored: entity_master identical except seed updated_at churn (N4); iem/queue/exposure/redirect identical (decoy #5 queue row kept, outside the pre-step)',
    decoyQ && em6b === em6 && ot6b === ot6, (() => { const a = (em6 + '\n#\n' + ot6).split('\n'), z = (em6b + '\n#\n' + ot6b).split('\n');
      return { gone: a.filter(x => !z.includes(x)).slice(0, 5), extra: z.filter(x => !a.includes(x)).slice(0, 5) }; })());
  const q1r = readOnly(d6, 'ma-dec-exp-dup-3-postcheck.sql')[0];
  check('[R-6] post-rollback: Q1 all merged = 0; pre-check all ok = 1', q1r.every(r => r.merged === 0) && readOnly(d6, 'ma-dec-exp-dup-1-precheck.sql')[0].every(r => r.ok === 1));
  // guard: a re-created row that gained anything is kept, with its queue row
  const g = mkDb(); for (const k of SETS) run(g, `ma-dec-exp-dup-2-apply-${k}.sql`); seed(g);
  const tsmcNew = g.prepare(`SELECT entity_id FROM entity_master WHERE normalized_name = 'TSMC' AND entity_id > ${P.PRE_IMAGE_SEQ}`).get().entity_id;
  const otpNew = g.prepare(`SELECT entity_id FROM entity_master WHERE normalized_name = 'OTP BANK NYRT' AND entity_id > ${P.PRE_IMAGE_SEQ}`).get().entity_id;
  g.prepare(`INSERT INTO instrument_entity_map (instrument_key, entity_id, source, confidence, created_at) VALUES ('US8740391003X', ?, 'heuristic', 75, '2026-12-14')`).run(tsmcNew);
  g.prepare(`UPDATE entity_enrichment_queue SET isin_hint = 'HU0000061726' WHERE entity_id = ?`).run(otpNew);
  const gr = runPre(g);
  const kept = [tsmcNew, otpNew].every(id => g.prepare('SELECT 1 FROM entity_master WHERE entity_id = ?').get(id) && g.prepare('SELECT 1 FROM entity_enrichment_queue WHERE entity_id = ?').get(id));
  check('[R-6] guard: a re-created row with an instrument link, or with an isin_hint, is kept with its queue row (4 / 4 deleted)', JSON.stringify(gr) === '[4,4]' && kept, { gr, kept });
  const pre6 = readFileSync(path.join(MIG, 'ma-dec-exp-dup-rollback-0-seed-prestep.sql'), 'utf8');
  check('[R-6] pre-step SQL touches only entity_enrichment_queue and entity_master, ids > pre-image seq', !/\b(UPDATE|INSERT)\b/.test(pre6.replace(/^--.*$/gm, ''))
    && (pre6.match(/DELETE FROM (\w+)/g) || []).join() === 'DELETE FROM entity_enrichment_queue,DELETE FROM entity_master' && pre6.includes(`entity_id > ${P.PRE_IMAGE_SEQ}`));
}

console.log(`\nMA-DEC-EXP.DUP rehearsal: ${pass} passed, ${fail} failed · before ${sha(before).slice(0, 16)} · after rollback ${sha(after).slice(0, 16)}`);
console.log(JSON.stringify(Object.fromEntries(Object.entries(summary).map(([k, v]) => [k, { merges: v.merges, statements: v.statements, writes: v.writes, rollback_writes: v.rollback_writes }]))));
process.exit(fail ? 1 : 0);
