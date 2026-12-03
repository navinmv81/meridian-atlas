-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- MA-DEC-HLD.COST — RECORD of the live holdings schema (D1 meridian-etf), as read from sqlite_master on
-- 2026-12-03 20:27Z by MA-DEC-HLD.COST.CR (report §3, query Q1/Q3). Closes the repo drift noted in CR §3:
-- 4 of the 7 live indexes on fund_holdings_monthly existed in no migration file, and
-- schema-phase1-holdings.sql omits snapshot_status (added by migrations/a1-a4-upgrade.sql).
--
-- RECORD ONLY. Every statement is IF NOT EXISTS, so applying it to live is a no-op; it creates nothing
-- that live lacks and DROPS NOTHING. Option 2 (DML-1203-8) keeps all 7 indexes: no DROP INDEX anywhere.
-- Do not run it against live as part of the cost-cut release — it is not a step of the runbook.
-- Index columns are exact (CR §3). Column types/defaults follow schema-phase1-holdings.sql + a1-a4-upgrade.sql.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS fund_snapshot_monthly (
  series_id        TEXT NOT NULL,
  report_month     TEXT NOT NULL,          -- 'YYYY-MM'
  ticker           TEXT,
  net_assets       REAL,
  total_assets     REAL,
  total_liabilities REAL,
  holdings_count   INTEGER,
  monthly_return_1 REAL,
  monthly_return_2 REAL,
  monthly_return_3 REAL,
  derivatives_flag INTEGER DEFAULT 0,
  securities_lending_flag INTEGER DEFAULT 0,
  filing_date      TEXT,
  period_end       TEXT,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (series_id, report_month)    -- sqlite_autoindex_fund_snapshot_monthly_1
);
-- Duplicate of the PK autoindex (CR §3 note: ≈ 1 write per fund-month; out of scope, kept).
CREATE INDEX IF NOT EXISTS idx_snapshot_series ON fund_snapshot_monthly(series_id, report_month);

CREATE TABLE IF NOT EXISTS fund_holdings_monthly (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,   -- + 1 sqlite_sequence write per INSERT
  series_id        TEXT NOT NULL,
  report_month     TEXT NOT NULL,          -- 'YYYY-MM'
  ticker           TEXT,
  security_name    TEXT,
  cusip            TEXT,
  isin             TEXT,
  security_ticker  TEXT,
  position_value   REAL,
  weight_pct       REAL,
  shares           REAL,
  asset_cat        TEXT,
  issuer_country   TEXT,
  is_restricted    INTEGER DEFAULT 0,
  created_at       TEXT NOT NULL DEFAULT (datetime('now')),
  snapshot_status  TEXT DEFAULT 'complete' -- added by a1-a4-upgrade.sql (ALTER TABLE … ADD COLUMN)
);

-- The 7 live secondary indexes (CR §3). In a repo migration before this file: only the first three.
CREATE INDEX IF NOT EXISTS idx_holdings_series_month        ON fund_holdings_monthly(series_id, report_month);
CREATE INDEX IF NOT EXISTS idx_holdings_security            ON fund_holdings_monthly(security_ticker, report_month);
CREATE INDEX IF NOT EXISTS idx_holdings_cusip               ON fund_holdings_monthly(cusip, report_month);
CREATE INDEX IF NOT EXISTS idx_holdings_month               ON fund_holdings_monthly(report_month);
CREATE INDEX IF NOT EXISTS idx_holdings_status_series_month ON fund_holdings_monthly(snapshot_status, series_id, report_month);
CREATE INDEX IF NOT EXISTS idx_holdings_security_name       ON fund_holdings_monthly(UPPER(TRIM(security_name)));
CREATE INDEX IF NOT EXISTS idx_fhm_isin                     ON fund_holdings_monthly(isin) WHERE isin IS NOT NULL;

-- Header contract from MA-DEC-HLD.COST on (meridian-holdings ≥ the COST release): a (series_id, report_month) is
-- served only when its fund_snapshot_monthly row exists AND it has snapshot_status = 'complete' rows. The writer
-- deletes the header first on a (re-)fetch, inserts rows as 'complete', and writes the header last.
