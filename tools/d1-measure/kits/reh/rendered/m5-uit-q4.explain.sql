EXPLAIN QUERY PLAN SELECT fel.etf_symbol, s.series_id, s.report_month, fel.entity_id, s.holdings_count
FROM fund_snapshot_monthly s
JOIN fund_entity_link fel ON fel.series_id = s.series_id
LEFT JOIN fund_exposure_coverage c ON c.report_month = s.report_month AND c.holder_entity_id = fel.entity_id
WHERE fel.etf_symbol IN ('SPY', 'QQQ', 'DIA', 'MDY') AND s.report_month >= '2026-04' AND c.holder_entity_id IS NULL
  AND EXISTS (SELECT 1 FROM fund_holdings_monthly f INDEXED BY idx_holdings_status_series_month
              WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
ORDER BY fel.etf_symbol, s.report_month;
