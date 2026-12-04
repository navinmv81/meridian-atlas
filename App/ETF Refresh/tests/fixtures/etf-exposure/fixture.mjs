// MA-DEC-ETF.EXPOSURE — shared fixture for /api/etf-exposure tests: a COMPLETE-data universe (every stored
// fund-month has its header and only 'complete' rows) on the live index set, plus a D1-shaped adapter over
// node:sqlite that records every statement. golden-daae367.json was produced from this fixture by the daae367
// handler (see gen-golden.mjs); the new handler must return the same bodies for the same queries.
import { DatabaseSync } from 'node:sqlite';

// Live schema (CR §3) + etf_aliases as created by migrations/a1-a4-upgrade.sql + holdings_pipeline_state
// (schema-phase1-holdings.sql; MA-DEC-ETF.EXPOSURE2's exposure_rows_YYYY-MM-DD meter lives there).
export const SCHEMA = `
CREATE TABLE etf_master (ticker TEXT PRIMARY KEY, name TEXT, issuer TEXT, asset_class TEXT, index_name TEXT, cik TEXT,
  series_id TEXT, has_nport INTEGER DEFAULT 1, net_assets REAL, coverage_status TEXT DEFAULT 'deep', coverage_depth INTEGER, notes TEXT);
CREATE TABLE fund_snapshot_monthly (series_id TEXT NOT NULL, report_month TEXT NOT NULL, ticker TEXT, net_assets REAL, total_assets REAL,
  total_liabilities REAL, holdings_count INTEGER, monthly_return_1 REAL, monthly_return_2 REAL, monthly_return_3 REAL,
  derivatives_flag INTEGER DEFAULT 0, securities_lending_flag INTEGER DEFAULT 0, filing_date TEXT, period_end TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), PRIMARY KEY (series_id, report_month));
CREATE INDEX idx_snapshot_series ON fund_snapshot_monthly(series_id, report_month);
CREATE TABLE fund_holdings_monthly (id INTEGER PRIMARY KEY AUTOINCREMENT, series_id TEXT NOT NULL, report_month TEXT NOT NULL, ticker TEXT,
  security_name TEXT, cusip TEXT, isin TEXT, security_ticker TEXT, position_value REAL, weight_pct REAL, shares REAL, asset_cat TEXT,
  issuer_country TEXT, is_restricted INTEGER DEFAULT 0, snapshot_status TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE INDEX idx_holdings_series_month ON fund_holdings_monthly(series_id, report_month);
CREATE INDEX idx_holdings_security ON fund_holdings_monthly(security_ticker, report_month);
CREATE INDEX idx_holdings_cusip ON fund_holdings_monthly(cusip, report_month);
CREATE INDEX idx_holdings_month ON fund_holdings_monthly(report_month);
CREATE INDEX idx_holdings_status_series_month ON fund_holdings_monthly(snapshot_status, series_id, report_month);
CREATE INDEX idx_holdings_security_name ON fund_holdings_monthly(UPPER(TRIM(security_name)));
CREATE INDEX idx_fhm_isin ON fund_holdings_monthly(isin) WHERE isin IS NOT NULL;
CREATE TABLE etf_aliases (id INTEGER PRIMARY KEY AUTOINCREMENT, alias TEXT NOT NULL, canonical_name TEXT NOT NULL,
  created_at TEXT DEFAULT (datetime('now')));
CREATE UNIQUE INDEX idx_etf_aliases_alias ON etf_aliases(UPPER(TRIM(alias)));
CREATE TABLE holdings_pipeline_state (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')));`;

// Funds: [ticker, series, net_assets (non-round on purpose: float sums must match bit for bit)]
const FUNDS = [['QQQX', 'S1', 1234567890.12], ['VTIX', 'S2', 987654321.98], ['EFAX', 'S3', 333333333.33],
               ['ACWX', 'S4', 2718281828.46], ['SMLX', 'S5', 141421356.24]];
// Securities: [name, security_ticker, cusip, country]
const SEC = {
  NV:   ['NVIDIA CORP', 'NVDA', '67066G104', 'US'],
  NVL:  ['nvidia corp ', 'nvda', '67066G104', 'US'],          // case / trailing-space variant, same security
  NVC:  ['NVIDIA CORPORATION', null, '67066G104', 'US'],      // older name variant, same CUSIP, no ticker
  AP:   ['APPLE INC', 'AAPL', '037833100', 'US'],
  MS:   ['MICROSOFT CORP', 'MSFT', '594918104', 'US'],
  BP:   ['BP PLC', 'BP', null, 'GB'],
  SH:   ['SHELL PLC', 'SHEL', '000000000', 'GB'],
  TM:   ['TOYOTA MOTOR CORP', '7203', null, 'JP'],
  SY:   ['SONY GROUP CORP', '6758', '', 'JP'],
  CASH: ['CASH', null, null, null],
  MTA:  ['META PLATFORMS INC', 'META', '30303M102', 'US'],
};
// Holdings per fund-month: [secKey, weight_pct, position_value]. Ties in weight_pct are deliberate.
const BOOK = {
  S1: { '2026-06': [['NV', 8.1, 81e6], ['AP', 7.7, 77e6], ['MS', 7.7, 77e6], ['CASH', 0.1, 1e6]],
        '2026-07': [['NV', 8.4, 84e6], ['AP', 7.5, 75e6], ['MS', 7.9, 79e6], ['MTA', 3.3, 33e6]],
        '2026-08': [['NV', 9.123456789, 91234567.89], ['AP', 7.1, 71e6], ['MS', 7.1, 71e6], ['MTA', 3.4, 34e6], ['CASH', 0, 0]] },
  S2: { '2026-05': [['NVC', 2.2, 22e6], ['AP', 4.4, 44e6]],
        '2026-08': [['NV', 2.5, 25e6], ['NVL', 0.25, 2.5e6], ['AP', 4.1, 41e6], ['BP', 0.3, 3e6]] },
  S3: { '2026-07': [['BP', 1.1, 11e6], ['SH', 2.2, 22e6], ['TM', 3.3, 33e6], ['SY', 1.7, 17e6], ['NV', 0.9, 9e6]] },
  S4: { '2026-06': [['NV', 4.0, 40e6], ['TM', 1.0, 10e6], ['BP', 1.0, 10e6]],
        '2026-07': [['NV', 4.2, 42e6], ['TM', 1.1, 11e6], ['BP', 0.9, 9e6], ['SH', 0.9, 9e6], ['MS', 3.1, 31e6]] },
  S5: { '2026-08': [['CASH', 100, 1e8]] },
};

export function makeDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  const fund = db.prepare(`INSERT INTO etf_master (ticker, name, issuer, asset_class, series_id, net_assets, coverage_depth) VALUES (?, ?, ?, ?, ?, ?, 2)`);
  FUNDS.forEach(([t, s, na], i) => fund.run(t, `Fund ${t}`, i % 2 ? 'Issuer B' : 'Issuer A', i === 2 ? 'International' : 'Equity', s, na));
  fund.run('NOSER', 'Fund without series', 'Issuer A', 'Equity', null, 5e8);
  const hold = db.prepare(`INSERT INTO fund_holdings_monthly (series_id, report_month, ticker, security_name, cusip, isin, security_ticker,
    weight_pct, position_value, issuer_country, asset_cat, snapshot_status) VALUES (?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, 'EC', 'complete')`);
  const snap = db.prepare(`INSERT INTO fund_snapshot_monthly (series_id, report_month, ticker, holdings_count, filing_date, period_end) VALUES (?, ?, ?, ?, ?, ?)`);
  const tickerOf = Object.fromEntries(FUNDS.map(([t, s]) => [s, t]));
  for (const [s, months] of Object.entries(BOOK)) {
    for (const [m, rows] of Object.entries(months)) {
      for (const [k, w, pv] of rows) { const [n, st, c, cc] = SEC[k]; hold.run(s, m, tickerOf[s], n, c, st, w, pv, cc); }
      snap.run(s, m, tickerOf[s], rows.length, `${m}-27`, `${m}-30`);   // filing dates long past: freshness is 'stale' or later
    }
  }
  const alias = db.prepare(`INSERT INTO etf_aliases (alias, canonical_name) VALUES (?, ?)`);
  alias.run('NVDA', 'NVIDIA'); alias.run('FACEBOOK', 'META PLATFORMS'); alias.run('GOOGLE', 'ALPHABET');
  return db;
}

// The query set compared against daae367 (UI form: upper-case query + meta=fc; plus the plain and limit forms).
export const GOLDEN_QUERIES = [
  '/api/etf-exposure?stock=NVIDIA&meta=fc', '/api/etf-exposure?stock=NVIDIA', '/api/etf-exposure?stock=NVDA&meta=fc',
  '/api/etf-exposure?stock=nvda', '/api/etf-exposure?stock=AAPL&meta=fc', '/api/etf-exposure?stock=APPLE&meta=fc',
  '/api/etf-exposure?stock=MICROSOFT&meta=fc', '/api/etf-exposure?stock=FACEBOOK&meta=fc', '/api/etf-exposure?stock=GOOGLE&meta=fc',
  '/api/etf-exposure?stock=CORP&meta=fc', '/api/etf-exposure?stock=CORP&limit=2', '/api/etf-exposure?stock=C&meta=fc',
  '/api/etf-exposure?stock=CASH&meta=fc', '/api/etf-exposure?stock=ZZZNOTHING&meta=fc', '/api/etf-exposure?stock=7203',
  '/api/etf-exposure?country=US&meta=fc', '/api/etf-exposure?country=US', '/api/etf-exposure?country=gb&meta=fc',
  '/api/etf-exposure?country=JP&meta=fc', '/api/etf-exposure?country=JP&limit=1', '/api/etf-exposure?country=FR&meta=fc',
  '/api/etf-exposure?stock=NVIDIA&country=GB&meta=fc',
];

export function d1(db, calls) {
  const stmt = (sql, params = []) => ({
    bind: (...p) => stmt(sql, p),
    async all() { calls.push({ sql, params }); const rows = db.prepare(sql).all(...params); return { results: rows, meta: { rows_read: rows.length } }; },
    async first() { calls.push({ sql, params }); return db.prepare(sql).get(...params) ?? null; },
    async run() { calls.push({ sql, params }); const r = db.prepare(sql).run(...params); return { meta: { changes: Number(r.changes) } }; },
  });
  return { prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.all())) };
}

// freshness.status depends on the clock (buildFcMeta); everything else in the body is data.
export function stable(body) {
  const b = JSON.parse(JSON.stringify(body));
  if (b && b.meta && b.meta.freshness) delete b.meta.freshness.status;
  return b;
}
