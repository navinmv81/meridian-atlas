-- MA-DEC-EXP.DUP — rollback, set B: Taiwan Semiconductor Co (a different company): #95111 → #114511
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08; refreshed Wed 2026-12-09 19:35Z after the 06:00 back-fill). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
-- Reverse of ma-dec-exp-dup-2-apply-B.sql, cases in reverse order. 8 statements, estimated 27 D1 row writes.
-- Order across sets: D, C, B, A. Every duplicate is re-inserted with its explicit entity_id and every pre-image column; the
-- redirect row is deleted last, and only once the duplicate is back. CAS misses (a row the seed/enrich/exposure compute
-- changed after the apply) change 0 and are listed by the post-rollback check, never forced.
-- Expected changes vector (in order): [1,1,1,1,1,1,1,1]

-- ── case: survivor #114511 ← #95111
-- [R5 re-insert 95111] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 95111, 'Taiwan Semiconductor Co Ltd', 'TAIWAN SEMICONDUCTOR CO', 'operating', NULL, NULL, 'TW', '2026-07-29 07:31:53', '2026-09-06 04:02:31', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SEMICONDUCTOR CO' AND type = 'operating');
-- [R4 queue 95111] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 95111, 'Taiwan Semiconductor Co Ltd', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 95111);
-- [R3 exposure move back 2026-04/246] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 95111 WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 246 AND weight_sum = 0.000971582853 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 246);
-- [R3 exposure move back 2026-04/244] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 95111 WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 244 AND weight_sum = 0.003582876833 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 244);
-- [R3 exposure move back 2026-04/238] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 95111 WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 238 AND weight_sum = 0.01187982608 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 238);
-- [R3 exposure move back 2026-04/33] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 95111 WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 33 AND weight_sum = 0.005681851328 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 33);
-- [R2 iem TW0005425003] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 95111 WHERE instrument_key = 'TW0005425003' AND entity_id = 114511 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 95111);
-- [R1 redirect 95111] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 95111);
