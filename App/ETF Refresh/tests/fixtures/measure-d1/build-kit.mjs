// MA-DEC-DIFF.BUILD item 10 — builds the C-17 measurement kit for MA-DEC-DIFF.MEASURE from the source's own SQL.
// Files only: this script makes NO D1 call. It writes, next to itself:
//   statements/<name>.sql          the exact statement text the proxy sends (with ?N placeholders)
//   ladder.json                    every rung: statement, bound parameters in order, candidate, confirmation status
//   rendered/<step>.sql            the statement with that rung's parameters as SQL literals (wrangler d1 execute
//                                  --command cannot bind parameters), and rendered/<step>.explain.sql = EXPLAIN QUERY PLAN
// Regenerate after any SQL change:  node "App/ETF Refresh/tests/fixtures/measure-d1/build-kit.mjs"
// tests/measure-kit.test.mjs fails when the files on disk differ from what this script would write.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProxy } from '../../load-proxy.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, '../../../src/index.js');
const CAP = 20000, LIM1 = CAP + 1;   // DIFF_MAX_ROWS (PLACEHOLDER) and its + 1, as the route binds them

// Candidates — from committed reports only (no D1 lookup). "confirmed" = the size was read on D1 in the named report;
// it may still have moved since (a new month), so MEASURE re-reads the served months first (step R, header rows only).
export const CANDIDATES = {
  XLE:  { series: 'S000006410', months: ['2026-06', '2026-03'], rows: [25, 26], status: 'confirmed', source: 'MA-DEC-ETF.CHANGES.REVIEW_Report.md L1 (served months, holdings_count)' },
  IVV:  { series: 'S000004310', months: ['<served month 1>', '<served month 2>'], rows: [507, null], status: 'UNCONFIRMED — ≈ 500, no ≈ 250 fund is in the committed records; months unknown', source: 'MA-NOV-DIAG.HEALTH_Report.md:19 (latest 2026-03, 507 holdings, November)' },
  VOO:  { series: 'S000002839', months: ['<served month 1>'], rows: [519], status: 'UNCONFIRMED — months unknown', source: 'MA-NOV-DIAG.HEALTH_Report.md:19 (latest 2026-03, 519 holdings, November)' },
  EEM:  { series: 'S000004266', months: ['2026-02', '2025-11'], rows: [1231, 1244], status: 'confirmed (14 Dec)', source: 'MA-DEC-ROUTE.COST_Report.md §0 (the route\'s exact bind, measured)' },
  AVEM: { series: 'S000066454', months: ['2026-05', '<previous served month>'], rows: [3921, null], status: 'UNCONFIRMED — 2026-05 is from the HLD.COST 1a list (may be a stranded month, deleted by the COST migration); previous month unknown', source: 'MA-DEC-HLD.COST.FIX.REVIEW_Report.md:132' },
  BNDX: { series: 'S000035729', months: ['2026-07'], rows: [7380], status: 'UNCONFIRMED — 1a list month (may be stranded)', source: 'MA-DEC-HLD.COST.FIX.REVIEW_Report.md:134' },
  AGG:  { series: 'S000004362', months: ['2026-05'], rows: [13269], status: 'confirmed (served)', source: 'MA-DEC-ETF.CHANGES.REVIEW_Report.md L1' },
  BND:  { series: 'S000002564', months: ['2026-03', '2025-12'], rows: [17368, 17489], status: 'confirmed (served)', source: 'MA-DEC-ETF.CHANGES.REVIEW_Report.md L1' },
};
const c = CANDIDATES;

// Exposure stock terms, laddered on |tc| (distinct usable CUSIPs among the hits; DIFF.EST §6). None is confirmed:
// MEASURE runs the sizing statement (E-S) for each term first and keeps the rung order by the |tc| it returns.
export const EXPOSURE_TERMS = [
  { step: 'E1', term: 'NVDA',  want: '|tc| ≈ 1',   status: 'UNCONFIRMED (ticker branch; one CUSIP expected)', source: 'fixtures/etf-exposure GOLDEN_QUERIES; EXPOSURE3 report step 1 (NVIDIA)' },
  { step: 'E2', term: 'APPLE', want: '|tc| ≈ 10',  status: 'UNCONFIRMED (bond funds hold several Apple bonds; count unknown)', source: 'fixtures/etf-exposure GOLDEN_QUERIES' },
  { step: 'E3', term: 'CORP',  want: '|tc| ≈ 100', status: 'UNCONFIRMED (broad; may exceed the 1,000-hit gate, then the trend branch is skipped — pick another term)', source: 'fixtures/etf-exposure GOLDEN_QUERIES' },
];

function rungs() {
  const R = [];
  const changes = (step, f, budget, note) => R.push({ step, statement: 'changes', params: [f.series, f.months[0], f.months[1], LIM1, CAP], fund: f, budget, note });
  const overlap = (step, a, ma, b, mb, budget, note) => R.push({ step, statement: 'overlap', params: [a.series, ma, b.series, mb, LIM1, CAP], fund: a, other: b, budget, note });
  const cfund = (step, f, m, budget) => R.push({ step, statement: 'compare-fund', params: [f.series, m, LIM1, CAP], fund: f, budget });
  const cpair = (step, a, ma, b, mb, budget) => R.push({ step, statement: 'compare-pair', params: [a.series, ma, b.series, mb, LIM1, CAP], fund: a, other: b, budget });
  // Plan C (DIFF.EST §3): C1 ≤ 3,000 · C2 ≤ 30,000 · C3 ≤ 150,000 · C4 ≤ 600,000 · C5 only if C2–C4 hold the ratio.
  changes('C1-changes', c.XLE, 3000, 'XLE 2026-06 vs 2026-03 (25/26)');
  changes('C1-changes-h1-inlined', c.XLE, 3000, 'H1 test: same as C1 with the size gate as a plain CTE read by (SELECT ok FROM fits) per row');
  changes('C1-changes-h2-notin', c.XLE, 3000, 'H2 test: same as C1 with the anti-joins put back as NOT IN (SELECT …) lists');
  changes('C2-changes', c.IVV, 30000, 'IVV (≈ 500/side; UNCONFIRMED months — resolve first)');
  changes('C3-changes', c.EEM, 150000, 'EEM 2026-02 vs 2025-11 (1,231/1,244)');
  changes('C4-changes', c.AVEM, 600000, 'AVEM (≈ 3.9k/side; UNCONFIRMED months — resolve first)');
  changes('C5-changes', c.BND, null, 'BND 2026-03 vs 2025-12 (17,368/17,489) — only if C2–C4 hold the ratio and the projection ≤ the per-call cap');
  overlap('C1-overlap', c.XLE, '2026-06', c.XLE, '2026-03', 3000, 'statement-level: XLE vs its previous month (the route refuses a = b; the SQL does not)');
  overlap('C2-overlap', c.IVV, c.IVV.months[0], c.VOO, c.VOO.months[0], 30000, 'IVV vs VOO (≈ 507/519; UNCONFIRMED months)');
  overlap('C3-overlap', c.EEM, '2026-02', c.EEM, '2025-11', 150000, 'EEM vs its previous month (1,231/1,244)');
  overlap('C4-overlap', c.AVEM, '2026-05', c.BNDX, '2026-07', 600000, 'AVEM vs BNDX (3,921/7,380; UNCONFIRMED months)');
  overlap('C5-overlap', c.BND, '2026-03', c.AGG, '2026-05', null, 'BND vs AGG (17,368/13,269) — only if C2–C4 hold');
  cfund('C1-compare-fund', c.XLE, '2026-06', 3000);
  cfund('C2-compare-fund', c.IVV, c.IVV.months[0], 30000);
  cfund('C3-compare-fund', c.EEM, '2026-02', 150000);
  cfund('C4-compare-fund', c.AVEM, '2026-05', 600000);
  cfund('C5-compare-fund', c.BND, '2026-03', null);
  cpair('C1-compare-pair', c.XLE, '2026-06', c.XLE, '2026-03', 3000);
  cpair('C2-compare-pair', c.IVV, c.IVV.months[0], c.VOO, c.VOO.months[0], 30000);
  cpair('C3-compare-pair', c.EEM, '2026-02', c.EEM, '2025-11', 150000);
  cpair('C4-compare-pair', c.AVEM, '2026-05', c.BNDX, '2026-07', 600000);
  cpair('C5-compare-pair', c.BND, '2026-03', c.AGG, '2026-05', null);
  for (const t of EXPOSURE_TERMS) {
    R.push({ step: `${t.step}-exposure-sizing`, statement: 'exposure-sizing', params: [t.term, `%${t.term}%`, 1000], term: t, budget: null,
             note: `${t.want}: returns agg.n and |tc| for the term (reads the newest served month of every series once, as the hit set does)` });
    R.push({ step: `${t.step}-exposure`, statement: 'exposure-stock', params: [t.term, `%${t.term}%`, 50, 1000, 13000], term: t, budget: null,
             note: `${t.want}: stop if rows_read ÷ |tc| grows from the rung before` });
  }
  return R;
}

// Statement texts. Variants for H1 / H2 are derived from the shipped CHANGES_SQL by exact, checked substitutions.
export async function buildKit() {
  const { internals: I } = await loadProxy(SRC, { expose: ['CHANGES_SQL', 'OVERLAP_SQL', 'EXPOSURE_STOCK_SQL', 'compareSql', 'COMPLETE_MONTHS_SQL'] });
  const sub = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`kit: expected one "${a.slice(0, 60)}"`); return s.replace(a, b); };
  const subAll = (s, a, b, n) => { if (s.split(a).length !== n + 1) throw new Error(`kit: expected ${n} × "${a.slice(0, 60)}"`); return s.split(a).join(b); };
  let h1 = sub(I.CHANGES_SQL, 'fits AS MATERIALIZED (', 'fits AS (');
  h1 = subAll(h1, 'FROM fits CROSS JOIN ', 'FROM ', 3);
  h1 = subAll(h1, 'WHERE fits.ok AND ', 'WHERE (SELECT ok FROM fits) AND ', 3);
  let h2 = I.CHANGES_SQL;
  for (const [y, x] of [['prv', 'cur'], ['cur', 'prv']]) {
    h2 = sub(h2, `FROM fits CROSS JOIN ${x} x LEFT JOIN ${y}_c ON ${y}_c.k = x.cusip LEFT JOIN ${y}_n ON ${y}_n.k = x.security_name\n               WHERE fits.ok AND ${y}_c.k IS NULL AND ${y}_n.k IS NULL`,
      `FROM fits CROSS JOIN ${x} x\n               WHERE fits.ok AND (x.cusip IS NULL OR x.cusip NOT IN (SELECT cusip FROM ${y} WHERE cusip IS NOT NULL))\n                 AND (x.security_name IS NULL OR x.security_name NOT IN (SELECT security_name FROM ${y} WHERE cusip IS NULL AND security_name IS NOT NULL))`);
  }
  const [fund, , pair] = I.compareSql([{ i: 0, series: 's', month: 'm' }, { i: 1, series: 's', month: 'm' }]);
  // Exposure sizing: the stock statement's own CTEs up to tc, returning agg.n and |tc| (one row).
  const ex = I.EXPOSURE_STOCK_SQL;
  const sizing = `${ex.slice(0, ex.indexOf('tcn AS MATERIALIZED')).replace(/,\s*$/, '')}\nSELECT (SELECT n FROM agg) AS hits, (SELECT COUNT(*) FROM tc) AS tc`.replace(/\?4/g, '?3');
  const statements = {
    'resolve-months': I.COMPLETE_MONTHS_SQL,
    changes: I.CHANGES_SQL,
    'changes-h1-inlined': h1,
    'changes-h2-notin': h2,
    overlap: I.OVERLAP_SQL,
    'compare-fund': fund.sql,
    'compare-pair': pair.sql,
    'exposure-stock': ex,
    'exposure-sizing': sizing,
  };
  const ladder = rungs().map((r) => {
    const statement = r.step.endsWith('-h1-inlined') ? 'changes-h1-inlined' : r.step.endsWith('-h2-notin') ? 'changes-h2-notin' : r.statement;
    const unresolved = r.params.some((p) => typeof p === 'string' && p.startsWith('<'));
    return { step: r.step, statement, params: r.params, budget_rows: r.budget, note: r.note || null,
             candidate: r.fund ? { series: r.fund.series, status: r.fund.status, source: r.fund.source } : { term: r.term.term, status: r.term.status, source: r.term.source },
             other: r.other ? { series: r.other.series, status: r.other.status, source: r.other.source } : undefined,
             unresolved };
  });
  return { statements, ladder };
}

export const lit = (v) => (typeof v === 'number' ? String(v) : `'${String(v).replaceAll("'", "''")}'`);
export function render(sql, params) {
  return sql.replace(/\?(\d+)/g, (_, n) => { const v = params[Number(n) - 1]; if (v === undefined) throw new Error(`kit: no ?${n}`); return lit(v); }).trim();
}

// path → content of every kit file except README.md
export async function kitFiles() {
  const { statements, ladder } = await buildKit();
  const files = {};
  for (const [name, sql] of Object.entries(statements)) files[`statements/${name}.sql`] = `${sql.trim()}\n`;
  files['ladder.json'] = `${JSON.stringify({ generated_from: 'App/ETF Refresh/src/index.js', cap: CAP, candidates: CANDIDATES, exposure_terms: EXPOSURE_TERMS, ladder }, null, 2)}\n`;
  for (const r of ladder) {
    if (r.unresolved) continue;   // months to be resolved by MEASURE (step R) — template only
    const body = render(statements[r.statement], r.params);
    files[`rendered/${r.step}.sql`] = `${body};\n`;
    files[`rendered/${r.step}.explain.sql`] = `EXPLAIN QUERY PLAN ${body};\n`;
  }
  for (const [k, f] of Object.entries(CANDIDATES)) {
    const body = render(statements['resolve-months'], [f.series, 2]);
    files[`rendered/R-${k}.sql`] = `${body};\n`;
  }
  return files;
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('build-kit.mjs')) {
  const files = await kitFiles();
  fs.rmSync(path.join(HERE, 'rendered'), { recursive: true, force: true });
  fs.rmSync(path.join(HERE, 'statements'), { recursive: true, force: true });
  for (const [rel, body] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(HERE, rel)), { recursive: true });
    fs.writeFileSync(path.join(HERE, rel), body);
  }
  console.log(`measure-d1: ${Object.keys(files).length} files written`);
}
