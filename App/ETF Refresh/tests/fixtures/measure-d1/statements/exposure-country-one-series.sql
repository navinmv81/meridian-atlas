WITH 
  lm AS (
    SELECT s.series_id, MAX(s.report_month) AS report_month, MAX(s.filing_date) AS filing_date
    FROM fund_snapshot_monthly s
    WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                  WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
      AND s.series_id = ?3
    GROUP BY s.series_id),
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
       NULL, NULL, NULL, NULL, NULL, NULL
