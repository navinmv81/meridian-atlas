EXPLAIN QUERY PLAN UPDATE fund_entity_link
SET series_id = CASE etf_symbol
    WHEN 'SPY' THEN 'C0000884394'
    WHEN 'QQQ' THEN 'S000101292'
    WHEN 'DIA' THEN 'C0001041130'
    WHEN 'MDY' THEN 'C0000936958' END
WHERE etf_symbol IN ('SPY', 'QQQ', 'DIA', 'MDY') AND series_id IS NULL
  AND (SELECT COUNT(*) FROM fund_entity_link WHERE etf_symbol IN ('SPY', 'QQQ', 'DIA', 'MDY') AND series_id IS NULL) = 4
  AND (SELECT COUNT(*) FROM etf_master
       WHERE (ticker = 'SPY' AND series_id = 'C0000884394') OR (ticker = 'QQQ' AND series_id = 'S000101292')
          OR (ticker = 'DIA' AND series_id = 'C0001041130') OR (ticker = 'MDY' AND series_id = 'C0000936958')) = 4
  AND NOT EXISTS (SELECT 1 FROM fund_entity_link
                  WHERE series_id IN ('C0000884394', 'S000101292', 'C0001041130', 'C0000936958'));;
