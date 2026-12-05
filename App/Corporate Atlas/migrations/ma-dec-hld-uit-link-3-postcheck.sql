-- MA-DEC-HLD.UIT item 3 — post-check, READ ONLY. Run after the apply.

-- Q1. The 4 rows carry their keys. EXPECT: n 4.
SELECT COUNT(*) AS n FROM fund_entity_link
WHERE (etf_symbol = 'SPY' AND series_id = 'C0000884394') OR (etf_symbol = 'QQQ' AND series_id = 'S000101292')
   OR (etf_symbol = 'DIA' AND series_id = 'C0001041130') OR (etf_symbol = 'MDY' AND series_id = 'C0000936958');

-- Q2. The rows themselves. EXPECT: entity_id, source and created_at equal to pre-check P2, row for row.
SELECT etf_symbol, series_id, entity_id, source, created_at
FROM fund_entity_link WHERE etf_symbol IN ('SPY', 'QQQ', 'DIA', 'MDY') ORDER BY etf_symbol;

-- Q3. Each key is carried by exactly one link row. EXPECT: 4 rows, each n 1.
SELECT series_id, COUNT(*) AS n FROM fund_entity_link
WHERE series_id IN ('C0000884394', 'S000101292', 'C0001041130', 'C0000936958') GROUP BY series_id ORDER BY series_id;

-- Q4. Back-fill reach (EXP-D3): holder-months now eligible for the 06:00 back-fill = headers ≥ 2026-04 with complete rows
-- and no coverage row yet. EXPECT: one row per stored month of the 4 funds that has no fund_exposure_coverage row
-- (as of 27 Nov: SPY 2026-09, QQQ 2026-06 or later, DIA 2026-07, MDY 2026-09).
SELECT fel.etf_symbol, s.series_id, s.report_month, fel.entity_id, s.holdings_count
FROM fund_snapshot_monthly s
JOIN fund_entity_link fel ON fel.series_id = s.series_id
LEFT JOIN fund_exposure_coverage c ON c.report_month = s.report_month AND c.holder_entity_id = fel.entity_id
WHERE fel.etf_symbol IN ('SPY', 'QQQ', 'DIA', 'MDY') AND s.report_month >= '2026-04' AND c.holder_entity_id IS NULL
  AND EXISTS (SELECT 1 FROM fund_holdings_monthly f INDEXED BY idx_holdings_status_series_month
              WHERE f.snapshot_status = 'complete' AND f.series_id = s.series_id AND f.report_month = s.report_month)
ORDER BY fel.etf_symbol, s.report_month;
