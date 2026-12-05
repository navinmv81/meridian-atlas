-- MA-DEC-HLD.UIT item 3 (HLD-05, EXP-D3) — apply. NOT RUN by the build packet; run by the go-live after the pre-check.
-- One statement, all or nothing: it sets series_id on the 4 UIT link rows to their stored holdings keys only if
-- (a) exactly the 4 rows exist with series_id NULL, (b) etf_master carries exactly those 4 keys, and (c) no link row
-- carries any of the keys yet. Otherwise it changes 0 rows. The uncorrelated guards are evaluated once, before any
-- row changes. Only series_id is written; etf_symbol (PK), entity_id, source and created_at are not in the SET.
-- EXPECT: changes 4 (re-run: 0). rows_written ≈ 4–8 (4 rows + any index containing series_id; pre-check P5).
-- Rollback: ma-dec-hld-uit-link-rollback.sql.
UPDATE fund_entity_link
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
                  WHERE series_id IN ('C0000884394', 'S000101292', 'C0001041130', 'C0000936958'));
