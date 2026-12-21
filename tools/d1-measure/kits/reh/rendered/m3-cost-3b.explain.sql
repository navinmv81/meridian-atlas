EXPLAIN QUERY PLAN SELECT COUNT(*) AS n FROM fund_snapshot_monthly WHERE (series_id, report_month) IN (VALUES ('S000066454', '2026-05'));
