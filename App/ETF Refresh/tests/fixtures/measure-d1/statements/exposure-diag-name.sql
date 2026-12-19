WITH 
  lm AS (
    SELECT s.series_id, MAX(s.report_month) AS report_month, MAX(s.filing_date) AS filing_date
    FROM fund_snapshot_monthly s
    WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                  WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
      AND s.series_id = ?1
    GROUP BY s.series_id)
SELECT 'n' AS k, h.ticker AS c1, h.security_name AS c2, h.weight_pct AS c3, h.security_ticker AS c4, h.cusip AS c5,
       h.report_month AS c6,
       CASE WHEN UPPER(h.security_ticker) = ?3 OR UPPER(h.security_name) LIKE ?4 THEN 1 ELSE 0 END AS c7,
       CASE WHEN m.ticker IS NULL THEN 0 ELSE 1 END AS c8
FROM lm
  CROSS JOIN fund_holdings_monthly h ON h.series_id = lm.series_id AND h.report_month = lm.report_month
LEFT JOIN etf_master m ON m.ticker = h.ticker
WHERE UPPER(h.security_name) LIKE ?2 OR h.cusip = ?5
ORDER BY h.weight_pct DESC
LIMIT ?6
