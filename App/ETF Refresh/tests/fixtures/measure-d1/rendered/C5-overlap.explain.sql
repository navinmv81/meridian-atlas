EXPLAIN QUERY PLAN WITH ha AS MATERIALIZED (SELECT id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country FROM fund_holdings_monthly WHERE series_id = 'S000002564' AND report_month = '2026-03' LIMIT 20001),
     hb AS MATERIALIZED (SELECT id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country FROM fund_holdings_monthly WHERE series_id = 'S000004362' AND report_month = '2026-05' LIMIT 20001),
pairs AS MATERIALIZED (
  SELECT x.id AS xid, y.id AS yid, x.security_name, x.cusip, x.security_ticker, x.weight_pct AS xw, y.weight_pct AS yw,
         x.asset_cat, x.issuer_country
  FROM ha x JOIN hb y ON y.cusip = x.cusip
  WHERE x.cusip IS NOT NULL AND x.cusip NOT IN ('000000000', '') AND x.weight_pct > 0 AND y.weight_pct > 0
  UNION ALL
  SELECT x.id, y.id, x.security_name, x.cusip, x.security_ticker, x.weight_pct, y.weight_pct, x.asset_cat, x.issuer_country
  FROM ha x JOIN hb y ON y.security_name = x.security_name
  WHERE (x.cusip IS NULL OR x.cusip IN ('000000000', '')) AND x.weight_pct > 0 AND y.weight_pct > 0
  LIMIT 40001),
sh AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY security_name ORDER BY xid, yid) AS r FROM pairs),
na AS (SELECT issuer_country AS c, COUNT(*) AS n FROM ha WHERE issuer_country IS NOT NULL GROUP BY issuer_country),
nb AS (SELECT issuer_country AS c, COUNT(*) AS n FROM hb WHERE issuer_country IS NOT NULL GROUP BY issuer_country),
ca AS (SELECT c, SUM(v) AS w FROM (
      SELECT x.issuer_country AS c, (x.weight_pct * 32769.0 - (x.weight_pct * 32769.0 - x.weight_pct)) * nb.n AS v FROM ha x JOIN nb ON nb.c = x.issuer_country
      UNION ALL
      SELECT x.issuer_country, (x.weight_pct - (x.weight_pct * 32769.0 - (x.weight_pct * 32769.0 - x.weight_pct))) * nb.n FROM ha x JOIN nb ON nb.c = x.issuer_country)
    GROUP BY c),
cb AS (SELECT c, SUM(v) AS w FROM (
      SELECT x.issuer_country AS c, (x.weight_pct * 32769.0 - (x.weight_pct * 32769.0 - x.weight_pct)) * na.n AS v FROM hb x JOIN na ON na.c = x.issuer_country
      UNION ALL
      SELECT x.issuer_country, (x.weight_pct - (x.weight_pct * 32769.0 - (x.weight_pct * 32769.0 - x.weight_pct))) * na.n FROM hb x JOIN na ON na.c = x.issuer_country)
    GROUP BY c),
fits AS MATERIALIZED (SELECT CASE WHEN (SELECT COUNT(*) FROM ha) <= 20000 AND (SELECT COUNT(*) FROM hb) <= 20000 THEN (SELECT COUNT(*) FROM pairs) <= 40000 ELSE 0 END AS ok)
SELECT * FROM (SELECT 's' AS k, ROW_NUMBER() OVER (ORDER BY MIN(xw, yw) DESC, security_name DESC) AS o, security_name, cusip,
                      security_ticker, xw AS a, yw AS b, MIN(xw, yw) AS d, NULL AS e, asset_cat, issuer_country
               FROM fits CROSS JOIN sh WHERE fits.ok AND r = 1) WHERE o <= 100
UNION ALL
SELECT * FROM (SELECT 'c', ROW_NUMBER() OVER (ORDER BY ca.w + cb.w DESC, ca.c DESC) AS o, ca.c, NULL, NULL, ca.w, cb.w, NULL, NULL, NULL, NULL
               FROM fits CROSS JOIN ca JOIN cb ON cb.c = ca.c WHERE fits.ok) WHERE o <= 10
UNION ALL
SELECT 'z', 0, NULL, NULL, NULL, (SELECT SUM(weight_pct) FROM ha WHERE weight_pct > 0), (SELECT SUM(weight_pct) FROM hb WHERE weight_pct > 0),
       (SELECT COUNT(*) FROM ha), (SELECT COUNT(*) FROM hb), (SELECT ok FROM fits), NULL;
