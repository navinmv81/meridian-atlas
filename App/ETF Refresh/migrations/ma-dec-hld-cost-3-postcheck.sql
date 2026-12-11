-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- MA-DEC-HLD.COST migration — step 3: POST-CHECK (read-only), straight after step 2.
-- MA-DEC-HLD.COST.FIX: the pair list is the day's set from step 1a (N pairs), not a fixed six.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════

-- 3a. No header month has NULL rows any more. EXPECT n = 0.
SELECT COUNT(*) AS n FROM fund_snapshot_monthly s
WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
              WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month);

-- 3b. The N (series_id, report_month) pairs from step 1a have no header (PK probes, ≈ N reads). EXPECT n = 0.
--     TEMPLATE: replace {PAIRS} with one ('<series_id>', '<report_month>') tuple per 1a row, verbatim from the 1a
--     JSON, comma-separated, in 1a's order — e.g. ('S000012345', '2026-05'), ('S000067890', '2026-06').
--     Unrendered, the statement is a syntax error (never a false 0).
SELECT COUNT(*) AS n FROM fund_snapshot_monthly WHERE (series_id, report_month) IN (VALUES {PAIRS});

-- 3c. The resume keys are unchanged (the same N keys and values as step 1c).
SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset`' ORDER BY key;
