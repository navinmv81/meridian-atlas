EXPLAIN QUERY PLAN SELECT series_id, report_month, holdings_count FROM fund_snapshot_monthly
WHERE holdings_count BETWEEN 150 AND 350 OR holdings_count BETWEEN 3500 AND 6000
ORDER BY holdings_count LIMIT 40;
