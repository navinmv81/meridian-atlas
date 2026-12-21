EXPLAIN QUERY PLAN SELECT etf_symbol, series_id, entity_id, source, created_at
FROM fund_entity_link WHERE etf_symbol IN ('SPY', 'QQQ', 'DIA', 'MDY') ORDER BY etf_symbol;
