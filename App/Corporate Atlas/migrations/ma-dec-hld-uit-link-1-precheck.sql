-- MA-DEC-HLD.UIT item 3 (HLD-05, EXP-D3) — pre-check, READ ONLY. NOT RUN by the build packet; run by the go-live.
-- Run each SELECT; stop (do not apply) unless every result equals its EXPECT line exactly.
-- Keys = the stored holdings keys written by MA-NOV-UIT (27 Nov): SPY/DIA/MDY surrogate 'C' + CIK, QQQ its series id.

-- P1. The 4 link rows exist and all have series_id NULL. EXPECT: n 4, nulls 4.
SELECT COUNT(*) AS n, COALESCE(SUM(series_id IS NULL), 0) AS nulls
FROM fund_entity_link WHERE etf_symbol IN ('SPY', 'QQQ', 'DIA', 'MDY');

-- P2. The rows themselves (record them: the post-check compares entity_id, source and created_at with these).
-- EXPECT: 4 rows, DIA / MDY / QQQ / SPY, series_id NULL.
SELECT etf_symbol, series_id, entity_id, source, created_at
FROM fund_entity_link WHERE etf_symbol IN ('SPY', 'QQQ', 'DIA', 'MDY') ORDER BY etf_symbol;

-- P3. etf_master carries exactly these keys for the 4 tickers. EXPECT: n 4.
SELECT COUNT(*) AS n FROM etf_master
WHERE (ticker = 'SPY' AND series_id = 'C0000884394') OR (ticker = 'QQQ' AND series_id = 'S000101292')
   OR (ticker = 'DIA' AND series_id = 'C0001041130') OR (ticker = 'MDY' AND series_id = 'C0000936958');

-- P4. No other link row already carries one of the keys (a second holder for the same holdings). EXPECT: n 0.
SELECT COUNT(*) AS n FROM fund_entity_link
WHERE series_id IN ('C0000884394', 'S000101292', 'C0001041130', 'C0000936958');

-- P5. Indexes on fund_entity_link (write cost: 1 per row + 1 per index containing series_id; expected 4–8).
-- EXPECT: no UNIQUE index that contains series_id. Record the list for the report.
SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = 'fund_entity_link';
