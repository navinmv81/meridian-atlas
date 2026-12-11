-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
-- MA-DEC-HLD.COST migration — step 2: DELETE the headers of the stranded in-progress months (≈ 3 × N writes:
-- N rows × (row + PK autoindex + idx_snapshot_series)). Only after step 1 returned 1d ok = 1.
-- TEMPLATE (MA-DEC-HLD.COST.FIX): replace {N} — all three occurrences — with step 1d's n_headers, a bare integer.
-- Nothing else is edited. Unrendered, the statement is a syntax error and runs nothing.
-- Data-driven (review M6) and fail-closed: the statement deletes nothing unless, at the moment it runs,
--   (i)   the set (header months with NULL rows) still has exactly {N} members,
--   (ii)  each member's offset_<ticker>_<report_month> key exists and no two members share a key, and
--   (iii) there are exactly {N} offset_* keys — so no key is left without its header month.
-- A change between step 1 and step 2, a header without its key, or a key without its header → 0 changes.
-- No DROP, no index change (option 2). Their NULL rows stay (invisible: no header). The resume keys stay: a
-- resume completes the month (legacy sweep, then header — writer M1); an orphaned key's month stays invisible
-- until the C3 clean-up. Reads ≈ 1.6k (one X3 pass, materialised) + the key range.
-- Run: npx wrangler d1 execute meridian-etf --remote --json --command "<rendered statement>"
-- Read meta.changes (expect N) and meta.rows_written (expect ≈ 3 × N) from the output.
-- ═══════════════════════════════════════════════════════════════════════════════════════════════════
WITH st AS MATERIALIZED (
       SELECT s.series_id, s.report_month, s.ticker FROM fund_snapshot_monthly s
       WHERE EXISTS (SELECT 1 FROM fund_holdings_monthly f
                     WHERE f.snapshot_status IS NULL AND f.series_id = s.series_id AND f.report_month = s.report_month)),
     go AS MATERIALIZED (
       SELECT (SELECT COUNT(*) FROM st) = {N}
          AND (SELECT COUNT(DISTINCT 'offset_' || ticker || '_' || report_month) FROM st) = {N}
          AND NOT EXISTS (SELECT 1 FROM st WHERE NOT EXISTS (SELECT 1 FROM holdings_pipeline_state k
                                                             WHERE k.key = 'offset_' || st.ticker || '_' || st.report_month))
          AND (SELECT COUNT(*) FROM holdings_pipeline_state WHERE key >= 'offset_' AND key < 'offset`') = {N} AS ok)
DELETE FROM fund_snapshot_monthly
WHERE (series_id, report_month) IN (SELECT series_id, report_month FROM st)
  AND (SELECT ok FROM go) = 1;
