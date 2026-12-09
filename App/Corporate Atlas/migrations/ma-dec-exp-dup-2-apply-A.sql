-- MA-DEC-EXP.DUP — apply, set A: TSMC (DML-1208-5): LEI holder #413 survives; #97144, #259478, #2191 → #413
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08; refreshed Wed 2026-12-09 19:35Z after the 06:00 back-fill). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
-- 3 merges, 22 statements, estimated 75 D1 row writes (006 basis). Every statement is self-guarded:
-- step 1 inserts the redirect row only if the whole pre-image still holds; every later write needs that row (T) plus its own
-- pre-image CAS, so a raced merge changes nothing, and a partial execution leaves only whole merges. Re-run: the redirect
-- INSERT on an already-merged id matches nothing (its NOT EXISTS redirect guard), so every statement changes 0.
-- Expected changes vector (in order): [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]

-- ── case: survivor #413 TSMC ← #97144, #259478, #2191 · re-key → 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY' · cik 0001046179
-- [M1 redirect 97144→413] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 97144, 413, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 97144 AND lei IS NULL AND type = 'operating' AND name = 'Taiwan Semiconductor Manufacturing Company Limited'
                AND normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 413 AND type = 'operating' AND normalized_name = 'TSMC'
                AND lei = '549300KB6NK5SBD14S87' AND cik IS NULL AND updated_at = '2026-09-06 04:04:03')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 97144) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 97144 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 97144) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (97144, 413))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY LIMITED' AND type = 'operating' AND entity_id <> 97144);
-- [M4 queue 97144] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 97144 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 97144 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 97144] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 97144 AND lei IS NULL AND normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY LIMITED' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 97144 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 97144)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 97144);
-- [M1 redirect 259478→413] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 259478, 413, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 259478 AND lei IS NULL AND type = 'operating' AND name = 'Taiwan Semiconductor Manufacturing Company Limited'
                AND normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY' AND cik IS NULL AND updated_at = '2026-09-06 04:02:46')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 413 AND type = 'operating' AND normalized_name = 'TSMC'
                AND lei = '549300KB6NK5SBD14S87' AND cik IS NULL AND updated_at = '2026-09-06 04:04:03')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 259478) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 259478 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 259478) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (259478, 413))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY' AND type = 'operating' AND entity_id <> 259478);
-- [M4 queue 259478] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 259478 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 259478 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 259478] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 259478 AND lei IS NULL AND normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY' AND updated_at = '2026-09-06 04:02:46' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 259478 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 259478)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 259478);
-- [M1 redirect 2191→413] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2191, 413, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2191 AND lei IS NULL AND type = 'operating' AND name = 'Taiwan Semiconductor Manufacturing Co Ltd'
                AND normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING CO' AND cik = '0001046179' AND updated_at = '2026-09-06 04:01:47')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 413 AND type = 'operating' AND normalized_name = 'TSMC'
                AND lei = '549300KB6NK5SBD14S87' AND cik IS NULL AND updated_at = '2026-09-06 04:04:03')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2191) = 1
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2191 AND status = 'failed')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2191) = 10
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 1 AND weight_sum = 1.727274621327)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 1)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 33 AND weight_sum = 12.22185946789)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 33)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 244 AND weight_sum = 14.61014824328)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 244)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 246 AND weight_sum = 3.92805023669)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 246)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 42 AND weight_sum = 1.657262902006)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 42)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 61 AND weight_sum = 19.33467872827)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 61)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 95 AND weight_sum = 12.48509095858)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 95)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 167 AND weight_sum = 17.05524561292)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 167)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 2191 AND holder_entity_id = 95 AND weight_sum = 13.17125569806)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 413 AND holder_entity_id = 95)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 2191 AND holder_entity_id = 167 AND weight_sum = 16.98240536471)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 413 AND holder_entity_id = 167)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2191, 413))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING CO' AND type = 'operating' AND entity_id <> 2191);
-- [M2 iem TW0002330008] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 413 WHERE instrument_key = 'TW0002330008' AND entity_id = 2191 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP');
-- [M3 exposure move 2026-04/1] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 1 AND weight_sum = 1.727274621327 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 1);
-- [M3 exposure move 2026-04/33] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 33 AND weight_sum = 12.22185946789 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 33);
-- [M3 exposure move 2026-04/244] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 244 AND weight_sum = 14.61014824328 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 244);
-- [M3 exposure move 2026-04/246] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-04' AND entity_id = 2191 AND holder_entity_id = 246 AND weight_sum = 3.92805023669 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 413 AND holder_entity_id = 246);
-- [M3 exposure move 2026-05/42] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 42 AND weight_sum = 1.657262902006 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 42);
-- [M3 exposure move 2026-05/61] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 61 AND weight_sum = 19.33467872827 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 61);
-- [M3 exposure move 2026-05/95] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 95 AND weight_sum = 12.48509095858 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 95);
-- [M3 exposure move 2026-05/167] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-05' AND entity_id = 2191 AND holder_entity_id = 167 AND weight_sum = 17.05524561292 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 413 AND holder_entity_id = 167);
-- [M3 exposure move 2026-08/95] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-08' AND entity_id = 2191 AND holder_entity_id = 95 AND weight_sum = 13.17125569806 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 413 AND holder_entity_id = 95);
-- [M3 exposure move 2026-08/167] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 413 WHERE report_month = '2026-08' AND entity_id = 2191 AND holder_entity_id = 167 AND weight_sum = 16.98240536471 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 413 AND holder_entity_id = 167);
-- [M4 queue 2191] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2191 AND status = 'failed' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2191] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2191 AND lei IS NULL AND normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING CO' AND updated_at = '2026-09-06 04:01:47' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2191)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2191);
-- [M6 re-key 413] expect changes = 1
UPDATE entity_master SET normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY' WHERE entity_id = 413 AND normalized_name = 'TSMC' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 97144 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 259478 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SEMICONDUCTOR MANUFACTURING COMPANY' AND type = 'operating');
-- [M7 cik 413] expect changes = 1
UPDATE entity_master SET cik = '0001046179' WHERE entity_id = 413 AND cik IS NULL AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2191 AND survivor_id = 413 AND packet = 'MA-DEC-EXP.DUP');
