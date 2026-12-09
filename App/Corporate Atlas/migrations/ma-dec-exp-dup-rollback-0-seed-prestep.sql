-- MA-DEC-EXP.DUP — rollback pre-step S-4 (MA-DEC-EXP.DUP.REVIEW §4 S-4 / N3), rendered by MA-DEC-EXP.DUP.APPLY
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs. Run ONLY as part of a Founder-approved rollback, BEFORE
-- ma-dec-exp-dup-rollback-D.sql, one statement per --command, S4a then S4b.
-- Why: from the first Monday seed after the apply (Mon 14 Dec 04:00Z) the seed re-creates these 6 keys as empty
-- 'operating' rows and queues them; they hold the keys that R5/R6 need, so without this pre-step 17 rollback statements miss.
--   keys: CHEESECAKE FACTORY INC/THE | GLADSTONE INVESTMENT | OTP BANK NYRT | TAIWAN SEMICONDUCTOR CO | TAIWAN SEMICONDUCTOR MANUFACTURING CO | TSMC
-- Guard: a row (and its queue row) is deleted only while it still has the empty shape: id > 711387 (created after the
-- pre-image), no LEI / lei_status / CIK / legal_name, isin_match_count 0, no instrument link, no exposure (as entity or holder),
-- no redirect, no fund link, no relationship / isin_map / bond / 13F / filings reference; queue row 'pending' with isin_hint NULL.
-- A row that gained anything is kept: its case's rollback then misses -> stop and raise to the Main Lane; never force.
-- Before the first Monday seed both statements change 0. After it: ≤ 6 each; est. ≤ 72 D1 row writes.
-- Expected changes: 0 / 0 before the seed; n / n after it, where n = rows re-created (6 expected, read first with the S-2 watch).

-- [S4a queue rows of re-created empty rows] expect changes = n (≤ 6)
DELETE FROM entity_enrichment_queue
WHERE status = 'pending' AND isin_hint IS NULL AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE packet = 'MA-DEC-EXP.DUP')
  AND entity_id IN (SELECT em.entity_id FROM entity_master em WHERE em.type = 'operating' AND em.entity_id > 711387 AND em.normalized_name IN ('CHEESECAKE FACTORY INC/THE', 'GLADSTONE INVESTMENT', 'OTP BANK NYRT', 'TAIWAN SEMICONDUCTOR CO', 'TAIWAN SEMICONDUCTOR MANUFACTURING CO', 'TSMC')
    AND em.lei IS NULL AND em.lei_status IS NULL AND em.cik IS NULL AND em.legal_name IS NULL AND em.isin_match_count = 0
    AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = em.entity_id OR survivor_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM fund_entity_link WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = em.entity_id));

-- [S4b re-created empty rows] expect changes = n (≤ 6)
DELETE FROM entity_master
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE packet = 'MA-DEC-EXP.DUP')
  AND entity_id IN (SELECT em.entity_id FROM entity_master em WHERE em.type = 'operating' AND em.entity_id > 711387 AND em.normalized_name IN ('CHEESECAKE FACTORY INC/THE', 'GLADSTONE INVESTMENT', 'OTP BANK NYRT', 'TAIWAN SEMICONDUCTOR CO', 'TAIWAN SEMICONDUCTOR MANUFACTURING CO', 'TSMC')
    AND em.lei IS NULL AND em.lei_status IS NULL AND em.cik IS NULL AND em.legal_name IS NULL AND em.isin_match_count = 0
    AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = em.entity_id OR survivor_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM fund_entity_link WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = em.entity_id)
    AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = em.entity_id));
