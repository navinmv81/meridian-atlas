SELECT s.report_month FROM fund_snapshot_monthly s
  WHERE s.series_id = 'S000002564'
    AND EXISTS (SELECT 1 FROM fund_holdings_monthly f
                WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
  ORDER BY s.report_month DESC LIMIT 2;
