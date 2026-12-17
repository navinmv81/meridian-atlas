WITH nh AS (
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
ORDER BY band
