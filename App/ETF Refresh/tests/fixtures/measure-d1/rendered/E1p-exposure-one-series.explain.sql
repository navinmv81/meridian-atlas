EXPLAIN QUERY PLAN WITH 
  lm AS (
    SELECT s.series_id, MAX(s.report_month) AS report_month, MAX(s.filing_date) AS filing_date
    FROM fund_snapshot_monthly s
    WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                  WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
      AND s.series_id = 'S000004310'
    GROUP BY s.series_id),
hit AS MATERIALIZED (
  SELECT h.ticker AS etf_ticker, m.name AS etf_name, m.net_assets, m.issuer, m.asset_class,
         h.weight_pct, h.position_value, h.security_name, h.cusip, h.report_month,
         h.security_ticker, lm.filing_date
  FROM lm
  CROSS JOIN fund_holdings_monthly h ON h.series_id = lm.series_id AND h.report_month = lm.report_month
  JOIN etf_master m ON m.ticker = h.ticker
  WHERE (UPPER(h.security_ticker) = 'NVDA' OR UPPER(h.security_name) LIKE '%NVDA%')
    AND h.weight_pct > 0),
agg AS MATERIALIZED (
  SELECT COUNT(*) AS n, COUNT(DISTINCT etf_ticker) AS fund_count, SUM(net_assets) AS total_assets,
         MAX(filing_date) AS filing_date
  FROM hit),
tk AS (SELECT DISTINCT hit.security_ticker AS k FROM agg CROSS JOIN hit
       WHERE agg.n <= 1000 AND UPPER(hit.security_ticker) = 'NVDA'),
tn AS (SELECT DISTINCT UPPER(TRIM(hit.security_name)) AS k FROM agg CROSS JOIN hit
       WHERE agg.n <= 1000 AND UPPER(hit.security_name) LIKE '%NVDA%'),
tc AS (SELECT DISTINCT hit.cusip AS k FROM agg CROSS JOIN hit
       WHERE agg.n <= 1000 AND length(hit.cusip) = 9
         AND hit.cusip NOT GLOB '*[^0-9A-Za-z]*'
         AND replace(hit.cusip, substr(hit.cusip, 1, 1), '') <> ''),
tcn AS MATERIALIZED (SELECT COUNT(*) AS n FROM (SELECT 1 FROM tc CROSS JOIN fund_holdings_monthly c ON c.cusip = tc.k LIMIT 13000 + 1)),
cand AS (
  SELECT x.id FROM tk CROSS JOIN fund_holdings_monthly x ON x.security_ticker = tk.k
  UNION SELECT y.id FROM tn CROSS JOIN fund_holdings_monthly y ON UPPER(TRIM(y.security_name)) = tn.k
  UNION SELECT z.id FROM tcn CROSS JOIN tc CROSS JOIN fund_holdings_monthly z ON z.cusip = tc.k WHERE tcn.n <= 13000),
tr AS (
  SELECT t.report_month, COUNT(DISTINCT t.ticker) AS fund_count, AVG(t.weight_pct) AS avg_weight
  FROM cand CROSS JOIN fund_holdings_monthly t ON t.id = cand.id   -- CROSS JOIN: cand stays the outer loop (id seeks)
  WHERE (UPPER(t.security_ticker) = 'NVDA' OR UPPER(t.security_name) LIKE '%NVDA%')
    AND t.weight_pct > 0
  GROUP BY t.report_month
  ORDER BY t.report_month DESC
  LIMIT 3)
SELECT 'r' AS k, etf_ticker AS c1, etf_name AS c2, net_assets AS c3, issuer AS c4, asset_class AS c5,
       weight_pct AS c6, position_value AS c7, security_name AS c8, cusip AS c9, report_month AS c10
FROM (SELECT * FROM hit ORDER BY weight_pct DESC LIMIT 50)
UNION ALL
SELECT 'a', fund_count, total_assets, filing_date, NULL, NULL, NULL, NULL, NULL, NULL, NULL FROM agg
UNION ALL
SELECT 't', report_month, fund_count, avg_weight, NULL, NULL, NULL, NULL, NULL, NULL, NULL FROM tr;
