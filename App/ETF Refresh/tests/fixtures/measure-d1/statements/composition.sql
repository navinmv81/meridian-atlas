SELECT SUM(n) AS total_rows,
       SUM(n_null) AS null_cusip_rows,
       SUM(n_blank) AS blank_cusip_rows,
       SUM(n_zero) AS zero_cusip_rows,
       SUM(CASE WHEN nc = 1 THEN n ELSE 0 END) AS no_cusip_rows,
       SUM(CASE WHEN nc = 0 THEN 1 ELSE 0 END) AS distinct_cusips,
       SUM(CASE WHEN nc = 0 AND n > 1 THEN n ELSE 0 END) AS dup_cusip_rows,
       SUM(CASE WHEN nc = 0 AND n > 1 THEN 1 ELSE 0 END) AS dup_cusip_keys,
       MAX(CASE WHEN nc = 0 THEN n END) AS largest_cusip_group,
       MAX(CASE WHEN nc = 1 AND k IS NOT NULL THEN n END) AS largest_no_cusip_name_group,
       SUM(CASE WHEN nc = 1 AND k IS NULL THEN n ELSE 0 END) AS no_cusip_null_name_rows
FROM (SELECT CASE WHEN cusip IS NULL OR cusip IN ('', '000000000') THEN 1 ELSE 0 END AS nc,
             CASE WHEN cusip IS NULL OR cusip IN ('', '000000000') THEN security_name ELSE cusip END AS k,
             COUNT(*) AS n,
             SUM(CASE WHEN cusip IS NULL THEN 1 ELSE 0 END) AS n_null,
             SUM(CASE WHEN cusip = '' THEN 1 ELSE 0 END) AS n_blank,
             SUM(CASE WHEN cusip = '000000000' THEN 1 ELSE 0 END) AS n_zero
      FROM fund_holdings_monthly INDEXED BY idx_holdings_series_month
      WHERE series_id = ?1 AND report_month = ?2
      GROUP BY nc, k)
