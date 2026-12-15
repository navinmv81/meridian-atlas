EXPLAIN QUERY PLAN WITH cur AS MATERIALIZED (SELECT id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country FROM fund_holdings_monthly WHERE series_id = 'S000006410' AND report_month = '2026-06' LIMIT 20001),
     prv AS MATERIALIZED (SELECT id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country FROM fund_holdings_monthly WHERE series_id = 'S000006410' AND report_month = '2026-03' LIMIT 20001),
     cur_c AS MATERIALIZED (SELECT DISTINCT cusip AS k FROM cur WHERE cusip IS NOT NULL),
     cur_n AS MATERIALIZED (SELECT DISTINCT security_name AS k FROM cur WHERE cusip IS NULL AND security_name IS NOT NULL),
     prv_c AS MATERIALIZED (SELECT DISTINCT cusip AS k FROM prv WHERE cusip IS NOT NULL),
     prv_n AS MATERIALIZED (SELECT DISTINCT security_name AS k FROM prv WHERE cusip IS NULL AND security_name IS NOT NULL),
pairs AS MATERIALIZED (
  SELECT x.id AS xid, y.id AS yid, x.security_name, x.cusip, x.security_ticker, x.weight_pct AS xw, y.weight_pct AS yw,
         x.asset_cat, x.issuer_country
  FROM cur x JOIN prv y ON y.cusip = x.cusip
  WHERE x.cusip IS NOT NULL AND x.cusip NOT IN ('000000000')
  UNION ALL
  SELECT x.id, y.id, x.security_name, x.cusip, x.security_ticker, x.weight_pct, y.weight_pct, x.asset_cat, x.issuer_country
  FROM cur x JOIN prv y ON y.security_name = x.security_name
  WHERE (x.cusip IS NULL OR x.cusip IN ('000000000'))
  LIMIT 40001),
wc AS (SELECT *, ROW_NUMBER() OVER (PARTITION BY security_name ORDER BY yw DESC, xid, yid) AS r,
              MAX(cusip) OVER g AS mc, MAX(xw) OVER g AS mxw, MAX(yw) OVER g AS myw
       FROM pairs WHERE ABS(xw - yw) > 0.01 WINDOW g AS (PARTITION BY security_name)),
fits AS MATERIALIZED (SELECT CASE WHEN (SELECT COUNT(*) FROM cur) <= 20000 AND (SELECT COUNT(*) FROM prv) <= 20000 THEN (SELECT COUNT(*) FROM pairs) <= 40000 ELSE 0 END AS ok)
SELECT * FROM (SELECT 'n' AS k, ROW_NUMBER() OVER (ORDER BY x.weight_pct DESC, x.id) AS o, x.security_name, x.cusip,
                      x.security_ticker, x.weight_pct AS a, NULL AS b, NULL AS d, x.position_value, x.asset_cat
               FROM fits CROSS JOIN cur x
               WHERE fits.ok AND (x.cusip IS NULL OR x.cusip NOT IN (SELECT cusip FROM prv WHERE cusip IS NOT NULL))
                 AND (x.security_name IS NULL OR x.security_name NOT IN (SELECT security_name FROM prv WHERE cusip IS NULL AND security_name IS NOT NULL))) WHERE o <= 50
UNION ALL
SELECT * FROM (SELECT 'x', ROW_NUMBER() OVER (ORDER BY x.weight_pct DESC, x.id) AS o, x.security_name, x.cusip,
                      x.security_ticker, x.weight_pct, NULL, NULL, x.position_value, x.asset_cat
               FROM fits CROSS JOIN prv x
               WHERE fits.ok AND (x.cusip IS NULL OR x.cusip NOT IN (SELECT cusip FROM cur WHERE cusip IS NOT NULL))
                 AND (x.security_name IS NULL OR x.security_name NOT IN (SELECT security_name FROM cur WHERE cusip IS NULL AND security_name IS NOT NULL))) WHERE o <= 50
UNION ALL
SELECT * FROM (SELECT 'w', ROW_NUMBER() OVER (ORDER BY ABS(mxw - myw) DESC, security_name DESC) AS o, security_name, mc,
                      security_ticker, xw, yw, xw - yw, NULL, asset_cat
               FROM fits CROSS JOIN wc WHERE fits.ok AND r = 1) WHERE o <= 20
UNION ALL
SELECT 'z', 0, NULL, NULL, NULL, (SELECT COUNT(*) FROM cur), (SELECT COUNT(*) FROM prv), (SELECT ok FROM fits), NULL, NULL;
