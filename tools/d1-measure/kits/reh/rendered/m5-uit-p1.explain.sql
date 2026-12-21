EXPLAIN QUERY PLAN SELECT COUNT(*) AS n, COALESCE(SUM(series_id IS NULL), 0) AS nulls
FROM fund_entity_link WHERE etf_symbol IN ('SPY', 'QQQ', 'DIA', 'MDY');
