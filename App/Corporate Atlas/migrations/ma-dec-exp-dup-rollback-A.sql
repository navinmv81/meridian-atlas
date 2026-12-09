-- MA-DEC-EXP.DUP — rollback, set A: TSMC (DML-1208-5): LEI holder #413 survives; #97144, #259478, #2191 → #413
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08; refreshed Wed 2026-12-09 19:35Z after the 06:00 back-fill). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
-- Reverse of ma-dec-exp-dup-2-apply-A.sql, cases in reverse order. 22 statements, estimated 75 D1 row writes.
-- Order across sets: D, C, B, A. Every duplicate is re-inserted with its explicit entity_id and every pre-image column; the
-- redirect row is deleted last, and only once the duplicate is back. CAS misses (a row the seed/enrich/exposure compute
-- changed after the apply) change 0 and are listed by the post-rollback check, never forced.
-- Expected changes vector (in order): [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]

-- ── case: survivor #413 ← #97144, #259478, #2191
-- [R7 cik 413] expect changes = 1
UPDATE entity_master SET cik = NULL WHERE entity_id = 413 AND cik = '0001046179' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP');
-- [R6 key 413] expect changes = 1
UPDATE entity_master SET normalized_name = 'TSMC' WHERE entity_id = 413 AND normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 97144 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 259478 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TSMC' AND type = 'operating');
-- [R5 re-insert 2191] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2191, 'Taiwan Semiconductor Manufacturing Co Ltd', 'TAIWAN SEMICONDUCTOR MANUFACTURING CO', 'operating', NULL, NULL, 'TW', '2026-06-10 19:45:29', '2026-09-06 04:01:47', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, '0001046179'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING CO' AND type = 'operating');
-- [R4 queue 2191] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2191, 'Taiwan Semiconductor Manufacturing Co Ltd', NULL, 'operating', 'TW0002330008', 'isin', 'failed', '2026-06-23 10:51:22', '2026-06-16 10:51:22', '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2191);
-- [R3 exposure move back 2026-08/167] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-08' AND entity_id = 413 AND holder_entity_id = 167 AND weight_sum = 16.98240536471 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 2191 AND holder_entity_id = 167);
-- [R3 exposure move back 2026-08/95] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-08' AND entity_id = 413 AND holder_entity_id = 95 AND weight_sum = 13.17125569806 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 2191 AND holder_entity_id = 95);
-- [R3 exposure move back 2026-05/167] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 167 AND weight_sum = 17.05524561292 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 167);
-- [R3 exposure move back 2026-05/95] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 95 AND weight_sum = 12.48509095858 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 95);
-- [R3 exposure move back 2026-05/61] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 61 AND weight_sum = 19.33467872827 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 61);
-- [R3 exposure move back 2026-05/42] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 42 AND weight_sum = 1.657262902006 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 42);
-- [R3 exposure move back 2026-04/246] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 246 AND weight_sum = 3.92805023669 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 246);
-- [R3 exposure move back 2026-04/244] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 244 AND weight_sum = 14.61014824328 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 244);
-- [R3 exposure move back 2026-04/33] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 33 AND weight_sum = 12.22185946789 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 33);
-- [R3 exposure move back 2026-04/1] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2191 WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 1 AND weight_sum = 1.727274621327 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 1);
-- [R2 iem TW0002330008] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 2191 WHERE instrument_key = 'TW0002330008' AND entity_id = 413 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2191);
-- [R1 redirect 2191] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2191);
-- [R5 re-insert 259478] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 259478, 'Taiwan Semiconductor Manufacturing Company Limited', 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY', 'operating', NULL, NULL, 'TW', '2026-08-30 04:01:43', '2026-09-06 04:02:46', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 259478 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY' AND type = 'operating');
-- [R4 queue 259478] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 259478, 'Taiwan Semiconductor Manufacturing Company Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 259478 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 259478);
-- [R1 redirect 259478] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 259478 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 259478);
-- [R5 re-insert 97144] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 97144, 'Taiwan Semiconductor Manufacturing Company Limited', 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY LIMITED', 'operating', NULL, NULL, 'TW', '2026-07-29 07:31:54', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 97144 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY LIMITED' AND type = 'operating');
-- [R4 queue 97144] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 97144, 'Taiwan Semiconductor Manufacturing Company Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 97144 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 97144);
-- [R1 redirect 97144] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 97144 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 97144);
