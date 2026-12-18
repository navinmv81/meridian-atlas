WITH nh AS (
  SELECT s.series_id, MAX(s.report_month) AS report_month, s.holdings_count
  FROM fund_snapshot_monthly s
  WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
  GROUP BY s.series_id),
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
FROM nh LEFT JOIN tk ON tk.series_id = nh.series_id
