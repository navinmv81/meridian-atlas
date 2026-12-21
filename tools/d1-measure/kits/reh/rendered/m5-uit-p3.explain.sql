EXPLAIN QUERY PLAN SELECT COUNT(*) AS n FROM etf_master
WHERE (ticker = 'SPY' AND series_id = 'C0000884394') OR (ticker = 'QQQ' AND series_id = 'S000101292')
   OR (ticker = 'DIA' AND series_id = 'C0001041130') OR (ticker = 'MDY' AND series_id = 'C0000936958');
