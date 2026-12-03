-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- MA-DEC-HLD.COST migration — step 3: POST-CHECK (read-only), straight after step 2.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════

-- 3a. No header month has NULL rows any more. EXPECT n = 0.
SELECT COUNT(*) AS n FROM fund_snapshot_monthly s
WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
              WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month);

-- 3b. The 6 (series_id, report_month) pairs from step 1a have no header. Fill the pairs from the 1a output
--     (PK probes). EXPECT n = 0.
-- SELECT COUNT(*) AS n FROM fund_snapshot_monthly WHERE (series_id, report_month) IN (VALUES
--   ('<series AVEM>', '2026-05'), ('<series BND>', '2026-06'), ('<series BNDX>', '2026-07'),
--   ('<series IGLB>', '2026-08'), ('<series MBB>', '2026-08'), ('<series ONEQ>', '2026-08'));

-- 3c. The resume keys are unchanged (same 6 keys and values as step 1c).
SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset`' ORDER BY key;
