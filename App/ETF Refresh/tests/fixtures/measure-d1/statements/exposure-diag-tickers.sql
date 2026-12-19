WITH 
  lm AS (
    SELECT s.series_id, MAX(s.report_month) AS report_month, MAX(s.filing_date) AS filing_date
    FROM fund_snapshot_monthly s
    WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                  WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
      AND s.series_id = ?1
    GROUP BY s.series_id),
g AS MATERIALIZED (
  SELECT h.ticker AS t, MAX(lm.report_month) AS rm, COUNT(*) AS n,
         SUM(CASE WHEN h.weight_pct > 0 THEN 1 ELSE 0 END) AS n_pos
  FROM lm
  CROSS JOIN fund_holdings_monthly h ON h.series_id = lm.series_id AND h.report_month = lm.report_month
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
FROM etf_master m2 WHERE m2.ticker = ?3
