-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- MA-DEC-HLD.COST migration — step 2: DELETE the headers of the stranded in-progress months (≈ 18 writes:
-- 6 rows × (row + PK autoindex + idx_snapshot_series)). Only after step 1 returned exactly the expected set.
-- Data-driven (review M6) and fail-closed: the statement deletes nothing unless the set still has exactly 6
-- members, so a change between step 1 and step 2 cannot widen it. No DROP, no index change (option 2).
-- Their NULL rows stay (invisible: no header). The resume keys stay: a resume completes the month (legacy
-- sweep, then header — writer M1); an orphaned key's month stays invisible until the C3 clean-up.
-- Run: npx wrangler d1 execute meridian-etf --remote --json --command "<statement>"
-- Read meta.changes (expect 6) and meta.rows_written (expect ≈ 18) from the output.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
DELETE FROM fund_snapshot_monthly
WHERE (series_id, report_month) IN (
        SELECT s.series_id, s.report_month FROM fund_snapshot_monthly s
        WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                      WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month))
  AND (SELECT COUNT(*) FROM fund_snapshot_monthly s
       WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                     WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month)) = 6;
