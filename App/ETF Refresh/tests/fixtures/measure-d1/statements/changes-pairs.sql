WITH cur AS MATERIALIZED (SELECT id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country FROM fund_holdings_monthly WHERE series_id = ?1 AND report_month = ?2 LIMIT ?4),
     prv AS MATERIALIZED (SELECT id, security_name, cusip, security_ticker, weight_pct, position_value, asset_cat, issuer_country FROM fund_holdings_monthly WHERE series_id = ?1 AND report_month = ?3 LIMIT ?4),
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
  LIMIT ?6)
SELECT COUNT(*) AS pairs,
       SUM(CASE WHEN cusip IS NULL OR cusip IN ('000000000') THEN 1 ELSE 0 END) AS name_pairs,
       SUM(CASE WHEN cusip = '' THEN 1 ELSE 0 END) AS blank_cusip_pairs,
       SUM(CASE WHEN xw <= 0 OR yw <= 0 THEN 1 ELSE 0 END) AS zero_weight_pairs,
       (SELECT COUNT(*) FROM cur) AS a_rows,
       (SELECT COUNT(*) FROM prv) AS b_rows,
       CASE WHEN (SELECT COUNT(*) FROM cur) <= ?5 AND (SELECT COUNT(*) FROM prv) <= ?5 THEN 1 ELSE 0 END AS rows_fit,
       CASE WHEN COUNT(*) <= ?7 THEN 1 ELSE 0 END AS pairs_fit
FROM pairs
