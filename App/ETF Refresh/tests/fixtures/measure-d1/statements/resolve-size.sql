SELECT s.series_id, s.report_month, s.holdings_count FROM fund_snapshot_monthly s
  WHERE s.series_id = ?
    AND EXISTS (SELECT 1 FROM fund_holdings_monthly f
                WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
  ORDER BY s.report_month DESC LIMIT ?
