// MA-DEC-DIFF.BUILD item 10 — builds the C-17 measurement kit for MA-DEC-DIFF.MEASURE from the source's own SQL.
// MA-DEC-DIFF.HARDEN item 8 — regenerated from the HARDEN commit's statements (S-4 pairs guard: two more bound
// parameters), and the BUILD.REVIEW §6 gaps closed: G2 (AVEM/BNDX C4 rungs not rendered — months from step R),
// G4 (day_cap_rows 1,000,000 in ladder.json), G5 (E0 index-seek sizing + E1′ single-series exposure replace
// exposure-sizing as the first exposure rungs), and R0 (the ≈ 250 / ≈ 5k fund pick). README.md is generated too.
// Files only: this script makes NO D1 call. It writes, next to itself:
//   statements/<name>.sql          the exact statement text the proxy sends (with ?N placeholders)
//   ladder.json                    every rung: statement, bound parameters in order, candidate, confirmation status
//   rendered/<step>.sql            the statement with that rung's parameters as SQL literals (wrangler d1 execute
//                                  --command cannot bind parameters), and rendered/<step>.explain.sql = EXPLAIN QUERY PLAN
//   README.md                      how to run it, the rules, and the index of every file
// Regenerate after any SQL change:  node "App/ETF Refresh/tests/fixtures/measure-d1/build-kit.mjs"
// tests/measure-kit.test.mjs fails when the files on disk differ from what this script would write.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProxy } from '../../load-proxy.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(HERE, '../../../src/index.js');
// MA-DEC-DIFF.SWITCHON: regenerated because the Compare pair statement changed (W-2: `po`). The rungs keep binding the
// caps MEASURE v1–v8 measured with (20,000 / 40,000), so every executed plan step in tools/d1-measure/plans still equals
// its rendered file here (d1m.test.mjs). The route now binds the shipped caps 700 / 1,400 (DML-1218-7; README below).
const CAP = 20000, LIM1 = CAP + 1;   // DIFF_MAX_ROWS as MEASURE bound it (shipped: 700) and its + 1
const PCAP = 40000, PLIM1 = PCAP + 1;   // DIFF_MAX_PAIRS as MEASURE bound it (S-4; shipped: 1,400) and its + 1
const DAY_CAP = 1000000;   // G4: MEASURE's packet day cap of measured rows (BUILD.REVIEW §6 Gate, M-1)
const ONE_SERIES = 'S000004310';   // E1′: IVV's series id (MA-NOV-DIAG.HEALTH_Report.md:19); the statement picks its served month

// Candidates — from committed reports only (no D1 lookup). "confirmed" = the size was read on D1 in the named report;
// it may still have moved since (a new month), so MEASURE re-reads the served months first (step R, header rows only).
export const CANDIDATES = {
  XLE:  { series: 'S000006410', months: ['2026-06', '2026-03'], rows: [25, 26], status: 'confirmed', source: 'MA-DEC-ETF.CHANGES.REVIEW_Report.md L1 (served months, holdings_count)' },
  IVV:  { series: 'S000004310', months: ['<served month 1>', '<served month 2>'], rows: [507, null], status: 'UNCONFIRMED — ≈ 500, no ≈ 250 fund is in the committed records; months unknown', source: 'MA-NOV-DIAG.HEALTH_Report.md:19 (latest 2026-03, 507 holdings, November)' },
  VOO:  { series: 'S000002839', months: ['<served month 1>'], rows: [519], status: 'UNCONFIRMED — months unknown', source: 'MA-NOV-DIAG.HEALTH_Report.md:19 (latest 2026-03, 519 holdings, November)' },
  EEM:  { series: 'S000004266', months: ['2026-02', '2025-11'], rows: [1231, 1244], status: 'confirmed (14 Dec)', source: 'MA-DEC-ROUTE.COST_Report.md §0 (the route\'s exact bind, measured)' },
  // G2: AVEM 2026-05 and BNDX 2026-07 come from the HLD.COST 1a list and may be stranded months, so no C4 rung is
  // rendered with them; MEASURE renders C4 from step R (or the R0 ≈ 5k pick). The 1a month is kept as a hint only.
  AVEM: { series: 'S000066454', months: ['<served month 1 (step R)>', '<served month 2 (step R)>'], rows: [3921, null], hint_month: '2026-05', status: 'UNCONFIRMED — 2026-05 is from the HLD.COST 1a list (may be a stranded month, deleted by the COST migration); months from step R', source: 'MA-DEC-HLD.COST.FIX.REVIEW_Report.md:132' },
  BNDX: { series: 'S000035729', months: ['<served month 1 (step R)>'], rows: [7380], hint_month: '2026-07', status: 'UNCONFIRMED — 1a list month (may be stranded); month from step R', source: 'MA-DEC-HLD.COST.FIX.REVIEW_Report.md:134' },
  AGG:  { series: 'S000004362', months: ['2026-05'], rows: [13269], status: 'confirmed (served)', source: 'MA-DEC-ETF.CHANGES.REVIEW_Report.md L1' },
  BND:  { series: 'S000002564', months: ['2026-03', '2025-12'], rows: [17368, 17489], status: 'confirmed (served)', source: 'MA-DEC-ETF.CHANGES.REVIEW_Report.md L1' },
};
const c = CANDIDATES;

// Exposure stock terms, laddered on |tc| (distinct usable CUSIPs among the hits; DIFF.EST §6). None is confirmed.
// G5: the first exposure rungs are E0 (index-seek sizing: a lower bound of |tc| from idx_holdings_security and the
// UPPER(TRIM(security_name)) expression index, ≤ 20k each) and E1′ (the shipped statement with lm limited to one
// series), not a sizing statement that reads the whole hit set.
export const EXPOSURE_TERMS = [
  { step: 'E1', term: 'NVDA',  want: '|tc| ≈ 1',   status: 'UNCONFIRMED (ticker branch; one CUSIP expected)', source: 'fixtures/etf-exposure GOLDEN_QUERIES; EXPOSURE3 report step 1 (NVIDIA)' },
  { step: 'E2', term: 'APPLE', want: '|tc| ≈ 10',  status: 'UNCONFIRMED (bond funds hold several Apple bonds; count unknown)', source: 'fixtures/etf-exposure GOLDEN_QUERIES' },
  { step: 'E3', term: 'CORP',  want: '|tc| ≈ 100', status: 'UNCONFIRMED (broad; may exceed the 1,000-hit gate, then the trend branch is skipped — pick another term)', source: 'fixtures/etf-exposure GOLDEN_QUERIES' },
];

export const E0_TERMS = [
  { step: 'E0-ticker', statement: 'exposure-e0-ticker', term: 'NVDA', status: 'UNCONFIRMED (one ticker; idx_holdings_security seek)', source: 'BUILD.REVIEW §6 E0' },
  { step: 'E0-name', statement: 'exposure-e0-name', term: 'APPLE INC', status: 'UNCONFIRMED (one name; idx_holdings_security_name seek)', source: 'BUILD.REVIEW §6 E0' },
];

// MA-DEC-D1TOOL.DAY2 3a: for each series' newest SERVED header (the route's rule: a header with 'complete' holdings rows —
// COMPLETE_MONTHS_SQL's EXISTS probe on idx_holdings_status_series_month), the number of series per holdings band, the
// running total (= series with holdings ≤ the band's upper bound) and the ≈ 5k candidate list (3,500–6,000 holdings).
// One read of fund_snapshot_monthly (≈ 744 headers) plus one index probe per header; one row per band.
export const SIZE_DISTRIBUTION_SQL = `WITH nh AS (
  SELECT s.series_id, MAX(s.report_month) AS report_month, s.holdings_count
  FROM fund_snapshot_monthly s
  WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
  GROUP BY s.series_id),
b AS (
  SELECT series_id, report_month, holdings_count,
         CASE WHEN holdings_count IS NULL THEN 0 WHEN holdings_count <= 500 THEN 1 WHEN holdings_count <= 1000 THEN 2
              WHEN holdings_count <= 1500 THEN 3 WHEN holdings_count <= 2500 THEN 4 WHEN holdings_count <= 5000 THEN 5
              WHEN holdings_count <= 10000 THEN 6 ELSE 7 END AS band
  FROM nh)
SELECT band,
       CASE band WHEN 0 THEN 'unknown' WHEN 1 THEN '<=500' WHEN 2 THEN '501-1000' WHEN 3 THEN '1001-1500' WHEN 4 THEN '1501-2500'
                 WHEN 5 THEN '2501-5000' WHEN 6 THEN '5001-10000' ELSE '>10000' END AS holdings,
       COUNT(*) AS series,
       SUM(COUNT(*)) OVER (ORDER BY band) AS series_at_or_below,
       MIN(holdings_count) AS min_holdings,
       MAX(holdings_count) AS max_holdings,
       GROUP_CONCAT(CASE WHEN holdings_count BETWEEN 3500 AND 6000 THEN series_id || ' ' || report_month || ' ' || holdings_count END, ';') AS candidates_3500_6000
FROM b
GROUP BY band
ORDER BY band`;

// MA-DEC-D1TOOL.DAY2 3b: composition of one fund-month, read through idx_holdings_series_month (INDEXED BY: an error,
// not a table scan, if the index is ever missing). One grouped pass: rows are grouped by CUSIP, or — for a "no-CUSIP" row
// (NULL, '' or '000000000', the keys Changes/Overlap match by name) — by security_name. Returns one row: total rows,
// each no-CUSIP kind, distinct CUSIPs, duplicate-CUSIP rows and keys, the largest CUSIP group, the largest same-name
// group among no-CUSIP rows (NULL names excluded: they never match by name), and no-CUSIP rows with a NULL name.
// (BUILD.REVIEW §3.6.2: |pairs| = Σ over keys of count_x × count_y.)
export const COMPOSITION_SQL = `SELECT SUM(n) AS total_rows,
       SUM(n_null) AS null_cusip_rows,
       SUM(n_blank) AS blank_cusip_rows,
       SUM(n_zero) AS zero_cusip_rows,
       SUM(CASE WHEN nc = 1 THEN n ELSE 0 END) AS no_cusip_rows,
       SUM(CASE WHEN nc = 0 THEN 1 ELSE 0 END) AS distinct_cusips,
       SUM(CASE WHEN nc = 0 AND n > 1 THEN n ELSE 0 END) AS dup_cusip_rows,
       SUM(CASE WHEN nc = 0 AND n > 1 THEN 1 ELSE 0 END) AS dup_cusip_keys,
       MAX(CASE WHEN nc = 0 THEN n END) AS largest_cusip_group,
       MAX(CASE WHEN nc = 1 AND k IS NOT NULL THEN n END) AS largest_no_cusip_name_group,
       SUM(CASE WHEN nc = 1 AND k IS NULL THEN n ELSE 0 END) AS no_cusip_null_name_rows
FROM (SELECT CASE WHEN cusip IS NULL OR cusip IN ('', '000000000') THEN 1 ELSE 0 END AS nc,
             CASE WHEN cusip IS NULL OR cusip IN ('', '000000000') THEN security_name ELSE cusip END AS k,
             COUNT(*) AS n,
             SUM(CASE WHEN cusip IS NULL THEN 1 ELSE 0 END) AS n_null,
             SUM(CASE WHEN cusip = '' THEN 1 ELSE 0 END) AS n_blank,
             SUM(CASE WHEN cusip = '000000000' THEN 1 ELSE 0 END) AS n_zero
      FROM fund_holdings_monthly INDEXED BY idx_holdings_series_month
      WHERE series_id = ?1 AND report_month = ?2
      GROUP BY nc, k)`;

// MA-DEC-D1TOOL.DAY2C 2a: coverage of a size limit — for each series' newest SERVED header (the same nh CTE as
// size-distribution, byte for byte), the number of series with holdings ≤ 500, 550, 600, 650, 700 and 1,000, and every
// series with 450–750 holdings, with its ticker(s) from etf_master (joined by series_id; '?' if etf_master has none).
// One read of fund_snapshot_monthly plus one status-index probe per header (as D2-size, 1,740 rows) and one read of
// etf_master (grouped once, then joined); one row.
const NH_CTE = SIZE_DISTRIBUTION_SQL.slice(0, SIZE_DISTRIBUTION_SQL.indexOf('\nb AS ('));
export const COVERAGE_SQL = `${NH_CTE}
tk AS (
  SELECT series_id, GROUP_CONCAT(ticker, '/') AS tickers
  FROM etf_master
  WHERE series_id IS NOT NULL
  GROUP BY series_id)
SELECT COUNT(*) AS series,
       SUM(CASE WHEN nh.holdings_count IS NULL THEN 1 ELSE 0 END) AS unknown_holdings,
       SUM(CASE WHEN nh.holdings_count <= 500 THEN 1 ELSE 0 END) AS le_500,
       SUM(CASE WHEN nh.holdings_count <= 550 THEN 1 ELSE 0 END) AS le_550,
       SUM(CASE WHEN nh.holdings_count <= 600 THEN 1 ELSE 0 END) AS le_600,
       SUM(CASE WHEN nh.holdings_count <= 650 THEN 1 ELSE 0 END) AS le_650,
       SUM(CASE WHEN nh.holdings_count <= 700 THEN 1 ELSE 0 END) AS le_700,
       SUM(CASE WHEN nh.holdings_count <= 1000 THEN 1 ELSE 0 END) AS le_1000,
       SUM(CASE WHEN nh.holdings_count BETWEEN 450 AND 750 THEN 1 ELSE 0 END) AS n_450_750,
       GROUP_CONCAT(CASE WHEN nh.holdings_count BETWEEN 450 AND 750 THEN COALESCE(tk.tickers, '?') || ' ' || nh.series_id || ' ' || nh.report_month || ' ' || nh.holdings_count END, ';') AS series_450_750
FROM nh LEFT JOIN tk ON tk.series_id = nh.series_id`;

// MA-DEC-D1TOOL.CTRY2 (a): the served-set check before the full country search — header rows only. nh is
// size-distribution's nh CTE byte for byte: each series' newest SERVED header, the same set the shipped lm CTE serves
// (same EXISTS probe on idx_holdings_status_series_month, same GROUP BY). It is read once (MATERIALIZED), next to one
// plain count of every header row (the rows lm scans). One 'z' row: served series, Σ holdings_count of the served
// headers (S), header rows (L's driver), newest served month, newest header month, served headers with no
// holdings_count, Σ holdings_count of every header, and the change term
//   delta = MAX(0, S − ?1) × ?3 + 2 × MAX(0, headers − ?2)
// with ?1 the lower bound of S on 19 Dec, ?2 the header rows on 19 Dec, ?3 the reads per holdings row; then an 'ok' row
// with the same columns only if no served header lacks a holdings_count and delta ≤ ?4 (the bound's slack). The plan
// requires the 'ok' row, so a larger change stops the run after this call, before any holdings row is read.
export const SERVED_SET_CHECK_SQL = `${NH_CTE.replace('WITH nh AS (', 'WITH nh AS MATERIALIZED (')}
u AS (
  SELECT 1 AS served, holdings_count, report_month FROM nh
  UNION ALL
  SELECT 0, holdings_count, report_month FROM fund_snapshot_monthly),
z AS MATERIALIZED (
  SELECT SUM(served) AS series,
         SUM(CASE WHEN served = 1 THEN holdings_count END) AS sigma,
         SUM(1 - served) AS headers,
         MAX(CASE WHEN served = 1 THEN report_month END) AS max_served,
         MAX(CASE WHEN served = 0 THEN report_month END) AS max_header,
         SUM(CASE WHEN served = 1 AND holdings_count IS NULL THEN 1 ELSE 0 END) AS unknown,
         SUM(CASE WHEN served = 0 THEN holdings_count END) AS sigma_all
  FROM u),
d AS (
  SELECT series, sigma, headers, max_served, max_header, unknown, sigma_all,
         MAX(0, sigma - ?1) * ?3 + 2 * MAX(0, headers - ?2) AS delta
  FROM z)
SELECT 'z' AS k, series AS c1, sigma AS c2, headers AS c3, max_served AS c4, max_header AS c5, unknown AS c6,
       sigma_all AS c7, delta AS c8, ?4 AS c9
FROM d
UNION ALL
SELECT 'ok', series, sigma, headers, max_served, max_header, unknown, sigma_all, delta, ?4
FROM d
WHERE unknown = 0 AND delta <= ?4`;

// MA-DEC-D1TOOL.EXPO 1a: the pairs count of a shipped diff statement — its text up to and including the pairs CTE, byte
// for byte (so the pairs set is built with exactly the shipped join semantics: '' CUSIP, zero weights, NULL names, the row
// and pairs LIMITs), then ONE aggregate pass over that CTE instead of the route's output. Returns the count (never the
// rows): pairs; the name-branch pairs (the route's own no-CUSIP test); pairs whose x CUSIP is ''; pairs with a weight
// ≤ 0 on either side; the two sides' row counts; and the route's gate with the caps bound at rowsCap / pairsCap
// (rows_fit, pairs_fit). `cut` is the line that follows the pairs CTE in the shipped text; the CTE list's trailing comma
// is dropped. Every placeholder of the shipped statement stays in use (the gate's caps), so the bind order is unchanged.
export function pairsCountSql(sql, { cut, cte, a, b, rowsCap, pairsCap, noCusip }) {
  if (sql.split(cut).length !== 2) throw new Error(`kit: expected one "${cut.trim()}"`);
  const head = sql.slice(0, sql.indexOf(cut));
  if (!head.endsWith('),') || !head.includes(`\n${cte} AS MATERIALIZED (`)) throw new Error(`kit: the text before "${cut.trim()}" does not end with the ${cte} CTE`);
  return `${head.slice(0, -1)}
SELECT COUNT(*) AS pairs,
       SUM(CASE WHEN ${noCusip} THEN 1 ELSE 0 END) AS name_pairs,
       SUM(CASE WHEN cusip = '' THEN 1 ELSE 0 END) AS blank_cusip_pairs,
       SUM(CASE WHEN xw <= 0 OR yw <= 0 THEN 1 ELSE 0 END) AS zero_weight_pairs,
       (SELECT COUNT(*) FROM ${a}) AS a_rows,
       (SELECT COUNT(*) FROM ${b}) AS b_rows,
       CASE WHEN (SELECT COUNT(*) FROM ${a}) <= ${rowsCap} AND (SELECT COUNT(*) FROM ${b}) <= ${rowsCap} THEN 1 ELSE 0 END AS rows_fit,
       CASE WHEN COUNT(*) <= ${pairsCap} THEN 1 ELSE 0 END AS pairs_fit
FROM ${cte}`;
}

// MA-DEC-D1TOOL.E1D item 1a: why the one-series Exposure step found no APPLE INC hit in IVV (MEASURE.E1 step a: 533 rows
// read, 0 'r' rows). Both statements start with E1′'s own lm CTE (the text of exposure-one-series up to its hit CTE, byte
// for byte: the route's served-month rule, limited to one series ?1), then read only that series' newest served month
// through the (series_id, report_month) index — no other holdings rows — plus etf_master primary-key seeks.
//  exposure-diag-tickers — the shipped hit CTE joins etf_master ON m.ticker = h.ticker. Groups the month's rows by their
//    fund ticker h.ticker: 'z' (one row) = rows, rows whose ticker has no etf_master row, ticker groups, the month;
//    'g' (≤ ?2 rows, largest first) = ticker, rows, rows with weight > 0, in etf_master (1/0), etf_master's series_id
//    for it, the month, length(ticker) (a trailing blank shows); 'm' = etf_master's row for the fund ticker ?3.
//  exposure-diag-name — the month's rows whose name is LIKE ?2 (a broad pattern) or whose CUSIP is ?5, largest weight
//    first, ≤ ?6: fund ticker, name, weight, security_ticker, CUSIP, month, whether the row meets the shipped hit test
//    with the term ?3 / pattern ?4 (UPPER(security_ticker) = ?3 OR UPPER(security_name) LIKE ?4), and whether its fund
//    ticker has an etf_master row. Together they show which part of the hit CTE drops IVV's Apple row.
export function diagStatements(oneSeries) {
  const cut = '\nhit AS MATERIALIZED (';
  if (oneSeries.split(cut).length !== 2) throw new Error('kit: expected one hit CTE in exposure-one-series');
  const lm1 = oneSeries.slice(0, oneSeries.indexOf(cut));
  if (!lm1.endsWith('GROUP BY s.series_id),') || !lm1.includes('AND s.series_id = ?6')) throw new Error('kit: exposure-one-series lm CTE not as expected');
  const lm = lm1.replace('AND s.series_id = ?6', 'AND s.series_id = ?1');
  const month = `FROM lm
  CROSS JOIN fund_holdings_monthly h ON h.series_id = lm.series_id AND h.report_month = lm.report_month`;
  return {
    'exposure-diag-tickers': `${lm}
g AS MATERIALIZED (
  SELECT h.ticker AS t, MAX(lm.report_month) AS rm, COUNT(*) AS n,
         SUM(CASE WHEN h.weight_pct > 0 THEN 1 ELSE 0 END) AS n_pos
  ${month}
  GROUP BY h.ticker),
gm AS MATERIALIZED (
  SELECT g.t, g.rm, g.n, g.n_pos, m.ticker AS mt, m.series_id AS ms
  FROM g LEFT JOIN etf_master m ON m.ticker = g.t)
SELECT 'z' AS k, SUM(n) AS c1, SUM(CASE WHEN mt IS NULL THEN n ELSE 0 END) AS c2, COUNT(*) AS c3, MAX(rm) AS c4,
       NULL AS c5, NULL AS c6, NULL AS c7
FROM gm
UNION ALL
SELECT 'g', t, n, n_pos, CASE WHEN mt IS NULL THEN 0 ELSE 1 END, ms, rm, length(t)
FROM (SELECT * FROM gm ORDER BY n DESC LIMIT ?2)
UNION ALL
SELECT 'm', m2.ticker, m2.series_id, m2.name, NULL, NULL, NULL, NULL
FROM etf_master m2 WHERE m2.ticker = ?3`,
    'exposure-diag-name': `${lm.slice(0, -1)}
SELECT 'n' AS k, h.ticker AS c1, h.security_name AS c2, h.weight_pct AS c3, h.security_ticker AS c4, h.cusip AS c5,
       h.report_month AS c6,
       CASE WHEN UPPER(h.security_ticker) = ?3 OR UPPER(h.security_name) LIKE ?4 THEN 1 ELSE 0 END AS c7,
       CASE WHEN m.ticker IS NULL THEN 0 ELSE 1 END AS c8
${month}
LEFT JOIN etf_master m ON m.ticker = h.ticker
WHERE UPPER(h.security_name) LIKE ?2 OR h.cusip = ?5
ORDER BY h.weight_pct DESC
LIMIT ?6`,
  };
}

function rungs() {
  const R = [];
  const changes = (step, f, budget, note) => R.push({ step, statement: 'changes', params: [f.series, f.months[0], f.months[1], LIM1, CAP, PLIM1, PCAP], fund: f, budget, note });
  const overlap = (step, a, ma, b, mb, budget, note) => R.push({ step, statement: 'overlap', params: [a.series, ma, b.series, mb, LIM1, CAP, PLIM1, PCAP], fund: a, other: b, budget, note });
  const cfund = (step, f, m, budget) => R.push({ step, statement: 'compare-fund', params: [f.series, m, LIM1, CAP], fund: f, budget });
  const cpair = (step, a, ma, b, mb, budget) => R.push({ step, statement: 'compare-pair', params: [a.series, ma, b.series, mb, LIM1, CAP, PLIM1, PCAP], fund: a, other: b, budget });
  R.push({ step: 'R0', statement: 'r0-pick', params: [], budget: 1600, note: 'pick a ≈ 250-row fund (C2, fixes G1) and a ≈ 5k-row fund (C4, fixes G2) from the headers; then run their R- look-ups', candidate: { status: 'n/a — header rows only', source: 'BUILD.REVIEW §6 R0' } });
  // Plan C (DIFF.EST §3): C1 ≤ 3,000 · C2 ≤ 30,000 · C3 ≤ 150,000 · C4 ≤ 600,000 · C5 only if C2–C4 hold the ratio.
  changes('C1-changes', c.XLE, 3000, 'XLE 2026-06 vs 2026-03 (25/26)');
  changes('C1-changes-h1-inlined', c.XLE, 3000, 'H1 test: same as C1 with the size gate as a plain CTE read by (SELECT ok FROM fits) per row');
  changes('C1-changes-h2-notin', c.XLE, 3000, 'H2 test: same as C1 with the anti-joins put back as NOT IN (SELECT …) lists');
  changes('C2-changes', c.IVV, 30000, 'IVV (≈ 500/side; UNCONFIRMED months — resolve first)');
  changes('C3-changes', c.EEM, 150000, 'EEM 2026-02 vs 2025-11 (1,231/1,244)');
  changes('C4-changes', c.AVEM, 600000, 'AVEM (≈ 3.9k/side) or the R0 ≈ 5k pick; months from step R (G2); budget 1.5 × (C3 ratio × rows in)');
  changes('C5-changes', c.BND, null, 'BND 2026-03 vs 2025-12 (17,368/17,489) — only if C2–C4 hold the ratio and the projection ≤ the per-call cap');
  overlap('C1-overlap', c.XLE, '2026-06', c.XLE, '2026-03', 3000, 'statement-level: XLE vs its previous month (the route refuses a = b; the SQL does not)');
  overlap('C2-overlap', c.IVV, c.IVV.months[0], c.VOO, c.VOO.months[0], 30000, 'IVV vs VOO (≈ 507/519; UNCONFIRMED months)');
  overlap('C3-overlap', c.EEM, '2026-02', c.EEM, '2025-11', 150000, 'EEM vs its previous month (1,231/1,244)');
  overlap('C4-overlap', c.AVEM, c.AVEM.months[0], c.BNDX, c.BNDX.months[0], 600000, 'AVEM vs BNDX (3,921/7,380); months from step R (G2: the 1a months may be stranded)');
  overlap('C5-overlap', c.BND, '2026-03', c.AGG, '2026-05', null, 'BND vs AGG (17,368/13,269) — only if C2–C4 hold');
  cfund('C1-compare-fund', c.XLE, '2026-06', 3000);
  cfund('C2-compare-fund', c.IVV, c.IVV.months[0], 30000);
  cfund('C3-compare-fund', c.EEM, '2026-02', 150000);
  cfund('C4-compare-fund', c.AVEM, c.AVEM.months[0], 600000);
  cfund('C5-compare-fund', c.BND, '2026-03', null);
  cpair('C1-compare-pair', c.XLE, '2026-06', c.XLE, '2026-03', 3000);
  cpair('C2-compare-pair', c.IVV, c.IVV.months[0], c.VOO, c.VOO.months[0], 30000);
  cpair('C3-compare-pair', c.EEM, '2026-02', c.EEM, '2025-11', 150000);
  cpair('C4-compare-pair', c.AVEM, c.AVEM.months[0], c.BNDX, c.BNDX.months[0], 600000);
  cpair('C5-compare-pair', c.BND, '2026-03', c.AGG, '2026-05', null);
  for (const t of E0_TERMS) {
    R.push({ step: t.step, statement: t.statement, params: [t.term], term: t, budget: 20000,
             note: 'index seeks only (all months): COUNT(*) and COUNT(DISTINCT cusip) — a lower bound of |tc|; replaces the old sizing statement (G5)' });
  }
  R.push({ step: 'E1p-exposure-one-series', statement: 'exposure-one-series', params: ['NVDA', '%NVDA%', 50, 1000, 13000, ONE_SERIES], term: EXPOSURE_TERMS[0], budget: 20000,
           note: `E1′: the shipped exposure statement with lm limited to ONE series (${ONE_SERIES}, IVV) — isolates tcn / cand / tr at low cost` });
  for (const t of EXPOSURE_TERMS) {
    R.push({ step: `${t.step}-exposure`, statement: 'exposure-stock', params: [t.term, `%${t.term}%`, 50, 1000, 13000], term: t,
             budget: t.step === 'E1' ? 750000 : null,
             note: `${t.want}: ${t.step === 'E1' ? 'once, only if d1-today < 2.0M; ' : 'only if E1 ≤ 1.2 × its scan share; '}stop if rows_read ÷ |tc| grows from the rung before` });
  }
  return R;
}

// Statement texts. Variants for H1 / H2 are derived from the shipped CHANGES_SQL by exact, checked substitutions.
export async function buildKit() {
  const { internals: I } = await loadProxy(SRC, { expose: ['CHANGES_SQL', 'OVERLAP_SQL', 'EXPOSURE_STOCK_SQL', 'EXPOSURE_COUNTRY_SQL', 'compareSql', 'COMPLETE_MONTHS_SQL'] });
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
  const ex = I.EXPOSURE_STOCK_SQL;
  // E1′ (G5): the shipped statement with lm limited to one series (?6) — one exact, checked substitution.
  const oneSeries = sub(ex, '                  WHERE f.snapshot_status = \'complete\' AND f.series_id = s.series_id AND f.report_month = s.report_month)\n    GROUP BY s.series_id)',
    '                  WHERE f.snapshot_status = \'complete\' AND f.series_id = s.series_id AND f.report_month = s.report_month)\n      AND s.series_id = ?6\n    GROUP BY s.series_id)');
  // MA-DEC-D1TOOL.CTRY: the shipped country statement, and its one-series form (lm limited to one series, ?3 — the
  // statement binds ?1 country, ?2 limit) by the same exact, checked substitution as E1′ (both share EXPOSURE_LM_CTE).
  const country = I.EXPOSURE_COUNTRY_SQL;
  const countryOneSeries = sub(country, '                  WHERE f.snapshot_status = \'complete\' AND f.series_id = s.series_id AND f.report_month = s.report_month)\n    GROUP BY s.series_id)',
    '                  WHERE f.snapshot_status = \'complete\' AND f.series_id = s.series_id AND f.report_month = s.report_month)\n      AND s.series_id = ?3\n    GROUP BY s.series_id)');
  const statements = {
    'resolve-months': I.COMPLETE_MONTHS_SQL,
    // MA-DEC-D1TOOL.FIX D-4 (review F-4): every header row, no WHERE / LIMIT — the scan reads the whole table whatever the
    // filter, and the tool's pick needs each series' two newest months overall (a window filter hid them).
    'r0-pick': 'SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly',
    changes: I.CHANGES_SQL,
    'changes-h1-inlined': h1,
    'changes-h2-notin': h2,
    overlap: I.OVERLAP_SQL,
    'compare-fund': fund.sql,
    'compare-pair': pair.sql,
    'exposure-stock': ex,
    'exposure-one-series': oneSeries,
    'exposure-e0-ticker': `SELECT COUNT(*) AS n, COUNT(DISTINCT cusip) AS cusips FROM fund_holdings_monthly WHERE security_ticker = ?1`,
    'exposure-e0-name': `SELECT COUNT(*) AS n, COUNT(DISTINCT cusip) AS cusips FROM fund_holdings_monthly WHERE UPPER(TRIM(security_name)) = ?1`,
    // MA-DEC-D1TOOL.DAY2 (Control item 3) — day-2 diagnostics, read-only, not routes:
    'size-distribution': SIZE_DISTRIBUTION_SQL,
    composition: COMPOSITION_SQL,
    // 3c: the route's own month pick with the header's series and holdings_count added (one exact, checked substitution),
    // so the tool's pick can confirm the same-size fund's two newest served months are both 1,000–1,500 holdings
    'resolve-size': sub(I.COMPLETE_MONTHS_SQL, 'SELECT s.report_month FROM fund_snapshot_monthly s', 'SELECT s.series_id, s.report_month, s.holdings_count FROM fund_snapshot_monthly s'),
    // MA-DEC-D1TOOL.DAY2C 2a: coverage counts at 500–1,000 and the 450–750 list with tickers
    coverage: COVERAGE_SQL,
    // MA-DEC-D1TOOL.EXPO 1a: the exact pairs set of the shipped Changes, Overlap and Compare-pair statements, counted
    'changes-pairs': pairsCountSql(I.CHANGES_SQL, { cut: '\nwc AS (', cte: 'pairs', a: 'cur', b: 'prv', rowsCap: '?5', pairsCap: '?7',
      noCusip: "cusip IS NULL OR cusip IN ('000000000')" }),
    'overlap-pairs': pairsCountSql(I.OVERLAP_SQL, { cut: '\nsh AS (', cte: 'pairs', a: 'ha', b: 'hb', rowsCap: '?6', pairsCap: '?8',
      noCusip: "cusip IS NULL OR cusip IN ('000000000', '')" }),
    'compare-pair-pairs': pairsCountSql(pair.sql, { cut: '\npo AS (', cte: 'pr', a: 'ha', b: 'hb', rowsCap: '?6', pairsCap: '?8',
      noCusip: "cusip IS NULL OR cusip IN ('000000000', '')" }),
    // MA-DEC-D1TOOL.E1D 1a: the IVV no-hit diagnosis (one series' newest served month; index seeks only)
    ...diagStatements(oneSeries),
    // MA-DEC-D1TOOL.CTRY: /api/etf-exposure?country= (EXPOSURE_COUNTRY_SQL) and its one-series form
    'exposure-country': country,
    'exposure-country-one-series': countryOneSeries,
    // MA-DEC-D1TOOL.CTRY2 (a): the served-set check before the full country search (header rows only)
    'served-set-check': SERVED_SET_CHECK_SQL,
  };
  const ladder = rungs().map((r) => {
    const statement = r.step.endsWith('-h1-inlined') ? 'changes-h1-inlined' : r.step.endsWith('-h2-notin') ? 'changes-h2-notin' : r.statement;
    const unresolved = r.params.some((p) => typeof p === 'string' && p.startsWith('<'));
    return { step: r.step, statement, params: r.params, budget_rows: r.budget, note: r.note || null,
             candidate: r.fund ? { series: r.fund.series, status: r.fund.status, source: r.fund.source }
               : r.term ? { term: r.term.term, status: r.term.status, source: r.term.source } : r.candidate,
             other: r.other ? { series: r.other.series, status: r.other.status, source: r.other.source } : undefined,
             unresolved };
  });
  return { statements, ladder };
}

// MA-DEC-D1TOOL: the kit and the measurement tool share ONE renderer (tools/d1-measure/render.mjs). It handles numbered
// ?N and bare ? (COMPLETE_MONTHS_SQL uses bare ?, which the old ?N-only render() left in every rendered/R-*.sql), refuses
// any leftover placeholder and re-checks that the output is the statement with only the literals put in.
export { lit, render } from '../../../../../tools/d1-measure/render.mjs';
import { render } from '../../../../../tools/d1-measure/render.mjs';

// path → content of every kit file (README.md included)
export async function kitFiles() {
  const { statements, ladder } = await buildKit();
  const files = {};
  for (const [name, sql] of Object.entries(statements)) files[`statements/${name}.sql`] = `${sql.trim()}\n`;
  files['ladder.json'] = `${JSON.stringify({ generated_from: 'App/ETF Refresh/src/index.js', cap: CAP, pairs_cap: PCAP,
    day_cap_rows: DAY_CAP, day_cap_rule: 'before each step: run it only if measured rows so far + its budget ≤ day_cap_rows (G4; BUILD.REVIEW §6 Gate)',
    candidates: CANDIDATES, exposure_terms: EXPOSURE_TERMS, e0_terms: E0_TERMS, ladder }, null, 2)}\n`;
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
  files['README.md'] = readme(statements, ladder);
  return files;
}

const fmt = (n) => (n === null || n === undefined ? '—' : n.toLocaleString('en-US'));
const showParam = (p) => (typeof p === 'number' ? String(p) : `\`${p}\``);
function readme(statements, ladder) {
  const L = [];
  L.push('# MA-DEC-DIFF.MEASURE kit (C-17 ladder) — generated by build-kit.mjs (MA-DEC-DIFF.HARDEN), files only', '');
  L.push('**This kit makes no D1 call.** It holds, for every statement the switched routes send, the exact SQL from',
    '`App/ETF Refresh/src/index.js` and the parameter sets for the C-17 ladder (MA-DEC-DIFF.EST §3 plan C and §6, as',
    'amended by MA-DEC-DIFF.BUILD.REVIEW §6). MA-DEC-DIFF.MEASURE runs it, read-only, smallest input first. Nothing here is',
    'a D1 cost: every figure in this folder is an input size or a budget, never a measured rows_read. This README is',
    'generated: edit build-kit.mjs, not this file; `tests/measure-kit.test.mjs` fails when any kit file is stale.', '');
  L.push('- `statements/<name>.sql` — the statement exactly as the proxy prepares it (`?N` placeholders).',
    '- `rendered/<step>.sql` — that statement with the rung\'s parameters as SQL literals (`wrangler d1 execute --command`',
    '  cannot bind parameters); `rendered/<step>.explain.sql` is the same with `EXPLAIN QUERY PLAN` in front (0 rows: run it first).',
    `- \`ladder.json\` — every rung: statement, parameters in bind order, budget, candidate, source, status; \`day_cap_rows\` = ${fmt(DAY_CAP)} (G4).`, '');
  L.push('Run one file per call, for example:',
    '`npx wrangler d1 execute meridian-etf --remote --json --command "$(cat rendered/C1-changes.explain.sql)"`, then the',
    'same without `.explain`; record `meta.rows_read` of each call.', '');
  L.push('## Rules (summary — the MEASURE Control governs; BUILD.REVIEW §6 M-1…M-5)',
    `- **Day cap ${fmt(DAY_CAP)} measured rows** (G4): before each step, run it only if rows so far + its budget ≤ the cap.`,
    '  Non-cron weekday after 07:10Z, outside freezes; read `d1-today` (0 D1) first and stay under 2.5M.',
    '- M0: every `.explain.sql` first. Stop (M-S1) if an inner loop is `SCAN <cte/table>` (not `SEARCH … INDEX` / `AUTOMATIC` /',
    '  `BLOOM`), a `CORRELATED` subquery appears outside the EXISTS probes, or `SCAN fund_holdings_monthly` appears.',
    '- R0, then R: resolve served months (header rows only) before any rung marked UNCONFIRMED; render those rungs with',
    '  the months R returns. **G2:** the AVEM/BNDX C4 rungs are NOT rendered (their 1a-list months may be stranded).',
    '- H variants only at C1, never larger. Projection before each L-step (previous ratio × this step\'s rows in). Stop on any',
    '  error, a ratio rising > 1.5× step to step, or a step > 2× its budget. Never re-run a step. C5 last.',
    '- Exposure on its own day: E0 (index seeks) → E1′ (one series) → E1 (once, only if `d1-today` < 2.0M) → E2/E3.', '');
  L.push('## Bound caps (the caps MEASURE v1–v8 bound; src/index.js values set by MA-DEC-DIFF.SWITCHON from MEASURE v8, DML-1218-7)',
    `- The rendered files bind \`${LIM1}, ${CAP}\` (DIFF_MAX_ROWS ${fmt(CAP)} + 1, ${fmt(CAP)}) and, for Changes, Overlap and the Compare`,
    `  pair statement, \`${PLIM1}, ${PCAP}\` (DIFF_MAX_PAIRS, S-4) — the values every executed MEASURE plan step used.`,
    '- Shipped in src/index.js: `DIFF_MAX_ROWS` = 700, `DIFF_MAX_PAIRS` = 1,400 (the route binds 701, 700, 1401, 1400); a rung',
    '  measured with the shipped caps on a month over 700 rows measures the too_large path (size rows only).',
    '- `DIFF_CLAIM_RESERVE` = 165,000, `DIFF_DAILY_CALL_CAP` = 250, `DIFF_MIN_CHARGE` = 2,000 — measured (not bound here).',
    '- If a cap changes, re-run build-kit.mjs and re-render.', '');
  L.push('## Statements', '', '| File | What |', '|---|---|');
  const what = {
    'resolve-months': 'the route\'s own month pick (`COMPLETE_MONTHS_SQL`), bind (series, 2) — step R',
    'r0-pick': 'R0: every header row (series, month, holdings_count) — the tool picks the ≈ 250 fund from each series\' two newest months; the ≈ 5k candidates are in the same rows',
    changes: '/api/etf-changes (`CHANGES_SQL`)',
    'changes-h1-inlined': 'H1 test: the size gate as a plain CTE read by `(SELECT ok FROM fits)` per row',
    'changes-h2-notin': 'H2 test: the anti-joins put back as `NOT IN (SELECT …)` lists',
    overlap: '/api/etf-overlap (`OVERLAP_SQL`)',
    'compare-fund': '/api/etf-compare, one per fund',
    'compare-pair': '/api/etf-compare, one per pair',
    'exposure-stock': '/api/etf-exposure?stock= (`EXPOSURE_STOCK_SQL`)',
    'exposure-one-series': 'E1′: the stock statement with `lm` limited to one series (`?6`)',
    'exposure-e0-ticker': 'E0: index-seek sizing by ticker (idx_holdings_security)',
    'exposure-e0-name': 'E0: index-seek sizing by name (idx_holdings_security_name)',
    'size-distribution': 'day 2 (3a): series per holdings band of each series\' newest served header, running totals, and the 3,500–6,000 candidate list',
    composition: 'day 2 (3b): one fund-month\'s composition (no-CUSIP kinds, distinct and duplicate CUSIPs, largest same-name no-CUSIP group), bind (series, month)',
    'resolve-size': 'day 2 (3c): the route\'s month pick plus series and holdings_count, bind (series, 2) — the tool\'s pick confirms the size',
    coverage: 'day 2c (2a): each series\' newest served header (size-distribution\'s nh CTE) — series with ≤ 500, 550, 600, 650, 700 and 1,000 holdings, and every 450–750 series with its etf_master ticker(s); one row',
    'changes-pairs': 'EXPO (1a): `changes.sql` up to and including its `pairs` CTE, byte for byte, then one count over it — pairs, name-branch / `\'\'`-CUSIP / zero-weight pairs, rows per side, the gate at the bound caps (?5, ?7); one row, same bind order as `changes.sql`',
    'overlap-pairs': 'EXPO (1a): `overlap.sql` up to and including its `pairs` CTE, byte for byte, then the same count (gate ?6, ?8); same bind order as `overlap.sql`',
    'compare-pair-pairs': 'EXPO (1a): `compare-pair.sql` up to and including its `pr` CTE, byte for byte, then the same count (gate ?6, ?8); same bind order as `compare-pair.sql`',
    'exposure-diag-tickers': 'E1D (1a): `exposure-one-series.sql`\'s lm CTE (series ?1), then that month\'s rows grouped by fund ticker h.ticker against etf_master (the hit CTE\'s join) — `z` totals (rows, rows with no etf_master ticker, groups, month), `g` groups (≤ ?2), `m` etf_master\'s row for ticker ?3',
    'exposure-diag-name': 'E1D (1a): the same lm CTE, then that month\'s rows with name LIKE ?2 or CUSIP ?5 (≤ ?6, largest weight first), each with the shipped hit test for term ?3 / pattern ?4 and its etf_master match',
    'exposure-country': 'CTRY: /api/etf-exposure?country= (`EXPOSURE_COUNTRY_SQL`), bind (country, limit)',
    'exposure-country-one-series': 'CTRY: the country statement with `lm` limited to one series (`?3`) — the one-series rung before the full search',
    'served-set-check': 'CTRY2 (a): header rows only — size-distribution\'s nh CTE (each series\' newest served header, the lm set) and a count of every header: `z` (served series, Σ served holdings_count, header rows, newest served / header month, served headers with no holdings_count, Σ every header\'s holdings_count, delta = MAX(0, Σ − ?1) × ?3 + 2 × MAX(0, headers − ?2), ?4); `ok`, the same, only if none lacks a holdings_count and delta ≤ ?4',
  };
  for (const n of Object.keys(statements)) L.push(`| \`statements/${n}.sql\` | ${what[n]} |`);
  L.push('', '## Step R — served months (header rows only)', '', '| Step | File | Fund | Status | Source |', '|---|---|---|---|---|');
  for (const [k, f] of Object.entries(CANDIDATES)) L.push(`| R-${k} | \`rendered/R-${k}.sql\` | ${k} ${f.series} | ${f.status} | ${f.source} |`);
  L.push('', '## Ladder index', '', '| Step | Statement | Rendered | Budget (rows) | Parameters (bind order) | Candidate |', '|---|---|---|---|---|---|');
  for (const r of ladder) {
    const cand = r.candidate.series ? `${r.candidate.series}${r.other && r.other.series !== r.candidate.series ? ` / ${r.other.series}` : ''}` : r.candidate.term ? `term ${r.candidate.term}` : '—';
    const st = /UNCONFIRMED/.test(r.candidate.status) || /UNCONFIRMED/.test(r.other?.status || '') ? '**UNCONFIRMED**' : r.candidate.status.split(' ')[0];
    L.push(`| ${r.step} | \`statements/${r.statement}.sql\` | ${r.unresolved ? '— (resolve months first: step R)' : `\`rendered/${r.step}.sql\` (+ \`.explain.sql\`)`} | ${fmt(r.budget_rows)} | ${r.params.length ? r.params.map(showParam).join(', ') : '—'} | ${cand}: ${st} |`);
  }
  L.push('');
  return L.join('\n');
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
