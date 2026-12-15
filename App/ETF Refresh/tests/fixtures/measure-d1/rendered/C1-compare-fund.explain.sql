EXPLAIN QUERY PLAN WITH h AS MATERIALIZED (SELECT id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country FROM fund_holdings_monthly WHERE series_id = 'S000006410' AND report_month = '2026-06' LIMIT 20001),
fits AS MATERIALIZED (SELECT (SELECT COUNT(*) FROM h) <= 20000 AS ok)
SELECT * FROM (SELECT 't' AS k, 0 AS f, NULL AS g, ROW_NUMBER() OVER (ORDER BY weight_pct DESC, id) AS o,
        security_name AS s1, security_ticker AS s2, cusip AS s3, asset_cat AS s4, weight_pct AS n1, NULL AS n2, NULL AS n3
        FROM fits CROSS JOIN h WHERE fits.ok) WHERE o <= 10
UNION ALL
SELECT * FROM (SELECT 'c', 0, NULL, ROW_NUMBER() OVER (ORDER BY SUM(weight_pct) DESC, issuer_country DESC) AS o,
        issuer_country, NULL, NULL, NULL, SUM(weight_pct), NULL, NULL
        FROM fits CROSS JOIN h WHERE issuer_country IS NOT NULL AND fits.ok GROUP BY issuer_country) WHERE o <= 5
UNION ALL
SELECT 'k', 0, NULL, 0, NULL, NULL, NULL, NULL, SUM(CASE WHEN rn <= 10 THEN weight_pct ELSE 0 END), MAX(weight_pct), COUNT(*)
        FROM (SELECT weight_pct, ROW_NUMBER() OVER (ORDER BY weight_pct DESC) AS rn FROM fits CROSS JOIN h WHERE weight_pct > 0 AND fits.ok)
UNION ALL
SELECT 'z', 0, NULL, 0, NULL, NULL, NULL, NULL, (SELECT COUNT(*) FROM h), NULL, NULL;
