WITH nh AS MATERIALIZED (
  SELECT s.series_id, MAX(s.report_month) AS report_month, s.holdings_count
  FROM fund_snapshot_monthly s
  WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
  GROUP BY s.series_id),
u AS (
  SELECT 1 AS served, holdings_count, report_month FROM nh
  UNION ALL
  SELECT 0, holdings_count, report_month FROM fund_snapshot_monthly),
z AS MATERIALIZED (
  SELECT SUM(served) AS series,
         SUM(CASE WHEN served = 1 THEN holdings_count END) AS sigma,
         SUM(1 - served) AS headers,
         MAX(CASE WHEN served = 1 THEN report_month END) AS max_served,
         MAX(CASE WHEN served = 0 THEN report_month END) AS max_header,
         SUM(CASE WHEN served = 1 AND holdings_count IS NULL THEN 1 ELSE 0 END) AS unknown,
         SUM(CASE WHEN served = 0 THEN holdings_count END) AS sigma_all
  FROM u),
d AS (
  SELECT series, sigma, headers, max_served, max_header, unknown, sigma_all,
         MAX(0, sigma - ?1) * ?3 + 2 * MAX(0, headers - ?2) AS delta
  FROM z)
SELECT 'z' AS k, series AS c1, sigma AS c2, headers AS c3, max_served AS c4, max_header AS c5, unknown AS c6,
       sigma_all AS c7, delta AS c8, ?4 AS c9
FROM d
UNION ALL
SELECT 'ok', series, sigma, headers, max_served, max_header, unknown, sigma_all, delta, ?4
FROM d
WHERE unknown = 0 AND delta <= ?4
