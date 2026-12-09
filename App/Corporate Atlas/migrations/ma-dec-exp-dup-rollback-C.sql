-- MA-DEC-EXP.DUP — rollback, set C: S2: 48 three-way cases (96 twins) + OTP, LEI holder survives
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08; refreshed Wed 2026-12-09 19:35Z after the 06:00 back-fill). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
-- Reverse of ma-dec-exp-dup-2-apply-C.sql, cases in reverse order. 358 statements, estimated 1446 D1 row writes.
-- Order across sets: D, C, B, A. Every duplicate is re-inserted with its explicit entity_id and every pre-image column; the
-- redirect row is deleted last, and only once the duplicate is back. CAS misses (a row the seed/enrich/exposure compute
-- changed after the apply) change 0 and are listed by the post-rollback check, never forced.
-- Expected changes vector (in order): [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]

-- ── case: survivor #467290 ← #2019
-- [R5 re-insert 2019] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2019, 'OTP Bank Nyrt', 'OTP BANK NYRT', 'operating', NULL, NULL, 'HU', '2026-06-10 19:45:29', '2026-09-06 04:02:19', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'OTP BANK NYRT' AND type = 'operating');
-- [R4 queue 2019] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2019, 'OTP Bank Nyrt', NULL, 'operating', 'HU0000061726', 'isin', 'failed', '2026-06-23 07:51:04', '2026-06-16 07:51:03', '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2019);
-- [R3 exposure move back 2026-08/167] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2019 WHERE report_month = '2026-08' AND entity_id = 467290 AND holder_entity_id = 167 AND weight_sum = 0.302406189245 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 2019 AND holder_entity_id = 167);
-- [R3 exposure move back 2026-08/95] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2019 WHERE report_month = '2026-08' AND entity_id = 467290 AND holder_entity_id = 95 AND weight_sum = 0.224883771836 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 2019 AND holder_entity_id = 95);
-- [R3 exposure move back 2026-05/167] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2019 WHERE report_month = '2026-05' AND entity_id = 467290 AND holder_entity_id = 167 AND weight_sum = 0.294992648408 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2019 AND holder_entity_id = 167);
-- [R3 exposure move back 2026-05/95] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2019 WHERE report_month = '2026-05' AND entity_id = 467290 AND holder_entity_id = 95 AND weight_sum = 0.213272479666 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2019 AND holder_entity_id = 95);
-- [R3 exposure move back 2026-05/42] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2019 WHERE report_month = '2026-05' AND entity_id = 467290 AND holder_entity_id = 42 AND weight_sum = 0.321306727795 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2019 AND holder_entity_id = 42);
-- [R3 exposure move back 2026-04/246] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2019 WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 246 AND weight_sum = 0.071846758876 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 246);
-- [R3 exposure move back 2026-04/244] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2019 WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 244 AND weight_sum = 0.26675675087 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 244);
-- [R3 exposure move back 2026-04/33] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2019 WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 33 AND weight_sum = 0.161660630653 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 33);
-- [R3 exposure move back 2026-04/1] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 2019 WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 1 AND weight_sum = 0.033982610572 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 1);
-- [R2 iem HU0000061726] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 2019 WHERE instrument_key = 'HU0000061726' AND entity_id = 467290 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2019);
-- [R1 redirect 2019] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2019);

-- ── case: survivor #29285 ← #113907, #244254
-- [R6 key 29285] expect changes = 1
UPDATE entity_master SET normalized_name = 'บริษัท ธนาคารกรุงเทพ จำกัด (มหาชน)' WHERE entity_id = 29285 AND normalized_name = 'BANGKOK BANK PUBLIC COMPANY'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 113907 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 244254 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'บริษัท ธนาคารกรุงเทพ จำกัด (มหาชน)' AND type = 'operating');
-- [R5 re-insert 244254] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 244254, 'Bangkok Bank Public Company Limited', 'BANGKOK BANK PUBLIC COMPANY', 'operating', NULL, NULL, 'TH', '2026-08-23 04:00:52', '2026-09-06 04:04:47', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 244254 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'BANGKOK BANK PUBLIC COMPANY' AND type = 'operating');
-- [R4 queue 244254] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 244254, 'Bangkok Bank Public Company Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 244254 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 244254);
-- [R1 redirect 244254] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 244254 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 244254);
-- [R5 re-insert 113907] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 113907, 'Bangkok Bank Public Company Limited', 'BANGKOK BANK PUBLIC COMPANY LIMITED', 'operating', NULL, NULL, 'TH', '2026-07-29 07:32:02', '2026-07-29 07:32:02', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 113907 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'BANGKOK BANK PUBLIC COMPANY LIMITED' AND type = 'operating');
-- [R4 queue 113907] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 113907, 'Bangkok Bank Public Company Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 113907 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 113907);
-- [R1 redirect 113907] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 113907 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 113907);

-- ── case: survivor #28864 ← #112749, #243292
-- [R6 key 28864] expect changes = 1
UPDATE entity_master SET normalized_name = 'EΛΒΑΛΧΑΛΚΟΡ ΕΛΛΗΝΙΚΗ ΒΙΟΜΗΧΑΝΙΑ ΧΑΛΚΟΥ ΚΑΙ ΑΛΟΥΜΙΝΙΟΥ ΑΝΩΝΥΜΟΣ ΕΤΑΙΡΕΙΑ' WHERE entity_id = 28864 AND normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 112749 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 243292 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'EΛΒΑΛΧΑΛΚΟΡ ΕΛΛΗΝΙΚΗ ΒΙΟΜΗΧΑΝΙΑ ΧΑΛΚΟΥ ΚΑΙ ΑΛΟΥΜΙΝΙΟΥ ΑΝΩΝΥΜΟΣ ΕΤΑΙΡΕΙΑ' AND type = 'operating');
-- [R5 re-insert 243292] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 243292, 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY S.A.', 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY', 'operating', NULL, NULL, 'GR', '2026-08-23 04:00:51', '2026-09-06 04:04:39', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 243292 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY' AND type = 'operating');
-- [R4 queue 243292] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 243292, 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 243292 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 243292);
-- [R1 redirect 243292] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 243292 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 243292);
-- [R5 re-insert 112749] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 112749, 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY S.A.', 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY SA', 'operating', NULL, NULL, 'GR', '2026-07-29 07:32:02', '2026-08-16 04:02:32', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 112749 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY SA' AND type = 'operating');
-- [R4 queue 112749] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 112749, 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 112749 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 112749);
-- [R1 redirect 112749] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 112749 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 112749);

-- ── case: survivor #27438 ← #111358, #242201
-- [R6 key 27438] expect changes = 1
UPDATE entity_master SET normalized_name = '三井金属株式会社' WHERE entity_id = 27438 AND normalized_name = 'MITSUI KINZOKU COMPANY'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111358 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242201 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '三井金属株式会社' AND type = 'operating');
-- [R5 re-insert 242201] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 242201, 'Mitsui Kinzoku Company, Limited', 'MITSUI KINZOKU COMPANY', 'operating', NULL, NULL, 'JP', '2026-08-23 04:00:50', '2026-09-06 04:04:30', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242201 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUI KINZOKU COMPANY' AND type = 'operating');
-- [R4 queue 242201] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 242201, 'Mitsui Kinzoku Company, Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242201 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 242201);
-- [R1 redirect 242201] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 242201 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 242201);
-- [R5 re-insert 111358] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 111358, 'Mitsui Kinzoku Company, Limited', 'MITSUI KINZOKU COMPANY LIMITED', 'operating', NULL, NULL, 'JP', '2026-07-29 07:32:01', '2026-07-29 07:32:01', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111358 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUI KINZOKU COMPANY LIMITED' AND type = 'operating');
-- [R4 queue 111358] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 111358, 'Mitsui Kinzoku Company, Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111358 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 111358);
-- [R1 redirect 111358] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 111358 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 111358);

-- ── case: survivor #27542 ← #111181, #242088
-- [R6 key 27542] expect changes = 1
UPDATE entity_master SET normalized_name = 'コスモエネルギーホールディングス株式会社' WHERE entity_id = 27542 AND normalized_name = 'COSMO ENERGY HOLDINGS COMPANY'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111181 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242088 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'コスモエネルギーホールディングス株式会社' AND type = 'operating');
-- [R5 re-insert 242088] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 242088, 'COSMO ENERGY HOLDINGS COMPANY, LIMITED', 'COSMO ENERGY HOLDINGS COMPANY', 'operating', NULL, NULL, 'JP', '2026-08-23 04:00:50', '2026-09-06 04:04:29', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242088 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COSMO ENERGY HOLDINGS COMPANY' AND type = 'operating');
-- [R4 queue 242088] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 242088, 'COSMO ENERGY HOLDINGS COMPANY, LIMITED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242088 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 242088);
-- [R1 redirect 242088] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 242088 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 242088);
-- [R5 re-insert 111181] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 111181, 'COSMO ENERGY HOLDINGS COMPANY, LIMITED', 'COSMO ENERGY HOLDINGS COMPANY LIMITED', 'operating', NULL, NULL, 'JP', '2026-07-29 07:32:01', '2026-07-29 07:32:01', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111181 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COSMO ENERGY HOLDINGS COMPANY LIMITED' AND type = 'operating');
-- [R4 queue 111181] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 111181, 'COSMO ENERGY HOLDINGS COMPANY, LIMITED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111181 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 111181);
-- [R1 redirect 111181] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 111181 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 111181);

-- ── case: survivor #27031 ← #110904, #241900
-- [R6 key 27031] expect changes = 1
UPDATE entity_master SET normalized_name = 'PROSEGUR COMPAÑIA DE SEGURIDAD SA' WHERE entity_id = 27031 AND normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110904 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241900 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PROSEGUR COMPAÑIA DE SEGURIDAD SA' AND type = 'operating');
-- [R5 re-insert 241900] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 241900, 'PROSEGUR COMPANIA DE SEGURIDAD, S.A.', 'PROSEGUR COMPANIA DE SEGURIDAD', 'operating', NULL, NULL, 'ES', '2026-08-23 04:00:50', '2026-09-06 04:04:28', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241900 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD' AND type = 'operating');
-- [R4 queue 241900] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 241900, 'PROSEGUR COMPANIA DE SEGURIDAD, S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241900 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241900);
-- [R1 redirect 241900] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 241900 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241900);
-- [R5 re-insert 110904] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 110904, 'PROSEGUR COMPANIA DE SEGURIDAD, S.A.', 'PROSEGUR COMPANIA DE SEGURIDAD SA', 'operating', NULL, NULL, 'ES', '2026-07-29 07:32:01', '2026-08-16 04:02:27', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110904 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD SA' AND type = 'operating');
-- [R4 queue 110904] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 110904, 'PROSEGUR COMPANIA DE SEGURIDAD, S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110904 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110904);
-- [R1 redirect 110904] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 110904 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110904);

-- ── case: survivor #28924 ← #110852, #241864
-- [R6 key 28924] expect changes = 1
UPDATE entity_master SET normalized_name = '株式会社東陽' WHERE entity_id = 28924 AND normalized_name = 'TOYO'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110852 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241864 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '株式会社東陽' AND type = 'operating');
-- [R5 re-insert 241864] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 241864, 'TOYO Corporation', 'TOYO', 'operating', NULL, NULL, 'JP', '2026-08-23 04:00:50', '2026-09-06 04:04:28', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241864 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYO' AND type = 'operating');
-- [R4 queue 241864] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 241864, 'TOYO Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241864 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241864);
-- [R1 redirect 241864] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 241864 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241864);
-- [R5 re-insert 110852] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 110852, 'TOYO Corporation', 'TOYO CORPORATION', 'operating', NULL, NULL, 'JP', '2026-07-29 07:32:01', '2026-07-29 07:32:01', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110852 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYO CORPORATION' AND type = 'operating');
-- [R4 queue 110852] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 110852, 'TOYO Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110852 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110852);
-- [R1 redirect 110852] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 110852 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110852);

-- ── case: survivor #27357 ← #110844, #241857
-- [R6 key 27357] expect changes = 1
UPDATE entity_master SET normalized_name = '中国電力株式会社' WHERE entity_id = 27357 AND normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110844 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241857 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '中国電力株式会社' AND type = 'operating');
-- [R5 re-insert 241857] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 241857, 'The Chugoku Electric Power Company, Incorporated', 'THE CHUGOKU ELECTRIC POWER COMPANY', 'operating', NULL, NULL, 'JP', '2026-08-23 04:00:50', '2026-09-06 04:04:27', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241857 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY' AND type = 'operating');
-- [R4 queue 241857] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 241857, 'The Chugoku Electric Power Company, Incorporated', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241857 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241857);
-- [R1 redirect 241857] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 241857 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241857);
-- [R5 re-insert 110844] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 110844, 'The Chugoku Electric Power Company, Incorporated', 'THE CHUGOKU ELECTRIC POWER COMPANY INCORPORATED', 'operating', NULL, NULL, 'JP', '2026-07-29 07:32:01', '2026-07-29 07:32:01', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110844 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY INCORPORATED' AND type = 'operating');
-- [R4 queue 110844] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 110844, 'The Chugoku Electric Power Company, Incorporated', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110844 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110844);
-- [R1 redirect 110844] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 110844 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110844);

-- ── case: survivor #28453 ← #110589, #241675
-- [R6 key 28453] expect changes = 1
UPDATE entity_master SET normalized_name = '東邦チタニウム株式会社' WHERE entity_id = 28453 AND normalized_name = 'TOHO TITANIUM COMPANY'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110589 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241675 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '東邦チタニウム株式会社' AND type = 'operating');
-- [R5 re-insert 241675] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 241675, 'TOHO TITANIUM COMPANY, LIMITED', 'TOHO TITANIUM COMPANY', 'operating', NULL, NULL, 'JP', '2026-08-23 04:00:50', '2026-09-06 04:04:26', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241675 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOHO TITANIUM COMPANY' AND type = 'operating');
-- [R4 queue 241675] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 241675, 'TOHO TITANIUM COMPANY, LIMITED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241675 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241675);
-- [R1 redirect 241675] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 241675 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241675);
-- [R5 re-insert 110589] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 110589, 'TOHO TITANIUM COMPANY, LIMITED', 'TOHO TITANIUM COMPANY LIMITED', 'operating', NULL, NULL, 'JP', '2026-07-29 07:32:00', '2026-07-29 07:32:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110589 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOHO TITANIUM COMPANY LIMITED' AND type = 'operating');
-- [R4 queue 110589] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 110589, 'TOHO TITANIUM COMPANY, LIMITED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110589 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110589);
-- [R1 redirect 110589] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 110589 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110589);

-- ── case: survivor #26607 ← #110471, #241592
-- [R6 key 26607] expect changes = 1
UPDATE entity_master SET normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTÃO SGPS SA' WHERE entity_id = 26607 AND normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110471 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241592 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTÃO SGPS SA' AND type = 'operating');
-- [R5 re-insert 241592] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 241592, 'SEMAPA - Sociedade de Investimento e Gestao, SGPS, S.A.', 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS', 'operating', NULL, NULL, 'PT', '2026-08-23 04:00:50', '2026-09-06 04:04:25', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241592 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS' AND type = 'operating');
-- [R4 queue 241592] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 241592, 'SEMAPA - Sociedade de Investimento e Gestao, SGPS, S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241592 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241592);
-- [R1 redirect 241592] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 241592 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241592);
-- [R5 re-insert 110471] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 110471, 'SEMAPA - Sociedade de Investimento e Gestao, SGPS, S.A.', 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS SA', 'operating', NULL, NULL, 'PT', '2026-07-29 07:32:00', '2026-08-16 04:02:26', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110471 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS SA' AND type = 'operating');
-- [R4 queue 110471] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 110471, 'SEMAPA - Sociedade de Investimento e Gestao, SGPS, S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110471 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110471);
-- [R1 redirect 110471] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 110471 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110471);

-- ── case: survivor #27518 ← #110247, #241443
-- [R6 key 27518] expect changes = 1
UPDATE entity_master SET normalized_name = '東京電力ホールディングス株式会社' WHERE entity_id = 27518 AND normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110247 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241443 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '東京電力ホールディングス株式会社' AND type = 'operating');
-- [R5 re-insert 241443] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 241443, 'Tokyo Electric Power Company Holdings, Incorporated', 'TOKYO ELECTRIC POWER COMPANY HOLDINGS', 'operating', NULL, NULL, 'JP', '2026-08-23 04:00:49', '2026-09-06 04:04:23', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241443 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS' AND type = 'operating');
-- [R4 queue 241443] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 241443, 'Tokyo Electric Power Company Holdings, Incorporated', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241443 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241443);
-- [R1 redirect 241443] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 241443 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241443);
-- [R5 re-insert 110247] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 110247, 'Tokyo Electric Power Company Holdings, Incorporated', 'TOKYO ELECTRIC POWER COMPANY HOLDINGS INCORPORATED', 'operating', NULL, NULL, 'JP', '2026-07-29 07:32:00', '2026-07-29 07:32:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110247 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS INCORPORATED' AND type = 'operating');
-- [R4 queue 110247] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 110247, 'Tokyo Electric Power Company Holdings, Incorporated', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110247 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110247);
-- [R1 redirect 110247] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 110247 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110247);

-- ── case: survivor #27374 ← #110215, #241417
-- [R6 key 27374] expect changes = 1
UPDATE entity_master SET normalized_name = 'デンカ株式会社' WHERE entity_id = 27374 AND normalized_name = 'DENKA COMPANY'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110215 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241417 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'デンカ株式会社' AND type = 'operating');
-- [R5 re-insert 241417] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 241417, 'Denka Company Limited', 'DENKA COMPANY', 'operating', NULL, NULL, 'JP', '2026-08-23 04:00:49', '2026-09-06 04:04:23', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241417 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'DENKA COMPANY' AND type = 'operating');
-- [R4 queue 241417] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 241417, 'Denka Company Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241417 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241417);
-- [R1 redirect 241417] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 241417 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241417);
-- [R5 re-insert 110215] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 110215, 'Denka Company Limited', 'DENKA COMPANY LIMITED', 'operating', NULL, NULL, 'JP', '2026-07-29 07:32:00', '2026-07-29 07:32:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110215 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'DENKA COMPANY LIMITED' AND type = 'operating');
-- [R4 queue 110215] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 110215, 'Denka Company Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110215 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110215);
-- [R1 redirect 110215] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 110215 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110215);

-- ── case: survivor #939 ← #110097, #241342
-- [R6 key 939] expect changes = 1
UPDATE entity_master SET normalized_name = 'CHEESECAKE FACTORY INC/THE' WHERE entity_id = 939 AND normalized_name = 'THE CHEESECAKE FACTORY'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110097 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241342 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'CHEESECAKE FACTORY INC/THE' AND type = 'operating');
-- [R5 re-insert 241342] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 241342, 'THE CHEESECAKE FACTORY INCORPORATED', 'THE CHEESECAKE FACTORY', 'operating', NULL, NULL, 'US', '2026-08-23 04:00:49', '2026-09-06 04:04:22', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241342 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHEESECAKE FACTORY' AND type = 'operating');
-- [R4 queue 241342] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 241342, 'THE CHEESECAKE FACTORY INCORPORATED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241342 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241342);
-- [R1 redirect 241342] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 241342 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241342);
-- [R5 re-insert 110097] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 110097, 'THE CHEESECAKE FACTORY INCORPORATED', 'THE CHEESECAKE FACTORY INCORPORATED', 'operating', NULL, NULL, 'US', '2026-07-29 07:32:00', '2026-07-29 07:32:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110097 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHEESECAKE FACTORY INCORPORATED' AND type = 'operating');
-- [R4 queue 110097] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 110097, 'THE CHEESECAKE FACTORY INCORPORATED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110097 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110097);
-- [R1 redirect 110097] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 110097 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110097);

-- ── case: survivor #28872 ← #107142, #238776
-- [R6 key 28872] expect changes = 1
UPDATE entity_master SET normalized_name = 'ΜΟΤΟΡ ΟΙΛ (ΕΛΛΑΣ) ΔΙΥΛΙΣΤΗΡΙΑ ΚΟΡΙΝΘΟΥ ΑΕ' WHERE entity_id = 28872 AND normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107142 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238776 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ΜΟΤΟΡ ΟΙΛ (ΕΛΛΑΣ) ΔΙΥΛΙΣΤΗΡΙΑ ΚΟΡΙΝΘΟΥ ΑΕ' AND type = 'operating');
-- [R5 re-insert 238776] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 238776, 'MOTOR OIL (HELLAS) CORINTH REFINERIES S.A.', 'MOTOR OIL (HELLAS) CORINTH REFINERIES', 'operating', NULL, NULL, 'GR', '2026-08-23 04:00:47', '2026-09-06 04:04:02', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238776 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES' AND type = 'operating');
-- [R4 queue 238776] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 238776, 'MOTOR OIL (HELLAS) CORINTH REFINERIES S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238776 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 238776);
-- [R1 redirect 238776] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 238776 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 238776);
-- [R5 re-insert 107142] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 107142, 'MOTOR OIL (HELLAS) CORINTH REFINERIES S.A.', 'MOTOR OIL (HELLAS) CORINTH REFINERIES SA', 'operating', NULL, NULL, 'GR', '2026-07-29 07:31:59', '2026-08-16 04:02:16', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107142 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES SA' AND type = 'operating');
-- [R4 queue 107142] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 107142, 'MOTOR OIL (HELLAS) CORINTH REFINERIES S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107142 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 107142);
-- [R1 redirect 107142] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 107142 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 107142);

-- ── case: survivor #29379 ← #106802, #238602
-- [R6 key 29379] expect changes = 1
UPDATE entity_master SET normalized_name = 'COMPAÑÍA CERVECERÍAS UNIDAS SA' WHERE entity_id = 29379 AND normalized_name = 'COMPANIA CERVECERIAS UNIDAS'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 106802 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238602 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COMPAÑÍA CERVECERÍAS UNIDAS SA' AND type = 'operating');
-- [R5 re-insert 238602] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 238602, 'COMPANIA CERVECERIAS UNIDAS S.A.', 'COMPANIA CERVECERIAS UNIDAS', 'operating', NULL, NULL, 'CL', '2026-08-23 04:00:47', '2026-09-06 04:04:00', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238602 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COMPANIA CERVECERIAS UNIDAS' AND type = 'operating');
-- [R4 queue 238602] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 238602, 'COMPANIA CERVECERIAS UNIDAS S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238602 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 238602);
-- [R1 redirect 238602] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 238602 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 238602);
-- [R5 re-insert 106802] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 106802, 'COMPANIA CERVECERIAS UNIDAS S.A.', 'COMPANIA CERVECERIAS UNIDAS SA', 'operating', NULL, NULL, 'CL', '2026-07-29 07:31:59', '2026-08-16 04:02:15', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 106802 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COMPANIA CERVECERIAS UNIDAS SA' AND type = 'operating');
-- [R4 queue 106802] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 106802, 'COMPANIA CERVECERIAS UNIDAS S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 106802 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 106802);
-- [R1 redirect 106802] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 106802 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 106802);

-- ── case: survivor #28133 ← #104001, #265686
-- [R6 key 28133] expect changes = 1
UPDATE entity_master SET normalized_name = '三井住友信託銀行株式会社' WHERE entity_id = 28133 AND normalized_name = 'SUMITOMO MITSUI TRUST BANK'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 104001 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 265686 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '三井住友信託銀行株式会社' AND type = 'operating');
-- [R5 re-insert 265686] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 265686, 'SUMITOMO MITSUI TRUST BANK LIMITED', 'SUMITOMO MITSUI TRUST BANK', 'operating', NULL, NULL, 'JP', '2026-08-30 04:02:08', '2026-09-06 04:03:37', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 265686 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO MITSUI TRUST BANK' AND type = 'operating');
-- [R4 queue 265686] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 265686, 'SUMITOMO MITSUI TRUST BANK LIMITED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 265686 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 265686);
-- [R1 redirect 265686] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 265686 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 265686);
-- [R5 re-insert 104001] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 104001, 'SUMITOMO MITSUI TRUST BANK LIMITED', 'SUMITOMO MITSUI TRUST BANK LIMITED', 'operating', NULL, NULL, 'JP', '2026-07-29 07:31:57', '2026-07-29 07:31:57', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 104001 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO MITSUI TRUST BANK LIMITED' AND type = 'operating');
-- [R4 queue 104001] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 104001, 'SUMITOMO MITSUI TRUST BANK LIMITED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 104001 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 104001);
-- [R1 redirect 104001] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 104001 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 104001);

-- ── case: survivor #210877 ← #100356, #232376
-- [R5 re-insert 232376] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 232376, 'Gladstone Investment Corporation', 'GLADSTONE INVESTMENT', 'operating', NULL, NULL, 'US', '2026-08-23 04:00:42', '2026-09-06 04:03:08', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 232376 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'GLADSTONE INVESTMENT' AND type = 'operating');
-- [R4 queue 232376] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 232376, 'Gladstone Investment Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 232376 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 232376);
-- [R1 redirect 232376] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 232376 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 232376);
-- [R5 re-insert 100356] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 100356, 'Gladstone Investment Corporation', 'GLADSTONE INVESTMENT CORPORATION', 'operating', NULL, NULL, 'US', '2026-07-29 07:31:55', '2026-07-29 07:31:55', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 100356 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'GLADSTONE INVESTMENT CORPORATION' AND type = 'operating');
-- [R4 queue 100356] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 100356, 'Gladstone Investment Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 100356 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 100356);
-- [R1 redirect 100356] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 100356 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 100356);

-- ── case: survivor #25675 ← #17425, #252760
-- [R6 key 25675] expect changes = 1
UPDATE entity_master SET normalized_name = 'ΕΘΝΙΚΗ ΤΡΑΠΕΖΑ ΤΗΣ ΕΛΛΑΔΟΣ ΑΕ' WHERE entity_id = 25675 AND normalized_name = 'NATIONAL BANK OF GREECE'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17425 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252760 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ΕΘΝΙΚΗ ΤΡΑΠΕΖΑ ΤΗΣ ΕΛΛΑΔΟΣ ΑΕ' AND type = 'operating');
-- [R5 re-insert 252760] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 252760, 'National Bank of Greece SA', 'NATIONAL BANK OF GREECE', 'operating', NULL, NULL, 'GR', '2026-08-30 04:01:14', '2026-09-06 04:01:50', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252760 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NATIONAL BANK OF GREECE' AND type = 'operating');
-- [R4 queue 252760] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 252760, 'National Bank of Greece SA', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252760 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252760);
-- [R1 redirect 252760] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 252760 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252760);
-- [R5 re-insert 17425] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 17425, 'NATIONAL BANK OF GREECE S.A.', 'NATIONAL BANK OF GREECE SA', 'operating', NULL, NULL, 'GR', '2026-06-13 03:03:05', '2026-08-16 04:01:47', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17425 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NATIONAL BANK OF GREECE SA' AND type = 'operating');
-- [R4 queue 17425] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 17425, 'NATIONAL BANK OF GREECE S.A.', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17425 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 17425);
-- [R1 redirect 17425] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 17425 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 17425);

-- ── case: survivor #25654 ← #17254, #255330
-- [R6 key 25654] expect changes = 1
UPDATE entity_master SET normalized_name = 'MTN' WHERE entity_id = 25654 AND normalized_name = 'MTN GROUP'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17254 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255330 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MTN' AND type = 'operating');
-- [R5 re-insert 255330] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 255330, 'MTN Group Ltd', 'MTN GROUP', 'operating', NULL, NULL, 'ZA', '2026-08-30 04:01:27', '2026-09-06 04:02:12', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255330 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MTN GROUP' AND type = 'operating');
-- [R4 queue 255330] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 255330, 'MTN Group Ltd', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255330 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255330);
-- [R1 redirect 255330] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 255330 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255330);
-- [R5 re-insert 17254] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 17254, 'MTN GROUP LIMITED', 'MTN GROUP LIMITED', 'operating', NULL, NULL, 'ZA', '2026-06-13 03:03:04', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, '0001163420'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17254 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MTN GROUP LIMITED' AND type = 'operating');
-- [R4 queue 17254] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 17254, 'MTN GROUP LIMITED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17254 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 17254);
-- [R1 redirect 17254] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 17254 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 17254);

-- ── case: survivor #25634 ← #17102, #255129
-- [R6 key 25634] expect changes = 1
UPDATE entity_master SET normalized_name = 'OUTSURANCE' WHERE entity_id = 25634 AND normalized_name = 'OUTSURANCE GROUP'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17102 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255129 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'OUTSURANCE' AND type = 'operating');
-- [R5 re-insert 255129] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 255129, 'OUTsurance Group Ltd', 'OUTSURANCE GROUP', 'operating', NULL, NULL, 'ZA', '2026-08-30 04:01:26', '2026-09-06 04:02:10', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255129 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'OUTSURANCE GROUP' AND type = 'operating');
-- [R4 queue 255129] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 255129, 'OUTsurance Group Ltd', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255129 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255129);
-- [R1 redirect 255129] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 255129 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255129);
-- [R5 re-insert 17102] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 17102, 'OUTsurance Group Limited', 'OUTSURANCE GROUP LIMITED', 'operating', NULL, NULL, 'ZA', '2026-06-13 03:03:02', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17102 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'OUTSURANCE GROUP LIMITED' AND type = 'operating');
-- [R4 queue 17102] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 17102, 'OUTsurance Group Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17102 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 17102);
-- [R1 redirect 17102] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 17102 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 17102);

-- ── case: survivor #25596 ← #16748, #258754
-- [R6 key 25596] expect changes = 1
UPDATE entity_master SET normalized_name = 'ABSA' WHERE entity_id = 25596 AND normalized_name = 'ABSA GROUP'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16748 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258754 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ABSA' AND type = 'operating');
-- [R5 re-insert 258754] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 258754, 'Absa Group Ltd', 'ABSA GROUP', 'operating', NULL, NULL, 'ZA', '2026-08-30 04:01:41', '2026-09-06 04:02:40', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258754 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ABSA GROUP' AND type = 'operating');
-- [R4 queue 258754] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 258754, 'Absa Group Ltd', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258754 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258754);
-- [R1 redirect 258754] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 258754 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258754);
-- [R5 re-insert 16748] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 16748, 'ABSA GROUP LIMITED', 'ABSA GROUP LIMITED', 'operating', NULL, NULL, 'ZA', '2026-06-13 03:02:59', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16748 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ABSA GROUP LIMITED' AND type = 'operating');
-- [R4 queue 16748] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 16748, 'ABSA GROUP LIMITED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16748 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 16748);
-- [R1 redirect 16748] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 16748 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 16748);

-- ── case: survivor #25446 ← #16087, #255272
-- [R6 key 25446] expect changes = 1
UPDATE entity_master SET normalized_name = 'サントリー食品インターナショナル株式会社' WHERE entity_id = 25446 AND normalized_name = 'SUNTORY BEVERAGE & FOOD'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16087 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255272 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'サントリー食品インターナショナル株式会社' AND type = 'operating');
-- [R5 re-insert 255272] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 255272, 'Suntory Beverage & Food Ltd', 'SUNTORY BEVERAGE & FOOD', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:26', '2026-09-06 04:02:11', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255272 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUNTORY BEVERAGE & FOOD' AND type = 'operating');
-- [R4 queue 255272] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 255272, 'Suntory Beverage & Food Ltd', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255272 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255272);
-- [R1 redirect 255272] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 255272 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255272);
-- [R5 re-insert 16087] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 16087, 'Suntory Beverage & Food Limited', 'SUNTORY BEVERAGE & FOOD LIMITED', 'operating', NULL, NULL, 'JP', '2026-06-13 03:02:53', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16087 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUNTORY BEVERAGE & FOOD LIMITED' AND type = 'operating');
-- [R4 queue 16087] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 16087, 'Suntory Beverage & Food Limited', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16087 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 16087);
-- [R1 redirect 16087] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 16087 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 16087);

-- ── case: survivor #25565 ← #2892, #258167
-- [R6 key 25565] expect changes = 1
UPDATE entity_master SET normalized_name = 'パナソニックホールディングス株式会社' WHERE entity_id = 25565 AND normalized_name = 'PANASONIC HOLDINGS'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2892 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258167 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'パナソニックホールディングス株式会社' AND type = 'operating');
-- [R5 re-insert 258167] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 258167, 'Panasonic Holdings Corp', 'PANASONIC HOLDINGS', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:38', '2026-09-06 04:02:35', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258167 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PANASONIC HOLDINGS' AND type = 'operating');
-- [R4 queue 258167] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 258167, 'Panasonic Holdings Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258167 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258167);
-- [R1 redirect 258167] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 258167 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258167);
-- [R5 re-insert 2892] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2892, 'Panasonic Holdings Corporation', 'PANASONIC HOLDINGS CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2892 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PANASONIC HOLDINGS CORPORATION' AND type = 'operating');
-- [R4 queue 2892] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2892, 'Panasonic Holdings Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2892 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2892);
-- [R1 redirect 2892] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2892 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2892);

-- ── case: survivor #25564 ← #2891, #252839
-- [R6 key 25564] expect changes = 1
UPDATE entity_master SET normalized_name = '豊田通商株式会社' WHERE entity_id = 25564 AND normalized_name = 'TOYOTA TSUSHO'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2891 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252839 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '豊田通商株式会社' AND type = 'operating');
-- [R5 re-insert 252839] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 252839, 'Toyota Tsusho Corp', 'TOYOTA TSUSHO', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:14', '2026-09-06 04:01:51', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252839 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA TSUSHO' AND type = 'operating');
-- [R4 queue 252839] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 252839, 'Toyota Tsusho Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252839 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252839);
-- [R1 redirect 252839] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 252839 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252839);
-- [R5 re-insert 2891] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2891, 'TOYOTA TSUSHO CORPORATION', 'TOYOTA TSUSHO CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2891 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA TSUSHO CORPORATION' AND type = 'operating');
-- [R4 queue 2891] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2891, 'TOYOTA TSUSHO CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2891 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2891);
-- [R1 redirect 2891] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2891 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2891);

-- ── case: survivor #25562 ← #2889, #256506
-- [R6 key 25562] expect changes = 1
UPDATE entity_master SET normalized_name = 'コナミグループ株式会社' WHERE entity_id = 25562 AND normalized_name = 'KONAMI GROUP'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2889 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 256506 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'コナミグループ株式会社' AND type = 'operating');
-- [R5 re-insert 256506] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 256506, 'Konami Group Corp', 'KONAMI GROUP', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:32', '2026-09-06 04:02:22', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 256506 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KONAMI GROUP' AND type = 'operating');
-- [R4 queue 256506] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 256506, 'Konami Group Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 256506 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 256506);
-- [R1 redirect 256506] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 256506 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 256506);
-- [R5 re-insert 2889] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2889, 'KONAMI GROUP CORPORATION', 'KONAMI GROUP CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2889 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KONAMI GROUP CORPORATION' AND type = 'operating');
-- [R4 queue 2889] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2889, 'KONAMI GROUP CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2889 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2889);
-- [R1 redirect 2889] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2889 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2889);

-- ── case: survivor #25556 ← #2885, #245688
-- [R7 cik 25556] expect changes = 1
UPDATE entity_master SET cik = NULL WHERE entity_id = 25556 AND cik = '0001070304' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP');
-- [R6 key 25556] expect changes = 1
UPDATE entity_master SET normalized_name = 'オリックス株式会社' WHERE entity_id = 25556 AND normalized_name = 'ORIX'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245688 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'オリックス株式会社' AND type = 'operating');
-- [R5 re-insert 245688] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 245688, 'ORIX Corp', 'ORIX', 'operating', NULL, NULL, 'JP', '2026-08-30 04:00:45', '2026-09-06 04:00:51', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245688 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ORIX' AND type = 'operating');
-- [R4 queue 245688] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 245688, 'ORIX Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245688 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 245688);
-- [R1 redirect 245688] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 245688 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 245688);
-- [R5 re-insert 2885] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2885, 'ORIX CORPORATION', 'ORIX CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, '0001070304'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ORIX CORPORATION' AND type = 'operating');
-- [R4 queue 2885] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2885, 'ORIX CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2885);
-- [R3 exposure re-insert 2026-06/143] expect changes = 1
INSERT INTO entity_exposure_monthly (report_month, entity_id, holder_entity_id, weight_sum, aum_weighted, computed_at)
SELECT '2026-06', 2885, 143, 0.022461506713, NULL, 'g3v2s-20261205-01'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-06' AND entity_id = 2885 AND holder_entity_id = 143)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-06' AND entity_id = 25556 AND holder_entity_id = 143 AND weight_sum = (0.100551578448 + 0.022461506713));
-- [R3 exposure un-sum 2026-06/143] expect changes = 1
UPDATE entity_exposure_monthly SET weight_sum = 0.100551578448, aum_weighted = NULL
WHERE report_month = '2026-06' AND entity_id = 25556 AND holder_entity_id = 143 AND weight_sum = (0.100551578448 + 0.022461506713) AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP')
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-06' AND entity_id = 2885 AND holder_entity_id = 143 AND weight_sum = 0.022461506713);
-- [R2 iem XS1527515321] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 2885 WHERE instrument_key = 'XS1527515321' AND entity_id = 25556 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2885);
-- [R1 redirect 2885] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2885);

-- ── case: survivor #25543 ← #2877, #252733
-- [R6 key 25543] expect changes = 1
UPDATE entity_master SET normalized_name = '大成建設株式会社' WHERE entity_id = 25543 AND normalized_name = 'TAISEI'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2877 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252733 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '大成建設株式会社' AND type = 'operating');
-- [R5 re-insert 252733] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 252733, 'Taisei Corp', 'TAISEI', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:14', '2026-09-06 04:01:50', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252733 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAISEI' AND type = 'operating');
-- [R4 queue 252733] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 252733, 'Taisei Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252733 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252733);
-- [R1 redirect 252733] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 252733 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252733);
-- [R5 re-insert 2877] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2877, 'TAISEI CORPORATION', 'TAISEI CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2877 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAISEI CORPORATION' AND type = 'operating');
-- [R4 queue 2877] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2877, 'TAISEI CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2877 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2877);
-- [R1 redirect 2877] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2877 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2877);

-- ── case: survivor #25538 ← #2874, #257553
-- [R6 key 25538] expect changes = 1
UPDATE entity_master SET normalized_name = '株式会社アイシン' WHERE entity_id = 25538 AND normalized_name = 'AISIN'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2874 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257553 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '株式会社アイシン' AND type = 'operating');
-- [R5 re-insert 257553] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 257553, 'Aisin Corp', 'AISIN', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:36', '2026-09-06 04:02:30', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257553 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'AISIN' AND type = 'operating');
-- [R4 queue 257553] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 257553, 'Aisin Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257553 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257553);
-- [R1 redirect 257553] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 257553 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257553);
-- [R5 re-insert 2874] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2874, 'AISIN CORPORATION', 'AISIN CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2874 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'AISIN CORPORATION' AND type = 'operating');
-- [R4 queue 2874] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2874, 'AISIN CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2874 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2874);
-- [R1 redirect 2874] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2874 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2874);

-- ── case: survivor #25528 ← #2868, #251734
-- [R7 cik 25528] expect changes = 1
UPDATE entity_master SET cik = NULL WHERE entity_id = 25528 AND cik = '0001567526' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2868 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP');
-- [R6 key 25528] expect changes = 1
UPDATE entity_master SET normalized_name = '株式会社ＩＨＩ' WHERE entity_id = 25528 AND normalized_name = 'IHI'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2868 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251734 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '株式会社ＩＨＩ' AND type = 'operating');
-- [R5 re-insert 251734] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 251734, 'IHI Corp', 'IHI', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:10', '2026-09-06 04:01:42', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251734 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'IHI' AND type = 'operating');
-- [R4 queue 251734] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 251734, 'IHI Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251734 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251734);
-- [R1 redirect 251734] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 251734 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251734);
-- [R5 re-insert 2868] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2868, 'IHI Corporation', 'IHI CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, '0001567526'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2868 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'IHI CORPORATION' AND type = 'operating');
-- [R4 queue 2868] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2868, 'IHI Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2868 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2868);
-- [R1 redirect 2868] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2868 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2868);

-- ── case: survivor #25526 ← #2866, #257768
-- [R6 key 25526] expect changes = 1
UPDATE entity_master SET normalized_name = 'ファナック株式会社' WHERE entity_id = 25526 AND normalized_name = 'FANUC'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2866 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257768 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ファナック株式会社' AND type = 'operating');
-- [R5 re-insert 257768] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 257768, 'FANUC Corp', 'FANUC', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:37', '2026-09-06 04:02:32', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257768 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'FANUC' AND type = 'operating');
-- [R4 queue 257768] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 257768, 'FANUC Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257768 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257768);
-- [R1 redirect 257768] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 257768 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257768);
-- [R5 re-insert 2866] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2866, 'FANUC CORPORATION', 'FANUC CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2866 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'FANUC CORPORATION' AND type = 'operating');
-- [R4 queue 2866] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2866, 'FANUC CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2866 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2866);
-- [R1 redirect 2866] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2866 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2866);

-- ── case: survivor #25511 ← #2856, #258393
-- [R6 key 25511] expect changes = 1
UPDATE entity_master SET normalized_name = '日本酸素ホールディングス株式会社' WHERE entity_id = 25511 AND normalized_name = 'NIPPON SANSO HOLDINGS'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2856 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258393 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '日本酸素ホールディングス株式会社' AND type = 'operating');
-- [R5 re-insert 258393] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 258393, 'Nippon Sanso Holdings Corp', 'NIPPON SANSO HOLDINGS', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:39', '2026-09-06 04:02:37', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258393 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIPPON SANSO HOLDINGS' AND type = 'operating');
-- [R4 queue 258393] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 258393, 'Nippon Sanso Holdings Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258393 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258393);
-- [R1 redirect 258393] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 258393 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258393);
-- [R5 re-insert 2856] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2856, 'NIPPON SANSO HOLDINGS CORPORATION', 'NIPPON SANSO HOLDINGS CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2856 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIPPON SANSO HOLDINGS CORPORATION' AND type = 'operating');
-- [R4 queue 2856] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2856, 'NIPPON SANSO HOLDINGS CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2856 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2856);
-- [R1 redirect 2856] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2856 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2856);

-- ── case: survivor #25509 ← #2855, #257577
-- [R6 key 25509] expect changes = 1
UPDATE entity_master SET normalized_name = '株式会社クボタ' WHERE entity_id = 25509 AND normalized_name = 'KUBOTA'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2855 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257577 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '株式会社クボタ' AND type = 'operating');
-- [R5 re-insert 257577] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 257577, 'Kubota Corp', 'KUBOTA', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:36', '2026-09-06 04:02:30', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257577 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KUBOTA' AND type = 'operating');
-- [R4 queue 257577] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 257577, 'Kubota Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257577 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257577);
-- [R1 redirect 257577] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 257577 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257577);
-- [R5 re-insert 2855] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2855, 'KUBOTA CORPORATION', 'KUBOTA CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2855 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KUBOTA CORPORATION' AND type = 'operating');
-- [R4 queue 2855] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2855, 'KUBOTA CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2855 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2855);
-- [R1 redirect 2855] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2855 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2855);

-- ── case: survivor #25505 ← #2852, #257901
-- [R7 cik 25505] expect changes = 1
UPDATE entity_master SET cik = NULL WHERE entity_id = 25505 AND cik = '0000801645' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2852 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP');
-- [R6 key 25505] expect changes = 1
UPDATE entity_master SET normalized_name = '丸紅株式会社' WHERE entity_id = 25505 AND normalized_name = 'MARUBENI'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2852 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257901 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '丸紅株式会社' AND type = 'operating');
-- [R5 re-insert 257901] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 257901, 'Marubeni Corp', 'MARUBENI', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:37', '2026-09-06 04:02:33', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257901 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MARUBENI' AND type = 'operating');
-- [R4 queue 257901] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 257901, 'Marubeni Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257901 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257901);
-- [R1 redirect 257901] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 257901 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257901);
-- [R5 re-insert 2852] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2852, 'Marubeni Corporation', 'MARUBENI CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, '0000801645'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2852 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MARUBENI CORPORATION' AND type = 'operating');
-- [R4 queue 2852] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2852, 'Marubeni Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2852 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2852);
-- [R1 redirect 2852] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2852 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2852);

-- ── case: survivor #25501 ← #2848, #245531
-- [R6 key 25501] expect changes = 1
UPDATE entity_master SET normalized_name = 'トヨタ自動車株式会社' WHERE entity_id = 25501 AND normalized_name = 'TOYOTA MOTOR'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2848 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245531 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'トヨタ自動車株式会社' AND type = 'operating');
-- [R5 re-insert 245531] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 245531, 'Toyota Motor Corp', 'TOYOTA MOTOR', 'operating', NULL, NULL, 'JP', '2026-08-30 04:00:44', '2026-09-06 04:00:50', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245531 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA MOTOR' AND type = 'operating');
-- [R4 queue 245531] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 245531, 'Toyota Motor Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245531 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 245531);
-- [R1 redirect 245531] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 245531 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 245531);
-- [R5 re-insert 2848] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2848, 'TOYOTA MOTOR CORPORATION', 'TOYOTA MOTOR CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2848 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA MOTOR CORPORATION' AND type = 'operating');
-- [R4 queue 2848] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2848, 'TOYOTA MOTOR CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2848 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2848);
-- [R2 iem US892331AM12] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 2848 WHERE instrument_key = 'US892331AM12' AND entity_id = 25501 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2848 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2848);
-- [R1 redirect 2848] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2848 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2848);

-- ── case: survivor #25493 ← #2843, #255865
-- [R6 key 25493] expect changes = 1
UPDATE entity_master SET normalized_name = '旭化成株式会社' WHERE entity_id = 25493 AND normalized_name = 'ASAHI KASEI'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2843 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255865 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '旭化成株式会社' AND type = 'operating');
-- [R5 re-insert 255865] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 255865, 'Asahi Kasei Corp', 'ASAHI KASEI', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:29', '2026-09-06 04:02:16', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255865 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASAHI KASEI' AND type = 'operating');
-- [R4 queue 255865] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 255865, 'Asahi Kasei Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255865 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255865);
-- [R1 redirect 255865] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 255865 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255865);
-- [R5 re-insert 2843] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2843, 'ASAHI KASEI CORPORATION', 'ASAHI KASEI CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2843 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASAHI KASEI CORPORATION' AND type = 'operating');
-- [R4 queue 2843] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2843, 'ASAHI KASEI CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2843 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2843);
-- [R1 redirect 2843] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2843 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2843);

-- ── case: survivor #25492 ← #2842, #252877
-- [R7 cik 25492] expect changes = 1
UPDATE entity_master SET cik = NULL WHERE entity_id = 25492 AND cik = '0000313838' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2842 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP');
-- [R6 key 25492] expect changes = 1
UPDATE entity_master SET normalized_name = 'ソニーグループ株式会社' WHERE entity_id = 25492 AND normalized_name = 'SONY GROUP'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2842 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252877 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ソニーグループ株式会社' AND type = 'operating');
-- [R5 re-insert 252877] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 252877, 'Sony Group Corp', 'SONY GROUP', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:14', '2026-09-06 04:01:51', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252877 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SONY GROUP' AND type = 'operating');
-- [R4 queue 252877] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 252877, 'Sony Group Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252877 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252877);
-- [R1 redirect 252877] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 252877 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252877);
-- [R5 re-insert 2842] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2842, 'Sony Group Corporation', 'SONY GROUP CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, '0000313838'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2842 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SONY GROUP CORPORATION' AND type = 'operating');
-- [R4 queue 2842] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2842, 'Sony Group Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2842 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2842);
-- [R1 redirect 2842] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2842 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2842);

-- ── case: survivor #25479 ← #2833, #255736
-- [R6 key 25479] expect changes = 1
UPDATE entity_master SET normalized_name = '三菱ケミカルグループ株式会社' WHERE entity_id = 25479 AND normalized_name = 'MITSUBISHI CHEMICAL GROUP'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2833 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255736 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '三菱ケミカルグループ株式会社' AND type = 'operating');
-- [R5 re-insert 255736] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 255736, 'Mitsubishi Chemical Group Corp', 'MITSUBISHI CHEMICAL GROUP', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:29', '2026-09-06 04:02:15', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255736 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI CHEMICAL GROUP' AND type = 'operating');
-- [R4 queue 255736] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 255736, 'Mitsubishi Chemical Group Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255736 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255736);
-- [R1 redirect 255736] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 255736 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255736);
-- [R5 re-insert 2833] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2833, 'Mitsubishi Chemical Group Corporation', 'MITSUBISHI CHEMICAL GROUP CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2833 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI CHEMICAL GROUP CORPORATION' AND type = 'operating');
-- [R4 queue 2833] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2833, 'Mitsubishi Chemical Group Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2833 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2833);
-- [R1 redirect 2833] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2833 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2833);

-- ── case: survivor #25472 ← #2829, #258381
-- [R6 key 25472] expect changes = 1
UPDATE entity_master SET normalized_name = '株式会社アシックス' WHERE entity_id = 25472 AND normalized_name = 'ASICS'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2829 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258381 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '株式会社アシックス' AND type = 'operating');
-- [R5 re-insert 258381] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 258381, 'Asics Corp', 'ASICS', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:39', '2026-09-06 04:02:37', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258381 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASICS' AND type = 'operating');
-- [R4 queue 258381] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 258381, 'Asics Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258381 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258381);
-- [R1 redirect 258381] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 258381 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258381);
-- [R5 re-insert 2829] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2829, 'ASICS Corporation', 'ASICS CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2829 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASICS CORPORATION' AND type = 'operating');
-- [R4 queue 2829] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2829, 'ASICS Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2829 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2829);
-- [R1 redirect 2829] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2829 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2829);

-- ── case: survivor #25460 ← #2818, #258022
-- [R6 key 25460] expect changes = 1
UPDATE entity_master SET normalized_name = '三菱電機株式会社' WHERE entity_id = 25460 AND normalized_name = 'MITSUBISHI ELECTRIC'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2818 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258022 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '三菱電機株式会社' AND type = 'operating');
-- [R5 re-insert 258022] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 258022, 'Mitsubishi Electric Corp', 'MITSUBISHI ELECTRIC', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:38', '2026-09-06 04:02:34', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258022 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI ELECTRIC' AND type = 'operating');
-- [R4 queue 258022] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 258022, 'Mitsubishi Electric Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258022 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258022);
-- [R1 redirect 258022] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 258022 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258022);
-- [R5 re-insert 2818] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2818, 'Mitsubishi Electric Corporation', 'MITSUBISHI ELECTRIC CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2818 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI ELECTRIC CORPORATION' AND type = 'operating');
-- [R4 queue 2818] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2818, 'Mitsubishi Electric Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2818 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2818);
-- [R1 redirect 2818] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2818 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2818);

-- ── case: survivor #25458 ← #2816, #252616
-- [R6 key 25458] expect changes = 1
UPDATE entity_master SET normalized_name = '住友商事株式会社' WHERE entity_id = 25458 AND normalized_name = 'SUMITOMO'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2816 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252616 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '住友商事株式会社' AND type = 'operating');
-- [R5 re-insert 252616] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 252616, 'Sumitomo Corp', 'SUMITOMO', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:14', '2026-09-06 04:01:50', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252616 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO' AND type = 'operating');
-- [R4 queue 252616] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 252616, 'Sumitomo Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252616 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252616);
-- [R1 redirect 252616] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 252616 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252616);
-- [R5 re-insert 2816] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2816, 'SUMITOMO CORPORATION', 'SUMITOMO CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2816 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO CORPORATION' AND type = 'operating');
-- [R4 queue 2816] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2816, 'SUMITOMO CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2816 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2816);
-- [R1 redirect 2816] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2816 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2816);

-- ── case: survivor #25457 ← #2815, #253856
-- [R6 key 25457] expect changes = 1
UPDATE entity_master SET normalized_name = 'キッコーマン株式会社' WHERE entity_id = 25457 AND normalized_name = 'KIKKOMAN'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2815 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253856 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'キッコーマン株式会社' AND type = 'operating');
-- [R5 re-insert 253856] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 253856, 'Kikkoman Corp', 'KIKKOMAN', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:21', '2026-09-06 04:01:59', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253856 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KIKKOMAN' AND type = 'operating');
-- [R4 queue 253856] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 253856, 'Kikkoman Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253856 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 253856);
-- [R1 redirect 253856] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 253856 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 253856);
-- [R5 re-insert 2815] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2815, 'KIKKOMAN CORPORATION', 'KIKKOMAN CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2815 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KIKKOMAN CORPORATION' AND type = 'operating');
-- [R4 queue 2815] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2815, 'KIKKOMAN CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2815 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2815);
-- [R1 redirect 2815] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2815 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2815);

-- ── case: survivor #25456 ← #2814, #251021
-- [R6 key 25456] expect changes = 1
UPDATE entity_master SET normalized_name = 'ルネサスエレクトロニクス株式会社' WHERE entity_id = 25456 AND normalized_name = 'RENESAS ELECTRONICS'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2814 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251021 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ルネサスエレクトロニクス株式会社' AND type = 'operating');
-- [R5 re-insert 251021] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 251021, 'Renesas Electronics Corp', 'RENESAS ELECTRONICS', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:07', '2026-09-06 04:01:37', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251021 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'RENESAS ELECTRONICS' AND type = 'operating');
-- [R4 queue 251021] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 251021, 'Renesas Electronics Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251021 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251021);
-- [R1 redirect 251021] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 251021 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251021);
-- [R5 re-insert 2814] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2814, 'Renesas Electronics Corporation', 'RENESAS ELECTRONICS CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2814 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'RENESAS ELECTRONICS CORPORATION' AND type = 'operating');
-- [R4 queue 2814] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2814, 'Renesas Electronics Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2814 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2814);
-- [R1 redirect 2814] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2814 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2814);

-- ── case: survivor #25455 ← #2813, #257557
-- [R6 key 25455] expect changes = 1
UPDATE entity_master SET normalized_name = '横河電機株式会社' WHERE entity_id = 25455 AND normalized_name = 'YOKOGAWA ELECTRIC'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2813 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257557 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '横河電機株式会社' AND type = 'operating');
-- [R5 re-insert 257557] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 257557, 'Yokogawa Electric Corp', 'YOKOGAWA ELECTRIC', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:36', '2026-09-06 04:02:30', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257557 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'YOKOGAWA ELECTRIC' AND type = 'operating');
-- [R4 queue 257557] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 257557, 'Yokogawa Electric Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257557 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257557);
-- [R1 redirect 257557] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 257557 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257557);
-- [R5 re-insert 2813] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2813, 'Yokogawa Electric Corporation', 'YOKOGAWA ELECTRIC CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2813 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'YOKOGAWA ELECTRIC CORPORATION' AND type = 'operating');
-- [R4 queue 2813] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2813, 'Yokogawa Electric Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2813 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2813);
-- [R1 redirect 2813] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2813 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2813);

-- ── case: survivor #25452 ← #2810, #252480
-- [R7 cik 25452] expect changes = 1
UPDATE entity_master SET cik = NULL WHERE entity_id = 25452 AND cik = '0001158838' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2810 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP');
-- [R6 key 25452] expect changes = 1
UPDATE entity_master SET normalized_name = '株式会社アドバンテスト' WHERE entity_id = 25452 AND normalized_name = 'ADVANTEST'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2810 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252480 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '株式会社アドバンテスト' AND type = 'operating');
-- [R5 re-insert 252480] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 252480, 'Advantest Corp', 'ADVANTEST', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:13', '2026-09-06 04:01:48', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252480 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ADVANTEST' AND type = 'operating');
-- [R4 queue 252480] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 252480, 'Advantest Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252480 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252480);
-- [R1 redirect 252480] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 252480 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252480);
-- [R5 re-insert 2810] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2810, 'ADVANTEST CORPORATION', 'ADVANTEST CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, '0001158838'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2810 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ADVANTEST CORPORATION' AND type = 'operating');
-- [R4 queue 2810] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2810, 'ADVANTEST CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2810 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2810);
-- [R1 redirect 2810] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2810 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2810);

-- ── case: survivor #25449 ← #2808, #255499
-- [R7 cik 25449] expect changes = 1
UPDATE entity_master SET cik = NULL WHERE entity_id = 25449 AND cik = '0000353991' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2808 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP');
-- [R6 key 25449] expect changes = 1
UPDATE entity_master SET normalized_name = '日東電工株式会社' WHERE entity_id = 25449 AND normalized_name = 'NITTO DENKO'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2808 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255499 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = '日東電工株式会社' AND type = 'operating');
-- [R5 re-insert 255499] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 255499, 'Nitto Denko Corp', 'NITTO DENKO', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:28', '2026-09-06 04:02:13', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255499 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NITTO DENKO' AND type = 'operating');
-- [R4 queue 255499] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 255499, 'Nitto Denko Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255499 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255499);
-- [R1 redirect 255499] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 255499 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255499);
-- [R5 re-insert 2808] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2808, 'NITTO DENKO CORPORATION', 'NITTO DENKO CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, '0000353991'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2808 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NITTO DENKO CORPORATION' AND type = 'operating');
-- [R4 queue 2808] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2808, 'NITTO DENKO CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2808 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2808);
-- [R1 redirect 2808] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2808 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2808);

-- ── case: survivor #25445 ← #2804, #250915
-- [R6 key 25445] expect changes = 1
UPDATE entity_master SET normalized_name = 'シスメックス株式会社' WHERE entity_id = 25445 AND normalized_name = 'SYSMEX'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2804 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 250915 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'シスメックス株式会社' AND type = 'operating');
-- [R5 re-insert 250915] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 250915, 'Sysmex Corp', 'SYSMEX', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:07', '2026-09-06 04:01:36', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 250915 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SYSMEX' AND type = 'operating');
-- [R4 queue 250915] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 250915, 'Sysmex Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 250915 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 250915);
-- [R1 redirect 250915] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 250915 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 250915);
-- [R5 re-insert 2804] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2804, 'SYSMEX CORPORATION', 'SYSMEX CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2804 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SYSMEX CORPORATION' AND type = 'operating');
-- [R4 queue 2804] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2804, 'SYSMEX CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2804 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2804);
-- [R1 redirect 2804] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2804 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2804);

-- ── case: survivor #25443 ← #2803, #251811
-- [R6 key 25443] expect changes = 1
UPDATE entity_master SET normalized_name = 'スズキ株式会社' WHERE entity_id = 25443 AND normalized_name = 'SUZUKI MOTOR'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2803 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251811 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'スズキ株式会社' AND type = 'operating');
-- [R5 re-insert 251811] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 251811, 'Suzuki Motor Corp', 'SUZUKI MOTOR', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:10', '2026-09-06 04:01:43', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251811 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUZUKI MOTOR' AND type = 'operating');
-- [R4 queue 251811] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 251811, 'Suzuki Motor Corp', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251811 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251811);
-- [R1 redirect 251811] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 251811 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251811);
-- [R5 re-insert 2803] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2803, 'SUZUKI MOTOR CORPORATION', 'SUZUKI MOTOR CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2803 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUZUKI MOTOR CORPORATION' AND type = 'operating');
-- [R4 queue 2803] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2803, 'SUZUKI MOTOR CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2803 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2803);
-- [R1 redirect 2803] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2803 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2803);

-- ── case: survivor #25435 ← #2795, #251306
-- [R6 key 25435] expect changes = 1
UPDATE entity_master SET normalized_name = 'ニデック株式会社' WHERE entity_id = 25435 AND normalized_name = 'NIDEC'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2795 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251306 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ニデック株式会社' AND type = 'operating');
-- [R5 re-insert 251306] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 251306, 'NIDEC CORP', 'NIDEC', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:08', '2026-09-06 04:01:39', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251306 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIDEC' AND type = 'operating');
-- [R4 queue 251306] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 251306, 'NIDEC CORP', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251306 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251306);
-- [R1 redirect 251306] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 251306 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251306);
-- [R5 re-insert 2795] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2795, 'NIDEC CORPORATION', 'NIDEC CORPORATION', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2795 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIDEC CORPORATION' AND type = 'operating');
-- [R4 queue 2795] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2795, 'NIDEC CORPORATION', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2795 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2795);
-- [R1 redirect 2795] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2795 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2795);

-- ── case: survivor #25431 ← #2791, #253109
-- [R6 key 25431] expect changes = 1
UPDATE entity_master SET normalized_name = 'いすゞ自動車株式会社' WHERE entity_id = 25431 AND normalized_name = 'ISUZU MOTORS'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2791 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253109 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'いすゞ自動車株式会社' AND type = 'operating');
-- [R5 re-insert 253109] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 253109, 'Isuzu Motors Ltd', 'ISUZU MOTORS', 'operating', NULL, NULL, 'JP', '2026-08-30 04:01:16', '2026-09-06 04:01:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253109 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ISUZU MOTORS' AND type = 'operating');
-- [R4 queue 253109] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 253109, 'Isuzu Motors Ltd', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-30 04:02:44'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253109 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 253109);
-- [R1 redirect 253109] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 253109 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 253109);
-- [R5 re-insert 2791] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 2791, 'ISUZU MOTORS LIMITED', 'ISUZU MOTORS LIMITED', 'operating', NULL, NULL, 'JP', '2026-06-10 19:45:30', '2026-07-29 07:31:54', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2791 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ISUZU MOTORS LIMITED' AND type = 'operating');
-- [R4 queue 2791] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 2791, 'ISUZU MOTORS LIMITED', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-06-10 19:49:41'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2791 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2791);
-- [R1 redirect 2791] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 2791 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2791);
