-- MA-DEC-EXP.DUP — rollback, set D: S1: 6 I-1 pairs (Data-Identity signature required)
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
-- Reverse of ma-dec-exp-dup-2-apply-D.sql, cases in reverse order. 23 statements, estimated 93 D1 row writes.
-- Order across sets: D, C, B, A. Every duplicate is re-inserted with its explicit entity_id and every pre-image column; the
-- redirect row is deleted last, and only once the duplicate is back. CAS misses (a row the seed/enrich/exposure compute
-- changed after the apply) change 0 and are listed by the post-rollback check, never forced.
-- Expected changes vector (in order): [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]

-- ── case: survivor #92126 ← #107305
-- [R5 re-insert 107305] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 107305, 'Taiwan Speciality Chemicals Corporation', 'TAIWAN SPECIALITY CHEMICALS CORPORATION', 'operating', NULL, NULL, 'TW', '2026-07-29 07:31:59', '2026-07-29 07:31:59', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107305 AND survivor_id = 92126 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SPECIALITY CHEMICALS CORPORATION' AND type = 'operating');
-- [R4 queue 107305] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 107305, 'Taiwan Speciality Chemicals Corporation', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-07-29 07:32:03'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107305 AND survivor_id = 92126 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 107305);
-- [R1 redirect 107305] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 107305 AND survivor_id = 92126 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 107305);

-- ── case: survivor #29350 ← #229248
-- [R6 key 29350] expect changes = 1
UPDATE entity_master SET normalized_name = 'AXIA ENERGIA SA' WHERE entity_id = 29350 AND normalized_name = 'AXIA ENERGIA'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 229248 AND survivor_id = 29350 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'AXIA ENERGIA SA' AND type = 'operating');
-- [R5 re-insert 229248] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 229248, 'Axia Energia', 'AXIA ENERGIA', 'operating', NULL, NULL, 'US', '2026-08-23 04:00:40', '2026-09-06 04:02:43', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 229248 AND survivor_id = 29350 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'AXIA ENERGIA' AND type = 'operating');
-- [R4 queue 229248] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 229248, 'Axia Energia', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 229248 AND survivor_id = 29350 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 229248);
-- [R1 redirect 229248] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 229248 AND survivor_id = 29350 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 229248);

-- ── case: survivor #27580 ← #223774
-- [R6 key 27580] expect changes = 1
UPDATE entity_master SET normalized_name = 'CHARTER HALL LIMITED' WHERE entity_id = 27580 AND normalized_name = 'CHARTER HALL'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 223774 AND survivor_id = 27580 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'CHARTER HALL LIMITED' AND type = 'operating');
-- [R5 re-insert 223774] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 223774, 'Charter Hall Group', 'CHARTER HALL', 'operating', NULL, NULL, 'AU', '2026-08-23 04:00:35', '2026-09-06 04:01:57', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 223774 AND survivor_id = 27580 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'CHARTER HALL' AND type = 'operating');
-- [R4 queue 223774] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 223774, 'Charter Hall Group', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 223774 AND survivor_id = 27580 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 223774);
-- [R1 redirect 223774] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 223774 AND survivor_id = 27580 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 223774);

-- ── case: survivor #27067 ← #227046
-- [R6 key 27067] expect changes = 1
UPDATE entity_master SET normalized_name = 'FERROVIAL NV' WHERE entity_id = 27067 AND normalized_name = 'FERROVIAL'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 227046 AND survivor_id = 27067 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'FERROVIAL NV' AND type = 'operating');
-- [R5 re-insert 227046] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 227046, 'Ferrovial SE', 'FERROVIAL', 'operating', NULL, NULL, 'ES', '2026-08-23 04:00:38', '2026-09-06 04:02:24', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 227046 AND survivor_id = 27067 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'FERROVIAL' AND type = 'operating');
-- [R4 queue 227046] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 227046, 'Ferrovial SE', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 227046 AND survivor_id = 27067 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 227046);
-- [R1 redirect 227046] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 227046 AND survivor_id = 27067 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 227046);

-- ── case: survivor #27008 ← #226582
-- [R6 key 27008] expect changes = 1
UPDATE entity_master SET normalized_name = 'JDE PEET''S BV' WHERE entity_id = 27008 AND normalized_name = 'JDE PEET''S'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 226582 AND survivor_id = 27008 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'JDE PEET''S BV' AND type = 'operating');
-- [R5 re-insert 226582] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 226582, 'JDE Peet''s NV', 'JDE PEET''S', 'operating', NULL, NULL, 'NL', '2026-08-23 04:00:38', '2026-09-06 04:02:20', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 226582 AND survivor_id = 27008 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'JDE PEET''S' AND type = 'operating');
-- [R4 queue 226582] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 226582, 'JDE Peet''s NV', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 226582 AND survivor_id = 27008 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 226582);
-- [R1 redirect 226582] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 226582 AND survivor_id = 27008 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 226582);

-- ── case: survivor #26150 ← #230822
-- [R6 key 26150] expect changes = 1
UPDATE entity_master SET normalized_name = 'REZOLVE AI LIMITED' WHERE entity_id = 26150 AND normalized_name = 'REZOLVE AI'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 230822 AND survivor_id = 26150 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'REZOLVE AI LIMITED' AND type = 'operating');
-- [R5 re-insert 230822] expect changes = 1
INSERT INTO entity_master (entity_id, name, normalized_name, type, lei, lei_status, country, created_at, updated_at, legal_name, other_names, entity_category, entity_status, expiration_date, expiration_reason, legal_address_line1, legal_address_city, legal_address_region, legal_address_country, legal_address_postcode, hq_city, hq_country, legal_jurisdiction, legal_form_code, legal_form_text, business_register_id, registration_authority, lei_registration_status, lei_initial_registration, lei_last_updated, lei_next_renewal, lei_validation_source, bic_codes, primary_ticker, direct_parent_lei, direct_parent_name, direct_parent_relationship_status, direct_parent_period_start, direct_parent_exception, ultimate_parent_lei, ultimate_parent_name, ultimate_parent_relationship_status, ultimate_parent_exception, has_etf_holdings, etf_holding_count, has_13f_filings, has_market_data, gleif_last_updated, gleif_enrichment_version, isin_match_count, match_source, cik)
SELECT 230822, 'Rezolve AI plc', 'REZOLVE AI', 'operating', NULL, NULL, 'GB', '2026-08-23 04:00:41', '2026-09-06 04:02:55', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, 0, 0, 0, NULL, 1, 0, NULL, NULL
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 230822 AND survivor_id = 26150 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'REZOLVE AI' AND type = 'operating');
-- [R4 queue 230822] expect changes = 1
INSERT INTO entity_enrichment_queue (entity_id, name, country_hint, type_hint, isin_hint, lookup_method, status, retry_after, last_attempt, created_at)
SELECT 230822, 'Rezolve AI plc', NULL, 'operating', NULL, 'name_search', 'pending', NULL, NULL, '2026-08-23 04:00:52'
WHERE EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 230822 AND survivor_id = 26150 AND packet = 'MA-DEC-EXP.DUP') AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 230822);
-- [R1 redirect 230822] expect changes = 1
DELETE FROM entity_merge_redirect WHERE duplicate_id = 230822 AND survivor_id = 26150 AND packet = 'MA-DEC-EXP.DUP'
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 230822);
