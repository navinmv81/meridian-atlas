EXPLAIN QUERY PLAN WITH 
  lm AS (
    SELECT s.series_id, MAX(s.report_month) AS report_month, MAX(s.filing_date) AS filing_date
    FROM fund_snapshot_monthly s
    WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                  WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
    GROUP BY s.series_id),
hit AS MATERIALIZED (
  SELECT h.ticker AS etf_ticker, m.name AS etf_name, m.net_assets, m.issuer, m.asset_class,
         h.weight_pct, h.position_value, h.security_name, h.cusip, h.report_month,
         h.security_ticker, lm.filing_date
  FROM lm
  CROSS JOIN fund_holdings_monthly h ON h.series_id = lm.series_id AND h.report_month = lm.report_month
  JOIN etf_master m ON m.ticker = h.ticker
  WHERE (UPPER(h.security_ticker) = 'APPLE' OR UPPER(h.security_name) LIKE '%APPLE%')
    AND h.weight_pct > 0),
agg AS MATERIALIZED (
  SELECT COUNT(*) AS n, COUNT(DISTINCT etf_ticker) AS fund_count, SUM(net_assets) AS total_assets,
         MAX(filing_date) AS filing_date
  FROM hit),
tk AS (SELECT DISTINCT hit.security_ticker AS k FROM agg CROSS JOIN hit
       WHERE agg.n <= 1000 AND UPPER(hit.security_ticker) = 'APPLE'),
tn AS (SELECT DISTINCT UPPER(TRIM(hit.security_name)) AS k FROM agg CROSS JOIN hit
       WHERE agg.n <= 1000 AND UPPER(hit.security_name) LIKE '%APPLE%'),
tc AS (SELECT DISTINCT hit.cusip AS k FROM agg CROSS JOIN hit
       WHERE agg.n <= 1000 AND length(hit.cusip) = 9
         AND hit.cusip NOT GLOB '*[^0-9A-Za-z]*'
         AND replace(hit.cusip, substr(hit.cusip, 1, 1), '') <> '')
SELECT (SELECT n FROM agg) AS hits, (SELECT COUNT(*) FROM tc) AS tc;
