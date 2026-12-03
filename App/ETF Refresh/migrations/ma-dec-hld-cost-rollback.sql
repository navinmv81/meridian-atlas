-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- MA-DEC-HLD.COST — ROLLBACK SQL (CR §8, review M4). Order is fixed by the runbook:
--   1. `wrangler rollback` meridian-holdings to the pre-COST version FIRST (never the readers alone while the
--      header-gated writer is live — the old readers would serve held months, whose rows are 'complete').
--   2. Run R1 (once per resume key) BEFORE any old-code run.
--   3. Roll back meridian-proxy, then meridian-entities-api.
--   4. Optional R3: restore the headers the migration deleted (only if the migration ran).
-- Run each statement with `npx wrangler d1 execute meridian-etf --remote --json --command "<statement>"`.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════

-- R0. The resume keys at rollback time (each names a month the new writer may have left held).
SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset`' ORDER BY key;

-- R1. For EACH key offset_<TICKER>_<YYYY-MM> from R0 (series_id from etf_master.ticker = <TICKER>): reset the
--     header-less month's 'complete' rows to NULL, so the old readers (status filter only) do not serve the
--     partial month. ≤ 3,500 rows × 2 writes per held fund. One bounded statement per key:
-- UPDATE fund_holdings_monthly SET snapshot_status = NULL
-- WHERE series_id = '<series_id>' AND report_month = '<YYYY-MM>' AND snapshot_status = 'complete'
--   AND NOT EXISTS (SELECT 1 FROM fund_snapshot_monthly s WHERE s.series_id = '<series_id>' AND s.report_month = '<YYYY-MM>');

-- R2. Verification, per key: EXPECT n = 0 (indexed range on idx_holdings_status_series_month).
-- SELECT COUNT(*) AS n FROM fund_holdings_monthly
-- WHERE snapshot_status = 'complete' AND series_id = '<series_id>' AND report_month = '<YYYY-MM>'
--   AND NOT EXISTS (SELECT 1 FROM fund_snapshot_monthly s WHERE s.series_id = '<series_id>' AND s.report_month = '<YYYY-MM>');

-- R3. Optional, only if the migration ran: put back the headers it deleted, from the step 1b backup kept in the
--     release record (one row per stranded month; values verbatim from that JSON). Under the OLD writer a
--     resumed month never rewrites its header (it writes headers only at offset 0), so without R3 those
--     months are re-fetched from row 0 on the next pass (re-fetch DELETE cost, ≈ 9 writes per stored row).
-- INSERT OR IGNORE INTO fund_snapshot_monthly
--   (series_id, report_month, ticker, net_assets, total_assets, total_liabilities, holdings_count,
--    monthly_return_1, monthly_return_2, monthly_return_3, derivatives_flag, securities_lending_flag,
--    filing_date, period_end, created_at)
-- VALUES (<values from the 1b backup row>);

-- Headers the NEW writer wrote for completed months stay valid for the old code: no data step for them.
-- Index part: nothing to roll back — option 2 drops no index.
