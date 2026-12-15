EXPLAIN QUERY PLAN WITH ha AS MATERIALIZED (SELECT id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country FROM fund_holdings_monthly WHERE series_id = 'S000004266' AND report_month = '2026-02' LIMIT 20001),
     hb AS MATERIALIZED (SELECT id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country FROM fund_holdings_monthly WHERE series_id = 'S000004266' AND report_month = '2025-11' LIMIT 20001),
pr AS MATERIALIZED (
  SELECT x.id AS xid, y.id AS yid, x.security_name, x.cusip, x.security_ticker, x.weight_pct AS xw, y.weight_pct AS yw,
         x.asset_cat, x.issuer_country
  FROM ha x JOIN hb y ON y.cusip = x.cusip
  WHERE x.cusip IS NOT NULL AND x.cusip NOT IN ('000000000', '') AND x.weight_pct > 0 AND y.weight_pct > 0
  UNION ALL
  SELECT x.id, y.id, x.security_name, x.cusip, x.security_ticker, x.weight_pct, y.weight_pct, x.asset_cat, x.issuer_country
  FROM ha x JOIN hb y ON y.security_name = x.security_name
  WHERE (x.cusip IS NULL OR x.cusip IN ('000000000', '')) AND x.weight_pct > 0 AND y.weight_pct > 0
  LIMIT 40001),
fits AS MATERIALIZED (SELECT CASE WHEN (SELECT COUNT(*) FROM ha) <= 20000 AND (SELECT COUNT(*) FROM hb) <= 20000 THEN (SELECT COUNT(*) FROM pr) <= 40000 ELSE 0 END AS ok)
SELECT 'p' AS k, 0 AS f, 1 AS g, 0 AS o, NULL AS s1, NULL AS s2, NULL AS s3, NULL AS s4,
       (SELECT s FROM (SELECT SUM(MIN(xw, yw)) OVER (ORDER BY xid, yid ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING) AS s
                       FROM fits CROSS JOIN pr WHERE fits.ok) LIMIT 1) AS n1, (SELECT ok FROM fits) AS n2, NULL AS n3;
