#!/usr/bin/env node
// MA-DEC-EXP.DUP — plan + SQL renderer for the near-duplicate first set (Control v2, DML-1208-5).
// Reads the live pre-image fixture (tests/fixtures/ma-dec-exp-dup-preimage.json) and renders, with literal values only:
//   migrations/ma-dec-exp-dup-1-precheck.sql      one read-only statement per check (for `--command`)
//   migrations/ma-dec-exp-dup-2-apply-<SET>.sql   per set A (TSMC) / B (Taiwan Semiconductor Co) / C (S2) / D (S1)
//   migrations/ma-dec-exp-dup-3-postcheck.sql     one read-only statement per check
//   migrations/ma-dec-exp-dup-rollback-<SET>.sql  reverse order; run D, C, B, A
// Method = MA-OCT-013 §6.2 (redirect token row first; every later statement carries T = "this merge's redirect row exists";
// pre-image CAS on every write), extended for this packet: entity_exposure_monthly repoint with merge-sum on PK collision,
// survivor re-key to the seed's key, fill-only CIK carry-over. Never writes a Filings/13F table.
//   node "App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs" --write     (re-render the SQL files)
//   node "App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs"             (print the plan summary only)
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const CA = path.resolve(HERE, '..');
export const FIXTURE = path.join(HERE, 'fixtures', 'ma-dec-exp-dup-preimage.json');
export const PACKET = 'MA-DEC-EXP.DUP';

// The live seed's key (src/entities-seed.js normalizeName, verbatim regex).
export const seedKey = n => n.toUpperCase().trim().replace(/[,\.]/g, '').replace(/\s+/g, ' ').trim()
  .replace(/\s+(INC|INCORPORATED|CORP|CORPORATION|LTD|LIMITED|LLC|PLC|NV|AG|SA|SAS|GMBH|BV|SE|HOLDING|HOLDINGS|GROUP|CO|COMPANY|TRUST|ETF|FUND|FUNDS)\s*$/i, '').trim();

// ── The first set (decided from the live probes; see the report §3) ──
// survivor first, duplicates in merge order. rekey: the survivor's key after the case (null = keep its own key).
const S2 = [ // MA-OCT-013 three-way list (core.json c7ff6ac2…), minus TSMC (set A) and Old Republic (S3: twin #3464's CIK has facts + events)
  [25431, 2791, 253109], [25435, 2795, 251306], [25443, 2803, 251811], [25445, 2804, 250915], [25449, 2808, 255499],
  [25452, 2810, 252480], [25455, 2813, 257557], [25456, 2814, 251021], [25457, 2815, 253856], [25458, 2816, 252616],
  [25460, 2818, 258022], [25472, 2829, 258381], [25479, 2833, 255736], [25492, 2842, 252877], [25493, 2843, 255865],
  [25501, 2848, 245531], [25505, 2852, 257901], [25509, 2855, 257577], [25511, 2856, 258393], [25526, 2866, 257768],
  [25528, 2868, 251734], [25538, 2874, 257553], [25543, 2877, 252733], [25556, 2885, 245688], [25562, 2889, 256506],
  [25564, 2891, 252839], [25565, 2892, 258167], [25446, 16087, 255272], [25596, 16748, 258754], [25634, 17102, 255129],
  [25654, 17254, 255330], [25675, 17425, 252760], [210877, 100356, 232376], [28133, 104001, 265686], [29379, 106802, 238602],
  [28872, 107142, 238776], [939, 110097, 241342], [27374, 110215, 241417], [27518, 110247, 241443], [26607, 110471, 241592],
  [28453, 110589, 241675], [27357, 110844, 241857], [28924, 110852, 241864], [27031, 110904, 241900], [27542, 111181, 242088],
  [27438, 111358, 242201], [28864, 112749, 243292], [29285, 113907, 244254],
  [467290, 2019], // OTP (004 ticket DQ-000033, fix_pending)
];
const S1 = [ // the 6 I-1 sign-eligible pairs (013 §5.2), minus the HOLD below. Taiwan Speciality Chemicals reversed: see SURVIVOR_NOTES.
  [26150, 230822], [27008, 226582], [27067, 227046], [29350, 229248], [92126, 107305],
];
// HOLD (MA-DEC-EXP.DUP.REVIEW §3, DML-1209-1; re-rendered by MA-DEC-EXP.DUP.APPLY): D105 Charter Hall Group #223774 → #27580.
// The stapled security is not one legal entity. Not in the signed 106-merge apply set.
export const HELD = [[27580, 223774]];
export const SETS = {
  A: { title: 'TSMC (DML-1208-5): LEI holder #413 survives; #97144, #259478, #2191 → #413', cases: [[413, 97144, 259478, 2191]] },
  B: { title: 'Taiwan Semiconductor Co (a different company): #95111 → #114511', cases: [[114511, 95111]] },
  C: { title: 'S2: 48 three-way cases (96 twins) + OTP, LEI holder survives', cases: S2 },
  D: { title: 'S1: 5 I-1 pairs (Data-Identity signed; Charter Hall held)', cases: S1 },
};
export const SURVIVOR_NOTES = {
  114511: 'Taiwan Semiconductor Co: #114511 survives because it is already the survivor of #244792 (MA-OCT-013, 6 Nov); #95111 → #114511 keeps every redirect single-hop (013 M-6). Costs 1 iem + 4 exposure repoints.',
  92126: 'Taiwan Speciality Chemicals: #92126 survives (the older row, 07:31:51 vs 07:31:59, holding the only instrument link and 4 exposure rows); 013 listed it the other way round. Reversing it moves nothing and needs no re-key.',
};
// Survivor re-key: the key the live seed produces from the case's names that are in holdings, when that is ONE key and the
// survivor is an `operating` row (seed upserts are ON CONFLICT(normalized_name, type) with type 'operating').
// TSMC: three seed keys exist ('TSMC', '…MANUFACTURING COMPANY', '…MANUFACTURING CO'); #413 takes '…MANUFACTURING COMPANY'
// (two of its three duplicate names) so search on the full name finds the LEI holder. Cheesecake: two keys; #939 takes the
// twins' key. Holding-type survivors (OTP #467290, Gladstone #210877) and Taiwan Semiconductor Co are never re-keyed.
const REKEY_OVERRIDE = { 413: 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY', 114511: null };

export const lit = v => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? (Number.isFinite(v) ? String(v) : (() => { throw new Error('non-finite'); })()) : `'${String(v).replace(/'/g, "''")}'`;
const is = v => (v === null || v === undefined ? 'IS NULL' : `= ${lit(v)}`);

export function loadFixture(file = FIXTURE) { return JSON.parse(readFileSync(file, 'utf8')); }

export function buildPlan(fx = loadFixture()) {
  const em = new Map(fx.entity_master.map(r => [r.entity_id, r]));
  const iem = id => fx.instrument_entity_map.filter(r => r.entity_id === id);
  const q = new Map(fx.entity_enrichment_queue.map(r => [r.entity_id, r]));
  const xp = fx.entity_exposure_monthly;
  const inh = new Set(fx.holdings_name_present.filter(r => r.inh).map(r => r.nm));
  const guards = new Map(fx.guards.map(r => [r.id, r]));
  const redirectDups = new Set(fx.entity_merge_redirect.map(r => r.duplicate_id));
  const sets = {};
  const seen = new Set();
  for (const [set, def] of Object.entries(SETS)) {
    const cases = [];
    for (const [s, ...ds] of def.cases) {
      const S = em.get(s); if (!S) throw new Error(`survivor ${s} absent`);
      if (redirectDups.has(s)) throw new Error(`survivor ${s} is a redirect duplicate (chain)`);
      const merges = ds.map(d => {
        const D = em.get(d); if (!D) throw new Error(`duplicate ${d} absent`);
        if (seen.has(d)) throw new Error(`id ${d} twice`);
        seen.add(d);
        if (D.lei !== null) throw new Error(`duplicate ${d} carries an LEI`);
        if (D.type !== S.type && !(S.type === 'holding' && D.type === 'operating')) throw new Error(`type mismatch ${d}/${s}`);
        if (redirectDups.has(d)) throw new Error(`duplicate ${d} already redirected`);
        const g = guards.get(d);
        for (const c of ['rc', 'rp', 'im', 'xh', 'bil', 'mqp', 'ies', 'ips']) if (g[c]) throw new Error(`duplicate ${d} has ${c} links`);
        const exp = xp.filter(r => r.entity_id === d).map(r => {
          const sr = xp.find(x => x.report_month === r.report_month && x.entity_id === s && x.holder_entity_id === r.holder_entity_id) || null;
          return { dup: r, surv: sr };
        });
        if (!!g.xe !== exp.length > 0) throw new Error(`exposure pre-image incomplete for ${d}`);
        return { d, D, iem: iem(d), queue: q.get(d) || null, exp };
      });
      // seed keys produced by the case's names present in holdings
      const keys = new Set([S, ...merges.map(m => m.D)].filter(r => inh.has(r.name.trim().toUpperCase())).map(r => seedKey(r.name)));
      let rekey;
      if (s in REKEY_OVERRIDE) rekey = REKEY_OVERRIDE[s];
      else if (S.type !== 'operating') rekey = null;
      else { const dk = [...new Set(merges.map(m => seedKey(m.D.name)))]; rekey = dk.length === 1 ? dk[0] : null; }
      if (rekey === S.normalized_name) rekey = null;
      const finalKey = rekey ?? S.normalized_name;
      const recreated = [...keys].filter(k => !(k === finalKey && S.type === 'operating')).sort();
      const ciks = merges.filter(m => m.D.cik).map(m => ({ d: m.d, cik: m.D.cik }));
      let cikFill = null;
      for (const c of ciks) {
        if (S.cik === c.cik) continue;               // survivor already holds it (MTN #25654)
        if (S.cik !== null) throw new Error(`survivor ${s} holds a different CIK`);
        if (cikFill) throw new Error(`two CIKs for ${s}`);
        cikFill = c;
      }
      cases.push({ s, S, merges, rekey, recreated, cikFill, note: SURVIVOR_NOTES[s] || null });
    }
    sets[set] = { title: def.title, cases };
  }
  // disjointness (013 M-6) and the TSMC / Taiwan Semiconductor Co boundary (Control v2: never merge across it)
  const survs = new Set(Object.values(sets).flatMap(x => x.cases.map(c => c.s)));
  for (const d of seen) if (survs.has(d)) throw new Error(`id ${d} is both survivor and duplicate`);
  for (const [hs, hd] of HELD) if (seen.has(hd) || survs.has(hd)) throw new Error(`held pair ${hd}→${hs} is in the apply set`);
  const TSMC = new Set([413, 2191, 97144, 259478]), TSC = new Set([95111, 114511, 244792]);
  for (const x of Object.values(sets)) for (const c of x.cases) {
    const ids = [c.s, ...c.merges.map(m => m.d)];
    if (ids.some(i => TSMC.has(i)) && ids.some(i => TSC.has(i))) throw new Error('TSMC / Taiwan Semiconductor Co boundary crossed');
  }
  return { sets, em };
}

// D1 write counting (006 basis, as MA-OCT-013 §8): entity_master delete 1 + 9 indexes; queue delete 2; key change 3
// (row + idx_entity_master_normalized + UNIQUE autoindex); redirect insert 1 (rowid table); iem repoint 2;
// exposure repoint 3 (row + PK autoindex + idx_exposure_entity); exposure merge-sum 1 (survivor value) + 4 (dup row delete); cik 1.
export const W = { redirect: 1, iem: 2, expMove: 3, expSum: 1, expDel: 4, queue: 2, dupDel: 10, rekey: 3, cik: 1 };

const T = (d, s) => `EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = ${d} AND survivor_id = ${s} AND packet = '${PACKET}')`;
const NOREF = d => [
  `NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = ${d})`,
  `NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = ${d})`,
  `NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = ${d})`,
  `NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = ${d})`,
  `NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = ${d})`,
  `NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = ${d})`,
  `NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = ${d})`,
  `NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = ${d})`,
];
const pk = (m, e, h) => `report_month = ${lit(m)} AND entity_id = ${e} AND holder_entity_id = ${h}`;

// Returns [{sql, expect, w, tag}]
export function applyStatements(c) {
  const out = []; const { s, S } = c;
  const add = (sql, expect, w, tag) => out.push({ sql, expect, w: expect * w, tag });
  for (const m of c.merges) {
    const { d, D } = m;
    add(`INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT ${d}, ${s}, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '${PACKET}'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = ${d} AND lei IS NULL AND type = ${lit(D.type)} AND name = ${lit(D.name)}
                AND normalized_name = ${lit(D.normalized_name)} AND cik ${is(D.cik)} AND updated_at ${is(D.updated_at)})
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = ${s} AND type = ${lit(S.type)} AND normalized_name = ${lit(S.normalized_name)}
                AND lei ${is(S.lei)} AND cik ${is(S.cik)} AND updated_at ${is(S.updated_at)})
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = ${d}) = ${m.iem.length}
  AND ${m.queue ? `EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = ${d} AND status = ${lit(m.queue.status)})` : `NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = ${d})`}
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = ${d}) = ${m.exp.length}${m.exp.map(({ dup: x, surv: y }) => `
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(x.report_month, d, x.holder_entity_id)} AND weight_sum = ${lit(x.weight_sum)})
  AND ${y ? `EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(y.report_month, s, y.holder_entity_id)} AND weight_sum = ${lit(y.weight_sum)} AND aum_weighted ${is(y.aum_weighted)})`
    : `NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(x.report_month, s, x.holder_entity_id)})`}`).join('')}
  AND ${NOREF(d).join('\n  AND ')}
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (${d}, ${s}))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = ${lit(D.normalized_name)} AND type = ${lit(D.type)} AND entity_id <> ${d});`, 1, W.redirect, `M1 redirect ${d}→${s}`);
    for (const r of m.iem) add(`UPDATE instrument_entity_map SET entity_id = ${s} WHERE instrument_key = ${lit(r.instrument_key)} AND entity_id = ${d} AND ${T(d, s)};`, 1, W.iem, `M2 iem ${r.instrument_key}`);
    for (const { dup: x, surv: y } of m.exp) {
      if (!y) add(`UPDATE entity_exposure_monthly SET entity_id = ${s} WHERE ${pk(x.report_month, d, x.holder_entity_id)} AND weight_sum = ${lit(x.weight_sum)} AND ${T(d, s)}
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(x.report_month, s, x.holder_entity_id)});`, 1, W.expMove, `M3 exposure move ${x.report_month}/${x.holder_entity_id}`);
      else {
        const aum = x.aum_weighted === null && y.aum_weighted === null ? 'NULL' : `COALESCE(aum_weighted, 0) + ${lit(x.aum_weighted ?? 0)}`;
        add(`UPDATE entity_exposure_monthly SET weight_sum = weight_sum + ${lit(x.weight_sum)}, aum_weighted = ${aum}
WHERE ${pk(y.report_month, s, y.holder_entity_id)} AND weight_sum = ${lit(y.weight_sum)} AND aum_weighted ${is(y.aum_weighted)} AND ${T(d, s)}
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(x.report_month, d, x.holder_entity_id)} AND weight_sum = ${lit(x.weight_sum)});`, 1, W.expSum, `M3 exposure merge-sum ${x.report_month}/${x.holder_entity_id}`);
        add(`DELETE FROM entity_exposure_monthly WHERE ${pk(x.report_month, d, x.holder_entity_id)} AND weight_sum = ${lit(x.weight_sum)} AND ${T(d, s)}
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(y.report_month, s, y.holder_entity_id)} AND weight_sum = (${lit(y.weight_sum)} + ${lit(x.weight_sum)}));`, 1, W.expDel, `M3 exposure fold-delete ${x.report_month}/${x.holder_entity_id}`);
      }
    }
    if (m.queue) add(`DELETE FROM entity_enrichment_queue WHERE entity_id = ${d} AND status = ${lit(m.queue.status)} AND ${T(d, s)};`, 1, W.queue, `M4 queue ${d}`);
    add(`DELETE FROM entity_master WHERE entity_id = ${d} AND lei IS NULL AND normalized_name = ${lit(D.normalized_name)} AND updated_at ${is(D.updated_at)} AND ${T(d, s)}
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = ${d})
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = ${d})
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = ${d})
  AND ${NOREF(d).join('\n  AND ')};`, 1, W.dupDel, `M5 delete ${d}`);
  }
  const allT = c.merges.map(m => T(m.d, s)).join(' AND ');
  if (c.rekey) add(`UPDATE entity_master SET normalized_name = ${lit(c.rekey)} WHERE entity_id = ${s} AND normalized_name = ${lit(S.normalized_name)} AND type = ${lit(S.type)}
  AND ${allT}
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = ${lit(c.rekey)} AND type = ${lit(S.type)});`, 1, W.rekey, `M6 re-key ${s}`);
  if (c.cikFill) add(`UPDATE entity_master SET cik = ${lit(c.cikFill.cik)} WHERE entity_id = ${s} AND cik IS NULL AND ${T(c.cikFill.d, s)};`, 1, W.cik, `M7 cik ${s}`);
  return out;
}

export function rollbackStatements(c, emCols, qCols) {
  const out = []; const { s, S } = c;
  const add = (sql, expect, w, tag) => out.push({ sql, expect, w: expect * w, tag });
  if (c.cikFill) add(`UPDATE entity_master SET cik = NULL WHERE entity_id = ${s} AND cik = ${lit(c.cikFill.cik)} AND ${T(c.cikFill.d, s)};`, 1, W.cik, `R7 cik ${s}`);
  if (c.rekey) add(`UPDATE entity_master SET normalized_name = ${lit(S.normalized_name)} WHERE entity_id = ${s} AND normalized_name = ${lit(c.rekey)}
  AND ${c.merges.map(m => T(m.d, s)).join(' AND ')}
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = ${lit(S.normalized_name)} AND type = ${lit(S.type)});`, 1, W.rekey, `R6 key ${s}`);
  for (const m of [...c.merges].reverse()) {
    const { d, D } = m;
    add(`INSERT INTO entity_master (${emCols.join(', ')})
SELECT ${emCols.map(k => lit(D[k])).join(', ')}
WHERE ${T(d, s)} AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = ${d})
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = ${lit(D.normalized_name)} AND type = ${lit(D.type)});`, 1, W.dupDel, `R5 re-insert ${d}`);
    if (m.queue) add(`INSERT INTO entity_enrichment_queue (${qCols.join(', ')})
SELECT ${qCols.map(k => lit(m.queue[k])).join(', ')}
WHERE ${T(d, s)} AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = ${d});`, 1, W.queue, `R4 queue ${d}`);
    for (const { dup: x, surv: y } of [...m.exp].reverse()) {
      if (!y) add(`UPDATE entity_exposure_monthly SET entity_id = ${d} WHERE ${pk(x.report_month, s, x.holder_entity_id)} AND weight_sum = ${lit(x.weight_sum)} AND ${T(d, s)}
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(x.report_month, d, x.holder_entity_id)});`, 1, W.expMove, `R3 exposure move back ${x.report_month}/${x.holder_entity_id}`);
      else {
        add(`INSERT INTO entity_exposure_monthly (report_month, entity_id, holder_entity_id, weight_sum, aum_weighted, computed_at)
SELECT ${lit(x.report_month)}, ${d}, ${x.holder_entity_id}, ${lit(x.weight_sum)}, ${lit(x.aum_weighted)}, ${lit(x.computed_at)}
WHERE ${T(d, s)} AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(x.report_month, d, x.holder_entity_id)})
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(y.report_month, s, y.holder_entity_id)} AND weight_sum = (${lit(y.weight_sum)} + ${lit(x.weight_sum)}));`, 1, W.expDel, `R3 exposure re-insert ${x.report_month}/${x.holder_entity_id}`);
        add(`UPDATE entity_exposure_monthly SET weight_sum = ${lit(y.weight_sum)}, aum_weighted = ${lit(y.aum_weighted)}
WHERE ${pk(y.report_month, s, y.holder_entity_id)} AND weight_sum = (${lit(y.weight_sum)} + ${lit(x.weight_sum)}) AND ${T(d, s)}
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE ${pk(x.report_month, d, x.holder_entity_id)} AND weight_sum = ${lit(x.weight_sum)});`, 1, W.expSum, `R3 exposure un-sum ${y.report_month}/${y.holder_entity_id}`);
      }
    }
    for (const r of m.iem) add(`UPDATE instrument_entity_map SET entity_id = ${d} WHERE instrument_key = ${lit(r.instrument_key)} AND entity_id = ${s} AND ${T(d, s)}
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = ${d});`, 1, W.iem, `R2 iem ${r.instrument_key}`);
    add(`DELETE FROM entity_merge_redirect WHERE duplicate_id = ${d} AND survivor_id = ${s} AND packet = '${PACKET}'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = ${d});`, 1, W.redirect, `R1 redirect ${d}`);
  }
  return out;
}

// Read-only checks, one statement each (runbook M1: `--command` takes one statement). Indexed probes only.
export function precheckSQL(plan) {
  const rows = [];
  for (const set of Object.values(plan.sets)) for (const c of set.cases) for (const m of c.merges) rows.push(`(${m.d}, ${c.s}, ${m.iem.length}, ${m.exp.length})`);
  return [
    `-- P1 per merge (every row must read ok = 1; ${rows.length} rows). redirect probed by duplicate_id only (PK).
WITH p(d, s, n_iem, n_exp) AS (VALUES ${rows.join(', ')})
SELECT p.d, p.s,
  (EXISTS (SELECT 1 FROM entity_master WHERE entity_id = p.d AND lei IS NULL)
   AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = p.s)
   AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = p.d) = p.n_iem
   AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = p.d) = p.n_exp
   AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = p.s)) AS ok
FROM p;`,
  ];
}

export function postcheckSQL(plan) {
  const rows = []; const surv = [];
  for (const set of Object.values(plan.sets)) for (const c of set.cases) {
    for (const m of c.merges) rows.push(`(${m.d}, ${c.s})`);
    surv.push(`(${c.s}, ${lit(c.rekey ?? c.S.normalized_name)}, ${lit(c.cikFill ? c.cikFill.cik : c.S.cik)})`);
  }
  return [
    `-- Q1 per merge: merged = 1 means redirect row present (PK probe by duplicate_id), duplicate gone, no child row left on it. Expect ${rows.length} rows, all merged = 1.
WITH p(d, s) AS (VALUES ${rows.join(', ')})
SELECT p.d, p.s,
  (EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = p.d AND survivor_id = p.s AND packet = '${PACKET}')
   AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = p.d)) AS merged
FROM p;`,
    `-- Q2 per survivor: key and CIK as planned, no redirect row of its own. Expect ${surv.length} rows, all ok = 1.
WITH s(id, k, cik) AS (VALUES ${surv.join(', ')})
SELECT s.id, (EXISTS (SELECT 1 FROM entity_master WHERE entity_id = s.id AND normalized_name = s.k AND cik IS s.cik)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = s.id)) AS ok
FROM s;`,
  ];
}

// S-4 (MA-DEC-EXP.DUP.REVIEW §4/N3): the rollback pre-step. The first Monday seed after the apply re-creates the duplicates'
// seed keys as empty `operating` rows (plus a pending, isin_hint-NULL queue row each), which block R5/R6. This deletes such a
// row and its queue row ONLY while both still have the empty shape; anything else stays, and the rollback for that case then
// misses (stop and raise, never force). entity_id > PRE_IMAGE_SEQ: only rows created after the pre-image can match.
export const PRE_IMAGE_SEQ = 711387;
export function prestepSQL(plan) {
  const keys = [...new Set(Object.values(plan.sets).flatMap(x => x.cases.flatMap(c => c.recreated)))].sort();
  const empty = `em.type = 'operating' AND em.entity_id > ${PRE_IMAGE_SEQ} AND em.normalized_name IN (${keys.map(lit).join(', ')})
    AND em.lei IS NULL AND em.lei_status IS NULL AND em.cik IS NULL AND em.legal_name IS NULL AND em.isin_match_count = 0
    AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = em.entity_id OR survivor_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM fund_entity_link WHERE entity_id = em.entity_id)
    AND ${NOREF('em.entity_id').join('\n    AND ')}`;
  const applied = `EXISTS (SELECT 1 FROM entity_merge_redirect WHERE packet = '${PACKET}')`;
  return { keys, statements: [
    { tag: 'S4a queue rows of re-created empty rows', w: W.queue, sql: `DELETE FROM entity_enrichment_queue
WHERE status = 'pending' AND isin_hint IS NULL AND ${applied}
  AND entity_id IN (SELECT em.entity_id FROM entity_master em WHERE ${empty});` },
    { tag: 'S4b re-created empty rows', w: W.dupDel, sql: `DELETE FROM entity_master
WHERE ${applied}
  AND entity_id IN (SELECT em.entity_id FROM entity_master em WHERE ${empty}
    AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = em.entity_id));` },
  ] };
}

function header(title, extra) {
  return `-- MA-DEC-EXP.DUP — ${title}
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08; refreshed Wed 2026-12-09 19:35Z after the 06:00 back-fill). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
${extra}`;
}

export function render(plan, fx) {
  const emCols = Object.keys(fx.entity_master[0]);
  const qCols = Object.keys(fx.entity_enrichment_queue[0]);
  const files = {}; const summary = {};
  for (const [k, set] of Object.entries(plan.sets)) {
    const a = []; const r = [];
    for (const c of set.cases) { a.push({ c, st: applyStatements(c) }); r.push({ c, st: rollbackStatements(c, emCols, qCols) }); }
    const aw = a.reduce((n, x) => n + x.st.reduce((m, y) => m + y.w, 0), 0);
    const rw = r.reduce((n, x) => n + x.st.reduce((m, y) => m + y.w, 0), 0);
    const merges = set.cases.reduce((n, c) => n + c.merges.length, 0);
    const aVec = a.flatMap(x => x.st.map(y => y.expect)); const rVec = [...r].reverse().flatMap(x => x.st.map(y => y.expect));
    summary[k] = { title: set.title, cases: set.cases.length, merges, statements: aVec.length, writes: aw, rollback_statements: rVec.length, rollback_writes: rw,
      exposure_rows: set.cases.reduce((n, c) => n + c.merges.reduce((m, x) => m + x.exp.length, 0), 0),
      iem_rows: set.cases.reduce((n, c) => n + c.merges.reduce((m, x) => m + x.iem.length, 0), 0),
      rekeys: set.cases.filter(c => c.rekey).length, cik_fills: set.cases.filter(c => c.cikFill).length,
      seed_recreated_keys: set.cases.flatMap(c => c.recreated.map(key => `${c.s}:${key}`)) };
    const body = a.map(({ c, st }) => `\n-- ── case: survivor #${c.s} ${c.S.name} ← ${c.merges.map(m => '#' + m.d).join(', ')}${c.rekey ? ` · re-key → '${c.rekey}'` : ''}${c.cikFill ? ` · cik ${c.cikFill.cik}` : ''}\n` +
      st.map((y, i) => `-- [${y.tag}] expect changes = ${y.expect}\n${y.sql}`).join('\n')).join('\n');
    files[`ma-dec-exp-dup-2-apply-${k}.sql`] = header(`apply, set ${k}: ${set.title}`,
      `-- ${merges} merges, ${aVec.length} statements, estimated ${aw} D1 row writes (006 basis). Every statement is self-guarded:
-- step 1 inserts the redirect row only if the whole pre-image still holds; every later write needs that row (T) plus its own
-- pre-image CAS, so a raced merge changes nothing, and a partial execution leaves only whole merges. Re-run: the redirect
-- INSERT on an already-merged id matches nothing (its NOT EXISTS redirect guard), so every statement changes 0.
-- Expected changes vector (in order): ${JSON.stringify(aVec)}
`) + body + '\n';
    const rbody = [...r].reverse().map(({ c, st }) => `\n-- ── case: survivor #${c.s} ← ${c.merges.map(m => '#' + m.d).join(', ')}\n` +
      st.map(y => `-- [${y.tag}] expect changes = ${y.expect}\n${y.sql}`).join('\n')).join('\n');
    files[`ma-dec-exp-dup-rollback-${k}.sql`] = header(`rollback, set ${k}: ${set.title}`,
      `-- Reverse of ma-dec-exp-dup-2-apply-${k}.sql, cases in reverse order. ${rVec.length} statements, estimated ${rw} D1 row writes.
-- Order across sets: D, C, B, A. Every duplicate is re-inserted with its explicit entity_id and every pre-image column; the
-- redirect row is deleted last, and only once the duplicate is back. CAS misses (a row the seed/enrich/exposure compute
-- changed after the apply) change 0 and are listed by the post-rollback check, never forced.
-- Expected changes vector (in order): ${JSON.stringify(rVec)}
`) + rbody + '\n';
  }
  files['ma-dec-exp-dup-1-precheck.sql'] = header('pre-check (read only; one statement; run with --command)', `-- Run inside the apply window, minutes before the apply. Estimated reads ≈ 2 × 16 probes × ${summary.A.merges + summary.B.merges + summary.C.merges + summary.D.merges} merges.
-- Also re-run before the apply (not in this file; they are scans or need the export): fund_entity_link (264-row scan), managermaster
-- (≈ 11.1k-row scan), financialfact_reported/issuereventstream by each duplicate CIK, and a CIK-uniqueness check from a fresh export.
`) + precheckSQL(plan).join('\n\n') + '\n';
  files['ma-dec-exp-dup-3-postcheck.sql'] = header('post-check (read only; one statement per --command)', `-- After each set's apply: Q1 and Q2 must be all 1 for the sets applied so far (filter the VALUES list to those sets).
-- After a rollback: Q1 must be all 0 and the pre-check must again be all 1.
`) + postcheckSQL(plan).join('\n\n') + '\n';
  const ps = prestepSQL(plan);
  files['ma-dec-exp-dup-rollback-0-seed-prestep.sql'] = `-- MA-DEC-EXP.DUP — rollback pre-step S-4 (MA-DEC-EXP.DUP.REVIEW §4 S-4 / N3), rendered by MA-DEC-EXP.DUP.APPLY
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs. Run ONLY as part of a Founder-approved rollback, BEFORE
-- ma-dec-exp-dup-rollback-D.sql, one statement per --command, S4a then S4b.
-- Why: from the first Monday seed after the apply (Mon 14 Dec 04:00Z) the seed re-creates these ${ps.keys.length} keys as empty
-- 'operating' rows and queues them; they hold the keys that R5/R6 need, so without this pre-step 17 rollback statements miss.
--   keys: ${ps.keys.join(' | ')}
-- Guard: a row (and its queue row) is deleted only while it still has the empty shape: id > ${PRE_IMAGE_SEQ} (created after the
-- pre-image), no LEI / lei_status / CIK / legal_name, isin_match_count 0, no instrument link, no exposure (as entity or holder),
-- no redirect, no fund link, no relationship / isin_map / bond / 13F / filings reference; queue row 'pending' with isin_hint NULL.
-- A row that gained anything is kept: its case's rollback then misses -> stop and raise to the Main Lane; never force.
-- Before the first Monday seed both statements change 0. After it: ≤ ${ps.keys.length} each; est. ≤ ${ps.keys.length * (W.queue + W.dupDel)} D1 row writes.
-- Expected changes: 0 / 0 before the seed; n / n after it, where n = rows re-created (${ps.keys.length} expected, read first with the S-2 watch).
` + ps.statements.map(s => `\n-- [${s.tag}] expect changes = n (≤ ${ps.keys.length})\n${s.sql}`).join('\n') + '\n';
  return { files, summary };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const fx = loadFixture(); const plan = buildPlan(fx); const { files, summary } = render(plan, fx);
  const tot = Object.values(summary).reduce((n, x) => n + x.writes, 0);
  console.log(JSON.stringify({ summary, total_writes: tot }, null, 1));
  if (tot > 2000) { console.error(`REFUSED: write total ${tot} > 2,000`); process.exit(3); }
  if (process.argv.includes('--write')) for (const [f, t] of Object.entries(files)) { writeFileSync(path.join(CA, 'migrations', f), t); console.log('wrote', f); }
}
