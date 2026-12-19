const CACHE_VERSION = "v9";

// RESTORED 9 August 2026 (regression fix — the 5 August MA-AUG-004 stale-route
// cleanup audited ma-*.js files for callers of the removed directUrl passthrough
// but missed index.html's own inline <script> block, where pfetch() — the
// shared helper behind loadNews()/loadChartTab() in ma-market.js, fetchSym()
// in ma-data.js, and fetchFund() in ma-modal.js — builds
// `${MY_WORKER_URL}/?url=...`). Deliberately NOT the old generic open
// passthrough (that was a real SSRF-style concern, correctly removed): any
// hostname outside this list is rejected before proxyText() ever runs, so
// proxyText()'s unrestricted non-Yahoo fallback branch (still used by the
// FMP-backed routes below) is never reachable through this param. Scoped to
// exactly what pfetch()'s callers request today — feeds.finance.yahoo.com
// (RSS news) and query2.finance.yahoo.com (chart/quote data) — narrower than
// proxyText()'s own internal allowedHosts (which also covers query1/finance/
// news.yahoo.com for the /search and /symbol routes further down).
const PFETCH_ALLOWED_HOSTS = ['feeds.finance.yahoo.com', 'query2.finance.yahoo.com'];

// MA-DEC-DIFF.BUILD — kill switches (DML-1215-3). One constant per route; false = the route answers HTTP 503
// { unavailable: true, reason: 'temporarily unavailable' } (plus the route's existing fields, empty) BEFORE any D1 call,
// cache read or meter touch. To turn a route on: set its constant to true and deploy meridian-proxy (runbook v5);
// to turn it off again: set false and deploy (or roll back to the previous version).
// MA-DEC-DIFF.SWITCHON (DML-1218-7): Changes, Overlap and Compare are ON — measured on D1 by MA-DEC-DIFF.MEASURE (v8),
// within DIFF_MAX_ROWS = 700 holdings per fund-month; a larger month answers too_large. Exposure stays OFF until its own
// measurement (DML-1215-6: anything not proven by Mon 28 Dec ships off).
// MA-DEC-EXP.SWITCHON (DML-1219-5/-7): Exposure STOCK search is ON — measured on D1 by MA-DEC-DIFF.MEASURE.E1D (§4: a
// full search read 248,515 rows; computed bound 771,186), reserve EXPOSURE_CLAIM_RESERVE = 780,000. Exposure COUNTRY
// search was not measured (MA-DEC-D1TOOL.CTRY §2/§4) and stays OFF on its own switch: a ?country= request (no ?stock=)
// answers the same 503 before any D1 call, cache read or meter touch; ?stock= is unaffected. It is turned on only by a
// later reviewed build, after measurement.
const CHANGES_ENABLED = true;     // /api/etf-changes
const OVERLAP_ENABLED = true;     // /api/etf-overlap
const COMPARE_ENABLED = true;     // /api/etf-compare
const EXPOSURE_ENABLED = true;    // /api/etf-exposure — on (stock measured; country gated below)
const EXPOSURE_COUNTRY_ENABLED = false;   // /api/etf-exposure?country= — off (unmeasured)
const ROUTE_UNAVAILABLE_REASON = 'temporarily unavailable';
function routeUnavailable(corsHeaders, shape) {
  return new Response(JSON.stringify({ ...shape, unavailable: true, reason: ROUTE_UNAVAILABLE_REASON }), {
    status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  });
}

// MA-DEC-HLD.COST (option 2, header-gated completion; review M2). A fund-month is served only when its
// fund_snapshot_monthly header exists AND it has 'complete' rows. meridian-holdings writes the header LAST
// (after every row is in), so a held or in-progress month has no header and is skipped here. The EXISTS
// half keeps this correct under the OLD writer too (header written first, rows NULL until the end), which is
// live in the readers-first deploy window and after a writer-only rollback. Plans (D1): SEARCH
// fund_snapshot_monthly COVERING idx_snapshot_series (series_id=?) + one covering EXISTS seek on
// idx_holdings_status_series_month per header probed. Newest first; bind (series_id, how many months).
const COMPLETE_MONTHS_SQL = `
  SELECT s.report_month FROM fund_snapshot_monthly s
  WHERE s.series_id = ?
    AND EXISTS (SELECT 1 FROM fund_holdings_monthly f
                WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
  ORDER BY s.report_month DESC LIMIT ?`;

// MA-DEC-ETF.CHANGES (DML-1212-3): /api/etf-changes, /api/etf-overlap and /api/etf-compare compare fund-months with
// ONE statement per call that reads each month's rows once. The old statements matched rows with a cross-column OR
// (CUSIP or name) inside a correlated NOT EXISTS / self-JOIN, which no index serves, so each call read
// rows(A) × rows(B) (≈ 78M rows per /api/etf-changes call on BND, 12 Dec). Here each month is a MATERIALIZED CTE
// read from idx_holdings_series_month (series_id, report_month); the CUSIP match and the name match are separate
// equality joins / NOT IN sets over those CTEs (pairs are MATERIALIZED so the planner never trades a sort for a
// nested scan of a month); every list is ranked in the CTEs. Matching and the answers are those
// of 1d58e8f, including its tie rules: rows come from the index in id order, ORDER BY … LIMIT keeps ties in that
// order, ORDER BY after a GROUP BY puts ties in descending group-key order (NULL last), a GROUP BY without min/max takes bare columns from the group's first row, and the weight-change GROUP BY
// takes them from the first row reaching the group's MAX(p.weight_pct) (its last min/max aggregate). The fixture
// test proves byte-identical JSON against 1d58e8f (tests/etf-changes.test.mjs).
// Guard: each month CTE stops at DIFF_MAX_ROWS + 1 rows, so one call never reads more than that per month; a month
// over DIFF_MAX_ROWS is not compared (too_large + plain reason, existing fields kept).
// MA-DEC-DIFF.BUILD (design (c), DIFF.EST §2): D1-safe form. No subquery is tested per row any more:
//  • the size gate `fits` is a MATERIALIZED one-row CTE that is JOINED (FROM fits CROSS JOIN … WHERE fits.ok), as
//    exposure's `agg` — it was a plain CTE read as (SELECT ok FROM fits) in each list's WHERE (H1);
//  • "rows of x with no row in y" is an anti-join on MATERIALIZED key CTEs (LEFT JOIN … WHERE key IS NULL) — it was
//    NOT IN (SELECT … FROM y) in the WHERE (H2);
//  • Compare is one statement per fund plus one per pair (each ≤ 5 compound terms), sent as ONE db.batch().
// Answers are unchanged (tests/etf-changes.test.mjs: byte-identical to 1d58e8f on the full fixture).
// DIFF_MAX_ROWS — MA-DEC-DIFF.SWITCHON, Founder "Let us go 700" (DML-1218-7), from MA-DEC-DIFF.MEASURE_Report.md (v8)
// §6: 700 holdings per fund-month covers 179 of 245 served series (IVV 507, VOO 519, SPY 504 …; adds IJR 683, EMB 682 to
// the 600 proposal). Worst case per call at 700 = rows in × the highest ratio measured on that tab (§5–§6, v7stop §6):
// Changes 1,400 × 58.17 = 81,438; Overlap 1,400 × 22.88 = 32,032; Compare pair 1,400 × 8.10 = 11,340; Compare one fund
// 700 × 13.40 = 9,380 (a 3-fund Compare call: 3 × 9,380 + 3 × 11,340 = 62,160). Changes is the worst call.
const DIFF_MAX_ROWS = 700;
// MA-DEC-DIFF.HARDEN S-4 (BUILD.REVIEW §3.6.2): the matched pairs of two months are |pairs| = Σ over keys of
// count_x × count_y, which DIFF_MAX_ROWS does not bound (duplicate CUSIPs, and NULL / '000000000' / '' CUSIP rows that
// match by name). `pairs` therefore stops at DIFF_MAX_PAIRS + 1 rows (LIMIT on the compound) and its count is part of
// the size gate `fits`: at or under the cap nothing changes (byte-identical answers); above it nothing is compared and
// the route answers too_large with a plain reason.
// DIFF_MAX_PAIRS — MA-DEC-DIFF.SWITCHON: 1,400 = 2 × DIFF_MAX_ROWS (two full months matched one to one). It still refuses
// EEM-type fan-out (MEASURE v7stop §5: one CUSIP on 917 × 929 rows ≈ 850,000 pairs). The worst-case call above counts
// rows_in only; the pairs cap bounds the temp rows a matched month can add (≤ cap + 1 before the gate fails).
// MA-DEC-EXP.SWITCHON (DML-1219-5): 2,000 — IVV measured 1,260 pairs against 1,400 (MEASURE.EXPO §3), so 2,000 leaves it
// room to grow; SWITCHON.REVIEW F-1: even 2,800 costs about 41k rows per call. Still refuses EEM-type fan-out. The cache
// key carries this cap (diffCacheKey: r<rows>p<pairs>), so no cache-generation change is needed.
const DIFF_MAX_PAIRS = 2000;
const DIFF_COLS = 'id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country';
const diffMonth = (name, series, month, limit) =>
  `${name} AS MATERIALIZED (SELECT ${DIFF_COLS} FROM fund_holdings_monthly WHERE series_id = ${series} AND report_month = ${month} LIMIT ${limit})`;
// One-row size gate over the named month CTEs (each ≤ limit rows) and, when given, the pairs CTE (≤ pairsLimit rows;
// counted only once the months fit — CASE is evaluated lazily, so a too-large month never builds the pairs).
// Read only by CROSS JOIN (or as a scalar in a FROM-less one-row SELECT), never as a per-row subquery.
const diffFits = (name, months, limit, pairs = null, pairsLimit = null) => {
  const m = months.map((x) => `(SELECT COUNT(*) FROM ${x}) <= ${limit}`).join(' AND ');
  return `${name} AS MATERIALIZED (SELECT ${pairs ? `CASE WHEN ${m} THEN (SELECT COUNT(*) FROM ${pairs}) <= ${pairsLimit} ELSE 0 END` : m} AS ok)`;
};
// Pairs (x from month X, y from month Y) matched by CUSIP when x's CUSIP is usable, else by name. `bad` lists the
// CUSIP values that are not usable for the route (1d58e8f: changes treats '' as a CUSIP, overlap/compare do not).
// `limit` (S-4) is DIFF_MAX_PAIRS + 1, bound: the compound stops there.
const diffPairs = (x, y, bad, extra, limit) => `
  SELECT x.id AS xid, y.id AS yid, x.security_name, x.cusip, x.security_ticker, x.weight_pct AS xw, y.weight_pct AS yw,
         x.asset_cat, x.issuer_country
  FROM ${x} x JOIN ${y} y ON y.cusip = x.cusip
  WHERE x.cusip IS NOT NULL AND x.cusip NOT IN (${bad})${extra}
  UNION ALL
  SELECT x.id, y.id, x.security_name, x.cusip, x.security_ticker, x.weight_pct, y.weight_pct, x.asset_cat, x.issuer_country
  FROM ${x} x JOIN ${y} y ON y.security_name = x.security_name
  WHERE (x.cusip IS NULL OR x.cusip IN (${bad}))${extra}
  LIMIT ${limit}`;
const DIFF_POS_W = ' AND x.weight_pct > 0 AND y.weight_pct > 0';
// Rows of `x` with no row in `y` (1d58e8f: NOT EXISTS y.cusip = x.cusip OR (y.cusip IS NULL AND y.security_name = x.security_name)).
// Key sets of y: its non-NULL CUSIPs, and the names of its NULL-CUSIP rows. A NULL key of x never matches, so it is kept.
const diffKeys = (y) => [
  `${y}_c AS MATERIALIZED (SELECT DISTINCT cusip AS k FROM ${y} WHERE cusip IS NOT NULL)`,
  `${y}_n AS MATERIALIZED (SELECT DISTINCT security_name AS k FROM ${y} WHERE cusip IS NULL AND security_name IS NOT NULL)`];
const diffOnlyInFrom = (y) => `LEFT JOIN ${y}_c ON ${y}_c.k = x.cusip LEFT JOIN ${y}_n ON ${y}_n.k = x.security_name`;
const diffOnlyInWhere = (y) => `${y}_c.k IS NULL AND ${y}_n.k IS NULL`;
// MA-DEC-DIFF.SWITCHON item 4: the reason names the limit in plain words.
const diffTooLarge = (what, n) => `${what} has more than ${DIFF_MAX_ROWS.toLocaleString('en-US')} holdings in a month${n ? ` (${n})` : ''}. Funds with more than ${DIFF_MAX_ROWS.toLocaleString('en-US')} holdings in a month can't be compared yet.`;
// S-4: months within DIFF_MAX_ROWS, but more than DIFF_MAX_PAIRS matched holding pairs between them.
const diffTooManyPairs = (what) => `${what} ${what.includes(' and ') ? 'have' : 'has'} too many matching holdings (more than ${DIFF_MAX_PAIRS.toLocaleString('en-US')} pairs) — too many to compare here.`;

// /api/etf-changes: params ?1 series, ?2 current month, ?3 previous month, ?4 limit+1, ?5 limit, ?6 pairs limit+1,
// ?7 pairs limit. Rows: k 'n' new / 'x' exited / 'w' weight change, o = rank; k 'z' a = rows(current),
// b = rows(previous) (capped), d = fits.ok (0 with both months in the limit = too many pairs, S-4).
const CHANGES_SQL = `
WITH ${diffMonth('cur', '?1', '?2', '?4')},
     ${diffMonth('prv', '?1', '?3', '?4')},
     ${diffKeys('cur').join(',\n     ')},
     ${diffKeys('prv').join(',\n     ')},
pairs AS MATERIALIZED (${diffPairs('cur', 'prv', "'000000000'", '', '?6')}),
wc AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY security_name ORDER BY yw DESC, xid, yid) AS r,
              MAX(cusip) OVER g AS mc, MAX(xw) OVER g AS mxw, MAX(yw) OVER g AS myw
       FROM pairs WHERE ABS(xw - yw) > 0.01 WINDOW g AS (PARTITION BY security_name)),
${diffFits('fits', ['cur', 'prv'], '?5', 'pairs', '?7')}
SELECT * FROM (SELECT 'n' AS k, ROW_NUMBER() OVER (ORDER BY x.weight_pct DESC, x.id) AS o, x.security_name, x.cusip,
                      x.security_ticker, x.weight_pct AS a, NULL AS b, NULL AS d, x.position_value, x.asset_cat
               FROM fits CROSS JOIN cur x ${diffOnlyInFrom('prv')}
               WHERE fits.ok AND ${diffOnlyInWhere('prv')}) WHERE o <= 50
UNION ALL
SELECT * FROM (SELECT 'x', ROW_NUMBER() OVER (ORDER BY x.weight_pct DESC, x.id) AS o, x.security_name, x.cusip,
                      x.security_ticker, x.weight_pct, NULL, NULL, x.position_value, x.asset_cat
               FROM fits CROSS JOIN prv x ${diffOnlyInFrom('cur')}
               WHERE fits.ok AND ${diffOnlyInWhere('cur')}) WHERE o <= 50
UNION ALL
SELECT * FROM (SELECT 'w', ROW_NUMBER() OVER (ORDER BY ABS(mxw - myw) DESC, security_name DESC) AS o, security_name, mc,
                      security_ticker, xw, yw, xw - yw, NULL, asset_cat
               FROM fits CROSS JOIN wc WHERE fits.ok AND r = 1) WHERE o <= 20
UNION ALL
SELECT 'z', 0, NULL, NULL, NULL, (SELECT COUNT(*) FROM cur), (SELECT COUNT(*) FROM prv), (SELECT ok FROM fits), NULL, NULL`;

// Country overlap (1d58e8f): per country, SUM over every (a, b) pair of a.weight_pct — i.e. each a row's weight times
// the number of b rows in that country. Done here without the pairs: Σ a.weight_pct × n(b). To keep 1d58e8f's numbers
// to the last bit, each weight is split (Veltkamp, 2^15 + 1) into a 38-bit high and a short low part, so every
// product with n ≤ DIFF_MAX_ROWS + 1 < 2^15 is exact and SUM (Kahan–Babuška–Neumaier) rounds the exact total, as
// SUM over the pairs did.
const diffCountrySum = (h, n) => {
  const hi = 'x.weight_pct * 32769.0 - (x.weight_pct * 32769.0 - x.weight_pct)';
  return `SELECT c, SUM(v) AS w FROM (
      SELECT x.issuer_country AS c, (${hi}) * ${n}.n AS v FROM ${h} x JOIN ${n} ON ${n}.c = x.issuer_country
      UNION ALL
      SELECT x.issuer_country, (x.weight_pct - (${hi})) * ${n}.n FROM ${h} x JOIN ${n} ON ${n}.c = x.issuer_country)
    GROUP BY c`;
};

// /api/etf-overlap: params ?1 series A, ?2 month A, ?3 series B, ?4 month B, ?5 limit+1, ?6 limit, ?7 pairs limit+1,
// ?8 pairs limit. Rows: k 's' shared (o rank), 'c' country (o rank), 'z' a/b = SUM(weight_pct > 0) of A/B,
// d/e = rows(A)/rows(B), asset_cat = fits.ok (0 with both months in the limit = too many pairs, S-4).
const OVERLAP_SQL = `
WITH ${diffMonth('ha', '?1', '?2', '?5')},
     ${diffMonth('hb', '?3', '?4', '?5')},
pairs AS MATERIALIZED (${diffPairs('ha', 'hb', "'000000000', ''", DIFF_POS_W, '?7')}),
sh AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY security_name ORDER BY xid, yid) AS r FROM pairs),
na AS (SELECT issuer_country AS c, COUNT(*) AS n FROM ha WHERE issuer_country IS NOT NULL GROUP BY issuer_country),
nb AS (SELECT issuer_country AS c, COUNT(*) AS n FROM hb WHERE issuer_country IS NOT NULL GROUP BY issuer_country),
ca AS (${diffCountrySum('ha', 'nb')}),
cb AS (${diffCountrySum('hb', 'na')}),
${diffFits('fits', ['ha', 'hb'], '?6', 'pairs', '?8')}
SELECT * FROM (SELECT 's' AS k, ROW_NUMBER() OVER (ORDER BY MIN(xw, yw) DESC, security_name DESC) AS o, security_name, cusip,
                      security_ticker, xw AS a, yw AS b, MIN(xw, yw) AS d, NULL AS e, asset_cat, issuer_country
               FROM fits CROSS JOIN sh WHERE fits.ok AND r = 1) WHERE o <= 100
UNION ALL
SELECT * FROM (SELECT 'c', ROW_NUMBER() OVER (ORDER BY ca.w + cb.w DESC, ca.c DESC) AS o, ca.c, NULL, NULL, ca.w, cb.w, NULL, NULL, NULL, NULL
               FROM fits CROSS JOIN ca JOIN cb ON cb.c = ca.c WHERE fits.ok) WHERE o <= 10
UNION ALL
SELECT 'z', 0, NULL, NULL, NULL, (SELECT SUM(weight_pct) FROM ha WHERE weight_pct > 0), (SELECT SUM(weight_pct) FROM hb WHERE weight_pct > 0),
       (SELECT COUNT(*) FROM ha), (SELECT COUNT(*) FROM hb), (SELECT ok FROM fits), NULL`;

// /api/etf-compare: funds = [{ i, series, month }] (only funds with a served month). → [{ sql, params }], sent as ONE
// db.batch(): one statement per fund (rows k 't' top10 / 'c' countries / 'k' concentration / 'z' rows for fund f —
// 4 compound terms) and one per pair (row k 'p', overlap f×g — 1 term). Every statement reads its own months
// (≤ DIFF_MAX_ROWS + 1 rows each); output rows have one shape (k, f, g, o, s1–s4, n1–n3).
// Fund params: ?1 series, ?2 month, ?3 limit+1, ?4 limit. Pair params: ?1/?2 fund f, ?3/?4 fund g, ?5 limit+1, ?6 limit,
// ?7 pairs limit+1, ?8 pairs limit; the pair row's n2 = fits.ok (0 with both months in the limit = too many pairs, S-4).
function compareSql(funds) {
  const out = [];
  for (const f of funds) {
    out.push({ sql: `
WITH ${diffMonth('h', '?1', '?2', '?3')},
${diffFits('fits', ['h'], '?4')}
SELECT * FROM (SELECT 't' AS k, ${f.i} AS f, NULL AS g, ROW_NUMBER() OVER (ORDER BY weight_pct DESC, id) AS o,
        security_name AS s1, security_ticker AS s2, cusip AS s3, asset_cat AS s4, weight_pct AS n1, NULL AS n2, NULL AS n3
        FROM fits CROSS JOIN h WHERE fits.ok) WHERE o <= 10
UNION ALL
SELECT * FROM (SELECT 'c', ${f.i}, NULL, ROW_NUMBER() OVER (ORDER BY SUM(weight_pct) DESC, issuer_country DESC) AS o,
        issuer_country, NULL, NULL, NULL, SUM(weight_pct), NULL, NULL
        FROM fits CROSS JOIN h WHERE issuer_country IS NOT NULL AND fits.ok GROUP BY issuer_country) WHERE o <= 5
UNION ALL
SELECT 'k', ${f.i}, NULL, 0, NULL, NULL, NULL, NULL, SUM(CASE WHEN rn <= 10 THEN weight_pct ELSE 0 END), MAX(weight_pct), COUNT(*)
        FROM (SELECT weight_pct, ROW_NUMBER() OVER (ORDER BY weight_pct DESC) AS rn FROM fits CROSS JOIN h WHERE weight_pct > 0 AND fits.ok)
UNION ALL
SELECT 'z', ${f.i}, NULL, 0, NULL, NULL, NULL, NULL, (SELECT COUNT(*) FROM h), NULL, NULL`,
      params: [f.series, f.month, DIFF_MAX_ROWS + 1, DIFF_MAX_ROWS] });
  }
  for (let a = 0; a < funds.length; a++) for (let b = a + 1; b < funds.length; b++) {
    const fa = funds[a], fb = funds[b];
    // SUM in 1d58e8f's pair order (a.id, b.id): a window SUM over that order adds the same terms in the same order.
    // MA-DEC-DIFF.SWITCHON W-2 (HARDEN.REVIEW §8 A): the sum is a plain CTE `po` over `pr`, read only as
    // fits CROSS JOIN po WHERE fits.ok — the shape of Changes' `wc` and Overlap's `sh` — so a too-large month never
    // builds `pr` (it was read by FROM fits CROSS JOIN pr inside a window query, which built pr before fits was checked).
    out.push({ sql: `
WITH ${diffMonth('ha', '?1', '?2', '?5')},
     ${diffMonth('hb', '?3', '?4', '?5')},
pr AS MATERIALIZED (${diffPairs('ha', 'hb', "'000000000', ''", DIFF_POS_W, '?7')}),
po AS (SELECT SUM(MIN(xw, yw)) OVER (ORDER BY xid, yid ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS s FROM pr),
${diffFits('fits', ['ha', 'hb'], '?6', 'pr', '?8')}
SELECT 'p' AS k, ${fa.i} AS f, ${fb.i} AS g, 0 AS o, NULL AS s1, NULL AS s2, NULL AS s3, NULL AS s4,
       (SELECT s FROM fits CROSS JOIN po WHERE fits.ok LIMIT 1) AS n1, (SELECT ok FROM fits) AS n2, NULL AS n3`,
      params: [fa.series, fa.month, fb.series, fb.month, DIFF_MAX_ROWS + 1, DIFF_MAX_ROWS, DIFF_MAX_PAIRS + 1, DIFF_MAX_PAIRS] });
  }
  return out;
}

// ═══ MA-DEC-DIFF.BUILD — edge cache + shared daily meter for Changes, Overlap and Compare (EXPOSURE3 pattern) ═══
//  • Cache: caches.default, key = DIFF_CACHE_GEN + the caps (r<DIFF_MAX_ROWS>p<DIFF_MAX_PAIRS>) + route + normalised
//    symbols (in request order) + the resolved served month(s) + meta (fc|plain). The months are resolved first (cheap
//    header lookups), so a new month is a new key. TTL DIFF_TTL (24 h). Complete answers AND too_large answers are
//    cached (S-5: too_large is deterministic for the key, and the caps are in the key, so a changed cap is a new key);
//    errors, refusals (busy / exhausted / meter error) and the switched-off 503 never are. A hit is served without any
//    meter touch and is never charged.
//  • Meter: ONE row per UTC day for the three routes together, holdings_pipeline_state key diff_meter_YYYY-MM-DD (sorts
//    before exposure_meter_, offset_ and writes_today_, so rollback R0 and the Ops write guard never see it), value
//    {"c": committed rows, "n": admitted calls, "f": {claim id: [reserve, expires_at_ms]}}, budget DIFF_DAILY_ROWS_BUDGET.
//    MA-DEC-DIFF.HARDEN:
//    – S-2 admission: a miss is admitted only if committed + every standing claim + DIFF_CLAIM_RESERVE ≤ budget (bound as
//      ?6 = budget − reserve + 1 against the shared claim's "< ?6"), so admitted calls can never commit past the budget
//      while each stays within its reserve.
//    – S-1 calls: the claim also requires n < DIFF_DAILY_CALL_CAP and adds 1 to n; each reconcile charges at least
//      DIFF_MIN_CHARGE rows. Meter writes per uncached call: ≤ 2 rows written (claim UPDATE 1 + reconcile UPDATE 1; the
//      day's first claim is an INSERT ≈ 2 with the TEXT primary-key index), 0 for a refusal (the claim's WHERE is false).
//      Daily worst case: 2 × DIFF_DAILY_CALL_CAP + 1 = 501 rows written (0.5 % of the 100k/day account write limit);
//      these writes are not in writes_today_ (BUILD.REVIEW §4), the cap is what bounds them.
//    – S-3 (shared with exposure): compute and reconcile run under ctx.waitUntil, so a client that goes away does not
//      cancel the reconcile; a claim that still expires unreconciled (isolate killed) has its reserve CHARGED to c by
//      the next claim, never released (meterClaimSql); a late reconcile of a charged claim adds only rows above it.
//    Refusals: 503 {ok:false, error:'exhausted', resumesAt} when the call cap is reached or committed (+ expired
//    claims) + reserve > budget; {ok:false, error:'busy', retryAfterSec} while only live claims stand in the way.
//    Fail closed: a meter error → 503 before compute; a reconcile error → 503 and this isolate refuses misses until
//    00:00 UTC. Manual reset: DELETE the day's diff_meter_ key.
// Bump DIFF_CACHE_GEN with every change to these routes' SQL or bodies, so no build serves another build's cache.
const DIFF_CACHE_GEN = 'd3';               // d3: MA-DEC-DIFF.SWITCHON (caps 700 / 1,400, Compare-pair po W-2, too_large wording)
const DIFF_TTL = 86400;                    // 24 h: holdings change at most 3× a week
const DIFF_DAILY_ROWS_BUDGET = 500000;     // DML-1214-4: shared by Changes, Overlap and Compare, every UTC day
// MA-DEC-DIFF.SWITCHON — set from MA-DEC-DIFF.MEASURE (v8) §5–§6 at DIFF_MAX_ROWS = 700 (HARDEN.REVIEW MC-4):
// DIFF_CLAIM_RESERVE — 165,000 ≥ 2 × the worst measured-ratio call (Changes 1,400 × 58.17 = 81,438 → 162,876) and
// ≤ DIFF_DAILY_ROWS_BUDGET ÷ 2 = 250,000 (asserted at module load, W-1). It is also the charge when compute throws, when
// D1 returns no meta.rows_read, and for an expired claim.
const DIFF_CLAIM_RESERVE = 165000;
// DIFF_DAILY_CALL_CAP — 250 (S-1) uncached calls per UTC day for the three routes together = budget ÷ DIFF_MIN_CHARGE;
// it bounds the meter's writes to 2 × 250 + 1 = 501 a day (0.5 % of the 100k/day account write limit). With the reserve
// above, admission stops at most min(250, (500,000 − 165,000) ÷ 2,000 + 1 = 168) calls a day; IVV/VOO-sized calls
// (6,622–22,287 rows, §5) stop on rows first.
const DIFF_DAILY_CALL_CAP = 250;
// DIFF_MIN_CHARGE — 2,000 rows charged at least per uncached call. Measured calls: Changes on XLE (51 rows in) read 1,002
// (C1, MEASURE day 1); every IVV/VOO call read 6,622–22,287 (§5). So 2,000 ≥ the smallest measured call, and the budget
// (not the cap) binds once calls read ≥ 2,000 rows.
const DIFF_MIN_CHARGE = 2000;
// W-1 (HARDEN.REVIEW §8 B): the S-2 admission bound budget − reserve + 1 must stay positive and admit more than one call
// a day; a reserve above budget ÷ 2 would break that. Fail at module load rather than ship it.
if (!(DIFF_CLAIM_RESERVE > 0 && DIFF_CLAIM_RESERVE <= DIFF_DAILY_ROWS_BUDGET / 2)) {
  throw new Error(`DIFF_CLAIM_RESERVE ${DIFF_CLAIM_RESERVE} must be > 0 and ≤ DIFF_DAILY_ROWS_BUDGET ÷ 2 (${DIFF_DAILY_ROWS_BUDGET / 2})`);
}
const DIFF_CLAIM_TTL_MS = 120000;          // longer than any compute; an unreconciled claim is charged after this
const DIFF_BUSY_RETRY_SEC = 5;
const DIFF_METER_ERROR = 'busy: this view is unavailable right now — try again later';
let diffMeterDownUntil = 0;                // per isolate: set by a reconcile failure, cleared at 00:00 UTC

function diffCacheKey(parts) {
  return new Request(`${EXPOSURE_CACHE_ORIGIN}/etf-diff/${DIFF_CACHE_GEN}/r${DIFF_MAX_ROWS}p${DIFF_MAX_PAIRS}/` +
    `${parts.map((x) => encodeURIComponent(String(x))).join('/')}`, { method: 'GET' });
}
function diffRefuse(corsHeaders, body, retryAfter, budgetHeader) {
  const headers = { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
                    'Retry-After': String(retryAfter), 'x-diff-cache': 'miss' };
  if (budgetHeader !== null) headers['x-diff-budget'] = budgetHeader;
  return new Response(JSON.stringify({ ok: false, ...body }), { status: 503, headers });
}
// Summed D1 meta.rows_read of the heavy statement results, or the reserve when any result has none.
function diffRowsRead(results) {
  let sum = 0;
  for (const rs of results) {
    const n = rs && rs.meta && rs.meta.rows_read;
    if (!(Number.isFinite(n) && n >= 0)) return DIFF_CLAIM_RESERVE;
    sum += n;
  }
  return sum;
}
// DIFF_CLAIM_SQL / DIFF_RECONCILE_SQL: defined after the shared meter SQL (meterClaimSql, below EXPOSURE_LIVE_CLAIMS).

// Cache → meter → compute → reconcile → cache. compute() → { status, body, rows, cacheable }.
async function diffServe(env, ctx, corsHeaders, keyParts, compute) {
  const cache = exposureCache();
  const key = diffCacheKey(keyParts);
  if (cache) {
    const hit = await cache.match(key);
    if (hit) {
      const h = new Headers(hit.headers);
      h.set('x-diff-cache', 'hit');
      return new Response(hit.body, { status: hit.status, headers: h });
    }
  }
  const nowMs = Date.now();
  const toMidnight = exposureSecondsToUtcMidnight(nowMs);
  if (nowMs < diffMeterDownUntil) return diffRefuse(corsHeaders, { error: DIFF_METER_ERROR }, toMidnight, null);
  const meterKey = `diff_meter_${new Date(nowMs).toISOString().slice(0, 10)}`;
  const budget = DIFF_DAILY_ROWS_BUDGET;
  const claimId = exposureClaimId();
  let admitted;
  try {
    admitted = await env.DB.prepare(DIFF_CLAIM_SQL)   // S-2: ?6 = budget − reserve + 1; S-1: ?7 = call cap
      .bind(meterKey, claimId, DIFF_CLAIM_RESERVE, nowMs, nowMs + DIFF_CLAIM_TTL_MS, budget - DIFF_CLAIM_RESERVE + 1,
            DIFF_DAILY_CALL_CAP).first();
  } catch (_) {
    return diffRefuse(corsHeaders, { error: DIFF_METER_ERROR }, 60, null);
  }
  if (!admitted) {
    let m;
    try {
      m = meterState(await env.DB.prepare(EXPOSURE_METER_READ_SQL).bind(meterKey).first(), nowMs, true);
    } catch (_) {
      return diffRefuse(corsHeaders, { error: DIFF_METER_ERROR }, 60, null);
    }
    const committed = m.c + m.expired;   // expired claims are charged by the next admitted claim (S-3)
    if (m.n >= DIFF_DAILY_CALL_CAP || committed + DIFF_CLAIM_RESERVE > budget) {
      return diffRefuse(corsHeaders, { error: 'exhausted', resumesAt: new Date(exposureNextUtcMidnightMs(nowMs)).toISOString() },
                        toMidnight, `${committed}/${budget}`);
    }
    return diffRefuse(corsHeaders, { error: 'busy', retryAfterSec: DIFF_BUSY_RETRY_SEC }, DIFF_BUSY_RETRY_SEC, `${committed}/${budget}`);
  }
  const r = await meteredCompute(ctx, corsHeaders, {
    compute,
    reconcile: (rows) => meterReconcile(env, 'diff', meterKey, claimId, Math.max(rows, DIFF_MIN_CHARGE), DIFF_CLAIM_RESERVE),
    failCharge: DIFF_CLAIM_RESERVE,
    headersFor: (out) => ({ 'Cache-Control': out.cacheable ? `public, s-maxage=${DIFF_TTL}` : 'no-store', 'x-diff-cache': 'miss' }),
    store: cache ? (out, text, headers) => (out.cacheable ? cache.put(key, new Response(text, { status: out.status, headers })) : null) : null,
  });
  if (r.error) throw r.error;
  if (r.reconcileFailed) {
    diffMeterDownUntil = nowMs + toMidnight * 1000;
    return diffRefuse(corsHeaders, { error: DIFF_METER_ERROR }, toMidnight, null);
  }
  return new Response(r.text, { status: r.out.status, headers: { ...r.headers, 'x-diff-budget': `${r.used}/${budget}` } });
}
/**
 * Builds meta.freshness and meta.coverage for a single ETF.
 * No additional D1 queries — all inputs come from fields already fetched.
 * filing_date is used as asOfDate (fund_snapshot_monthly.filing_date).
 */
function buildFcMeta(asOfDate, coverageStatus, coverageDepth) {
  let freshnessStatus = 'unknown';
  if (asOfDate) {
    const daysDiff = Math.floor(
      (Date.now() - new Date(asOfDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    freshnessStatus = daysDiff <= 90 ? 'current'
      : daysDiff <= 180 ? 'aging'
      : 'stale';
  }

  const depthLabel = coverageDepth === 0 ? 'directory_only'
    : coverageDepth === 1 ? 'single_month'
    : coverageDepth === 2 ? 'multi_month'
    : coverageDepth === 3 ? 'seasoned'
    : null;

  return {
    freshness: {
      status: freshnessStatus,
      asOfDate: asOfDate ?? null
    },
    coverage: {
      status: coverageStatus ?? null,
      depth: depthLabel
    }
  };
}

// ═══ MA-DEC-ETF.EXPOSURE (COST.CR X1) — /api/etf-exposure: cached at the edge, every uncached call bounded ═══
// Before: P15/P18 ran twice per call (rows + agg, each ≈ the latest-month row set), and P16 trend and the meta=fc
// P17/P19 planned as full index scans of fund_holdings_monthly (≈ 0.7M entries each). Now:
//  • one statement per call reads each series' newest served month ONCE (header + complete rows, daae367 rule);
//    rows, aggregates and meta come from that one materialised set;
//  • the stock trend no longer scans: it seeks idx_holdings_security / idx_holdings_security_name /
//    idx_holdings_cusip for the identities matched in that set (all months, the old predicate re-applied), and
//    only when the match set is ≤ EXPOSURE_TREND_MAX_HITS (the cap gates the outer loop: agg CROSS JOIN hit) (a broad substring returns trend [] — the UI shows a
//    trend only when it has ≥ 2 months);
//  • meta=fc's as-of date is the newest served header of the matched funds (was: any header of any fund that
//    matched in any month — a full scan);
//  • the response is cached in caches.default under a normalised key (gen + kind + term + limit + fc) for
//    EXPOSURE_TTL; empty results and the no-data 404 for EXPOSURE_SHORT_TTL; errors never.
// Bump EXPOSURE_CACHE_GEN with every change to this route's SQL or body, so no build serves another build's cache.
// MA-DEC-ETF.EXPOSURE2 (gen x2): metered daily miss budget (b′), CUSIP trend bound (F1), smart apostrophes (F2).
//  • (b′) [superseded by EXPOSURE3 below: reserve before compute, key exposure_meter_…] every cache MISS first reads today's counter (holdings_pipeline_state key exposure_rows_YYYY-MM-DD, UTC;
//    it sorts before offset_, so rollback R0's offset_ range never sees it) and refuses with 503 + Retry-After
//    (to 00:00 UTC) once the day's metered rows ≥ EXPOSURE_DAILY_ROWS_BUDGET; otherwise it computes and adds the
//    exposure statement's meta.rows_read (or EXPOSURE_ROWS_FALLBACK) in ONE UPSERT. Hits never touch the counter.
//    Fail closed: a counter read error → 503 before any compute; an UPSERT error → 503, nothing served or cached,
//    and this isolate refuses further misses until 00:00 UTC. One row per day; old keys are left (no clean-up).
//  • (F1) the trend's CUSIP branch drops placeholder CUSIPs (all one character, e.g. 000000000/999999999, or any
//    character outside 0-9A-Za-z) and runs only when ALL its CUSIPs together hold ≤ EXPOSURE_TREND_CUSIP_MAX_ROWS rows
//    (counted with a LIMIT, so the check itself reads ≤ cap + 1 index entries).
//  • (F2) ‘ ’ ʼ (U+2018, U+2019, U+02BC) → ' before validation and keying.
// MA-DEC-DIFF.BUILD (gen x4): no subquery is tested per row (DIFF.EST §6): `tcn` (the CUSIP-branch row count, ≤ ?5 + 1
// joined rows) is a MATERIALIZED one-row CTE read by CROSS JOIN — it was (SELECT n FROM tcn) <= ?5 inside the
// branch's IN list, the H1 shape; and `cand`'s three branches join tk / tn / tc instead of IN (SELECT k …). Same ids,
// so the same answers (golden daae367 tests). Unmeasured on D1: MA-DEC-DIFF.MEASURE ladders on |tc| (1, ≈10, ≈100).
// MA-DEC-ETF.EXPOSURE3 (gen x3): reserve before compute (EXPOSURE2.REVIEW R1; Founder DML-1204-8). Replaces (b′)'s
// read-then-check, which let N concurrent misses all pass one under-budget reading (10 broad misses → 8.7M rows).
//  • State: ONE row per UTC day, holdings_pipeline_state key exposure_meter_YYYY-MM-DD (sorts before offset_ and
//    writes_today_, so rollback R0 and the Ops write guard never see it), value JSON {"c": committed rows,
//    "f": {"<claim id>": [reserve, expires_at_ms], …}} — the in-flight claims.
//  • Claim (one statement, single row, PK conflict): admits the miss only if committed + live in-flight reserves
//    < the day's budget, adding [EXPOSURE_CLAIM_RESERVE, now + EXPOSURE_CLAIM_TTL_MS] and pruning expired claims in
//    the same write. D1 runs each statement atomically on its single writer, so the check and the add cannot
//    interleave with another claim: admitted ≤ ⌈(budget − committed) / reserve⌉, total ≤ budget + one reserve.
//  • Reconcile (one statement): removes the claim and adds the statement's actual meta.rows_read to "c" (no meta,
//    or the compute threw → the reserve is kept).
//  • Stale claims: a claim not reconciled within EXPOSURE_CLAIM_TTL_MS (an isolate died mid-compute) stops holding
//    searches back as "busy" after its expiry. MA-DEC-DIFF.HARDEN S-3: its reserve is then CHARGED to "c" by the next
//    claim (was: dropped, so its rows were never metered), and compute + reconcile run under ctx.waitUntil.
//  • Refusals (503, never cached): "exhausted" when committed ≥ budget (Retry-After and resumesAt = next 00:00 UTC);
//    "busy" when only in-flight claims stand in the way (Retry-After = retryAfterSec ≤ 10; the ETF tab retries).
//    A refusal writes 0 rows (the claim's WHERE is false) and reads the row once more to classify.
//  • Fail closed (as 1e966fe): any meter error → 503 before compute; a reconcile error → 503 and this isolate
//    refuses misses until 00:00 UTC. Manual reset: DELETE the day's exposure_meter_ key.
const EXPOSURE_CACHE_ORIGIN = 'https://meridian-cache';
const EXPOSURE_CACHE_GEN = 'x4';   // x4: MA-DEC-DIFF.BUILD (tcn materialised + joined; cand by joins)
// Daily exposure rows budget by UTC weekday (DML-1204-8; ASSESS.OPS F6: FIRDS getCounts() may read 1.5–3M rows on
// Sundays, unmeasured). Account-wide D1 hard limit is 5M rows read/day; this meter counts uncached exposure searches only.
const EXPOSURE_DAILY_ROWS_BUDGET_MON_SAT = 2500000;
const EXPOSURE_DAILY_ROWS_BUDGET_SUN = 1000000;
// MA-DEC-EXP.SWITCHON (DML-1219-5): 780,000 ≥ the computed bound 771,186 of a full stock search (MA-DEC-DIFF.MEASURE.E1D
// §4; measured 248,515 rows read on D1). Also the no-meta / failed-compute charge. Admission (EXPOSURE_CLAIM_SQL, ?6 =
// budget) is committed + every standing claim < budget; the new claim's reserve is not added, so 780,000 ≤ both budgets
// is not required for admission, and the day's total stays ≤ budget + one reserve.
const EXPOSURE_CLAIM_RESERVE = 780000;
// MA-DEC-DIFF.SWITCHON W-3 (HARDEN.REVIEW §8 C): the exposure meter gets the diff meter's call cap and minimum charge, so
// its writes are bounded by 2 × cap + 1 = 501 a day, not by budget ÷ the cheapest call (unmeasured).
const EXPOSURE_DAILY_CALL_CAP = DIFF_DAILY_CALL_CAP;   // 250 uncached exposure searches per UTC day
const EXPOSURE_MIN_CHARGE = DIFF_MIN_CHARGE;           // 2,000 rows charged at least per uncached search
const EXPOSURE_CLAIM_TTL_MS = 120000;         // longer than any compute; an unreconciled claim is charged after this (S-3)
const EXPOSURE_BUSY_RETRY_SEC = 5;            // ≤ 10: a claim normally reconciles within a few seconds
const EXPOSURE_TREND_CUSIP_MAX_ROWS = 13000;  // = 13 months × EXPOSURE_TREND_MAX_HITS, the ticker/name branches' bound
const EXPOSURE_METER_ERROR = 'busy: exposure search is unavailable right now — try a recent search or later';
let exposureMeterDownUntil = 0;               // per isolate: set by a reconcile failure, cleared at 00:00 UTC
const EXPOSURE_TTL = 43200;          // 12 h: holdings change at most 3× a week (Sun/Wed/Fri at the most)
const EXPOSURE_SHORT_TTL = 300;      // empty result / no data yet
const EXPOSURE_TREND_MAX_HITS = 1000;
const EXPOSURE_MAX_LIMIT = 100;
// Company names, tickers and aliases: letters (any script), digits, space and . , & ' ( ) / + ! : -
// LIKE wildcards (% _), quotes other than ', backslash and control characters are refused.
// MA-DEC-DIFF.HARDEN F1 (BUILD.REVIEW §3.4): D1 refuses a LIKE or GLOB pattern over 50 bytes ("LIKE or GLOB pattern too
// complex"), and the route binds '%' + term + '%'. So the term as bound (normalised, upper-cased) AND an alias's
// canonical_name are capped at EXPOSURE_TERM_MAX_BYTES UTF-8 bytes; a longer one is a plain 400 before the meter is
// claimed (the alias is resolved before the claim for that reason). '%' + 48 bytes + '%' = 50 bytes.
const EXPOSURE_TERM_MAX_BYTES = 48;
const D1_LIKE_PATTERN_MAX_BYTES = 50;   // Cloudflare D1 limits: "Maximum characters (bytes) in a LIKE or GLOB pattern"
const exposureLikePattern = (term) => `%${term}%`;
const utf8Bytes = (s) => new TextEncoder().encode(s).length;
const EXPOSURE_TERM_TOO_LONG = `Invalid stock: at most ${EXPOSURE_TERM_MAX_BYTES} characters (fewer for accented or non-Latin letters)`;
const EXPOSURE_STOCK_RE = /^[\p{L}\p{N} .,&'()\/+!:-]{1,48}$/u;
const EXPOSURE_COUNTRY_RE = /^[A-Z]{2}$/;

// Each series' newest served month and its newest served header filing date (one pass over the header index,
// one covering EXISTS seek per header, one header-row read per header for filing_date).
const EXPOSURE_LM_CTE = `
  lm AS (
    SELECT s.series_id, MAX(s.report_month) AS report_month, MAX(s.filing_date) AS filing_date
    FROM fund_snapshot_monthly s
    WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                  WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
    GROUP BY s.series_id)`;

// Stock: ?1 term, ?2 '%term%', ?3 limit, ?4 trend cap, ?5 CUSIP-branch row cap (F1). Output rows tagged k = 'r' (etfs, in order), 'a' (one row:
// fund_count, total_assets, filing_date), 't' (trend, newest month first).
const EXPOSURE_STOCK_SQL = `
WITH ${EXPOSURE_LM_CTE},
hit AS MATERIALIZED (
  SELECT h.ticker AS etf_ticker, m.name AS etf_name, m.net_assets, m.issuer, m.asset_class,
         h.weight_pct, h.position_value, h.security_name, h.cusip, h.report_month,
         h.security_ticker, lm.filing_date
  FROM lm
  CROSS JOIN fund_holdings_monthly h ON h.series_id = lm.series_id AND h.report_month = lm.report_month
  JOIN etf_master m ON m.ticker = h.ticker
  WHERE (UPPER(h.security_ticker) = ?1 OR UPPER(h.security_name) LIKE ?2)
    AND h.weight_pct > 0),
agg AS MATERIALIZED (
  SELECT COUNT(*) AS n, COUNT(DISTINCT etf_ticker) AS fund_count, SUM(net_assets) AS total_assets,
         MAX(filing_date) AS filing_date
  FROM hit),
tk AS (SELECT DISTINCT hit.security_ticker AS k FROM agg CROSS JOIN hit
       WHERE agg.n <= ?4 AND UPPER(hit.security_ticker) = ?1),
tn AS (SELECT DISTINCT UPPER(TRIM(hit.security_name)) AS k FROM agg CROSS JOIN hit
       WHERE agg.n <= ?4 AND UPPER(hit.security_name) LIKE ?2),
tc AS (SELECT DISTINCT hit.cusip AS k FROM agg CROSS JOIN hit
       WHERE agg.n <= ?4 AND length(hit.cusip) = 9
         AND hit.cusip NOT GLOB '*[^0-9A-Za-z]*'
         AND replace(hit.cusip, substr(hit.cusip, 1, 1), '') <> ''),
tcn AS MATERIALIZED (SELECT COUNT(*) AS n FROM (SELECT 1 FROM tc CROSS JOIN fund_holdings_monthly c ON c.cusip = tc.k LIMIT ?5 + 1)),
cand AS (
  SELECT x.id FROM tk CROSS JOIN fund_holdings_monthly x ON x.security_ticker = tk.k
  UNION SELECT y.id FROM tn CROSS JOIN fund_holdings_monthly y ON UPPER(TRIM(y.security_name)) = tn.k
  UNION SELECT z.id FROM tcn CROSS JOIN tc CROSS JOIN fund_holdings_monthly z ON z.cusip = tc.k WHERE tcn.n <= ?5),
tr AS (
  SELECT t.report_month, COUNT(DISTINCT t.ticker) AS fund_count, AVG(t.weight_pct) AS avg_weight
  FROM cand CROSS JOIN fund_holdings_monthly t ON t.id = cand.id   -- CROSS JOIN: cand stays the outer loop (id seeks)
  WHERE (UPPER(t.security_ticker) = ?1 OR UPPER(t.security_name) LIKE ?2)
    AND t.weight_pct > 0
  GROUP BY t.report_month
  ORDER BY t.report_month DESC
  LIMIT 3)
SELECT 'r' AS k, etf_ticker AS c1, etf_name AS c2, net_assets AS c3, issuer AS c4, asset_class AS c5,
       weight_pct AS c6, position_value AS c7, security_name AS c8, cusip AS c9, report_month AS c10
FROM (SELECT * FROM hit ORDER BY weight_pct DESC LIMIT ?3)
UNION ALL
SELECT 'a', fund_count, total_assets, filing_date, NULL, NULL, NULL, NULL, NULL, NULL, NULL FROM agg
UNION ALL
SELECT 't', report_month, fund_count, avg_weight, NULL, NULL, NULL, NULL, NULL, NULL, NULL FROM tr`;

// Country: ?1 country, ?2 limit. 'r' = etfs in order; 'a' = (total_assets as the daae367 agg returned it —
// the first ticker group's SUM(net_assets) — and the newest served header filing date of the matched funds).
const EXPOSURE_COUNTRY_SQL = `
WITH ${EXPOSURE_LM_CTE},
g AS MATERIALIZED (
  SELECT h.ticker AS etf_ticker, m.name AS etf_name, m.net_assets, m.issuer, m.asset_class,
         SUM(h.weight_pct) AS country_weight, COUNT(*) AS holding_count, h.report_month,
         SUM(m.net_assets) AS group_assets, lm.filing_date
  FROM lm
  CROSS JOIN fund_holdings_monthly h ON h.series_id = lm.series_id AND h.report_month = lm.report_month
  JOIN etf_master m ON m.ticker = h.ticker
  WHERE UPPER(h.issuer_country) = ?1
    AND h.weight_pct > 0
  GROUP BY h.ticker)
SELECT 'r' AS k, etf_ticker AS c1, etf_name AS c2, net_assets AS c3, issuer AS c4, asset_class AS c5,
       country_weight AS c6, holding_count AS c7, report_month AS c8
FROM (SELECT * FROM g ORDER BY country_weight DESC LIMIT ?2)
UNION ALL
SELECT 'a', (SELECT group_assets FROM g ORDER BY etf_ticker LIMIT 1), (SELECT MAX(filing_date) FROM g),
       NULL, NULL, NULL, NULL, NULL, NULL`;

function exposureCache() {
  return typeof caches !== 'undefined' && caches && caches.default ? caches.default : null;
}

// Validated, normalised request → { kind, term, topN, fc } or { error } (400, never cached, no D1 call).
function exposureParams(params) {
  const fc = params.get('meta') === 'fc';
  const rawLimit = parseInt(params.get('limit') || '50', 10);
  const topN = Number.isFinite(rawLimit) ? Math.max(0, Math.min(rawLimit, EXPOSURE_MAX_LIMIT)) : 50;
  const stock = (params.get('stock') || '').replace(/[\u2018\u2019\u02BC]/g, "'")   // F2: smart apostrophes
    .trim().replace(/\s+/g, ' ').toUpperCase();
  if (stock) {
    if (utf8Bytes(stock) > EXPOSURE_TERM_MAX_BYTES) return { error: EXPOSURE_TERM_TOO_LONG };   // F1, before the pattern check
    if (!EXPOSURE_STOCK_RE.test(stock)) return { error: 'Invalid stock: 1–48 letters, digits, spaces or . , & \' ( ) / + ! : -' };
    return { kind: 'stock', term: stock, topN, fc };
  }
  const country = (params.get('country') || '').trim().toUpperCase();
  if (country) {
    if (!EXPOSURE_COUNTRY_RE.test(country)) return { error: 'Invalid country: use a 2-letter ISO 3166-1 code, e.g. US' };
    return { kind: 'country', term: country, topN, fc };
  }
  return { error: 'Provide ?stock=NVDA or ?country=US' };
}

// D1 meta.rows_read of one .all() result, or the reserve (kept) when D1 gives none.
function exposureRowsRead(rs) {
  const n = rs && rs.meta && rs.meta.rows_read;
  return Number.isFinite(n) && n >= 0 ? n : EXPOSURE_CLAIM_RESERVE;
}

// A3: alias lookup — resolve company-name aliases before searching holdings. MA-DEC-DIFF.HARDEN F1: done BEFORE the
// meter claim (a small unmetered read, as it was), so a canonical_name over EXPOSURE_TERM_MAX_BYTES is refused with a
// plain 400 without taking a claim. → { searchTerm, aliasUsed, resolvedTo } or { error }.
async function exposureResolveAlias(env, q) {
  if (q.kind !== 'stock') return { searchTerm: q.term, aliasUsed: false, resolvedTo: null };
  let aliasRow = null;
  try {
    aliasRow = await env.DB.prepare(
      `SELECT canonical_name FROM etf_aliases WHERE UPPER(TRIM(alias)) = UPPER(TRIM(?))`
    ).bind(q.term).first();
  } catch (_) { /* etf_aliases table may not exist yet — fall back to original */ }
  if (!aliasRow) return { searchTerm: q.term, aliasUsed: false, resolvedTo: null };
  if (utf8Bytes(String(aliasRow.canonical_name)) > EXPOSURE_TERM_MAX_BYTES) {
    return { error: `Invalid stock: "${q.term}" resolves to a name longer than ${EXPOSURE_TERM_MAX_BYTES} bytes, which cannot be searched` };
  }
  return { searchTerm: aliasRow.canonical_name, aliasUsed: true, resolvedTo: aliasRow.canonical_name };
}

// → { status, body, ttl, rows } — ttl 0 = do not cache; rows = metered D1 rows read (the exposure statement).
async function exposureBuild(env, q, alias) {
  // MA-DEC-HLD.COST: any served month at all ⇔ any header (rows never precede a header being servable).
  const anyHoldings = await env.DB.prepare(`SELECT 1 FROM fund_snapshot_monthly LIMIT 1`).first();
  if (!anyHoldings) return { status: 404, body: { error: 'No holdings data available yet' }, ttl: EXPOSURE_SHORT_TTL, rows: 1 };

  if (q.kind === 'stock') {
    const { searchTerm, aliasUsed, resolvedTo } = alias;
    const pattern = exposureLikePattern(searchTerm);
    // F1: never bind a pattern D1 would refuse (both inputs are capped before the claim; this is the last guard).
    if (utf8Bytes(pattern) > D1_LIKE_PATTERN_MAX_BYTES) throw new Error('exposure: LIKE pattern over the D1 limit');
    const rs = await env.DB.prepare(EXPOSURE_STOCK_SQL)
      .bind(searchTerm, pattern, q.topN, EXPOSURE_TREND_MAX_HITS, EXPOSURE_TREND_CUSIP_MAX_ROWS).all();
    const etfs = [], trend = [];
    let agg = null;
    for (const r of rs.results || []) {
      if (r.k === 'r') {
        etfs.push({ etf_ticker: r.c1, etf_name: r.c2, net_assets: r.c3, issuer: r.c4, asset_class: r.c5,
                    weight_pct: r.c6, position_value: r.c7, security_name: r.c8, cusip: r.c9, report_month: r.c10 });
      } else if (r.k === 'a') {
        agg = { fund_count: r.c1, total_assets: r.c2, filing_date: r.c3 };
      } else if (r.k === 't') {
        trend.push({ report_month: r.c1, fund_count: r.c2, avg_weight: r.c3 });
      }
    }
    const body = {
      search_type:          'stock',
      query:                q.term,
      alias_used:           aliasUsed,    // A3
      resolved_to:          resolvedTo,   // A3
      total_funds_exposed:  agg?.fund_count || 0,
      total_assets_exposed: agg?.total_assets || 0,
      etfs,
      trend
    };
    if (q.fc) body.meta = buildFcMeta(agg?.filing_date ?? null, null, null);
    return { status: 200, body, ttl: etfs.length ? EXPOSURE_TTL : EXPOSURE_SHORT_TTL, rows: exposureRowsRead(rs) };
  }

  const rs = await env.DB.prepare(EXPOSURE_COUNTRY_SQL).bind(q.term, q.topN).all();
  const etfs = [];
  let agg = null;
  for (const r of rs.results || []) {
    if (r.k === 'r') {
      etfs.push({ etf_ticker: r.c1, etf_name: r.c2, net_assets: r.c3, issuer: r.c4, asset_class: r.c5,
                  country_weight: r.c6, holding_count: r.c7, report_month: r.c8 });
    } else if (r.k === 'a') {
      agg = { total_assets: r.c1, filing_date: r.c2 };
    }
  }
  const body = {
    search_type:          'country',
    query:                q.term,
    total_funds_exposed:  etfs.length,
    total_assets_exposed: agg?.total_assets || 0,
    etfs,
    trend:                []
  };
  if (q.fc) body.meta = buildFcMeta(agg?.filing_date ?? null, null, null);
  return { status: 200, body, ttl: etfs.length ? EXPOSURE_TTL : EXPOSURE_SHORT_TTL, rows: exposureRowsRead(rs) };
}

// Reserve-before-compute meter — see the EXPOSURE3 note above EXPOSURE_CACHE_GEN.
function exposureNextUtcMidnightMs(nowMs) {
  const d = new Date(nowMs);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}
function exposureSecondsToUtcMidnight(nowMs) {
  return Math.max(1, Math.ceil((exposureNextUtcMidnightMs(nowMs) - nowMs) / 1000));
}
function exposureDailyRowsBudget(nowMs) {
  return new Date(nowMs).getUTCDay() === 0 ? EXPOSURE_DAILY_ROWS_BUDGET_SUN : EXPOSURE_DAILY_ROWS_BUDGET_MON_SAT;
}

// 503, never cached. body: {ok:false, error:'busy', retryAfterSec} | {ok:false, error:'exhausted', resumesAt} |
// {ok:false, error:EXPOSURE_METER_ERROR} (fail closed). budgetHeader = '<committed>/<budget>' or null.
function exposureRefuse(corsHeaders, body, retryAfter, budgetHeader) {
  const headers = { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
                    'Retry-After': String(retryAfter), 'x-exposure-cache': 'miss' };
  if (budgetHeader !== null) headers['x-exposure-budget'] = budgetHeader;
  return new Response(JSON.stringify({ ok: false, ...body }), { status: 503, headers });
}

// Live (unexpired) claims of the stored row, at time ?4; expired ones (S-3: charged, not dropped); all of them.
const EXPOSURE_LIVE_CLAIMS = `
  FROM json_each(holdings_pipeline_state.value, '$.f') j WHERE json_extract(j.value, '$[1]') > ?4`;
const METER_EXPIRED_CLAIMS = `
  FROM json_each(holdings_pipeline_state.value, '$.f') j WHERE json_extract(j.value, '$[1]') <= ?4`;
const METER_ALL_CLAIMS = `
  FROM json_each(holdings_pipeline_state.value, '$.f') j`;
// Claim (shared by the exposure meter and, with calls = true, the diff meter): ?1 key, ?2 claim id, ?3 reserve,
// ?4 now (ms), ?5 expires (ms), ?6 admission bound, [?7 daily call cap]. A row back = admitted; none = refused (0 written).
//  • MA-DEC-DIFF.SWITCHON W-1 (HARDEN.REVIEW §8 B): the day's FIRST claim (no row yet: the INSERT path) honours the same
//    admission bound and call cap as the update path — 0 committed + 0 claims < ?6 and 0 calls < ?7 — so a bound that
//    admits nothing (?6 ≤ 0, ?7 ≤ 0) also refuses the first call. The SELECT always has its WHERE (SQLite's UPSERT rule).
//  • MA-DEC-DIFF.SWITCHON W-3: the exposure meter is a calls meter too (call cap + minimum charge, as the diff meter).
//  • MA-DEC-DIFF.HARDEN S-3: an expired claim (never reconciled — isolate killed) is pruned AND its reserve is added to
//    "c" in the same write; admission counts every standing claim, live or expired, since the expired ones are charged.
//    So committed + all claims < ?6 (exposure: ?6 = budget, as before; diff: ?6 = budget − reserve + 1, S-2).
//  • calls (S-1, diff only): "n" counts admitted calls; admitted only while n < ?7.
// The json_type / >= 0 guards make a malformed meter refuse (→ the classify read throws → fail closed), never admit.
function meterClaimSql(calls) {
  const V = 'holdings_pipeline_state.value';
  return `
INSERT INTO holdings_pipeline_state (key, value, updated_at)
SELECT ?1, json_object('c', 0, ${calls ? "'n', 1, " : ''}'f', json_object(?2, json_array(CAST(?3 AS INTEGER), CAST(?5 AS INTEGER)))), datetime('now')
WHERE 0 < ?6${calls ? ' AND 0 < ?7' : ''}
ON CONFLICT(key) DO UPDATE SET
  value = json_object('c', json_extract(${V}, '$.c')
                           + (SELECT COALESCE(SUM(json_extract(j.value, '$[0]')), 0) ${METER_EXPIRED_CLAIMS}),${calls ? `
                      'n', json_extract(${V}, '$.n') + 1,` : ''}
                      'f', json_set((SELECT json_group_object(j.key, json(j.value)) ${EXPOSURE_LIVE_CLAIMS}),
                                    '$.' || ?2, json_array(CAST(?3 AS INTEGER), CAST(?5 AS INTEGER)))),
  updated_at = excluded.updated_at
WHERE json_type(${V}, '$.c') = 'integer'
  AND json_extract(${V}, '$.c') >= 0
  AND json_type(${V}, '$.f') = 'object'${calls ? `
  AND json_type(${V}, '$.n') = 'integer'
  AND json_extract(${V}, '$.n') >= 0
  AND json_extract(${V}, '$.n') < ?7` : ''}
  AND json_extract(${V}, '$.c')
      + (SELECT COALESCE(SUM(json_extract(j.value, '$[0]')), 0) ${METER_ALL_CLAIMS}) < ?6
RETURNING key`;
}
// Reconcile: ?1 key, ?2 claim id, ?3 rows to commit, ?4 the claim's reserve. Drops the claim and adds the rows; if the
// claim is no longer there (it expired and its reserve was charged, S-3), adds only the rows above that reserve.
// Recreates the row if it was reset.
function meterReconcileSql(calls) {
  const V = 'holdings_pipeline_state.value';
  return `
INSERT INTO holdings_pipeline_state (key, value, updated_at)
VALUES (?1, json_object('c', CAST(?3 AS INTEGER), ${calls ? "'n', 1, " : ''}'f', json_object()), datetime('now'))
ON CONFLICT(key) DO UPDATE SET
  value = json_set(json_remove(${V}, '$.f.' || ?2), '$.c',
                   CAST(json_extract(${V}, '$.c') AS INTEGER)
                   + CASE WHEN json_type(${V}, '$.f.' || ?2) IS NULL THEN MAX(CAST(?3 AS INTEGER) - CAST(?4 AS INTEGER), 0)
                          ELSE CAST(?3 AS INTEGER) END),
  updated_at = excluded.updated_at
RETURNING json_extract(value, '$.c') AS c`;
}
const EXPOSURE_CLAIM_SQL = meterClaimSql(true);       // W-3: call cap (?7) and "n", as the diff meter
const EXPOSURE_RECONCILE_SQL = meterReconcileSql(true);
const DIFF_CLAIM_SQL = meterClaimSql(true);
const DIFF_RECONCILE_SQL = meterReconcileSql(true);
const EXPOSURE_METER_READ_SQL = `SELECT value FROM holdings_pipeline_state WHERE key = ?`;

function exposureClaimId() {
  return 'q' + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
// A stored meter value at time nowMs (zeros when no row) → { c: committed, expired: reserves of expired claims (to be
// charged), live: reserves of live claims, n: admitted calls (calls meters) }. Throws on anything malformed (→ fail closed).
function meterState(row, nowMs, calls) {
  if (!row) return { c: 0, expired: 0, live: 0, n: 0 };
  const v = JSON.parse(row.value);
  const ok = v && typeof v === 'object' && Number.isInteger(v.c) && v.c >= 0 &&
             v.f && typeof v.f === 'object' && !Array.isArray(v.f) && (!calls || (Number.isInteger(v.n) && v.n >= 0));
  if (!ok) throw new Error(`meter: bad value ${row.value}`);
  let expired = 0, live = 0;
  for (const claim of Object.values(v.f)) {
    if (!Array.isArray(claim) || !Number.isFinite(claim[0]) || !Number.isFinite(claim[1])) throw new Error(`meter: bad claim in ${row.value}`);
    if (claim[1] > nowMs) live += claim[0]; else expired += claim[0];
  }
  return { c: v.c, expired, live, n: calls ? v.n : 0 };
}
async function meterReconcile(env, which, meterKey, claimId, rows, reserve) {   // which: 'diff' | 'exposure'
  const st = which === 'exposure' ? env.DB.prepare(EXPOSURE_RECONCILE_SQL) : env.DB.prepare(DIFF_RECONCILE_SQL);
  const r = await st.bind(meterKey, claimId, Math.round(rows), Math.round(reserve)).first();
  const c = r ? Number(r.c) : NaN;
  if (!r || r.c === null || !Number.isFinite(c)) throw new Error('meter: reconcile returned no committed total');
  return c;
}
// MA-DEC-DIFF.HARDEN S-3 (shared by both meters): compute → reconcile → cache put run as ONE promise handed to
// ctx.waitUntil, so a client that disconnects (the runtime may cancel the request) does not stop the reconcile. The
// response awaits the same promise. → { error } (compute threw; the failCharge was reconciled, best effort) |
// { out, reconcileFailed: true } | { out, used, text, headers }.
function meteredCompute(ctx, corsHeaders, { compute, reconcile, failCharge, headersFor, store }) {
  const work = (async () => {
    let out;
    try {
      out = await compute();
    } catch (e) {
      // A failed statement may still have read rows: charge failCharge (best effort), then the route's 500.
      try { await reconcile(failCharge); } catch (_) { /* the 500 stands */ }
      return { error: e };
    }
    let used;
    try {
      used = await reconcile(out.rows);
    } catch (_) {
      return { out, reconcileFailed: true };
    }
    const text = JSON.stringify(out.body);
    const headers = { ...corsHeaders, 'Content-Type': 'application/json', ...headersFor(out) };
    const put = store ? store(out, text, headers) : null;
    if (put) { if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(put); else await put; }
    return { out, used, text, headers };
  })();
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(work);
  return work;
}

async function handleEtfExposure(env, params, corsHeaders, ctx) {
  const q = exposureParams(params);
  if (q.error) {
    return new Response(JSON.stringify({ error: q.error }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  }
  const cache = exposureCache();
  const key = new Request(`${EXPOSURE_CACHE_ORIGIN}/etf-exposure/${EXPOSURE_CACHE_GEN}/${q.kind}/` +
    `${encodeURIComponent(q.term)}/${q.topN}/${q.fc ? 'fc' : 'plain'}`, { method: 'GET' });
  if (cache) {
    const hit = await cache.match(key);
    if (hit) {
      const h = new Headers(hit.headers);
      h.set('x-exposure-cache', 'hit');
      return new Response(hit.body, { status: hit.status, headers: h });
    }
  }
  // MISS: reserve before compute (EXPOSURE3). Fail closed on any meter error.
  const nowMs = Date.now();
  const toMidnight = exposureSecondsToUtcMidnight(nowMs);
  if (nowMs < exposureMeterDownUntil) return exposureRefuse(corsHeaders, { error: EXPOSURE_METER_ERROR }, toMidnight, null);
  // F1: the alias is resolved before the claim, so an over-long canonical_name is refused without one (400, not cached).
  const alias = await exposureResolveAlias(env, q);
  if (alias.error) {
    return new Response(JSON.stringify({ error: alias.error }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  }
  const meterKey = `exposure_meter_${new Date(nowMs).toISOString().slice(0, 10)}`;
  const budget = exposureDailyRowsBudget(nowMs);
  const claimId = exposureClaimId();
  let admitted;
  try {
    admitted = await env.DB.prepare(EXPOSURE_CLAIM_SQL)   // W-3: ?7 = call cap
      .bind(meterKey, claimId, EXPOSURE_CLAIM_RESERVE, nowMs, nowMs + EXPOSURE_CLAIM_TTL_MS, budget, EXPOSURE_DAILY_CALL_CAP).first();
  } catch (_) {
    return exposureRefuse(corsHeaders, { error: EXPOSURE_METER_ERROR }, 60, null);
  }
  if (!admitted) {
    // Refused (0 rows written). Classify with one PK read: committed (+ expired claims, charged by the next claim —
    // S-3) ≥ budget → exhausted; else live claims stand in the way → busy.
    let committed, calls;
    try {
      const m = meterState(await env.DB.prepare(EXPOSURE_METER_READ_SQL).bind(meterKey).first(), nowMs, true);
      committed = m.c + m.expired;
      calls = m.n;
    } catch (_) {
      return exposureRefuse(corsHeaders, { error: EXPOSURE_METER_ERROR }, 60, null);
    }
    if (committed >= budget || calls >= EXPOSURE_DAILY_CALL_CAP) {   // W-3: the call cap refuses as exhausted
      return exposureRefuse(corsHeaders, { error: 'exhausted', resumesAt: new Date(exposureNextUtcMidnightMs(nowMs)).toISOString() },
                            toMidnight, `${committed}/${budget}`);
    }
    return exposureRefuse(corsHeaders, { error: 'busy', retryAfterSec: EXPOSURE_BUSY_RETRY_SEC },
                          EXPOSURE_BUSY_RETRY_SEC, `${committed}/${budget}`);
  }

  // S-3: compute + reconcile (+ cache put) under ctx.waitUntil.
  const r = await meteredCompute(ctx, corsHeaders, {
    compute: () => exposureBuild(env, q, alias),
    reconcile: (rows) => meterReconcile(env, 'exposure', meterKey, claimId, Math.max(rows, EXPOSURE_MIN_CHARGE), EXPOSURE_CLAIM_RESERVE),
    failCharge: EXPOSURE_CLAIM_RESERVE,
    headersFor: (out) => ({ 'Cache-Control': `public, s-maxage=${out.ttl}`, 'x-exposure-cache': 'miss' }),
    store: cache ? (out, text, headers) => (out.ttl ? cache.put(key, new Response(text, { status: out.status, headers })) : null) : null,
  });
  if (r.error) throw r.error;
  if (r.reconcileFailed) {
    exposureMeterDownUntil = nowMs + toMidnight * 1000;   // unmetered: refuse further misses here until 00:00 UTC
    return exposureRefuse(corsHeaders, { error: EXPOSURE_METER_ERROR }, toMidnight, null);
  }
  // The meter reading belongs to this miss only: it is not stored with the cached copy.
  return new Response(r.text, { status: r.out.status, headers: {
    ...r.headers, 'x-exposure-budget': `${r.used}/${budget}` } });
}

export default {
  async fetch(request, env, ctx) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "*"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);
    const params = url.searchParams;

    const symbol = params.get("symbol");
    const search = params.get("search");
    const fundsymbol = params.get("fundsymbol");
    const dcf = params.get("dcf");
    const etflist = params.get("etflist") || url.pathname === "/api/etf-list";
    const etfholdings = params.get("etfholdings") || (url.pathname === "/api/etf-holdings" ? params.get("symbol") : null);
    const etfprospectus = params.get("etfprospectus") || (url.pathname === "/api/etf-prospectus" ? params.get("symbol") : null);

    // SEC User-Agent — set SEC_USER_AGENT in Cloudflare Worker env vars, or uses default
    const secUa =
      (env && env.SEC_USER_AGENT) ||
      "MeridianAtlas contact@meridianatlas.com";

    try {

      // MA-DEC-OPS.SECURE (ASSESS.SEC F5): the anonymous System Health route is retired. Its data now comes
      // from meridian-ops behind Access (GET /api/ops/admin/jobs?view=health, same queries, same shape).
      // Like MA-DEC-SEC.FIX0's retired control GETs: 410, no CORS allowance, no D1 query.
      if (url.pathname === '/api/ops-health') {
        return new Response(JSON.stringify({ ok: false, error: 'gone: moved behind Access (MA-DEC-OPS.SECURE)' }), {
          status: 410,
          headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
        });
      }

      // REMOVED 5 August 2026 (stale-route cleanup, MA-AUG-004): /api/etf-bootstrap-status
      // handler removed — confirmed via repo-wide search to have no caller anywhere
      // (frontend or otherwise), and confirmed with the Founder that it isn't used
      // manually either. edgar_bootstrap_state/etf_master are untouched; only this
      // dead route was removed.

      if (etflist) {
        try {
          const wantFcMeta = params.get('meta') === 'fc';

          // A4: join with latest snapshot filing date for freshness badge
          const { results } = await env.DB.prepare(
            `SELECT em.ticker, em.name, em.issuer, em.asset_class, em.index_name,
                    em.net_assets, em.coverage_status, em.has_nport,
                    em.series_id, em.coverage_depth,
                    fsm.filing_date as latest_filing_date
             FROM etf_master em
             LEFT JOIN (
               SELECT series_id, filing_date,
                      ROW_NUMBER() OVER (PARTITION BY series_id ORDER BY report_month DESC) as rn
               FROM fund_snapshot_monthly
             ) fsm ON fsm.series_id = em.series_id AND fsm.rn = 1
             ORDER BY em.ticker ASC`
          ).all();

          // v2: single JOIN for meta=fc freshness+coverage across all ETFs
          let fcMetaMap = null;
          if (wantFcMeta) {
            const { results: fcRows } = await env.DB.prepare(`
              SELECT e.series_id, e.coverage_status, e.coverage_depth,
                     s.filing_date as as_of_date
              FROM etf_master e
              LEFT JOIN (
                SELECT series_id, MAX(filing_date) as filing_date
                FROM fund_snapshot_monthly
                GROUP BY series_id
              ) s ON e.series_id = s.series_id
              WHERE e.coverage_status = 'deep'
            `).all();
            fcMetaMap = new Map((fcRows || []).map(r => [r.series_id, r]));
          }

          const etfs = results.map(row => {
            const etf = {
              ticker:         row.ticker,
              name:           row.name,
              issuer:         row.issuer,
              assetClass:     row.asset_class,
              index:          row.index_name,
              netAssets:      row.net_assets,
              coverageStatus: (row.coverage_status || '').toLowerCase(),
              hasNport:       row.has_nport,
              dataFreshness:  _dataFreshness(row.latest_filing_date)  // A4
            };
            if (wantFcMeta && fcMetaMap) {
              const fc = fcMetaMap.get(row.series_id);
              etf.meta = buildFcMeta(
                fc?.as_of_date ?? row.latest_filing_date ?? null,
                row.coverage_status,
                row.coverage_depth ?? null
              );
            }
            return etf;
          });

          return new Response(JSON.stringify(etfs), {
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json'
            }
          });
        } catch (err) {
          return new Response(JSON.stringify({ error: 'Failed to load ETF list' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json', ...corsHeaders }
          });
        }
      }

      if (url.pathname === '/api/etf-snapshot') {
        const sym = params.get('symbol')?.toUpperCase().trim();
        if (!sym) return json({ error: 'symbol required' }, 400, corsHeaders);

        const etfRow = await env.DB.prepare(
          `SELECT series_id, name, coverage_status, coverage_depth FROM etf_master WHERE ticker = ?`
        ).bind(sym).first();

        if (!etfRow) return json({ error: 'ETF not found' }, 404, corsHeaders);

        const { results } = await env.DB.prepare(`
          SELECT * FROM fund_snapshot_monthly
          WHERE series_id = ?
          ORDER BY report_month DESC
          LIMIT 3
        `).bind(etfRow.series_id).all();

        // A4: data quality signals on latest snapshot
        const latest = results[0] || null;
        const holdingsAsOf = latest?.filing_date || null;
        const dataFreshness = _dataFreshness(holdingsAsOf);

        const responseBody = {
          ticker: sym,
          snapshots: results,
          holdings_as_of: holdingsAsOf,               // A4
          holdings_count: latest?.holdings_count || 0, // A4
          data_freshness: dataFreshness               // A4
        };

        if (params.get('meta') === 'fc') {
          responseBody.meta = buildFcMeta(holdingsAsOf, etfRow.coverage_status, etfRow.coverage_depth ?? null);
        }

        return new Response(JSON.stringify(responseBody), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      if (url.pathname === '/api/etf-holdings-stored') {
        const sym   = params.get('symbol')?.toUpperCase().trim();
        const month = params.get('month'); // optional YYYY-MM
        if (!sym) return json({ error: 'symbol required' }, 400, corsHeaders);

        const etfRow = await env.DB.prepare(
          `SELECT series_id, name, coverage_status, coverage_depth FROM etf_master WHERE ticker = ?`
        ).bind(sym).first();

        if (!etfRow) return json({ error: 'ETF not found' }, 404, corsHeaders);

        // A1: latest served month (MA-DEC-HLD.COST: header + complete rows, COMPLETE_MONTHS_SQL)
        let targetMonth = month;
        if (!targetMonth) {
          const latest = await env.DB.prepare(COMPLETE_MONTHS_SQL).bind(etfRow.series_id, 1).first();
          if (!latest) return json({ error: 'No stored holdings yet', ticker: sym }, 404, corsHeaders);
          targetMonth = latest.report_month;
        }

        const snapshot = await env.DB.prepare(`
          SELECT net_assets, total_assets, holdings_count,
                 monthly_return_1, filing_date, period_end
          FROM fund_snapshot_monthly
          WHERE series_id = ? AND report_month = ?
        `).bind(etfRow.series_id, targetMonth).first();
        // MA-DEC-HLD.COST review N1: ?month= names a month with no header → not served (held / in progress).
        if (!snapshot) return json({ error: 'Month not stored', ticker: sym, month: targetMonth }, 404, corsHeaders);

        // A1: no LIMIT — full set. A2: include asset_cat for bond detection.
        const { results: holdings } = await env.DB.prepare(`
          SELECT security_name, cusip, isin, security_ticker,
                 position_value, weight_pct, shares, asset_cat,
                 issuer_country, is_restricted
          FROM fund_holdings_monthly
          WHERE series_id = ? AND report_month = ?
          ORDER BY weight_pct DESC
        `).bind(etfRow.series_id, targetMonth).all();

        // A4: data freshness based on filing date
        const holdingsAsOf = snapshot?.filing_date || null;
        const dataFreshness = _dataFreshness(holdingsAsOf);

        // A2: expose alias fields; issuer_name / security_description / coupon / maturity_date
        //     are NOT in the D1 schema — returned as null (flagged in implementation notes)
        const holdingsOut = holdings.map(h => ({
          ...h,
          asset_type:           h.asset_cat,   // A2: alias
          percentage_value:     h.weight_pct,  // A2: alias
          issuer_name:          null,           // A2: not in D1 — flagged
          security_description: null,           // A2: not in D1 — flagged
          coupon:               null,           // A2: not in D1 — flagged
          maturity_date:        null            // A2: not in D1 — flagged
        }));

        const holdingsResponseBody = {
          ticker: sym,
          name: etfRow.name,
          report_month:   targetMonth,
          holdings_count: holdingsOut.length,   // A1: from array, not snapshot
          holdings_as_of: holdingsAsOf,         // A4
          data_freshness: dataFreshness,        // A4
          snapshot: snapshot || null,
          holdings: holdingsOut
        };

        if (params.get('meta') === 'fc') {
          holdingsResponseBody.meta = buildFcMeta(holdingsAsOf, etfRow.coverage_status, etfRow.coverage_depth ?? null);
        }

        return new Response(JSON.stringify(holdingsResponseBody), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      if (url.pathname === '/api/etf-changes') {
        if (!CHANGES_ENABLED) {   // MA-DEC-DIFF.BUILD kill switch: no D1 call
          return routeUnavailable(corsHeaders, { ticker: params.get('symbol')?.toUpperCase().trim() || null, name: null,
            current_month: null, previous_month: null, new_positions: [], exited_positions: [], weight_changes: [],
            error: ROUTE_UNAVAILABLE_REASON });
        }
        const sym = params.get('symbol')?.toUpperCase().trim();
        if (!sym) return json({ error: 'symbol required' }, 400, corsHeaders);

        const etfRow = await env.DB.prepare(
          `SELECT series_id, name, coverage_status, coverage_depth FROM etf_master WHERE ticker = ?`
        ).bind(sym).first();

        if (!etfRow) return json({ error: 'ETF not found' }, 404, corsHeaders);

        // MA-DEC-HLD.COST: the two newest served months (header + complete rows), not the newest two in
        // fund_holdings_monthly whatever their state — that served partial months (CR §5, pre-existing).
        const months = await env.DB.prepare(COMPLETE_MONTHS_SQL).bind(etfRow.series_id, 2).all();

        const monthList = (months.results || []).map(r => r.report_month);
        if (monthList.length < 2) {
          return new Response(JSON.stringify({
            ticker: sym,
            error: 'insufficient_data',
            message: 'Need at least 2 months of holdings data to compute changes.',
            months_available: monthList.length
          }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        const currentMonth  = monthList[0];
        const previousMonth = monthList[1];

        // MA-DEC-DIFF.BUILD: cached at the edge and metered (diffServe); the key carries the two resolved months.
        return await diffServe(env, ctx, corsHeaders, ['changes', sym, currentMonth, previousMonth, params.get('meta') === 'fc' ? 'fc' : 'plain'], async () => {
        // MA-DEC-ETF.CHANGES: one bounded statement (CHANGES_SQL) — each month read once, at most DIFF_MAX_ROWS + 1 rows.
        const diff = await env.DB.prepare(CHANGES_SQL)
          .bind(etfRow.series_id, currentMonth, previousMonth, DIFF_MAX_ROWS + 1, DIFF_MAX_ROWS, DIFF_MAX_PAIRS + 1, DIFF_MAX_PAIRS).all();
        const rowsOfKind = (k) => (diff.results || []).filter((r) => r.k === k).sort((x, y) => x.o - y.o);
        const sizes = rowsOfKind('z')[0] || {};
        const tooLarge = sizes.a > DIFF_MAX_ROWS || sizes.b > DIFF_MAX_ROWS;
        const tooManyPairs = !tooLarge && sizes.d === 0;   // S-4: months fit, the pairs do not (d = fits.ok)

        const changesResponseBody = {
          ticker: sym,
          name: etfRow.name,
          current_month:    currentMonth,
          previous_month:   previousMonth,
          new_positions:    rowsOfKind('n').map((r) => ({ security_name: r.security_name, cusip: r.cusip, security_ticker: r.security_ticker,
                                                          weight_pct: r.a, position_value: r.position_value, asset_cat: r.asset_cat })),
          exited_positions: rowsOfKind('x').map((r) => ({ security_name: r.security_name, cusip: r.cusip, security_ticker: r.security_ticker,
                                                          prev_weight: r.a, position_value: r.position_value, asset_cat: r.asset_cat })),
          weight_changes:   rowsOfKind('w').map((r) => ({ security_name: r.security_name, cusip: r.cusip, security_ticker: r.security_ticker,
                                                          current_weight: r.a, prev_weight: r.b, weight_change: r.d, asset_cat: r.asset_cat }))
        };
        if (tooLarge) {   // nothing was compared; the lists above are empty
          Object.assign(changesResponseBody, { too_large: true, limit: DIFF_MAX_ROWS, reason: diffTooLarge(sym) });
        } else if (tooManyPairs) {   // S-4: nothing was compared; the lists above are empty
          Object.assign(changesResponseBody, { too_large: true, pairs_limit: DIFF_MAX_PAIRS, reason: diffTooManyPairs(sym) });
        }

        if (params.get('meta') === 'fc') {
          // Use the most recent filing month's date as asOfDate
          const latestSnap = await env.DB.prepare(
            `SELECT filing_date FROM fund_snapshot_monthly WHERE series_id = ? ORDER BY report_month DESC LIMIT 1`
          ).bind(etfRow.series_id).first();
          changesResponseBody.meta = buildFcMeta(
            latestSnap?.filing_date ?? null,
            etfRow.coverage_status,
            etfRow.coverage_depth ?? null
          );
        }

        return { status: 200, body: changesResponseBody, rows: diffRowsRead([diff]), cacheable: true };   // S-5: too_large cached too
        });
      }

      if (url.pathname === '/api/etf-overlap') {
        if (!OVERLAP_ENABLED) {   // MA-DEC-DIFF.BUILD kill switch: no D1 call
          return routeUnavailable(corsHeaders, { overlap_pct: 0, shared_count: 0, total_weight_a: 0, total_weight_b: 0,
            shared_holdings: [], country_overlap: [], error: ROUTE_UNAVAILABLE_REASON });
        }
        const symA = params.get('a')?.toUpperCase().trim();
        const symB = params.get('b')?.toUpperCase().trim();
        if (!symA || !symB) {
          return json({ error: 'Two symbols required: ?a=SPY&b=IVV' }, 400, corsHeaders);
        }
        if (symA === symB) {
          return json({ error: 'Symbols must be different' }, 400, corsHeaders);
        }

        const [etfA, etfB] = await Promise.all([
          env.DB.prepare(`SELECT ticker, name, series_id, coverage_status, coverage_depth FROM etf_master WHERE ticker = ?`).bind(symA).first(),
          env.DB.prepare(`SELECT ticker, name, series_id, coverage_status, coverage_depth FROM etf_master WHERE ticker = ?`).bind(symB).first(),
        ]);

        if (!etfA) return json({ error: `ETF not found: ${symA}` }, 404, corsHeaders);
        if (!etfB) return json({ error: `ETF not found: ${symB}` }, 404, corsHeaders);
        if (!etfA.series_id) return json({ error: `${symA} has no N-PORT data` }, 400, corsHeaders);
        if (!etfB.series_id) return json({ error: `${symB} has no N-PORT data` }, 400, corsHeaders);

        // MA-DEC-HLD.COST: newest served month per fund (header + complete rows).
        const [monthA, monthB] = await Promise.all([
          env.DB.prepare(COMPLETE_MONTHS_SQL).bind(etfA.series_id, 1).first(),
          env.DB.prepare(COMPLETE_MONTHS_SQL).bind(etfB.series_id, 1).first(),
        ]);

        if (!monthA) return json({ error: `No stored holdings for ${symA} yet` }, 404, corsHeaders);
        if (!monthB) return json({ error: `No stored holdings for ${symB} yet` }, 404, corsHeaders);

        // MA-DEC-DIFF.BUILD: cached at the edge and metered (diffServe); the key carries both resolved months.
        return await diffServe(env, ctx, corsHeaders, ['overlap', symA, symB, monthA.report_month, monthB.report_month,
                                                      params.get('meta') === 'fc' ? 'fc' : 'plain'], async () => {
        // MA-DEC-ETF.CHANGES: one bounded statement (OVERLAP_SQL) — each fund-month read once, at most DIFF_MAX_ROWS + 1 rows.
        const diff = await env.DB.prepare(OVERLAP_SQL)
          .bind(etfA.series_id, monthA.report_month, etfB.series_id, monthB.report_month, DIFF_MAX_ROWS + 1, DIFF_MAX_ROWS,
                DIFF_MAX_PAIRS + 1, DIFF_MAX_PAIRS).all();
        const rowsOfKind = (k) => (diff.results || []).filter((r) => r.k === k).sort((x, y) => x.o - y.o);
        const sums = rowsOfKind('z')[0] || {};
        const tooLargeA = sums.d > DIFF_MAX_ROWS, tooLargeB = sums.e > DIFF_MAX_ROWS;
        const tooManyPairs = !(tooLargeA || tooLargeB) && sums.asset_cat === 0;   // S-4: z row's asset_cat = fits.ok
        const notCompared = tooLargeA || tooLargeB || tooManyPairs;
        const sharedRows = rowsOfKind('s').map((r) => ({ security_name: r.security_name, cusip: r.cusip, security_ticker: r.security_ticker,
          weight_a: r.a, weight_b: r.b, overlap_weight: r.d, asset_cat: r.asset_cat, issuer_country: r.issuer_country }));
        const overlapPct = sharedRows.reduce((s, r) => s + (r.overlap_weight || 0), 0);
        const totalA = { total: notCompared ? 0 : sums.a }, totalB = { total: notCompared ? 0 : sums.b };
        const countryOverlap = { results: rowsOfKind('c').map((r) => ({ issuer_country: r.security_name, weight_a: r.a, weight_b: r.b })) };

        const wantFcMetaOverlap = params.get('meta') === 'fc';
        let snapA = null, snapB = null;
        if (wantFcMetaOverlap) {
          [snapA, snapB] = await Promise.all([
            env.DB.prepare(`SELECT filing_date FROM fund_snapshot_monthly WHERE series_id = ? ORDER BY report_month DESC LIMIT 1`).bind(etfA.series_id).first(),
            env.DB.prepare(`SELECT filing_date FROM fund_snapshot_monthly WHERE series_id = ? ORDER BY report_month DESC LIMIT 1`).bind(etfB.series_id).first(),
          ]);
        }

        const etfAOut = { ticker: symA, name: etfA.name, report_month: monthA.report_month };
        const etfBOut = { ticker: symB, name: etfB.name, report_month: monthB.report_month };
        if (wantFcMetaOverlap) {
          etfAOut.meta = buildFcMeta(snapA?.filing_date ?? null, etfA.coverage_status, etfA.coverage_depth ?? null);
          etfBOut.meta = buildFcMeta(snapB?.filing_date ?? null, etfB.coverage_status, etfB.coverage_depth ?? null);
        }

        return { status: 200, rows: diffRowsRead([diff]), cacheable: true, body: {   // S-5: too_large cached too
          etf_a: etfAOut,
          etf_b: etfBOut,
          overlap_pct:     parseFloat(overlapPct.toFixed(2)),
          shared_count:    sharedRows.length,
          total_weight_a:  parseFloat((totalA?.total || 0).toFixed(2)),
          total_weight_b:  parseFloat((totalB?.total || 0).toFixed(2)),
          shared_holdings: sharedRows,
          country_overlap: countryOverlap.results || [],
          ...((tooLargeA || tooLargeB) ? (() => {   // nothing was compared; error carries the reason to the page (ma-etf.js shows data.error)
            const reason = diffTooLarge(tooLargeA ? symA : symB);
            return { too_large: true, limit: DIFF_MAX_ROWS, reason, error: reason };
          })() : tooManyPairs ? (() => {            // S-4: months fit, too many matched pairs
            const reason = diffTooManyPairs(`${symA} and ${symB}`);
            return { too_large: true, pairs_limit: DIFF_MAX_PAIRS, reason, error: reason };
          })() : {})
        } };
        });
      }

      if (url.pathname === '/api/etf-compare') {
        if (!COMPARE_ENABLED) {   // MA-DEC-DIFF.BUILD kill switch: no D1 call
          return routeUnavailable(corsHeaders, { symbols: [], etfs: [], overlap_scores: [], error: ROUTE_UNAVAILABLE_REASON });
        }
        const symbolsParam = params.get('symbols') || '';
        const symbols = symbolsParam.split(',').map(s => s.trim().toUpperCase()).filter(Boolean).slice(0, 3);

        if (symbols.length < 2) {
          return json({ error: 'At least 2 symbols required: ?symbols=SPY,IVV' }, 400, corsHeaders);
        }

        const servedMonth = {};   // MA-DEC-HLD.COST: ticker → newest served month (header + complete rows)
        const servedSeries = {};  // MA-DEC-ETF.CHANGES: ticker → series_id the month was picked for
        const results = await Promise.all(symbols.map(async sym => {
          const etf = await env.DB.prepare(
            `SELECT ticker, name, issuer, asset_class, index_name, series_id, net_assets, coverage_status, coverage_depth
             FROM etf_master WHERE ticker = ?`
          ).bind(sym).first();

          if (!etf) return { ticker: sym, error: 'not_found' };

          const snapshot = await env.DB.prepare(
            `SELECT net_assets, total_assets, holdings_count, monthly_return_1,
                    monthly_return_2, monthly_return_3, derivatives_flag,
                    securities_lending_flag, filing_date, period_end, report_month
             FROM fund_snapshot_monthly WHERE series_id = ?
             ORDER BY report_month DESC LIMIT 1`
          ).bind(etf.series_id || '').first();

          // MA-DEC-HLD.COST: one month pick (header + complete rows) for top10 / countries / concentration and
          // the pairwise overlap below — was a newest-month-of-any-status subquery in each statement.
          const served = await env.DB.prepare(COMPLETE_MONTHS_SQL).bind(etf.series_id || '', 1).first();
          const month = served?.report_month ?? null;
          servedMonth[etf.ticker] = month;
          servedSeries[etf.ticker] = etf.series_id || '';

          // MA-DEC-ETF.CHANGES: top10 / countries / concentration come from one statement for all funds (below).
          const top10 = { results: [] }, countries = { results: [] };
          const concentration = { top10_conc: null, largest_weight: null, holdings_count: 0 };   // 1d58e8f's answer for no month

          const etfOut = {
            ticker:          etf.ticker,
            name:            etf.name,
            issuer:          etf.issuer,
            asset_class:     etf.asset_class,
            index_name:      etf.index_name,
            coverage_status: (etf.coverage_status || '').toLowerCase(),
            snapshot:        snapshot || null,
            top10:           top10.results || [],
            countries:       countries.results || [],
            concentration:   concentration || null
          };
          if (params.get('meta') === 'fc') {
            etfOut.meta = buildFcMeta(snapshot?.filing_date ?? null, etf.coverage_status, etf.coverage_depth ?? null);
          }
          return etfOut;
        }));

        // MA-DEC-DIFF.BUILD: one db.batch() of bounded statements (compareSql) — one per fund (top10, countries,
        // concentration, rows) and one per pair (overlap); each reads its fund-months (≤ DIFF_MAX_ROWS + 1 rows each).
        const withMonth = results.map((e, i) => ({ e, i })).filter(({ e }) => !e.error && servedMonth[e.ticker]);
        const buildCompare = async () => {
        const fundRows = {}, pairOverlap = {}, tooLargeFund = {}, tooManyPairs = {};
        let batch = [];
        if (withMonth.length) {
          const funds = withMonth.map(({ e, i }) => ({ i, series: servedSeries[e.ticker], month: servedMonth[e.ticker] }));
          const stmts = compareSql(funds);
          batch = await env.DB.batch(stmts.map((q) => env.DB.prepare(q.sql).bind(...q.params)));
          for (const r of batch.flatMap((d) => d.results || [])) {
            if (r.k === 'p') { pairOverlap[`${r.f},${r.g}`] = r.n1; if (r.n2 === 0) tooManyPairs[`${r.f},${r.g}`] = true; continue; }
            if (r.k === 'z') { if (r.n1 > DIFF_MAX_ROWS) tooLargeFund[r.f] = true; continue; }
            ((fundRows[r.f] ||= {})[r.k] ||= []).push(r);
          }
          for (const { e, i } of withMonth) {
            const rows = fundRows[i] || {}, byRank = (k) => (rows[k] || []).sort((x, y) => x.o - y.o);
            if (tooLargeFund[i]) {
              Object.assign(e, { top10: [], countries: [], concentration: null, too_large: true, limit: DIFF_MAX_ROWS, reason: diffTooLarge(e.ticker) });
              continue;
            }
            e.top10 = byRank('t').map((r) => ({ security_name: r.s1, security_ticker: r.s2, cusip: r.s3, weight_pct: r.n1, asset_cat: r.s4 }));
            e.countries = byRank('c').map((r) => ({ issuer_country: r.s1, total_weight: r.n1 }));
            const k = byRank('k')[0];
            e.concentration = k ? { top10_conc: k.n1, largest_weight: k.n2, holdings_count: k.n3 } : null;
          }
        }

        // Compute pairwise overlap scores
        const overlapScores = [];
        const pairsTooLarge = [];   // S-4: pairs whose months fit but whose matched pairs exceed DIFF_MAX_PAIRS
        for (let i = 0; i < symbols.length; i++) {
          for (let j = i + 1; j < symbols.length; j++) {
            const a = results[i];
            const b = results[j];
            if (a.error || b.error || !a.snapshot || !b.snapshot) continue;

            const etfA = await env.DB.prepare(`SELECT series_id FROM etf_master WHERE ticker = ?`).bind(a.ticker).first();
            const etfB = await env.DB.prepare(`SELECT series_id FROM etf_master WHERE ticker = ?`).bind(b.ticker).first();
            if (!etfA?.series_id || !etfB?.series_id) continue;

            // MA-DEC-HLD.COST: the served month, not the newest header (which the old writer wrote first).
            const monthA = servedMonth[a.ticker];
            const monthB = servedMonth[b.ticker];
            if (!monthA || !monthB) continue;

            if (tooLargeFund[i] || tooLargeFund[j]) continue;   // not compared (too_large on the fund)
            if (tooManyPairs[`${i},${j}`]) { pairsTooLarge.push(`${a.ticker} and ${b.ticker}`); continue; }   // S-4: not compared
            const overlap = { overlap_pct: pairOverlap[`${i},${j}`] ?? null };

            overlapScores.push({
              ticker_a:    a.ticker,
              ticker_b:    b.ticker,
              overlap_pct: parseFloat((overlap?.overlap_pct || 0).toFixed(2))
            });
          }
        }

        const compareBody = { symbols, etfs: results, overlap_scores: overlapScores };
        if (pairsTooLarge.length) {   // S-4: the call is refused with a plain reason (the page shows it instead of the grid)
          Object.assign(compareBody, { too_large: true, pairs_limit: DIFF_MAX_PAIRS, reason: diffTooManyPairs(pairsTooLarge.join(', ')) });
        }
        return { status: 200, rows: withMonth.length ? diffRowsRead(batch) : 0, cacheable: true, body: compareBody };   // S-5
        };
        if (!withMonth.length) {   // no served month at all: no holdings statement, nothing to meter or cache
          const out = await buildCompare();
          return new Response(JSON.stringify(out.body), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        // MA-DEC-DIFF.BUILD: cached at the edge and metered (diffServe); the key carries each symbol's served month
        // and newest header month ('nf' = not found).
        return await diffServe(env, ctx, corsHeaders, ['compare', symbols.join(','),
          results.map((e) => (e.error ? 'nf' : `${servedMonth[e.ticker] || 'none'}~${e.snapshot?.report_month || 'none'}`)).join(','),
          params.get('meta') === 'fc' ? 'fc' : 'plain'], buildCompare);
      }

      if (url.pathname === '/api/etf-exposure') {
        if (!EXPOSURE_ENABLED) {  // MA-DEC-DIFF.BUILD kill switch: no D1 call, no cache read, no meter touch
          return routeUnavailable(corsHeaders, { ok: false, error: ROUTE_UNAVAILABLE_REASON });
        }
        // MA-DEC-EXP.SWITCHON: country search on its own switch — same 503, no D1 call, no cache read, no meter touch.
        // A country request is one exposureParams would treat as country: no ?stock= term and a non-empty ?country=.
        if (!EXPOSURE_COUNTRY_ENABLED && !(params.get('stock') || '').trim() && (params.get('country') || '').trim()) {
          return routeUnavailable(corsHeaders, { ok: false, error: ROUTE_UNAVAILABLE_REASON });
        }
        return await handleEtfExposure(env, params, corsHeaders, ctx);  // MA-DEC-ETF.EXPOSURE (await: errors → the 500 below)
      }

      if (url.pathname === '/api/universe-changes') {
        const scope  = params.get('scope')  || 'universe';
        const issuer = params.get('issuer') || null;
        const limit  = Math.min(
          parseInt(params.get('limit') || '20', 10), 50
        );

        // Get most recent computed month pair
        const latest = await env.DB.prepare(`
          SELECT current_month, previous_month, computed_at
          FROM universe_changes_monthly
          ORDER BY computed_at DESC
          LIMIT 1
        `).first();

        if (!latest) {
          return new Response(JSON.stringify({
            error: 'insufficient_data',
            message: 'Universe changes not yet computed. ' +
              'Pipeline must complete at least 2 months of ' +
              'holdings data before this feature is available.',
            new_positions:    [],
            exited_positions: [],
            top_increases:    [],
            top_decreases:    [],
            universe_stats:   null
          }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        const { current_month, previous_month } = latest;

        // Four cheap indexed lookups — no heavy computation at request time
        const [newPos, exited, increases, decreases, stats] =
          await Promise.all([
            env.DB.prepare(`
              SELECT security_name, cusip, security_ticker,
                asset_cat, fund_count, total_weight,
                avg_weight, total_change
              FROM universe_changes_monthly
              WHERE current_month = ? AND change_type = ?
              ORDER BY fund_count DESC, total_weight DESC
              LIMIT ?
            `).bind(current_month, 'new_position', limit).all(),

            env.DB.prepare(`
              SELECT security_name, cusip, security_ticker,
                asset_cat, fund_count, total_weight,
                avg_weight, total_change
              FROM universe_changes_monthly
              WHERE current_month = ? AND change_type = ?
              ORDER BY fund_count DESC, total_weight DESC
              LIMIT ?
            `).bind(current_month, 'exited', limit).all(),

            env.DB.prepare(`
              SELECT security_name, cusip, security_ticker,
                asset_cat, fund_count, total_weight,
                avg_weight, total_change
              FROM universe_changes_monthly
              WHERE current_month = ? AND change_type = ?
              ORDER BY total_change DESC
              LIMIT ?
            `).bind(current_month, 'increased', limit).all(),

            env.DB.prepare(`
              SELECT security_name, cusip, security_ticker,
                asset_cat, fund_count, total_weight,
                avg_weight, total_change
              FROM universe_changes_monthly
              WHERE current_month = ? AND change_type = ?
              ORDER BY total_change ASC
              LIMIT ?
            `).bind(current_month, 'decreased', limit).all(),

            env.DB.prepare(`
              SELECT
                COUNT(DISTINCT series_id) as etf_count,
                COUNT(*)                  as total_holdings
              FROM fund_holdings_monthly
              WHERE report_month = ?
                AND snapshot_status = 'complete'
            `).bind(current_month).first()
          ]);

        const universeResponseBody = {
          scope,
          current_month,
          previous_month,
          computed_at:      latest.computed_at,
          universe_stats:   stats,
          new_positions:    newPos.results      || [],
          exited_positions: exited.results      || [],
          top_increases:    increases.results   || [],
          top_decreases:    decreases.results   || []
        };

        if (params.get('meta') === 'fc') {
          const latestUniverseSnap = await env.DB.prepare(
            `SELECT MAX(filing_date) as filing_date FROM fund_snapshot_monthly WHERE report_month = ?`
          ).bind(current_month).first();
          universeResponseBody.meta = buildFcMeta(latestUniverseSnap?.filing_date ?? null, null, null);
        }

        return new Response(JSON.stringify(universeResponseBody), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // REMOVED 5 August 2026 (stale-route cleanup, MA-AUG-004): /api/phase-readiness
      // handler removed — confirmed no caller anywhere in the codebase, and confirmed
      // with the Founder it isn't used manually either. holdings-pipeline.js still
      // writes phase_readiness_cache into holdings_pipeline_state — that write logic
      // is untouched, deliberately out of scope here; it's just no longer readable
      // via this dead API route.

      if (url.pathname === '/api/13f-search') {
        const manager = (params.get('manager') || '').trim();
        if (!manager) return json({ error: 'manager required' }, 400, corsHeaders);

        // company_tickers.json only lists exchange-listed stocks — private hedge funds
        // (Coatue, Citadel, etc.) are not there. Use EDGAR EFTS which covers all 13F filers.
        const searchUrl =
          `https://efts.sec.gov/LATEST/search-index?q=%22${encodeURIComponent(manager)}%22&forms=13F-HR`;

        let eftsRes;
        try {
          eftsRes = await secFetch(searchUrl, secUa);
        } catch (e) {
          return json({ error: 'SEC EFTS search failed', detail: e.message }, 502, corsHeaders);
        }

        if (!eftsRes.ok) {
          const preview = await safeText(eftsRes);
          return json({ error: 'SEC EFTS search unavailable', status: eftsRes.status, preview: preview.slice(0, 180) }, 502, corsHeaders);
        }

        const eftsData = await eftsRes.json();
        const hits = (eftsData?.hits?.hits) || [];

        if (!hits.length) {
          return json({ error: 'manager_not_found', manager }, 404, corsHeaders);
        }

        // Deduplicate by CIK — return the first distinct filer.
        // EFTS _source shape: { ciks: ["0001135730"], display_names: ["COATUE MANAGEMENT LLC  (CIK ...)"] }
        const seen = new Set();
        const candidates = [];
        for (const hit of hits) {
          const src = hit?._source || {};
          const rawCik = (Array.isArray(src.ciks) ? src.ciks[0] : null) || '';
          const cikNum = parseInt(rawCik, 10);
          if (!cikNum || !Number.isFinite(cikNum) || seen.has(cikNum)) continue;
          seen.add(cikNum);
          // strip the " (CIK XXXXXXXXXX)" suffix from display_names if present
          const rawName = (Array.isArray(src.display_names) ? src.display_names[0] : '') || manager;
          const cleanName = rawName.replace(/\s*\(CIK\s+\d+\)\s*$/i, '').trim() || manager;
          candidates.push({
            cik:  String(cikNum).padStart(10, '0'),
            name: cleanName
          });
        }

        if (!candidates.length) {
          return json({ error: 'manager_not_found', manager }, 404, corsHeaders);
        }

        const top = candidates[0];
        return json({
          manager_query: manager,
          cik:           top.cik,
          name:          top.name,
          ticker:        null,
          alternatives:  candidates.slice(1, 5)
        }, 200, corsHeaders);
      }

      if (url.pathname === '/api/13f-filings') {
        const raw = (params.get('cik') || '').trim();
        if (!/^[0-9]{1,10}$/.test(raw)) return json({ error: 'invalid_cik' }, 400, corsHeaders);
        const cik10 = String(Math.trunc(Number(raw))).padStart(10, '0');
        const subUrl = `https://data.sec.gov/submissions/CIK${cik10}.json`;
        const res = await secFetch(subUrl, secUa);
        if (!res.ok) {
          const preview = await safeText(res);
          return json({ error: 'SEC submissions unavailable', status: res.status, preview: preview.slice(0, 180) }, 502, corsHeaders);
        }
        const submissions = await res.json();
        const allFilings = normalizeRecentFilings(submissions, String(Math.trunc(Number(raw))), 50);
        const filings = allFilings.filter(f => f.form === '13F-HR');
        return json({
          cik: cik10,
          name: submissions.name || null,
          filings,
          provider: 'SEC-EDGAR',
          lastUpdated: new Date().toISOString()
        }, 200, corsHeaders);
      }

      if (etfholdings) {
        return await handleEtfHoldings(etfholdings, env, ctx, corsHeaders);
      }

      if (etfprospectus) {
        return await handleEtfProspectus(etfprospectus, env, ctx, corsHeaders);
      }

      // REMOVED 5 August 2026 (stale-route cleanup, MA-AUG-004): the secfilings
      // param/handler removed — SEC filing fetching now goes through the dedicated
      // meridian-filings Worker (ma-13f.js/ma-entities.js's WORKER_FILINGS_URL), not
      // this one. Confirmed no caller anywhere in the codebase, and confirmed with
      // the Founder it isn't used manually either. handleSecFilings() and
      // fetchSecTickerRegistry() below are removed too since this was their only
      // caller.

      if (dcf) {
        if (!env.FMP_API_KEY) {
          return json({ error: "FMP_API_KEY not configured" }, 500, corsHeaders);
        }

        const allowedSymbols = new Set([
          "AAPL","TSLA","AMZN","MSFT","NVDA","GOOGL","META","NFLX","JPM","V","BAC","PYPL","DIS","T","PFE","COST",
          "INTC","KO","TGT","NKE","SPY","BA","BABA","XOM","WMT","GE","CSCO","VZ","JNJ","CVX","PLTR","SQ","SHOP",
          "SBUX","SOFI","HOOD","RBLX","SNAP","AMD","UBER","FDX","ABBV","ETSY","MRNA","LMT","GM","F","LCID","CCL",
          "DAL","UAL","AAL","TSM","SONY","ET","MRO","COIN","RIVN","RIOT","CPRX","VWO","SPYG","NOK","ROKU","VIAC",
          "ATVI","BIDU","DOCU","ZM","PINS","TLRY","WBA","MGM","NIO","C","GS","WFC","ADBE","PEP","UNH","CARR","HCA",
          "TWTR","BILI","SIRI","FUBO","RKT"
        ]);

        const sym = dcf.toUpperCase().trim();
        if (!allowedSymbols.has(sym)) {
          return json({ error: "Symbol not supported on current FMP plan", symbol: sym }, 400, corsHeaders);
        }

        const apiKey = env.FMP_API_KEY;

        // Batch 5: Check edge cache before firing 8 FMP calls
        const _dcfCkRead = new Request(`https://meridian-cache/dcf/${CACHE_VERSION}/${sym}`, { method: 'GET' });
        const _dcfCkReadResult = await caches.default.match(_dcfCkRead);
        if (_dcfCkReadResult) {
          const cachedBody = await _dcfCkReadResult.text();
          return new Response(cachedBody, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }

        const profileUrl = `https://financialmodelingprep.com/stable/profile?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const quoteUrl = `https://financialmodelingprep.com/stable/quote?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const incomeUrl = `https://financialmodelingprep.com/stable/income-statement?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const balanceUrl = `https://financialmodelingprep.com/stable/balance-sheet-statement?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const cashFlowUrl = `https://financialmodelingprep.com/stable/cash-flow-statement?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const dcfUrl = `https://financialmodelingprep.com/api/v3/discounted-cash-flow/${encodeURIComponent(sym)}?apikey=${encodeURIComponent(apiKey)}`;
        const keyMetricsTtmUrl = `https://financialmodelingprep.com/stable/key-metrics-ttm?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const sharesFloatUrl = `https://financialmodelingprep.com/stable/shares-float-all?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;

        const responses = await Promise.all([
          fetch(profileUrl),
          fetch(quoteUrl),
          fetch(incomeUrl),
          fetch(balanceUrl),
          fetch(cashFlowUrl),
          fetch(dcfUrl),
          fetch(keyMetricsTtmUrl),
          fetch(sharesFloatUrl)
        ]);

        const [
          profileJson,
          quoteJson,
          incomeJson,
          balanceJson,
          cashFlowJson,
          dcfJson,
          keyMetricsTtmJson,
          sharesFloatJson,
        ] = await Promise.all(responses.map(r => safeJson(r)));

        const p = first(profileJson);
        const q = first(quoteJson);
        const i = first(incomeJson);
        const b = first(balanceJson);
        const c = first(cashFlowJson);
        const d = first(dcfJson);
        const kt = first(keyMetricsTtmJson);

        const sfa = Array.isArray(sharesFloatJson)
          ? sharesFloatJson.find(row => String(row?.symbol || "").toUpperCase() === sym)
          : null;

        const allEmpty =
          !p && !q && !i && !b && !c && !d && !kt && !sfa;

        if (allEmpty) {
          return json({
            error: "Upstream FMP returned no usable data. Daily API quota may be exceeded.",
            symbol: sym
          }, 503, corsHeaders);
        }

        const currentPrice = pickNum(q?.price, d?.price);

        const sfaOutstanding = pickNum(
          sfa?.outstandingShares,
          sfa?.sharesOutstanding
        );

        const sharesOutstanding = pickNum(
          sfaOutstanding,
          q?.sharesOutstanding,
          p?.sharesOutstanding,
          kt?.sharesOutstandingTTM,
          kt?.sharesOutstanding,
          d?.sharesOutstanding
        );

        let marketCap = null;
        if (currentPrice && sharesOutstanding) {
          marketCap = currentPrice * sharesOutstanding;
        } else {
          marketCap = pickNum(q?.marketCap, p?.mktCap);
        }

        let revenue = pickNum(
          i?.revenue,
          kt?.revenueTTM,
          kt?.totalRevenueTTM
        );

        if (revenue === null) {
          const evToRev = pickNum(
            kt?.enterpriseValueOverRevenueTTM,
            kt?.evToRevenueTTM,
            d?.enterpriseValueOverRevenue
          );
          const enterpriseValue = pickNum(
            kt?.enterpriseValue,
            marketCap
          );
          if (evToRev && enterpriseValue) {
            revenue = enterpriseValue / evToRev;
          }
        }

        const ebitda = num(i?.ebitda);
        const ebit = num(i?.operatingIncome);
        const depreciation = num(c?.depreciationAndAmortization);
        const capex = Math.abs(num(c?.capitalExpenditure) || 0);
        const operatingCashFlow = num(c?.operatingCashFlow);

        const cashAndShortTermInvestments = pickNum(
          b?.cashAndShortTermInvestments,
          b?.cashAndCashEquivalents,
          b?.cash
        );
        const receivables = pickNum(
          b?.netReceivables,
          b?.accountsReceivables,
          b?.receivables
        );
        const inventories = pickNum(b?.inventory, b?.inventories);
        const payables = pickNum(b?.accountPayables, b?.payables);
        const totalDebt = pickNum(b?.totalDebt, b?.longTermDebt);

        const out = {
          symbol: sym,
          name: pick(p?.companyName, p?.name, sym),
          currentPrice,
          marketCap,
          sharesOutstanding,
          sharesSource: sfa ? `shares-float-all:${sfa.symbol}` : "quote/profile/metrics",
          sharesDate: sfa?.date || null,
          revenue,
          fmpDCF: pickNum(d?.dcf, d?.DCF),
          assumptions: {
            revenueGrowthPct: 10.94,
            ebitdaPct: revenue ? ((ebitda / revenue) * 100) : null,
            depreciationAndAmortizationPct: revenue ? ((depreciation / revenue) * 100) : null,
            cashAndShortTermInvestmentsPct: revenue ? ((cashAndShortTermInvestments / revenue) * 100) : null,
            receivablesPct: revenue ? ((receivables / revenue) * 100) : null,
            inventoriesPct: revenue ? ((inventories / revenue) * 100) : null,
            payablePct: revenue ? ((payables / revenue) * 100) : null,
            ebitPct: revenue ? ((ebit / revenue) * 100) : null,
            capitalExpenditurePct: revenue ? ((capex / revenue) * 100) : null,
            operatingCashFlowPct: revenue ? ((operatingCashFlow / revenue) * 100) : null,
            taxRate: 15.00,
            longTermGrowthRate: 2.5,
            costOfDebt: 3.64,
            costOfEquity: 9.51,
            marketRiskPremium: 4.72,
            beta: pickNum(q?.beta, p?.beta, 1),
            riskFreeRate: 3.64,
            totalDebt: totalDebt || 0,
            cash: cashAndShortTermInvestments || 0
          },
          provider: "FMP",
          lastUpdated: new Date().toISOString()
        };
        // Batch 5: cache DCF data for 30 minutes (financial statements rarely change intraday)
        const dcfResponse = new Response(JSON.stringify(out), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "s-maxage=1800" }
        });
        const dcfCacheKey = new Request(`https://meridian-cache/dcf/${CACHE_VERSION}/${sym}`, { method: 'GET' });
        if (ctx && ctx.waitUntil) ctx.waitUntil(caches.default.put(dcfCacheKey, dcfResponse.clone()));
        return dcfResponse;
      }

      if (fundsymbol) {
        if (!env.FMP_API_KEY) {
          return json({ error: "FMP_API_KEY not configured" }, 500, corsHeaders);
        }

        const sym = fundsymbol.toUpperCase().trim();
        const apiKey = env.FMP_API_KEY;

        // Batch 5: Check edge cache before firing 10 FMP calls
        const _fundCkRead = new Request(`https://meridian-cache/fundsymbol/${sym}`, { method: 'GET' });
        const _fundCkReadResult = await caches.default.match(_fundCkRead);
        if (_fundCkReadResult) {
          const cachedBody = await _fundCkReadResult.text();
          return new Response(cachedBody, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }

        const profileUrl = `https://financialmodelingprep.com/stable/profile?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const quoteUrl = `https://financialmodelingprep.com/stable/quote?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const ratiosTtmUrl = `https://financialmodelingprep.com/stable/ratios-ttm?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const keyMetricsTtmUrl = `https://financialmodelingprep.com/stable/key-metrics-ttm?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const ratiosUrl = `https://financialmodelingprep.com/stable/ratios?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const incomeUrl = `https://financialmodelingprep.com/stable/income-statement?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const balanceUrl = `https://financialmodelingprep.com/stable/balance-sheet-statement?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const priceTargetSummaryUrl = `https://financialmodelingprep.com/stable/price-target-summary?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const priceTargetConsensusUrl = `https://financialmodelingprep.com/stable/price-target-consensus?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;
        const gradesUrl = `https://financialmodelingprep.com/stable/grades?symbol=${encodeURIComponent(sym)}&apikey=${encodeURIComponent(apiKey)}`;

        const responses = await Promise.all([
          fetch(profileUrl),
          fetch(quoteUrl),
          fetch(ratiosTtmUrl),
          fetch(keyMetricsTtmUrl),
          fetch(ratiosUrl),
          fetch(incomeUrl),
          fetch(balanceUrl),
          fetch(priceTargetSummaryUrl),
          fetch(priceTargetConsensusUrl),
          fetch(gradesUrl)
        ]);

        const [
          profileJson,
          quoteJson,
          ratiosTtmJson,
          keyMetricsTtmJson,
          ratiosJson,
          incomeJson,
          balanceJson,
          priceTargetSummaryJson,
          priceTargetConsensusJson,
          gradesJson
        ] = await Promise.all(responses.map(r => safeJson(r)));

        const p = first(profileJson);
        const q = first(quoteJson);
        const rt = first(ratiosTtmJson);
        const kt = first(keyMetricsTtmJson);
        const r = first(ratiosJson);
        const i = first(incomeJson);
        const b = first(balanceJson);
        const ts = first(priceTargetSummaryJson);
        const tc = first(priceTargetConsensusJson);
        const grades = Array.isArray(gradesJson) ? gradesJson : (gradesJson ? [gradesJson] : []);

        if (!p && !q && !rt && !kt && !r && !i && !b && !ts && !tc && !grades.length) {
          return json({ error: "No data returned from FMP", symbol: sym }, 404, corsHeaders);
        }

        const gradeBuckets = bucketGrades(grades.slice(0, 50));
        const derivedRec = deriveRecommendation(gradeBuckets);

        const out = {
          symbol: pick(p?.symbol, q?.symbol, i?.symbol, sym),
          name: pick(p?.companyName, p?.name, q?.name, sym),
          currency: pick(q?.currency, p?.currency, i?.reportedCurrency, "USD"),
          exchange: pick(q?.exchange, p?.exchangeShortName, p?.exchange, null),

          sector: pick(p?.sector, null),
          industry: pick(p?.industry, null),
          description: pick(p?.description, null),
          employees: num(p?.fullTimeEmployees),
          website: pick(p?.website, null),
          ceo: pick(p?.ceo, null),

          price: num(q?.price),
          pct: num(q?.changesPercentage),
          chg: num(q?.change),
          marketCap: pickNum(q?.marketCap, p?.mktCap),

          peTrailing: pickNum(
            rt?.priceToEarningsRatioTTM,
            rt?.priceToEarningsRatio,
            kt?.peRatioTTM,
            kt?.priceToEarningsRatioTTM,
            q?.pe,
            r?.priceToEarningsRatio
          ),
          peForward: pickNum(
            q?.forwardPE,
            q?.forwardPe,
            kt?.forwardPE,
            kt?.forwardPe,
            kt?.forwardPeRatio,
            rt?.forwardPE,
            rt?.forwardPe,
            rt?.forwardPeRatio,
            rt?.forwardPriceToEarningsRatio,
            rt?.priceToEarningsRatioTTM,
            q?.pe
          ),
          eps: pickNum(
            rt?.netIncomePerShareTTM,
            rt?.netIncomePerShare,
            kt?.netIncomePerShareTTM,
            kt?.netIncomePerShare,
            q?.eps
          ),
          epsForward: pickNum(
            q?.epsFuture,
            q?.epsForward,
            kt?.epsForward,
            kt?.forwardEps,
            rt?.epsForward,
            rt?.forwardEps
          ),
          priceToBook: pickNum(
            rt?.priceToBookRatioTTM,
            rt?.priceToBookRatio,
            kt?.priceToBookRatioTTM,
            kt?.pbRatioTTM,
            kt?.priceToBookRatio,
            r?.priceToBookRatio
          ),
          evToRevenue: pickNum(
            kt?.enterpriseValueOverRevenueTTM,
            rt?.evToRevenueTTM,
            (function() {
              const mCap = pickNum(q?.marketCap, p?.mktCap);
              const rev = pickNum(kt?.revenueTTM, i?.revenue);
              return (mCap && rev && rev !== 0) ? (mCap / rev).toFixed(2) : null;
            })()
          ),
          evToEbitda: pickNum(
            rt?.enterpriseValueOverEBITDATTM,
            rt?.evToEbitdaTTM,
            rt?.enterpriseValueMultipleTTM,
            rt?.enterpriseValueMultiple,
            kt?.enterpriseValueOverEBITDATTM,
            kt?.evToEbitdaTTM,
            kt?.enterpriseValueMultipleTTM,
            kt?.enterpriseValueMultiple,
            r?.enterpriseValueMultiple,
            r?.evToEbitdaTTM
          ),

          totalRevenue: pickNum(
            kt?.revenueTTM,
            kt?.totalRevenueTTM,
            i?.revenue
          ),
          revenueGrowth: pickNum(
            kt?.revenueGrowthTTM,
            rt?.revenueGrowthTTM,
            i?.revenueGrowth,
            kt?.revenuePerShareGrowthTTM,
            kt?.growthRevenueTTM,
            (p?.lastDiv > 0 ? 0 : null)
          ),
          grossMargins: pickNum(
            rt?.grossProfitMarginTTM,
            rt?.grossProfitMargin,
            r?.grossProfitMargin
          ),
          ebitdaMargins: pickNum(
            rt?.ebitdaMarginTTM,
            rt?.ebitdaMargin,
            r?.ebitdaMargin
          ),
          profitMargin: pickNum(
            rt?.netProfitMarginTTM,
            rt?.netProfitMargin,
            r?.netProfitMargin
          ),
          operatingMargins: pickNum(
            rt?.operatingProfitMarginTTM,
            rt?.operatingProfitMargin,
            r?.operatingProfitMargin,
            r?.ebitMargin
          ),

          roe: pickNum(
            kt?.roeTTM,
            kt?.returnOnEquityTTM,
            rt?.returnOnEquityTTM,
            r?.returnOnEquity,
            r?.returnOnEquityRatio
          ),
          roa: pickNum(
            kt?.roaTTM,
            kt?.returnOnAssetsTTM,
            rt?.returnOnAssetsTTM,
            r?.returnOnAssets,
            r?.returnOnAssetsRatio
          ),

          ebitda: pickNum(
            i?.ebitda,
            kt?.ebitdaTTM
          ),
          totalCash: pickNum(
            b?.cashAndCashEquivalents,
            b?.cash,
            b?.cashAndShortTermInvestments
          ),
          totalDebt: pickNum(
            b?.totalDebt,
            b?.netDebt,
            b?.longTermDebt
          ),

          debtToEquity: pickNum(
            rt?.debtToEquityRatioTTM,
            rt?.debtToEquityRatio,
            kt?.debtToEquityTTM,
            r?.debtToEquityRatio
          ),
          currentRatio: pickNum(
            rt?.currentRatioTTM,
            rt?.currentRatio,
            kt?.currentRatioTTM,
            r?.currentRatio
          ),
          quickRatio: pickNum(
            rt?.quickRatioTTM,
            rt?.quickRatio,
            kt?.quickRatioTTM,
            r?.quickRatio
          ),

          targetMean: (function() {
            const primary = pickNum(ts?.targetMean, tc?.targetMean, ts?.priceTargetAverage, tc?.priceTargetAverage);
            if (primary) return primary;
            if (Array.isArray(grades) && grades.length > 0) {
              const validGrades = grades.filter(g => num(g.priceTarget) > 0).slice(0, 10);
              if (validGrades.length > 0) {
                const sum = validGrades.reduce((acc, g) => acc + num(g.priceTarget), 0);
                return Number((sum / validGrades.length).toFixed(2));
              }
            }
            return null;
          })(),

          targetHigh: pickNum(ts?.targetHigh, tc?.targetHigh, ts?.priceTargetHigh),
          targetLow: pickNum(ts?.targetLow, tc?.targetLow, ts?.priceTargetLow),

          targetUpside: (function() {
            const mean = pickNum(ts?.targetMean, tc?.targetMean, ts?.priceTargetAverage);
            const recoveryMean = (Array.isArray(grades) && grades.length > 0)
              ? grades.filter(g => num(g.priceTarget) > 0)[0]?.priceTarget
              : null;
            const finalMean = mean || recoveryMean;
            const currentPrice = num(q?.price);
            return (finalMean && currentPrice) ? (finalMean / currentPrice) - 1 : null;
          })(),
          recommendation: pick(
            tc?.consensusRating,
            ts?.consensusRating,
            tc?.rating,
            ts?.rating,
            derivedRec
          ),
          analystCount: pickNum(
            tc?.numberOfAnalysts,
            tc?.analystCount,
            tc?.analysts,
            ts?.numberOfAnalysts,
            ts?.analystCount,
            grades.length || null
          ),

          strongBuy: gradeBuckets.strongBuy,
          buy: gradeBuckets.buy,
          hold: gradeBuckets.hold,
          sell: gradeBuckets.sell,
          strongSell: gradeBuckets.strongSell,

          week52High: pickNum(q?.yearHigh, q?.fiftyTwoWeekHigh),
          week52Low: pickNum(q?.yearLow, q?.fiftyTwoWeekLow),
          beta: pickNum(
            rt?.betaTTM,
            rt?.beta,
            kt?.beta,
            p?.beta
          ),
          dividend: pickNum(
            rt?.dividendYieldTTM,
            rt?.dividendYield,
            r?.dividendYield,
            q?.lastDividend,
            p?.lastDiv
          ),

          upgradeHistory: grades.slice(0, 20).map(g => ({
            epochGradeDate: g?.gradingDate
              ? new Date(g.gradingDate).getTime()
              : (g?.date ? new Date(g.date).getTime() : null),
            firm: pick(g?.gradingCompany, g?.company, g?.analystCompany, "Unknown"),
            toGrade: pick(g?.newGrade, g?.grade, g?.rating, ""),
            fromGrade: pick(g?.previousGrade, g?.oldGrade, ""),
            action: mapAction(g?.action, g?.newGrade, g?.previousGrade)
          })),

          provider: "FMP",
          lastUpdated: new Date().toISOString()
        };

        // Batch 5: cache fundsymbol response 30 min before returning
        const fundResponse = new Response(JSON.stringify(out), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 's-maxage=1800' }
        });
        const fundCacheKey = new Request('https://meridian-cache/fundsymbol/' + sym, { method: 'GET' });
        if (ctx && ctx.waitUntil) ctx.waitUntil(caches.default.put(fundCacheKey, fundResponse.clone()));
        return fundResponse;
      }

      // Batch 4: Quick profile route — 1 FMP call, cached 1 hour at edge
      const quickprofile = params.get("quickprofile");
      if (quickprofile) {
        if (!env.FMP_API_KEY) {
          return json({ error: "FMP_API_KEY not configured" }, 500, corsHeaders);
        }
        const qSym = quickprofile.toUpperCase().trim();
        if (!qSym || !/^[A-Z0-9.-]{1,12}$/.test(qSym)) {
          return json({ error: "Invalid symbol" }, 400, corsHeaders);
        }
        // Check edge cache first (keyed by symbol)
        const qpCacheKey = new Request(`https://meridian-cache/quickprofile/${qSym}`, { method: 'GET' });
        const qpCached = await caches.default.match(qpCacheKey);
        if (qpCached) {
          const body = await qpCached.text();
          return new Response(body, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        }
        // Fire single FMP profile call
        const profileUrl = `https://financialmodelingprep.com/stable/profile?symbol=${encodeURIComponent(qSym)}&apikey=${encodeURIComponent(env.FMP_API_KEY)}`;
        const profRes = await fetch(profileUrl);
        const profData = await safeJson(profRes);
        const p = Array.isArray(profData) ? profData[0] : (profData || null);
        const out = {
          symbol: qSym,
          name: p?.companyName || p?.name || null,
          sector: p?.sector || null,
          industry: p?.industry || null,
          exchange: p?.exchangeShortName || p?.exchange || null,
          description: p?.description || null,
          employees: p?.fullTimeEmployees ? Number(p.fullTimeEmployees) : null,
          website: p?.website || null,
          ceo: p?.ceo || null,
          country: p?.country || null,
          ipoDate: p?.ipoDate || null,
          provider: "FMP"
        };
        const qpResponse = new Response(JSON.stringify(out), {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "s-maxage=3600" }
        });
        if (ctx && ctx.waitUntil) ctx.waitUntil(caches.default.put(qpCacheKey, qpResponse.clone()));
        return qpResponse;
      }

      // Batch 2: Dividend calendar route — 1 FMP call, cached 24h at edge
      const ipos = params.get("ipos");
      if (ipos) {
        const apiKey = (env.FMP_API_KEY || "").trim();
        if (!apiKey || apiKey === "undefined") {
          return json({ error: "FMP_API_KEY not configured" }, 500, corsHeaders);
        }
        // Hits the stable endpoint requested by user
        const ipoUrl = `https://financialmodelingprep.com/stable/ipos-calendar?apikey=${apiKey}`;
        const res = await cachedFmpJson(ipoUrl, ctx, 86400); // 24h cache
        const data = await safeJson(res);
        return json(Array.isArray(data) ? data : [], res.status, corsHeaders);
      }

      if (search) {
        const targetUrl = `https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(search)}&lang=en-US&region=US`;
        return await proxyText(targetUrl, corsHeaders, ctx);
      }

      if (symbol) {
        const targetUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=1d&interval=5m`;
        return await proxyText(targetUrl, corsHeaders, ctx);
      }

      // REMOVED 5 August 2026 (stale-route cleanup, MA-AUG-004): the directUrl
      // generic passthrough (params.get("url")) removed — confirmed no caller
      // anywhere in the codebase (the frontend's equivalent generic-URL passthrough
      // now goes through the dedicated meridian-filings Worker's /api/filing-doc,
      // not this one), and confirmed with the Founder it isn't used manually
      // either. proxyText()/secProxyText() are untouched — still used by the
      // search/symbol routes above.
      //
      // RESTORED 9 August 2026 (regression fix — see PFETCH_ALLOWED_HOSTS comment
      // at top of file): the "confirmed no caller anywhere in the codebase" check
      // above missed pfetch() in index.html's inline <script> block. Re-added as a
      // hostname-gated route, not the old open passthrough.
      const directUrl = params.get("url");
      if (directUrl) {
        let parsedDirectUrl;
        try {
          parsedDirectUrl = new URL(directUrl);
        } catch (e) {
          return new Response("Invalid URL", { status: 400, headers: corsHeaders });
        }
        if (!PFETCH_ALLOWED_HOSTS.includes(parsedDirectUrl.hostname)) {
          return new Response(JSON.stringify({ error: true, status: 403, type: 'hostname_not_allowed' }), {
            status: 403, headers: { 'Content-Type': 'application/json', ...corsHeaders }
          });
        }
        return await proxyText(directUrl, corsHeaders, ctx);
      }

      return new Response("Not Found", { status: 404, headers: corsHeaders });

    } catch (err) {
      return new Response(err.message, { status: 500, headers: corsHeaders });
    }
  }
};

// ── SEC-specific proxyText — always sends correct SEC User-Agent ──
async function secProxyText(targetUrl, secUa, corsHeaders) {
  const response = await secFetch(targetUrl, secUa);
  const data = await response.text();
  const contentType = response.headers.get("Content-Type") || "application/json";
  return new Response(data, {
    status: response.status,
    headers: { ...corsHeaders, "Content-Type": contentType }
  });
}

// REMOVED 5 August 2026 (stale-route cleanup, MA-AUG-004): handleSecFilings(),
// fetchSecTickerRegistry(), and findCikFromTickerMap() removed — all three were
// only reachable via the now-removed secfilings route (see above). secFetch(),
// normalizeRecentFilings(), and safeText() below are untouched — still shared
// by the active /api/13f-search and /api/13f-filings routes.

async function secFetch(url, userAgent) {
  const ua = userAgent || "MeridianAtlas contact@meridianatlas.com";
  return fetch(url, {
    headers: {
      "User-Agent": ua,
      "Accept": "*/*",
      "Accept-Language": "en-US,en;q=0.9",
      "Cache-Control": "no-cache",
      "Pragma": "no-cache"
    }
  });
}

async function safeText(res) {
  try {
    return await res.text();
  } catch {
    return "";
  }
}

function findCikFromTickerMapByName(mapJson, managerUpper) {
  if (!mapJson || typeof mapJson !== 'object') return null;
  const entries = Array.isArray(mapJson) ? mapJson : Object.values(mapJson);
  for (const row of entries) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    if (String(row.title || row.name || '').toUpperCase().includes(managerUpper)) {
      const cik = Number(row.cik_str != null ? row.cik_str : row.cik);
      if (!Number.isFinite(cik)) continue;
      return { cik, name: String(row.title || row.name || ''), ticker: row.ticker || null };
    }
  }
  return null;
}

function normalizeRecentFilings(submissions, numericCikStr, limit) {
  const recent = submissions && submissions.filings && submissions.filings.recent;
  if (!recent || typeof recent !== "object") return [];

  const accessionNumber = Array.isArray(recent.accessionNumber) ? recent.accessionNumber : [];
  const form = Array.isArray(recent.form) ? recent.form : [];
  const filingDate = Array.isArray(recent.filingDate) ? recent.filingDate : [];
  const reportDate = Array.isArray(recent.reportDate) ? recent.reportDate : [];
  const primaryDocument = Array.isArray(recent.primaryDocument) ? recent.primaryDocument : [];
  const primaryDocDescription = Array.isArray(recent.primaryDocDescription)
    ? recent.primaryDocDescription
    : [];

  const n = Math.max(accessionNumber.length, form.length);
  const out = [];
  const cap = Math.min(limit || 30, 50);

  for (let i = 0; i < n && out.length < cap; i++) {
    const acc = accessionNumber[i];
    const frm = form[i] != null ? String(form[i]) : "";
    if (!acc && !frm) continue;

    const accClean = String(acc || "").replace(/-/g, "");
    const prim = primaryDocument[i] ? String(primaryDocument[i]) : "";

    let link = null;
    if (accClean && prim) {
      link = `https://www.sec.gov/Archives/edgar/data/${numericCikStr}/${accClean}/${prim}`;
    } else if (acc) {
      link = `https://www.sec.gov/cgi-bin/viewer?action=view&cik=${encodeURIComponent(
        numericCikStr
      )}&accession_number=${encodeURIComponent(String(acc))}&xbrl_type=v`;
    }

    out.push({
      form: frm || "—",
      filingDate: filingDate[i] != null ? String(filingDate[i]) : "",
      reportDate: reportDate[i] != null ? String(reportDate[i]) : "",
      accessionNumber: acc != null ? String(acc) : "",
      primaryDocument: prim,
      primaryDocDescription:
        primaryDocDescription[i] != null ? String(primaryDocDescription[i]) : "",
      link:
        link ||
        `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${encodeURIComponent(
          numericCikStr
        )}&owner=exclude&count=40`
    });
  }

  return out;
}

async function proxyText(targetUrl, corsHeaders, ctx) {
  const isYahoo = targetUrl.includes("yahoo.com");

  let parsedUrl;
  try { 
    parsedUrl = new URL(targetUrl); 
  } catch(e) { 
    return new Response("Invalid URL", {status:400, headers:corsHeaders}); 
  }

  if (isYahoo) {
    const allowedHosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com', 'finance.yahoo.com', 'feeds.finance.yahoo.com', 'news.yahoo.com'];
    if (!allowedHosts.includes(parsedUrl.hostname)) {
      return new Response(JSON.stringify({ error: true, status: 403, type: 'hostname_not_allowed' }), { 
        status: 403, headers: { 'Content-Type': 'application/json', ...corsHeaders } 
      });
    }

    const cache = caches.default;
    const cacheKey = new Request(parsedUrl.toString(), { method: 'GET' });
    let response = await cache.match(cacheKey);

    if (!response) {
      try {
        const headers = {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/json"
        };
        // Intentionally omitting Origin and Referer for Yahoo to avoid rate-limit tracking
        response = await fetch(parsedUrl, { headers });

        if (!response.ok) {
          return new Response(JSON.stringify({ error: true, status: response.status }), {
            status: response.status,
            headers: { 'Content-Type': 'application/json', ...corsHeaders }
          });
        }

        response = new Response(response.body, response);
        response.headers.set('Cache-Control', 's-maxage=60'); // 60-second edge cache
        for (const [k, v] of Object.entries(corsHeaders)) {
          response.headers.set(k, v);
        }
        
        if (ctx && ctx.waitUntil) {
          ctx.waitUntil(cache.put(cacheKey, response.clone()));
        }
      } catch (err) {
        return new Response(JSON.stringify({ error: true, status: 502, type: 'proxy_fetch_failed' }), {
          status: 502,
          headers: { 'Content-Type': 'application/json', ...corsHeaders }
        });
      }
    } else {
      // Return cached response with CORS headers
      response = new Response(response.body, response);
      for (const [k, v] of Object.entries(corsHeaders)) {
        response.headers.set(k, v);
      }
    }

    return response;
  }

  // FMP or other non-Yahoo URLs
  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
    "Accept": "text/html,application/json"
  };

  const response = await fetch(targetUrl, { headers });
  const data = await response.text();
  const contentType = response.headers.get("Content-Type") || "text/plain";

  return new Response(data, {
    status: response.status,
    headers: { ...corsHeaders, "Content-Type": contentType }
  });
}

// Batch 5: Reusable edge-cache wrapper for FMP routes
async function cachedFmpJson(url, ctx, ttlSeconds = 1800) {
  const cache = caches.default;
  const cacheKey = new Request(url, { method: 'GET' });
  let cached = await cache.match(cacheKey);
  if (cached) return cached;

  const res = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept": "application/json"
    }
  });
  if (!res.ok) return res; // pass through errors uncached

  const response = new Response(res.body, res);
  response.headers.set('Cache-Control', `s-maxage=${ttlSeconds}`);
  if (ctx && ctx.waitUntil) ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

async function safeJson(resp) {
  try {
    return await resp.json();
  } catch {
    return null;
  }
}

function first(v) {
  if (Array.isArray(v)) return v[0] || null;
  return v || null;
}

function json(obj, status, corsHeaders) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" }
  });
}

// A4: data freshness — current (≤90d), aging (91–180d), stale (181d+)
function _dataFreshness(filingDateStr) {
  if (!filingDateStr) return 'stale';
  const diff = Math.floor((Date.now() - new Date(filingDateStr).getTime()) / 86400000);
  if (diff <= 90)  return 'current';
  if (diff <= 180) return 'aging';
  return 'stale';
}

function num(v) {
  if (v === null || v === undefined || v === "" || v === "None") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function pick(...vals) {
  for (const v of vals) {
    if (v !== null && v !== undefined && v !== "") return v;
  }
  return null;
}

function pickNum(...vals) {
  for (const v of vals) {
    const n = num(v);
    if (n !== null) return n;
  }
  return null;
}

function normalizeGradeText(v) {
  return String(v || "").trim().toLowerCase();
}

function classifyGrade(v) {
  const s = normalizeGradeText(v);
  if (!s) return "hold";
  if (s.includes("strong buy")) return "strongBuy";
  if (s === "buy" || s.includes("overweight") || s.includes("outperform") || s.includes("accumulate")) return "buy";
  if (s.includes("hold") || s.includes("neutral") || s.includes("market perform") || s.includes("equal weight") || s.includes("sector perform")) return "hold";
  if (s.includes("underperform") || s === "sell" || s.includes("underweight") || s.includes("reduce")) return "sell";
  if (s.includes("strong sell")) return "strongSell";
  return "hold";
}

function bucketGrades(grades) {
  const out = { strongBuy: 0, buy: 0, hold: 0, sell: 0, strongSell: 0 };
  for (const g of grades) {
    const key = classifyGrade(g?.newGrade || g?.grade || g?.rating);
    out[key] += 1;
  }
  return out;
}

function deriveRecommendation(b) {
  const total = (b.strongBuy || 0) + (b.buy || 0) + (b.hold || 0) + (b.sell || 0) + (b.strongSell || 0);
  if (!total) return null;

  const score =
    ((b.strongBuy || 0) * 1 +
     (b.buy || 0) * 2 +
     (b.hold || 0) * 3 +
     (b.sell || 0) * 4 +
     (b.strongSell || 0) * 5) / total;

  if (score < 1.5) return "STRONG BUY";
  if (score < 2.5) return "BUY";
  if (score < 3.5) return "HOLD";
  if (score < 4.5) return "SELL";
  return "STRONG SELL";
}

function mapAction(action, newGrade, previousGrade) {
  const a = normalizeGradeText(action);
  const ng = normalizeGradeText(newGrade);
  const pg = normalizeGradeText(previousGrade);

  if (a.includes("upgrade")) return "UP";
  if (a.includes("downgrade")) return "DOWN";
  if (a.includes("init")) return "INIT";
  if (a.includes("reiterate") || a.includes("maintain")) return "MAIN";

  if (pg && ng) {
    const order = {
      "strong buy": 1,
      "buy": 2,
      "overweight": 2,
      "outperform": 2,
      "accumulate": 2,
      "hold": 3,
      "neutral": 3,
      "market perform": 3,
      "equal weight": 3,
      "sell": 4,
      "underperform": 4,
      "underweight": 4,
      "strong sell": 5
    };

    const pScore = order[pg] ?? 3;
    const nScore = order[ng] ?? 3;

    if (nScore < pScore) return "UP";
    if (nScore > pScore) return "DOWN";
    return "MAIN";
  }

  return "MAIN";
}

// ── NEW: ETF Holdings Integration Helpers ──

// handleEtfList removed — /api/etf-list now queries D1 directly (Phase 0 migration)

async function handleEtfHoldings(ticker, env, ctx, corsHeaders) {
  const symbol = ticker.toUpperCase().trim();

  const etfRow = await env.DB.prepare(
    `SELECT ticker, name, cik, series_id, has_nport FROM etf_master WHERE ticker = ?`
  ).bind(symbol).first();

  if (!etfRow) {
    return json({ error: "UNKNOWN_ETF", message: "ETF not found." }, 404, corsHeaders);
  }

  if (!etfRow.has_nport || etfRow.series_id === null) {
    return json({ error: "NO_NPORT", message: "This ETF does not file Form N-PORT." }, 400, corsHeaders);
  }

  const cache = caches.default;
  const cacheKey = new Request(`https://meridian-cache/etf-holdings/${CACHE_VERSION}/${symbol}`, { method: 'GET' });
  let cachedResponse = await cache.match(cacheKey);
  if (cachedResponse) {
    return new Response(cachedResponse.body, {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }

  const secUa = (env && env.SEC_USER_AGENT) || "MeridianAtlas contact@meridianatlas.com";

  try {
    // Step 1 — Discover the latest NPORT-P filing via EFTS full-text search
    const eftsUrl = `https://efts.sec.gov/LATEST/search-index?q=%22${etfRow.series_id}%22&forms=NPORT-P&dateRange=custom&startdt=2020-01-01`;
    const searchRes = await fetch(eftsUrl, {
      headers: {
        "User-Agent": secUa,
        "Accept": "application/json"
      }
    });

    if (!searchRes.ok) {
      return json({
        error: "FETCH_ERROR",
        message: `SEC EFTS search failed with HTTP ${searchRes.status}`,
        details: `series_id: ${etfRow.series_id}`
      }, 502, corsHeaders);
    }

    const searchData = await searchRes.json();
    const hits = searchData?.hits?.hits;
    if (!hits || hits.length === 0) {
      return json({
        error: "FETCH_ERROR",
        message: "No N-PORT filings found for this ETF.",
        details: `EFTS returned zero hits for series_id ${etfRow.series_id}`
      }, 502, corsHeaders);
    }

    hits.sort((a, b) => new Date(b._source.file_date) - new Date(a._source.file_date));

    const latest = hits[0];
    const adsh = latest._source.adsh;
    const periodEnding = latest._source.period_ending || latest._source.period || "Unknown";
    const fileDate = latest._source.file_date || "Unknown";

    if (!adsh) {
      return json({
        error: "FETCH_ERROR",
        message: "Latest NPORT-P hit is missing accession number.",
        details: `series_id: ${etfRow.series_id}`
      }, 502, corsHeaders);
    }

    const strippedAdsh = adsh.replace(/-/g, "");

    // Step 2 — Fetch primary_doc.xml for this accession.
    // Use the registrant CIK from the EFTS response — always matches the EDGAR archive directory.
    const filerCik = parseInt(latest._source.ciks[0], 10).toString();
    const xmlUrl = `https://www.sec.gov/Archives/edgar/data/${filerCik}/${strippedAdsh}/primary_doc.xml`;
    const xmlRes = await fetch(xmlUrl, {
      headers: { "User-Agent": secUa, "Accept": "application/xml, text/xml" }
    });

    if (!xmlRes.ok) {
      return json({
        error: "FETCH_ERROR",
        message: `SEC XML fetch failed with HTTP ${xmlRes.status}`,
        details: `URL: ${xmlUrl}`
      }, 502, corsHeaders);
    }

    const xmlText = await xmlRes.text();
    const { holdings, fundInfo, sectorBreakdown } = parseNPortXML(xmlText, symbol);

    if (holdings.length === 0) {
      return json({
        error: "FETCH_ERROR",
        message: "Parsed 0 holdings from N-PORT XML.",
        details: "XML parsing succeeded but no <invstOrSec> elements were extracted."
      }, 502, corsHeaders);
    }

    holdings.sort((a, b) => b.weight_pct - a.weight_pct);

    const resultObj = {
      ticker: symbol,
      name: etfRow.name,
      period_ending: periodEnding,
      file_date: fileDate,
      holdings,
      fundInfo,
      sectorBreakdown
    };

    const outResponse = new Response(JSON.stringify(resultObj), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "s-maxage=86400"
      }
    });

    if (ctx && ctx.waitUntil) {
      ctx.waitUntil(cache.put(cacheKey, outResponse.clone()));
    }

    return outResponse;
  } catch (err) {
    return json({
      error: "FETCH_ERROR",
      message: "An unexpected error occurred while fetching holdings.",
      details: err.message
    }, 502, corsHeaders);
  }
}

async function handleEtfProspectus(ticker, env, ctx, corsHeaders) {
  const symbol = ticker.toUpperCase().trim();

  const etfRow = await env.DB.prepare(
    `SELECT ticker, cik FROM etf_master WHERE ticker = ?`
  ).bind(symbol).first();

  if (!etfRow || !etfRow.cik) {
    return json({ url: null }, 200, corsHeaders);
  }

  const cache = caches.default;
  const cacheKey = new Request(`https://meridian-cache/etf-prospectus/${CACHE_VERSION}/${symbol}`, { method: 'GET' });
  let cachedResponse = await cache.match(cacheKey);
  if (cachedResponse) {
    return new Response(cachedResponse.body, {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }

  const secUa = (env && env.SEC_USER_AGENT) || "MeridianAtlas contact@meridianatlas.com";

  try {
    const cik = etfRow.cik;
    const paddedCik = cik.replace(/^0+/, "").padStart(10, "0");
    const subUrl = `https://data.sec.gov/submissions/CIK${paddedCik}.json`;
    
    const searchRes = await fetch(subUrl, {
      headers: {
        "User-Agent": secUa,
        "Accept": "application/json"
      }
    });

    if (!searchRes.ok) {
      return json({ url: null }, 200, corsHeaders);
    }

    const searchData = await searchRes.json();
    const recent = searchData?.filings?.recent;
    if (!recent || !Array.isArray(recent.form)) {
      return json({ url: null }, 200, corsHeaders);
    }

    const idx = recent.form.indexOf("485BPOS");
    if (idx === -1) {
      return json({ url: null }, 200, corsHeaders);
    }

    const accessionNumber = recent.accessionNumber[idx];
    const primaryDocument = recent.primaryDocument[idx];

    if (!accessionNumber || !primaryDocument) {
      return json({ url: null }, 200, corsHeaders);
    }

    const accessionNoDashes = accessionNumber.replace(/-/g, "");
    const strippedCik = cik.replace(/^0+/, "");
    const url = `https://www.sec.gov/Archives/edgar/data/${strippedCik}/${accessionNoDashes}/${primaryDocument}`;

    const resultObj = { url };
    const outResponse = new Response(JSON.stringify(resultObj), {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Cache-Control": "public, s-maxage=604800"
      }
    });

    if (ctx && ctx.waitUntil) {
      ctx.waitUntil(cache.put(cacheKey, outResponse.clone()));
    }

    return outResponse;
  } catch (err) {
    return json({ url: null }, 200, corsHeaders);
  }
}

function parseNPortXML(xmlText, symbol) {
  const holdings = [];
  const regexInvstOrSec = /<(?:\w+:)?invstOrSec(?:\s+[^>]*)?>([\s\S]*?)<\/ Maryland-Port \/? invstOrSec>|<(?:\w+:)?invstOrSec(?:\s+[^>]*)?>([\s\S]*?)<\/(?:\w+:)?invstOrSec>/gi;
  const regexInvstOrSecClean = /<(?:\w+:)?invstOrSec(?:\s+[^>]*)?>([\s\S]*?)<\/(?:\w+:)?invstOrSec>/gi;

  const getTagValue = (block, tagName) => {
    // Highly robust backslash-free regex constructors to prevent transpiler/minification escaping issues.
    // [a-zA-Z0-9_-] matches word characters and hyphens for optional namespace prefixes like "nport:"
    // [ \t\r\n] matches tag whitespaces
    // [^] matches any character including newlines (safer replacement for [\s\S])
    const rx = new RegExp("<(?:[a-zA-Z0-9_-]+:)?" + tagName + "([ \\t\\r\\n]+[^>]*)?>([^]*?)</(?:[a-zA-Z0-9_-]+:)?" + tagName + ">", "i");
    const m = block.match(rx);
    if (m) {
      const inner = m[2].trim();
      if (inner) return inner;
      const attrMatch = m[1] && m[1].match(/value\s*=\s*["']([^"']+)["']/i);
      if (attrMatch) return attrMatch[1];
      return "";
    }

    const rxSelf = new RegExp("<(?:[a-zA-Z0-9_-]+:)?" + tagName + "([ \\t\\r\\n]+[^>]*?)/?>", "i");
    const mSelf = block.match(rxSelf);
    if (mSelf && mSelf[1]) {
      const attrMatch = mSelf[1].match(/value\s*=\s*["']([^"']+)["']/i);
      if (attrMatch) return attrMatch[1];
    }

    return null;
  };

  const decodeHTMLEntities = (str) => {
    if (!str) return "";
    return str
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#039;/g, "'");
  };

  // Feature 1: Extract fundInfo from <genInfo> block (supporting namespace prefixes and optional attributes)
  const genInfoMatch = xmlText.match(/<(?:\w+:)?genInfo(?:\s+[^>]*)?>([\s\S]*?)<\/(?:\w+:)?genInfo>/i);
  const genInfoBlock = genInfoMatch ? genInfoMatch[1] : xmlText;

  // fundInfo block contains netAssets, navPerShr, shrOutstanding in real N-PORT XML
  const fundInfoMatch = xmlText.match(/<(?:\w+:)?fundInfo(?:\s+[^>]*)?>([\s\S]*?)<\/(?:\w+:)?fundInfo>/i);
  const fundInfoBlock = fundInfoMatch ? fundInfoMatch[1] : '';

  // Extract seriesLevelInfo block for lookup priority chain
  const seriesLevelInfoMatch = xmlText.match(/<(?:\w+:)?seriesLevelInfo(?:\s+[^>]*)?>([\s\S]*?)<\/(?:\w+:)?seriesLevelInfo>/i);
  const seriesLevelInfoBlock = seriesLevelInfoMatch ? seriesLevelInfoMatch[1] : '';

  // Extract all <classInfo> blocks from the XML
  const classInfoRegex = /<(?:\w+:)?classInfo(?:\s+[^>]*)?>([\s\S]*?)<\/(?:\w+:)?classInfo>/gi;
  const classInfoBlocks = [];
  let classMatch;
  while ((classMatch = classInfoRegex.exec(xmlText)) !== null) {
    classInfoBlocks.push(classMatch[1]);
  }

  // Find matching class block by ticker symbol, otherwise fallback to first classInfo block
  let matchedClassBlock = null;
  const firstClassBlock = classInfoBlocks[0] || null;

  if (symbol && classInfoBlocks.length > 0) {
    const upperSymbol = symbol.toUpperCase().trim();
    for (const block of classInfoBlocks) {
      const classTicker = getTagValue(block, "ticker");
      if (classTicker && classTicker.toUpperCase().trim() === upperSymbol) {
        matchedClassBlock = block;
        break;
      }
    }
  }

  const chosenClassBlock = matchedClassBlock || firstClassBlock;

  // Extract classId or classDesig to identify which class it is
  let classId = null;
  let classDesig = null;
  if (chosenClassBlock) {
    classId = getTagValue(chosenClassBlock, "classId");
    classDesig = getTagValue(chosenClassBlock, "classDesig");
  }

  const regName = decodeHTMLEntities(getTagValue(genInfoBlock, "regName") || "");
  const totAssetsStr = (fundInfoBlock ? getTagValue(fundInfoBlock, "totAssets") : null)
    ?? getTagValue(genInfoBlock, "totAssets");
  const totAssets = totAssetsStr ? parseFloat(totAssetsStr) : null;
  const netAssetsStr = (fundInfoBlock ? getTagValue(fundInfoBlock, "netAssets") : null)
    ?? getTagValue(genInfoBlock, "netAssets");
  const netAssets = netAssetsStr ? parseFloat(netAssetsStr) : null;

  // Helper search priority chain function for navPerShr and shrOutstanding
  const getFieldWithFallback = (fieldName) => {
    // 1. seriesLevelInfo block
    if (seriesLevelInfoBlock) {
      const val = getTagValue(seriesLevelInfoBlock, fieldName);
      if (val !== null && val !== "") return val;
    }
    // 2. Matching classInfo block by ticker symbol
    if (matchedClassBlock) {
      const val = getTagValue(matchedClassBlock, fieldName);
      if (val !== null && val !== "") return val;
    }
    // 3. First classInfo block (fallback for multi-class funds)
    if (firstClassBlock) {
      const val = getTagValue(firstClassBlock, fieldName);
      if (val !== null && val !== "") return val;
    }
    // 4. fundInfo block
    if (fundInfoBlock) {
      const val = getTagValue(fundInfoBlock, fieldName);
      if (val !== null && val !== "") return val;
    }
    // 5. genInfo block
    if (genInfoBlock) {
      const val = getTagValue(genInfoBlock, fieldName);
      if (val !== null && val !== "") return val;
    }
    // 6. Full XML document scan
    const fullXmlVal = getTagValue(xmlText, fieldName);
    if (fullXmlVal !== null && fullXmlVal !== "") return fullXmlVal;

    return null;
  };

  const navPerShrStr = getFieldWithFallback("navPerShr");
  const shrOutstandingStr = getFieldWithFallback("shrOutstanding");

  let navPerShr = (navPerShrStr !== null && !isNaN(parseFloat(navPerShrStr))) ? parseFloat(navPerShrStr) : null;
  let shrOutstanding = (shrOutstandingStr !== null && !isNaN(parseFloat(shrOutstandingStr))) ? parseFloat(shrOutstandingStr) : null;

  // Step 2 — Derive the missing value if only one is present and netAssets is available
  if (navPerShr && netAssets && !shrOutstanding) {
    shrOutstanding = netAssets / navPerShr;
  }
  if (shrOutstanding && netAssets && !navPerShr) {
    navPerShr = netAssets / shrOutstanding;
  }

  const repPdEnd = getTagValue(genInfoBlock, "repPdEnd") || "";

  const fundInfo = {
    regName,
    repPdEnd
  };
  if (totAssets !== null && !isNaN(totAssets)) {
    fundInfo.totAssets = totAssets;
  }
  if (netAssets !== null && !isNaN(netAssets)) {
    fundInfo.netAssets = netAssets;
  }
  if (navPerShr !== null && !isNaN(navPerShr)) {
    fundInfo.navPerShr = navPerShr;
  }
  if (shrOutstanding !== null && !isNaN(shrOutstanding)) {
    fundInfo.shrOutstanding = shrOutstanding;
  }

  let match;
  while ((match = regexInvstOrSecClean.exec(xmlText)) !== null) {
    const block = match[1];

    const rawName = getTagValue(block, "name") || getTagValue(block, "title");
    const name = decodeHTMLEntities(rawName || "Unknown Security");

    // Identifiers are nested inside <identifiers> block
    // ticker may not exist — many filers only provide ISIN or CUSIP
    const identifiersMatch = block.match(/<(?:[a-zA-Z0-9_-]+:)?identifiers(?:\s+[^>]*)?>([\s\S]*?)<\/(?:[a-zA-Z0-9_-]+:)?identifiers>/i);
    const identBlock = identifiersMatch ? identifiersMatch[1] : block;

    const ticker = getTagValue(identBlock, "ticker");
    const cusip = getTagValue(identBlock, "cusip") || getTagValue(block, "cusip");
    const isin = getTagValue(identBlock, "isin");

    const balanceStr = getTagValue(block, "balance");
    const valUSDStr = getTagValue(block, "valUSD");
    const pctValStr = getTagValue(block, "pctVal");

    const shares = balanceStr ? parseFloat(balanceStr) : null;
    const value_usd = valUSDStr ? parseFloat(valUSDStr) : null;
    const weight_pct = pctValStr ? parseFloat(pctValStr) : null;

    // Use ticker if present; otherwise null (bond/no-ticker holdings stay null)
    let finalSymbol = null;
    if (ticker) {
      finalSymbol = decodeHTMLEntities(ticker).toUpperCase();
    }

    // Feature 3: Extract assetCat — may appear as attribute or child tag
    const assetCondMatch = block.match(/<(?:[a-zA-Z0-9_-]+:)?assetConditional[^>]*assetCat="([^"]+)"/i);
    const assetCatRaw = assetCondMatch ? assetCondMatch[1] : getTagValue(block, "assetCat");
    const assetCat = assetCatRaw ? assetCatRaw.trim().toUpperCase() : "";

    // Feature 4: Bond holdings enrichment
    let couponKind = null;
    let annualizedRte = null;
    let maturityDat = null;
    let yieldVal = null;

    if (assetCat !== "EC") {
      const ck = getTagValue(block, "couponKind");
      if (ck) {
        couponKind = decodeHTMLEntities(ck).trim() || null;
      }
      const ar = getTagValue(block, "annualizedRte");
      if (ar !== null && ar !== "") {
        annualizedRte = parseFloat(ar);
      }
      const md = getTagValue(block, "maturityDat");
      if (md) {
        maturityDat = decodeHTMLEntities(md).trim() || null;
      }
      const yv = getTagValue(block, "yieldVal");
      if (yv !== null && yv !== "") {
        yieldVal = parseFloat(yv);
      }
    }

    holdings.push({
      symbol: finalSymbol,
      name,
      cusip: cusip ? decodeHTMLEntities(cusip) : null,
      isin: isin ? decodeHTMLEntities(isin) : null,
      shares: Number.isFinite(shares) ? shares : 0,
      value_usd: Number.isFinite(value_usd) ? value_usd : 0,
      weight_pct: Number.isFinite(weight_pct) ? weight_pct : 0,
      assetCat: assetCat || null,
      couponKind,
      annualizedRte: Number.isFinite(annualizedRte) ? annualizedRte : null,
      maturityDat,
      yieldVal: Number.isFinite(yieldVal) ? yieldVal : null
    });
  }

  // Feature 3: Aggregate sector breakdown
  const buckets = {
    "Equity": { weight: 0, count: 0 },
    "US Govt": { weight: 0, count: 0 },
    "Corp Bond": { weight: 0, count: 0 },
    "MBS": { weight: 0, count: 0 },
    "Cash": { weight: 0, count: 0 },
    "Other": { weight: 0, count: 0 }
  };

  let totalWeight = 0;
  for (const h of holdings) {
    const cat = h.assetCat || "";
    let label = "Other";
    if (cat === "EC") {
      label = "Equity";
    } else if (cat === "UST" || cat === "USTB") {
      label = "US Govt";
    } else if (cat === "DBT" || cat === "CORP") {
      label = "Corp Bond";
    } else if (cat === "MBS" || cat === "ABS") {
      label = "MBS";
    } else if (cat === "CASH" || cat === "MM") {
      label = "Cash";
    }
    buckets[label].weight += h.weight_pct;
    buckets[label].count += 1;
    totalWeight += h.weight_pct;
  }

  const sectorBreakdown = [];
  const labels = ["Equity", "US Govt", "Corp Bond", "MBS", "Cash", "Other"];
  let sumPct = 0;

  labels.forEach(label => {
    const b = buckets[label];
    let pct = 0;
    if (totalWeight > 0) {
      pct = (b.weight / totalWeight) * 100;
    }
    sectorBreakdown.push({
      label,
      pct: parseFloat(pct.toFixed(4)),
      count: b.count
    });
    sumPct += pct;
  });

  if (sumPct > 0) {
    let diff = 100 - sumPct;
    let maxIdx = 0;
    for (let i = 1; i < sectorBreakdown.length; i++) {
      if (sectorBreakdown[i].pct > sectorBreakdown[maxIdx].pct) {
        maxIdx = i;
      }
    }
    sectorBreakdown[maxIdx].pct = parseFloat((sectorBreakdown[maxIdx].pct + diff).toFixed(4));
  } else {
    const otherBucket = sectorBreakdown.find(b => b.label === "Other");
    if (otherBucket) {
      otherBucket.pct = 100;
    }
  }

  return { holdings, fundInfo, sectorBreakdown };
}

const etfMap = {
  "_meta": {
    "description": "Top 200 most-traded US ETFs with SEC EDGAR identifiers for N-PORT querying",
    "fields": {
      "ticker": "Market ticker symbol",
      "cik": "SEC EDGAR Central Index Key (10-digit, zero-padded) — the parent registrant/trust",
      "series_id": "SEC EDGAR Series ID for the specific fund (used in NPORT-P queries). Null for grantor trusts and commodity ETPs that file under the 1934 Act, not the 1940 Act, and therefore do not have series IDs or file N-PORT."
    },
    "notes": [
      "Grantor trusts (GLD, IAU, SLV, GDX, PDBC, USO, UNG, DBO, etc.) are registered under the Securities Act of 1933, not the Investment Company Act of 1940. They do NOT file N-PORT and have no series_id. Their CIK points directly to the trust entity.",
      "All other ETFs are registered investment companies under the 1940 Act. Their CIK is the parent trust/fund complex; series_id identifies the individual fund series within that complex.",
      "N-PORT EDGAR query pattern: https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK={cik}&type=NPORT-P&dateb=&owner=include&count=40",
      "Series-level N-PORT query: https://efts.sec.gov/LATEST/search-index?q=%22{series_id}%22&forms=NPORT-P",
      "Sources: SEC EDGAR company_tickers_mf.json, EDGAR filing index pages, N-CSRS/NPORT-P filing headers (verified May 2026)"
    ],
    "generated": "2026-05-17",
    "source_verified_via": "SEC EDGAR EDGAR company_tickers_mf.json + filing index pages"
  },
  "etfs": [
    {
      "ticker": "SPY",
      "name": "SPDR S&P 500 ETF Trust",
      "issuer": "State Street",
      "cik": "0000884394",
      "series_id": null,
      "notes": "Grantor trust (Unit Investment Trust), not a 1940 Act fund. No N-PORT. Files annual report on Form 10-K. CIK is the trust itself."
    },
    {
      "ticker": "IVV",
      "name": "iShares Core S&P 500 ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004310"
    },
    {
      "ticker": "VOO",
      "name": "Vanguard S&P 500 ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002839"
    },
    {
      "ticker": "QQQ",
      "name": "Invesco QQQ Trust Series 1",
      "issuer": "Invesco",
      "cik": "0001067839",
      "series_id": null,
      "notes": "Unit Investment Trust under the 1940 Act (UIT). Files annual reports but does NOT file N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "VTI",
      "name": "Vanguard Total Stock Market ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002848"
    },
    {
      "ticker": "IWM",
      "name": "iShares Russell 2000 ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004344"
    },
    {
      "ticker": "GLD",
      "name": "SPDR Gold Shares",
      "issuer": "World Gold Council / State Street",
      "cik": "0001222333",
      "series_id": null,
      "notes": "Grantor trust under the 1933 Act. No N-PORT filing. CIK is the trust itself."
    },
    {
      "ticker": "TLT",
      "name": "iShares 20+ Year Treasury Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004360"
    },
    {
      "ticker": "LQD",
      "name": "iShares iBoxx $ Investment Grade Corporate Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004361"
    },
    {
      "ticker": "HYG",
      "name": "iShares iBoxx $ High Yield Corporate Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000016772"
    },
    {
      "ticker": "EEM",
      "name": "iShares MSCI Emerging Markets ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004266"
    },
    {
      "ticker": "EFA",
      "name": "iShares MSCI EAFE ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0001100663",
      "series_id": "S000004351"
    },
    {
      "ticker": "XLF",
      "name": "Financial Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000006411"
    },
    {
      "ticker": "XLE",
      "name": "Energy Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000006410"
    },
    {
      "ticker": "XLK",
      "name": "Technology Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000006415"
    },
    {
      "ticker": "XLV",
      "name": "Health Care Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000006412"
    },
    {
      "ticker": "XLU",
      "name": "Utilities Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000006416"
    },
    {
      "ticker": "XLI",
      "name": "Industrial Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000006413"
    },
    {
      "ticker": "XLP",
      "name": "Consumer Staples Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000006409"
    },
    {
      "ticker": "XLY",
      "name": "Consumer Discretionary Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000006408"
    },
    {
      "ticker": "XLB",
      "name": "Materials Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000006414"
    },
    {
      "ticker": "XLRE",
      "name": "Real Estate Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000051152"
    },
    {
      "ticker": "XLC",
      "name": "Communication Services Select Sector SPDR Fund",
      "issuer": "State Street / Select Sector SPDR Trust",
      "cik": "0001064641",
      "series_id": "S000062095"
    },
    {
      "ticker": "VUG",
      "name": "Vanguard Growth ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002842"
    },
    {
      "ticker": "VTV",
      "name": "Vanguard Value ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002840"
    },
    {
      "ticker": "VB",
      "name": "Vanguard Small-Cap ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002845"
    },
    {
      "ticker": "VO",
      "name": "Vanguard Mid-Cap ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002844"
    },
    {
      "ticker": "VXF",
      "name": "Vanguard Extended Market ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002841"
    },
    {
      "ticker": "VBR",
      "name": "Vanguard Small-Cap Value ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002847"
    },
    {
      "ticker": "VBK",
      "name": "Vanguard Small-Cap Growth ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002846"
    },
    {
      "ticker": "VV",
      "name": "Vanguard Large-Cap ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000002843"
    },
    {
      "ticker": "VOT",
      "name": "Vanguard Mid-Cap Growth ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000012756"
    },
    {
      "ticker": "VOE",
      "name": "Vanguard Mid-Cap Value ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000036405",
      "series_id": "S000012757"
    },
    {
      "ticker": "IBB",
      "name": "iShares Biotechnology ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004350"
    },
    {
      "ticker": "SOXX",
      "name": "iShares Semiconductor ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004354"
    },
    {
      "ticker": "ITOT",
      "name": "iShares Core S&P Total U.S. Stock Market ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004317"
    },
    {
      "ticker": "IWR",
      "name": "iShares Russell Mid-Cap ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004338"
    },
    {
      "ticker": "IWP",
      "name": "iShares Russell Mid-Cap Growth ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004336"
    },
    {
      "ticker": "IWN",
      "name": "iShares Russell 2000 Value ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004342"
    },
    {
      "ticker": "IWO",
      "name": "iShares Russell 2000 Growth ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004343"
    },
    {
      "ticker": "IJH",
      "name": "iShares Core S&P Mid-Cap ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004307"
    },
    {
      "ticker": "IJR",
      "name": "iShares Core S&P Small-Cap ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004313"
    },
    {
      "ticker": "IJK",
      "name": "iShares S&P Mid-Cap 400 Growth ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004308"
    },
    {
      "ticker": "IJJ",
      "name": "iShares S&P Mid-Cap 400 Value ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004309"
    },
    {
      "ticker": "IJT",
      "name": "iShares S&P Small-Cap 600 Growth ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004314"
    },
    {
      "ticker": "IGV",
      "name": "iShares Expanded Tech-Software Sector ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004355"
    },
    {
      "ticker": "IGM",
      "name": "iShares Expanded Tech Sector ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004352"
    },
    {
      "ticker": "IWC",
      "name": "iShares Micro-Cap ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004439"
    },
    {
      "ticker": "SMMD",
      "name": "iShares Russell 2500 ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000057567"
    },
    {
      "ticker": "MCHI",
      "name": "iShares MSCI China ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000031717"
    },
    {
      "ticker": "INDA",
      "name": "iShares MSCI India ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000034702"
    },
    {
      "ticker": "EWU",
      "name": "iShares MSCI United Kingdom ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000046586"
    },
    {
      "ticker": "EPU",
      "name": "iShares MSCI Peru and Global Exposure ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000024426"
    },
    {
      "ticker": "EIDO",
      "name": "iShares MSCI Indonesia ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000028553"
    },
    {
      "ticker": "ENZL",
      "name": "iShares MSCI New Zealand ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000028554"
    },
    {
      "ticker": "EPOL",
      "name": "iShares MSCI Poland ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000028556"
    },
    {
      "ticker": "EWZS",
      "name": "iShares MSCI Brazil Small-Cap ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000028677"
    },
    {
      "ticker": "EPHE",
      "name": "iShares MSCI Philippines ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000028735"
    },
    {
      "ticker": "ESGD",
      "name": "iShares ESG Aware MSCI EAFE ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000054185"
    },
    {
      "ticker": "QAT",
      "name": "iShares MSCI Qatar ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000045074"
    },
    {
      "ticker": "EWJ",
      "name": "iShares MSCI Japan ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004249"
    },
    {
      "ticker": "EWZ",
      "name": "iShares MSCI Brazil ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004264"
    },
    {
      "ticker": "EWG",
      "name": "iShares MSCI Germany ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004269"
    },
    {
      "ticker": "EWC",
      "name": "iShares MSCI Canada ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004265"
    },
    {
      "ticker": "EWT",
      "name": "iShares MSCI Taiwan ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004261"
    },
    {
      "ticker": "EWH",
      "name": "iShares MSCI Hong Kong ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004247"
    },
    {
      "ticker": "EWA",
      "name": "iShares MSCI Australia ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004246"
    },
    {
      "ticker": "EWY",
      "name": "iShares MSCI South Korea ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004258"
    },
    {
      "ticker": "EWQ",
      "name": "iShares MSCI France ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004267"
    },
    {
      "ticker": "EWP",
      "name": "iShares MSCI Spain ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004256"
    },
    {
      "ticker": "EWI",
      "name": "iShares MSCI Italy ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004248"
    },
    {
      "ticker": "ACWI",
      "name": "iShares MSCI ACWI ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0001100663",
      "series_id": "S000021461"
    },
    {
      "ticker": "IEMG",
      "name": "iShares Core MSCI Emerging Markets ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000038923"
    },
    {
      "ticker": "IAU",
      "name": "iShares Gold Trust",
      "issuer": "BlackRock / iShares Delaware Trust Sponsor LLC",
      "cik": "0001278028",
      "series_id": null,
      "notes": "Grantor trust under the 1933 Act. No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "SLV",
      "name": "iShares Silver Trust",
      "issuer": "BlackRock / iShares Delaware Trust Sponsor LLC",
      "cik": "0001330568",
      "series_id": null,
      "notes": "Grantor trust under the 1933 Act. No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "AGG",
      "name": "iShares Core U.S. Aggregate Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004362"
    },
    {
      "ticker": "SHY",
      "name": "iShares 1-3 Year Treasury Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004357"
    },
    {
      "ticker": "IEF",
      "name": "iShares 7-10 Year Treasury Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004358"
    },
    {
      "ticker": "SHV",
      "name": "iShares Short Treasury Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000013694"
    },
    {
      "ticker": "MUB",
      "name": "iShares National Muni Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000018861"
    },
    {
      "ticker": "MBB",
      "name": "iShares MBS ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000013702"
    },
    {
      "ticker": "PFF",
      "name": "iShares Preferred Stock & Income Securities ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000013499"
    },
    {
      "ticker": "IGSB",
      "name": "iShares 1-5 Year Investment Grade Corporate Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000013697"
    },
    {
      "ticker": "IGIB",
      "name": "iShares 5-10 Year Investment Grade Corporate Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000013698"
    },
    {
      "ticker": "IGLB",
      "name": "iShares 10+ Year Investment Grade Corporate Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000026651"
    },
    {
      "ticker": "SRLN",
      "name": "SPDR Blackstone Senior Loan ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001516212",
      "series_id": "S000033064"
    },
    {
      "ticker": "SPYD",
      "name": "SPDR Portfolio S&P 500 High Dividend ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000050968"
    },
    {
      "ticker": "SPTL",
      "name": "SPDR Portfolio Long Term Treasury ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000017329"
    },
    {
      "ticker": "SPYV",
      "name": "SPDR Portfolio S&P 500 Value ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000006985"
    },
    {
      "ticker": "SPYX",
      "name": "SPDR S&P 500 Fossil Fuel Reserves Free ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000051701"
    },
    {
      "ticker": "MDY",
      "name": "SPDR S&P MidCap 400 ETF Trust",
      "issuer": "State Street",
      "cik": "0000916132",
      "series_id": null,
      "notes": "Unit Investment Trust (UIT). No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "DIA",
      "name": "SPDR Dow Jones Industrial Average ETF Trust",
      "issuer": "State Street",
      "cik": "0001041014",
      "series_id": null,
      "notes": "Unit Investment Trust (UIT). No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "VNQ",
      "name": "Vanguard Real Estate ETF",
      "issuer": "Vanguard / Vanguard Specialized Funds",
      "cik": "0000734383",
      "series_id": "S000002924"
    },
    {
      "ticker": "VWO",
      "name": "Vanguard FTSE Emerging Markets ETF",
      "issuer": "Vanguard / Vanguard International Equity Index Funds",
      "cik": "0000857489",
      "series_id": "S000005786"
    },
    {
      "ticker": "VXUS",
      "name": "Vanguard Total International Stock ETF",
      "issuer": "Vanguard / Vanguard Total International Stock Index Fund",
      "cik": "0000736054",
      "series_id": "S000002932"
    },
    {
      "ticker": "VEA",
      "name": "Vanguard FTSE Developed Markets ETF",
      "issuer": "Vanguard / Vanguard Tax-Managed Funds",
      "cik": "0000923202",
      "series_id": "S000004386"
    },
    {
      "ticker": "BND",
      "name": "Vanguard Total Bond Market ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0000794105",
      "series_id": "S000002564"
    },
    {
      "ticker": "BNDX",
      "name": "Vanguard Total International Bond ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0001532203",
      "series_id": "S000035729"
    },
    {
      "ticker": "BSV",
      "name": "Vanguard Short-Term Bond ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0000794105",
      "series_id": "S000002563"
    },
    {
      "ticker": "BIV",
      "name": "Vanguard Intermediate-Term Bond ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0000794105",
      "series_id": "S000002561"
    },
    {
      "ticker": "BLV",
      "name": "Vanguard Long-Term Bond ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0000794105",
      "series_id": "S000002562"
    },
    {
      "ticker": "VCIT",
      "name": "Vanguard Intermediate-Term Corporate Bond ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0001021882",
      "series_id": "S000026863"
    },
    {
      "ticker": "VCSH",
      "name": "Vanguard Short-Term Corporate Bond ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0001021882",
      "series_id": "S000026862"
    },
    {
      "ticker": "VGSH",
      "name": "Vanguard Short-Term Treasury ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0001021882",
      "series_id": "S000026859"
    },
    {
      "ticker": "VGIT",
      "name": "Vanguard Intermediate-Term Treasury ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0001021882",
      "series_id": "S000026860"
    },
    {
      "ticker": "VGLT",
      "name": "Vanguard Long-Term Treasury ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0001021882",
      "series_id": "S000026861"
    },
    {
      "ticker": "VTIP",
      "name": "Vanguard Short-Term Inflation-Protected Securities ETF",
      "issuer": "Vanguard / Vanguard Bond Index Funds",
      "cik": "0000836906",
      "series_id": "S000038501"
    },
    {
      "ticker": "VNQI",
      "name": "Vanguard Global ex-U.S. Real Estate ETF",
      "issuer": "Vanguard / Vanguard Specialized Funds",
      "cik": "0000857489",
      "series_id": "S000030007"
    },
    {
      "ticker": "VIG",
      "name": "Vanguard Dividend Appreciation ETF",
      "issuer": "Vanguard / Vanguard Whitehall Funds",
      "cik": "0000734383",
      "series_id": "S000011322"
    },
    {
      "ticker": "VYD",
      "name": "Vanguard High Dividend Yield ETF",
      "issuer": "Vanguard / Vanguard Whitehall Funds",
      "cik": "0000052848",
      "series_id": "S000015197"
    },
    {
      "ticker": "MGK",
      "name": "Vanguard Mega Cap Growth ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000052848",
      "series_id": "S000019700"
    },
    {
      "ticker": "MGV",
      "name": "Vanguard Mega Cap Value ETF",
      "issuer": "Vanguard / Vanguard Index Funds",
      "cik": "0000052848",
      "series_id": "S000019699"
    },
    {
      "ticker": "SCHB",
      "name": "Schwab U.S. Broad Market ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000026631"
    },
    {
      "ticker": "SCHX",
      "name": "Schwab U.S. Large-Cap ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000026632"
    },
    {
      "ticker": "SCHF",
      "name": "Schwab International Equity ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000026637"
    },
    {
      "ticker": "SCHE",
      "name": "Schwab Emerging Markets Equity ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000026639"
    },
    {
      "ticker": "SCHD",
      "name": "Schwab U.S. Dividend Equity ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000034163"
    },
    {
      "ticker": "SCHG",
      "name": "Schwab U.S. Large-Cap Growth ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000026633"
    },
    {
      "ticker": "SCHV",
      "name": "Schwab U.S. Large-Cap Value ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000026634"
    },
    {
      "ticker": "SCHA",
      "name": "Schwab U.S. Small-Cap ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000026636"
    },
    {
      "ticker": "SCHM",
      "name": "Schwab U.S. Mid-Cap ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000026635"
    },
    {
      "ticker": "SCHP",
      "name": "Schwab U.S. TIPS ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000029407"
    },
    {
      "ticker": "SCHI",
      "name": "Schwab 5-10 Year Corporate Bond ETF",
      "issuer": "Charles Schwab / Schwab Strategic Trust",
      "cik": "0001454889",
      "series_id": "S000066661"
    },
    {
      "ticker": "GDX",
      "name": "VanEck Gold Miners ETF",
      "issuer": "VanEck / VanEck ETF Trust",
      "cik": "0001137360",
      "series_id": "S000009191"
    },
    {
      "ticker": "GDXJ",
      "name": "VanEck Junior Gold Miners ETF",
      "issuer": "VanEck / VanEck ETF Trust",
      "cik": "0001137360",
      "series_id": "S000026955"
    },
    {
      "ticker": "SMH",
      "name": "VanEck Semiconductor ETF",
      "issuer": "VanEck / VanEck ETF Trust",
      "cik": "0001137360",
      "series_id": "S000034411"
    },
    {
      "ticker": "OIH",
      "name": "VanEck Oil Services ETF",
      "issuer": "VanEck / VanEck ETF Trust",
      "cik": "0001137360",
      "series_id": "S000034408"
    },
    {
      "ticker": "MSOS",
      "name": "AdvisorShares Pure US Cannabis ETF",
      "issuer": "AdvisorShares / AdvisorShares Trust",
      "cik": "0001408970",
      "series_id": "S000066948"
    },
    {
      "ticker": "ARKK",
      "name": "ARK Innovation ETF",
      "issuer": "ARK / ARK ETF Trust",
      "cik": "0001579982",
      "series_id": "S000042977"
    },
    {
      "ticker": "ARKG",
      "name": "ARK Genomic Revolution ETF",
      "issuer": "ARK / ARK ETF Trust",
      "cik": "0001579982",
      "series_id": "S000042975"
    },
    {
      "ticker": "ARKW",
      "name": "ARK Next Generation Internet ETF",
      "issuer": "ARK / ARK ETF Trust",
      "cik": "0001579982",
      "series_id": "S000042978"
    },
    {
      "ticker": "ARKF",
      "name": "ARK Fintech Innovation ETF",
      "issuer": "ARK / ARK ETF Trust",
      "cik": "0001579982",
      "series_id": "S000064752"
    },
    {
      "ticker": "ARKQ",
      "name": "ARK Autonomous Technology & Robotics ETF",
      "issuer": "ARK / ARK ETF Trust",
      "cik": "0001579982",
      "series_id": "S000042976"
    },
    {
      "ticker": "TQQQ",
      "name": "ProShares UltraPro QQQ",
      "issuer": "ProShares / ProShares Trust",
      "cik": "0001174610",
      "series_id": "S000024908"
    },
    {
      "ticker": "SQQQ",
      "name": "ProShares UltraPro Short QQQ",
      "issuer": "ProShares / ProShares Trust",
      "cik": "0001174610",
      "series_id": "S000024909"
    },
    {
      "ticker": "UPRO",
      "name": "ProShares UltraPro S&P 500",
      "issuer": "ProShares / ProShares Trust",
      "cik": "0001174610",
      "series_id": "S000024919"
    },
    {
      "ticker": "SPXS",
      "name": "Direxion Daily S&P 500 Bear 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000022765"
    },
    {
      "ticker": "SPXL",
      "name": "Direxion Daily S&P 500 Bull 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000022767"
    },
    {
      "ticker": "SOXL",
      "name": "Direxion Daily Semiconductor Bull 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000027920"
    },
    {
      "ticker": "SOXS",
      "name": "Direxion Daily Semiconductor Bear 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000027921"
    },
    {
      "ticker": "TNA",
      "name": "Direxion Daily Small Cap Bull 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000022786"
    },
    {
      "ticker": "TZA",
      "name": "Direxion Daily Small Cap Bear 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000022770"
    },
    {
      "ticker": "FAS",
      "name": "Direxion Daily Financial Bull 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000022761"
    },
    {
      "ticker": "FAZ",
      "name": "Direxion Daily Financial Bear 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000022781"
    },
    {
      "ticker": "LABU",
      "name": "Direxion Daily S&P Biotech Bull 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000049373"
    },
    {
      "ticker": "LABD",
      "name": "Direxion Daily S&P Biotech Bear 3X Shares",
      "issuer": "Direxion / Direxion Shares ETF Trust",
      "cik": "0001424958",
      "series_id": "S000049374"
    },
    {
      "ticker": "UVXY",
      "name": "ProShares Ultra VIX Short-Term Futures ETF",
      "issuer": "ProShares / ProShares Trust",
      "cik": "0001174922",
      "series_id": "S000033198"
    },
    {
      "ticker": "SVXY",
      "name": "ProShares Short VIX Short-Term Futures ETF",
      "issuer": "ProShares / ProShares Trust",
      "cik": "0001174922",
      "series_id": "S000033197"
    },
    {
      "ticker": "USO",
      "name": "United States Oil Fund LP",
      "issuer": "USCF Investments",
      "cik": "0001327977",
      "series_id": null,
      "notes": "Commodity partnership (LP), not a 1940 Act fund. No N-PORT. CIK is the LP itself."
    },
    {
      "ticker": "UNG",
      "name": "United States Natural Gas Fund LP",
      "issuer": "USCF Investments",
      "cik": "0001359838",
      "series_id": null,
      "notes": "Commodity partnership (LP), not a 1940 Act fund. No N-PORT. CIK is the LP itself."
    },
    {
      "ticker": "PDBC",
      "name": "Invesco Optimum Yield Diversified Commodity Strategy No K-1 ETF",
      "issuer": "Invesco / Invesco Exchange-Traded Fund Trust II",
      "cik": "0001595386",
      "series_id": "S000044509"
    },
    {
      "ticker": "DBO",
      "name": "Invesco DB Oil Fund",
      "issuer": "Invesco / DB Commodity Services LLC",
      "cik": "0001383312",
      "series_id": null,
      "notes": "Commodity limited partnership. No N-PORT. CIK is the fund entity."
    },
    {
      "ticker": "IBIT",
      "name": "iShares Bitcoin Trust ETF",
      "issuer": "BlackRock / iShares Bitcoin Trust ETF",
      "cik": "0001980994",
      "series_id": null,
      "notes": "Commodity trust (Bitcoin ETP) under the 1933 Act. No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "FBTC",
      "name": "Fidelity Wise Origin Bitcoin Fund",
      "issuer": "Fidelity",
      "cik": "0001980176",
      "series_id": null,
      "notes": "Commodity trust (Bitcoin ETP) under the 1933 Act. No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "BITB",
      "name": "Bitwise Bitcoin ETF",
      "issuer": "Bitwise",
      "cik": "0001980245",
      "series_id": null,
      "notes": "Commodity trust (Bitcoin ETP) under the 1933 Act. No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "EZBC",
      "name": "Franklin Bitcoin ETF",
      "issuer": "Franklin Templeton",
      "cik": "0001980242",
      "series_id": null,
      "notes": "Commodity trust (Bitcoin ETP) under the 1933 Act. No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "ETHA",
      "name": "iShares Ethereum Trust ETF",
      "issuer": "BlackRock",
      "cik": "0002027633",
      "series_id": null,
      "notes": "Commodity trust (Ethereum ETP) under the 1933 Act. No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "FETH",
      "name": "Fidelity Ethereum Fund",
      "issuer": "Fidelity",
      "cik": "0002024173",
      "series_id": null,
      "notes": "Commodity trust (Ethereum ETP) under the 1933 Act. No N-PORT. CIK is the trust itself."
    },
    {
      "ticker": "CIBR",
      "name": "First Trust NASDAQ Cybersecurity ETF",
      "issuer": "First Trust / First Trust Exchange-Traded Fund VI",
      "cik": "0001364608",
      "series_id": "S000050385"
    },
    {
      "ticker": "FDN",
      "name": "First Trust Dow Jones Internet Index Fund",
      "issuer": "First Trust / First Trust Exchange-Traded Fund II",
      "cik": "0001329377",
      "series_id": "S000012479"
    },
    {
      "ticker": "FTEC",
      "name": "Fidelity MSCI Information Technology Index ETF",
      "issuer": "Fidelity / Fidelity Covington Trust",
      "cik": "0000945908",
      "series_id": "S000042577"
    },
    {
      "ticker": "FHLC",
      "name": "Fidelity MSCI Health Care Index ETF",
      "issuer": "Fidelity / Fidelity Covington Trust",
      "cik": "0000945908",
      "series_id": "S000042575"
    },
    {
      "ticker": "FIDU",
      "name": "Fidelity MSCI Industrials Index ETF",
      "issuer": "Fidelity / Fidelity Covington Trust",
      "cik": "0000945908",
      "series_id": "S000042576"
    },
    {
      "ticker": "FNCL",
      "name": "Fidelity MSCI Financials Index ETF",
      "issuer": "Fidelity / Fidelity Covington Trust",
      "cik": "0000945908",
      "series_id": "S000042574"
    },
    {
      "ticker": "FENY",
      "name": "Fidelity MSCI Energy Index ETF",
      "issuer": "Fidelity / Fidelity Covington Trust",
      "cik": "0000945908",
      "series_id": "S000042573"
    },
    {
      "ticker": "ONEQ",
      "name": "Fidelity Nasdaq Composite Index ETF",
      "issuer": "Fidelity / Fidelity Commonwealth Trust",
      "cik": "0000205323",
      "series_id": "S000006011"
    },
    {
      "ticker": "IVW",
      "name": "iShares S&P 500 Growth ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004311"
    },
    {
      "ticker": "IVE",
      "name": "iShares S&P 500 Value ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004312"
    },
    {
      "ticker": "QUAL",
      "name": "iShares MSCI USA Quality Factor ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000041444"
    },
    {
      "ticker": "SIZE",
      "name": "iShares MSCI USA Size Factor ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000040204"
    },
    {
      "ticker": "MTUM",
      "name": "iShares MSCI USA Momentum Factor ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000040316"
    },
    {
      "ticker": "VLUE",
      "name": "iShares MSCI USA Value Factor ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000040205"
    },
    {
      "ticker": "USMV",
      "name": "iShares MSCI USA Min Vol Factor ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000031838"
    },
    {
      "ticker": "DGRO",
      "name": "iShares Core Dividend Growth ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000045648"
    },
    {
      "ticker": "HDV",
      "name": "iShares Core High Dividend ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000031844"
    },
    {
      "ticker": "DVY",
      "name": "iShares Select Dividend ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004334"
    },
    {
      "ticker": "SDY",
      "name": "SPDR S&P Dividend ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000006981"
    },
    {
      "ticker": "DGRW",
      "name": "WisdomTree U.S. Quality Dividend Growth Fund",
      "issuer": "WisdomTree / WisdomTree Trust",
      "cik": "0001350487",
      "series_id": "S000040816"
    },
    {
      "ticker": "DLN",
      "name": "WisdomTree U.S. LargeCap Dividend Fund",
      "issuer": "WisdomTree / WisdomTree Trust",
      "cik": "0001350487",
      "series_id": "S000012392"
    },
    {
      "ticker": "EZU",
      "name": "iShares MSCI Eurozone ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000004268"
    },
    {
      "ticker": "VGK",
      "name": "Vanguard FTSE Europe ETF",
      "issuer": "Vanguard / Vanguard International Equity Index Funds",
      "cik": "0000857489",
      "series_id": "S000005787"
    },
    {
      "ticker": "VPL",
      "name": "Vanguard FTSE Pacific ETF",
      "issuer": "Vanguard / Vanguard International Equity Index Funds",
      "cik": "0000857489",
      "series_id": "S000005788"
    },
    {
      "ticker": "VSS",
      "name": "Vanguard FTSE All-World ex-US Small-Cap ETF",
      "issuer": "Vanguard / Vanguard International Equity Index Funds",
      "cik": "0000857489",
      "series_id": "S000025074"
    },
    {
      "ticker": "TIP",
      "name": "iShares TIPS Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004363"
    },
    {
      "ticker": "GOVT",
      "name": "iShares U.S. Treasury Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000035919"
    },
    {
      "ticker": "EMB",
      "name": "iShares JP Morgan USD Emerging Markets Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000019798"
    },
    {
      "ticker": "JNK",
      "name": "SPDR Bloomberg High Yield Bond ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000019669"
    },
    {
      "ticker": "XAR",
      "name": "SPDR S&P Aerospace & Defense ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000012318"
    },
    {
      "ticker": "XME",
      "name": "SPDR S&P Metals & Mining ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000012333"
    },
    {
      "ticker": "XOP",
      "name": "SPDR S&P Oil & Gas Exploration & Production ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000012319"
    },
    {
      "ticker": "XRT",
      "name": "SPDR S&P Retail ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000012322"
    },
    {
      "ticker": "XHB",
      "name": "SPDR S&P Homebuilders ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000010019"
    },
    {
      "ticker": "KRE",
      "name": "SPDR S&P Regional Banking ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000012325"
    },
    {
      "ticker": "KBE",
      "name": "SPDR S&P Bank ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000006977"
    },
    {
      "ticker": "XES",
      "name": "SPDR S&P Oil & Gas Equipment & Services ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000012334"
    },
    {
      "ticker": "SPEM",
      "name": "SPDR Portfolio Emerging Markets ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001168164",
      "series_id": "S000014048"
    },
    {
      "ticker": "SPDW",
      "name": "SPDR Portfolio Developed World ex-US ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001168164",
      "series_id": "S000014038"
    },
    {
      "ticker": "BIL",
      "name": "SPDR Bloomberg 1-3 Month T-Bill ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000017326"
    },
    {
      "ticker": "SGOV",
      "name": "iShares 0-3 Month Treasury Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000068768"
    },
    {
      "ticker": "BOXX",
      "name": "Alpha Architect 1-3 Month Box ETF",
      "issuer": "Alpha Architect / Empowered Funds LLC",
      "cik": "0001592900",
      "series_id": "S000077497"
    },
    {
      "ticker": "CALF",
      "name": "Pacer US Small Cap Cash Cows 100 ETF",
      "issuer": "Pacer / Pacer Funds Trust",
      "cik": "0001616668",
      "series_id": "S000055468"
    },
    {
      "ticker": "COWZ",
      "name": "Pacer US Cash Cows 100 ETF",
      "issuer": "Pacer / Pacer Funds Trust",
      "cik": "0001616668",
      "series_id": "S000055466"
    },
    {
      "ticker": "AVUV",
      "name": "Avantis U.S. Small Cap Value ETF",
      "issuer": "Avantis / American Century ETF Trust",
      "cik": "0001710607",
      "series_id": "S000066459"
    },
    {
      "ticker": "AVDV",
      "name": "Avantis International Small Cap Value ETF",
      "issuer": "Avantis / American Century ETF Trust",
      "cik": "0001710607",
      "series_id": "S000066457"
    },
    {
      "ticker": "AVEM",
      "name": "Avantis Emerging Markets Equity ETF",
      "issuer": "Avantis / American Century ETF Trust",
      "cik": "0001710607",
      "series_id": "S000066454"
    },
    {
      "ticker": "DFAC",
      "name": "Dimensional U.S. Core Equity 2 ETF",
      "issuer": "Dimensional / Dimensional ETF Trust",
      "cik": "0001816125",
      "series_id": "S000070903"
    },
    {
      "ticker": "DFAU",
      "name": "Dimensional US Equity ETF",
      "issuer": "Dimensional / Dimensional ETF Trust",
      "cik": "0001816125",
      "series_id": "S000069432"
    },
    {
      "ticker": "DFAI",
      "name": "Dimensional International Core Equity Market ETF",
      "issuer": "Dimensional / Dimensional ETF Trust",
      "cik": "0001816125",
      "series_id": "S000069433"
    },
    {
      "ticker": "DFAE",
      "name": "Dimensional Emerging Core Equity Market ETF",
      "issuer": "Dimensional / Dimensional ETF Trust",
      "cik": "0001816125",
      "series_id": "S000069434"
    },
    {
      "ticker": "PAVE",
      "name": "Global X U.S. Infrastructure Development ETF",
      "issuer": "Global X / Global X Funds",
      "cik": "0001432353",
      "series_id": "S000056509"
    },
    {
      "ticker": "CLOU",
      "name": "Global X Cloud Computing ETF",
      "issuer": "Global X / Global X Funds",
      "cik": "0001432353",
      "series_id": "S000065121"
    },
    {
      "ticker": "BOTZ",
      "name": "Global X Robotics & Artificial Intelligence ETF",
      "issuer": "Global X / Global X Funds",
      "cik": "0001432353",
      "series_id": "S000054693"
    },
    {
      "ticker": "AMLP",
      "name": "Alerian MLP ETF",
      "issuer": "SS&C ALPS / ALPS ETF Trust",
      "cik": "0001414040",
      "series_id": "S000029786"
    },
    {
      "ticker": "IYR",
      "name": "iShares U.S. Real Estate ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004328"
    },
    {
      "ticker": "IYW",
      "name": "iShares U.S. Technology ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004329"
    },
    {
      "ticker": "IYH",
      "name": "iShares U.S. Healthcare ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004324"
    },
    {
      "ticker": "IYF",
      "name": "iShares U.S. Financials ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004323"
    },
    {
      "ticker": "IYE",
      "name": "iShares U.S. Energy ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004321"
    },
    {
      "ticker": "JEPI",
      "name": "JPMorgan Equity Premium Income ETF",
      "issuer": "J.P. Morgan / JPMorgan Exchange-Traded Fund Trust",
      "cik": "0001485894",
      "series_id": "S000068402"
    },
    {
      "ticker": "JEPQ",
      "name": "JPMorgan Nasdaq Equity Premium Income ETF",
      "issuer": "J.P. Morgan / JPMorgan Exchange-Traded Fund Trust",
      "cik": "0001485894",
      "series_id": "S000076132"
    },
    {
      "ticker": "JPST",
      "name": "JPMorgan Ultra-Short Income ETF",
      "issuer": "J.P. Morgan / JPMorgan Exchange-Traded Fund Trust",
      "cik": "0001485894",
      "series_id": "S000054790"
    },
    {
      "ticker": "JMST",
      "name": "JPMorgan Ultra-Short Municipal Income ETF",
      "issuer": "J.P. Morgan / JPMorgan Exchange-Traded Fund Trust",
      "cik": "0001485894",
      "series_id": "S000063269"
    },
    {
      "ticker": "MINT",
      "name": "PIMCO Enhanced Short Maturity Active ETF",
      "issuer": "PIMCO / PIMCO ETF Trust",
      "cik": "0001450011",
      "series_id": "S000026751"
    },
    {
      "ticker": "HYD",
      "name": "VanEck High Yield Muni ETF",
      "issuer": "VanEck / VanEck ETF Trust",
      "cik": "0001137360",
      "series_id": "S000019193"
    },
    {
      "ticker": "MUB",
      "name": "iShares National Muni Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000018861"
    },
    {
      "ticker": "SHYG",
      "name": "iShares 0-5 Year High Yield Corporate Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000042353"
    },
    {
      "ticker": "SJNK",
      "name": "SPDR Bloomberg Short Term High Yield Bond ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000036414"
    },
    {
      "ticker": "NEAR",
      "name": "BlackRock Short Maturity Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001524513",
      "series_id": "S000037042"
    },
    {
      "ticker": "SLQD",
      "name": "iShares 0-5 Year Investment Grade Corporate Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000042354"
    },
    {
      "ticker": "STIP",
      "name": "iShares 0-5 Year TIPS Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000030481"
    },
    {
      "ticker": "FLOT",
      "name": "iShares Floating Rate Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000033136"
    },
    {
      "ticker": "IGOV",
      "name": "iShares International Treasury Bond ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000023614"
    },
    {
      "ticker": "BKLN",
      "name": "Invesco Senior Loan ETF",
      "issuer": "Invesco / Invesco Exchange-Traded Fund Trust",
      "cik": "0001378872",
      "series_id": "S000031053"
    },
    {
      "ticker": "EEMV",
      "name": "iShares MSCI Emerging Markets Min Vol Factor ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0000930667",
      "series_id": "S000032497"
    },
    {
      "ticker": "EFAV",
      "name": "iShares MSCI EAFE Min Vol Factor ETF",
      "issuer": "BlackRock / iShares, Inc.",
      "cik": "0001100663",
      "series_id": "S000031837"
    },
    {
      "ticker": "IYT",
      "name": "iShares Transportation Average ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000004331"
    },
    {
      "ticker": "IAI",
      "name": "iShares U.S. Broker-Dealers & Securities Exchanges ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000009420"
    },
    {
      "ticker": "IAK",
      "name": "iShares U.S. Insurance ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000009421"
    },
    {
      "ticker": "IHI",
      "name": "iShares U.S. Medical Devices ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000009419"
    },
    {
      "ticker": "IHF",
      "name": "iShares U.S. Healthcare Providers ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000009418"
    },
    {
      "ticker": "PPH",
      "name": "VanEck Pharmaceutical ETF",
      "issuer": "VanEck / VanEck ETF Trust",
      "cik": "0001137360",
      "series_id": "S000034409"
    },
    {
      "ticker": "PEJ",
      "name": "Invesco Dynamic Leisure and Entertainment ETF",
      "issuer": "Invesco / Invesco Exchange-Traded Fund Trust",
      "cik": "0001209466",
      "series_id": "S000003028"
    },
    {
      "ticker": "QQQM",
      "name": "Invesco NASDAQ 100 ETF",
      "issuer": "Invesco / Invesco Exchange-Traded Fund Trust II",
      "cik": "0001378872",
      "series_id": "S000069448"
    },
    {
      "ticker": "RSP",
      "name": "Invesco S&P 500 Equal Weight ETF",
      "issuer": "Invesco / Invesco Exchange-Traded Fund Trust II",
      "cik": "0001209466",
      "series_id": "S000060812"
    },
    {
      "ticker": "RYT",
      "name": "Invesco S&P 500 Equal Weight Technology ETF",
      "issuer": "Invesco / Invesco Exchange-Traded Fund Trust II",
      "cik": "0001482921",
      "series_id": "S000009076"
    },
    {
      "ticker": "RYF",
      "name": "Invesco S&P 500 Equal Weight Financials ETF",
      "issuer": "Invesco / Invesco Exchange-Traded Fund Trust II",
      "cik": "0001482921",
      "series_id": "S000009072"
    },
    {
      "ticker": "RYH",
      "name": "Invesco S&P 500 Equal Weight Health Care ETF",
      "issuer": "Invesco / Invesco Exchange-Traded Fund Trust II",
      "cik": "0001482921",
      "series_id": "S000009075"
    },
    {
      "ticker": "SPLG",
      "name": "SPDR Portfolio S&P 500 ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000006987"
    },
    {
      "ticker": "SPAB",
      "name": "SPDR Portfolio Aggregate Bond ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000017334"
    },
    {
      "ticker": "SPSB",
      "name": "SPDR Portfolio Short Term Corporate Bond ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000019666"
    },
    {
      "ticker": "SPIB",
      "name": "SPDR Portfolio Intermediate Term Corporate Bond ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000022923"
    },
    {
      "ticker": "SPTS",
      "name": "SPDR Portfolio Short Term Treasury ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000019665"
    },
    {
      "ticker": "SPTI",
      "name": "SPDR Portfolio Intermediate Term Treasury ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000017328"
    },
    {
      "ticker": "GNR",
      "name": "SPDR S&P Global Natural Resources ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001168164",
      "series_id": "S000030037"
    },
    {
      "ticker": "ICLN",
      "name": "iShares Global Clean Energy ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000022498"
    },
    {
      "ticker": "TAN",
      "name": "Invesco Solar ETF",
      "issuer": "Invesco / Invesco Exchange-Traded Fund Trust",
      "cik": "0001378872",
      "series_id": "S000060822"
    },
    {
      "ticker": "FAN",
      "name": "First Trust Global Wind Energy ETF",
      "issuer": "First Trust / First Trust Exchange-Traded Fund IV",
      "cik": "0001364608",
      "series_id": "S000022933"
    },
    {
      "ticker": "CNRG",
      "name": "SPDR S&P Kensho Clean Power ETF",
      "issuer": "State Street / SPDR Series Trust",
      "cik": "0001064642",
      "series_id": "S000063360"
    },
    {
      "ticker": "LIT",
      "name": "Global X Lithium & Battery Tech ETF",
      "issuer": "Global X / Global X Funds",
      "cik": "0001432353",
      "series_id": "S000029441"
    },
    {
      "ticker": "REMX",
      "name": "VanEck Rare Earth and Strategic Metals ETF",
      "issuer": "VanEck / VanEck ETF Trust",
      "cik": "0001137360",
      "series_id": "S000030045"
    },
    {
      "ticker": "IYLD",
      "name": "iShares Morningstar Multi-Asset Income ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000036830"
    },
    {
      "ticker": "AOA",
      "name": "iShares Core Aggressive Allocation ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000023588"
    },
    {
      "ticker": "AOM",
      "name": "iShares Core Moderate Allocation ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000023586"
    },
    {
      "ticker": "AOK",
      "name": "iShares Core Conservative Allocation ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000023585"
    },
    {
      "ticker": "AOR",
      "name": "iShares Core Growth Allocation ETF",
      "issuer": "BlackRock / iShares Trust",
      "cik": "0001100663",
      "series_id": "S000023587"
    }
  ]
};