EXPLAIN QUERY PLAN UPDATE fund_entity_link SET series_id = NULL
WHERE (etf_symbol = 'SPY' AND series_id = 'C0000884394') OR (etf_symbol = 'QQQ' AND series_id = 'S000101292')
   OR (etf_symbol = 'DIA' AND series_id = 'C0001041130') OR (etf_symbol = 'MDY' AND series_id = 'C0000936958');;
