-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- MA-DEC-HLD.COST migration — step 1: PRE-CHECK (read-only). Review M6: the delete is driven by the data,
-- not by the key list. Run with meridian-holdings PAUSED (hold), outside 04–05Z and the freeze windows.
-- Run each statement with `npx wrangler d1 execute meridian-etf --remote --json --command "<statement>"`
-- and keep the full JSON output in the release record (statement 1b is the header backup for rollback R3;
-- statement 1d gives N, the count step 2 and step 3 are rendered with).
-- MA-DEC-HLD.COST.FIX: the set is read on the day — its size N is not fixed at 6 (DML-1211-1).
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

-- 1d. The match between 1a and 1c, in one row (≈ 1.6k reads, the same X3 plan once, + the key range):
--       n_headers            rows in 1a (header months with NULL rows)
--       n_header_keys        distinct offset_<TICKER>_<YYYY-MM> names those headers map to
--       n_headers_without_key 1a rows whose offset_<ticker>_<report_month> key is not in 1c
--       n_keys               rows in 1c
--       ok                   1 when 1a and 1c match one to one: every header has its key, no two headers share a
--                            key, and there are no other keys (so every key has its header) — else 0
WITH st AS MATERIALIZED (
  SELECT s.series_id, s.report_month, s.ticker FROM fund_snapshot_monthly s
  WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month))
SELECT n_headers, n_header_keys, n_headers_without_key, n_keys,
       (n_headers = n_header_keys AND n_headers = n_keys AND n_headers_without_key = 0) AS ok
FROM (SELECT
  (SELECT COUNT(*) FROM st) AS n_headers,
  (SELECT COUNT(DISTINCT 'offset_' || ticker || '_' || report_month) FROM st) AS n_header_keys,
  (SELECT COUNT(*) FROM st WHERE NOT EXISTS (SELECT 1 FROM holdings_pipeline_state k
                                             WHERE k.key = 'offset_' || st.ticker || '_' || st.report_month)) AS n_headers_without_key,
  (SELECT COUNT(*) FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset`') AS n_keys);

-- EXPECTED: the strand class the CR analysed (CR.REVIEW §6, M6) — a header the OLD writer wrote on the month's
-- first visit, NULL-status rows after it, and the month's resume key offset_<TICKER>_<YYYY-MM>. On 3 Dec that
-- was 6 months (AVEM 2026-05 · BND 2026-06 · BNDX 2026-07 · IGLB 2026-08 · MBB 2026-08 · ONEQ 2026-08); Sun 6 Dec
-- added SPAB 2026-09 and SPDW 2026-09 (8); an old-code run on Sun 13 Dec may add more.
-- STOP RULE (MA-DEC-HLD.COST.FIX): 1d ok = 1, i.e. every month in 1a has its key in 1c (ticker and month equal to
-- the key's offset_<TICKER>_<YYYY-MM>) and every key in 1c has its month in 1a. Then N = n_headers: write N in
-- the release record and render step 2 ({N}) and step 3 ({PAIRS}) from this output. If ok = 0 — a header month
-- with NULL rows but no key, a key with no such header month, or two headers on one key — do NOT run step 2.
-- Stop and report: a month in one list but not the other is a strand the CR did not analyse (review M6).
