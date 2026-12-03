-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- MA-DEC-HLD.COST migration — step 1: PRE-CHECK (read-only). Review M6: the delete is driven by the data,
-- not by the key list. Run with meridian-holdings PAUSED (hold), outside 04–05Z and the freeze windows.
-- Run each statement with `npx wrangler d1 execute meridian-etf --remote --json --command "<statement>"`
-- and keep the full JSON output in the release record (statement 1b is the header backup for rollback).
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════

-- 1a. Header months that still have NULL (old-writer, never marked complete) rows. Review X3: SCAN header
--     COVERING idx_snapshot_series + one covering EXISTS seek each ≈ 1.6k reads.
SELECT s.series_id, s.report_month, s.ticker, s.holdings_count
FROM fund_snapshot_monthly s
WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
              WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month)
ORDER BY s.series_id, s.report_month;

-- 1b. Backup of those header rows (all columns) — needed by ma-dec-hld-cost-rollback.sql step R3.
SELECT s.* FROM fund_snapshot_monthly s
WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
              WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month)
ORDER BY s.series_id, s.report_month;

-- 1c. The resume keys (PK range on holdings_pipeline_state; '`' sorts right after '_').
SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset`' ORDER BY key;

-- EXPECTED SET (DATA2 §4, CR.REVIEW §6): exactly 6 rows in 1a, one per resume key, ticker + month equal to
-- the key's offset_<TICKER>_<YYYY-MM>:
--     AVEM 2026-05 · BND 2026-06 · BNDX 2026-07 · IGLB 2026-08 · MBB 2026-08 · ONEQ 2026-08
-- and 1c lists exactly those 6 keys.
-- STOP RULE: if 1a is not exactly that set (an extra month, a missing month, a ticker/month that differs from
-- its key, or 1c differs), do NOT run step 2. Stop and report — any other header month with NULL rows is a
-- strand the CR did not analyse (review M6).
