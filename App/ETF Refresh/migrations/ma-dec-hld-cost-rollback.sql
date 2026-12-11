-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- MA-DEC-HLD.COST — ROLLBACK SQL (CR §8, review M4). Order is fixed by the runbook:
--   1. `wrangler rollback` meridian-holdings to the pre-COST version FIRST (never the readers alone while the
--      header-gated writer is live — the old readers would serve held months, whose rows are 'complete').
--   2. Run R0 and R0b, then R1 once per pair of their UNION (R0 keys + R0b pairs), then R2 for the same union,
--      all BEFORE any old-code run (COST.REVIEW R1).
--   3. Roll back meridian-proxy, then meridian-entities-api.
--   4. Optional R3: restore the headers the migration deleted (only if the migration ran).
-- Run each statement with `npx wrangler d1 execute meridian-etf --remote --json --command "<statement>"`.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════

-- R0. The resume keys at rollback time (each names a month the new writer may have left held).
SELECT key, value FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset`' ORDER BY key;

-- R0b. Data-driven list (MA-DEC-HLD.COST.REVIEW R1, recommended form R0b-C): held months that have NO key.
--     An exception during a fund's first chunk leaves 'complete' rows with no header and no offset_* key; R0
--     cannot see them. Per etf_master series: newest 'complete' row month (mc) vs newest header month (mh); a
--     pair is returned where mc > mh or the fund has no header at all. Plan (live, MA-DEC-ETF.EXPOSURE): MATERIALIZE x: SCAN e;
--     per series one MAX seek on COVERING idx_holdings_status_series_month and one on COVERING idx_snapshot_series
--     ≈ 2.5k reads (x is materialised so each MAX runs once per series, not once per reference). Scope: it catches the NEWEST header-less month per fund (the one old P1/P15/R-EXP1 would
--     serve). An OLDER header-less month (only old P3 could pick it) needs the complete form R0b-D (≈ 0.24M reads
--     per month scanned, COST.REVIEW §4); the release packet records which form it ran.
WITH x AS MATERIALIZED (
  SELECT e.ticker, e.series_id,
    (SELECT MAX(f.report_month) FROM fund_holdings_monthly f WHERE f.snapshot_status = 'complete' AND f.series_id = e.series_id) AS mc,
    (SELECT MAX(s.report_month) FROM fund_snapshot_monthly s WHERE s.series_id = e.series_id) AS mh
  FROM etf_master e WHERE e.series_id IS NOT NULL)
SELECT ticker, series_id, mc AS report_month, mh FROM x
WHERE mc IS NOT NULL AND (mh IS NULL OR mc > mh)
ORDER BY ticker;

-- R1. For EACH pair of the UNION of R0 and R0b — R0: key offset_<TICKER>_<YYYY-MM> (series_id from
--     etf_master.ticker = <TICKER>); R0b: (series_id, report_month) as returned; a pair in both is run once —
--     reset the header-less month's 'complete' rows to NULL, so the old readers (status filter only) do not serve
--     the partial month. ≤ 3,500 rows × 2 writes per held fund. One bounded statement per pair:
-- UPDATE fund_holdings_monthly SET snapshot_status = NULL
-- WHERE series_id = '<series_id>' AND report_month = '<YYYY-MM>' AND snapshot_status = 'complete'
--   AND NOT EXISTS (SELECT 1 FROM fund_snapshot_monthly s WHERE s.series_id = '<series_id>' AND s.report_month = '<YYYY-MM>');

-- R2. Verification, per pair of the same UNION (R0 keys + R0b pairs): EXPECT n = 0 (indexed range on
--     idx_holdings_status_series_month). Then re-run R0b: EXPECT no rows (a row is a further header-less
--     month of that fund: run R1 and R2 for it, then R0b again).
-- SELECT COUNT(*) AS n FROM fund_holdings_monthly
-- WHERE snapshot_status = 'complete' AND series_id = '<series_id>' AND report_month = '<YYYY-MM>'
--   AND NOT EXISTS (SELECT 1 FROM fund_snapshot_monthly s WHERE s.series_id = '<series_id>' AND s.report_month = '<YYYY-MM>');

-- R3. Optional, only if the migration ran: put back the headers it deleted, from the step 1b backup kept in the
--     release record — all N of them in ONE statement (MA-DEC-HLD.COST.FIX: N is the day's count from step 1d,
--     not a fixed six). Under the OLD writer a resumed month never rewrites its header (it writes headers only
--     at offset 0), so without R3 those months are re-fetched from row 0 on the next pass (re-fetch DELETE cost,
--     ≈ 9 writes per stored row). Writes ≈ 3 × N. Expect meta.changes = N (fewer only where a header for that
--     month has been written again since, which OR IGNORE keeps).
--     TEMPLATE: replace {ROWS_FROM_1B} with one tuple per 1b row, comma-separated, values verbatim from the 1b
--     JSON in the column order below: JSON null → NULL, a number as written, a string in single quotes with any
--     ' doubled. Unrendered, the statement is a syntax error and writes nothing.
-- INSERT OR IGNORE INTO fund_snapshot_monthly
--   (series_id, report_month, ticker, net_assets, total_assets, total_liabilities, holdings_count,
--    monthly_return_1, monthly_return_2, monthly_return_3, derivatives_flag, securities_lending_flag,
--    filing_date, period_end, created_at)
-- VALUES {ROWS_FROM_1B};

-- Headers the NEW writer wrote for completed months stay valid for the old code: no data step for them.
-- Index part: nothing to roll back — option 2 drops no index.
