-- MA-DEC-EXP.DUP — apply, set B: Taiwan Semiconductor Co (a different company): #95111 → #114511
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08; refreshed Wed 2026-12-09 19:35Z after the 06:00 back-fill). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
-- 1 merges, 8 statements, estimated 27 D1 row writes (006 basis). Every statement is self-guarded:
-- step 1 inserts the redirect row only if the whole pre-image still holds; every later write needs that row (T) plus its own
-- pre-image CAS, so a raced merge changes nothing, and a partial execution leaves only whole merges. Re-run: the redirect
-- INSERT on an already-merged id matches nothing (its NOT EXISTS redirect guard), so every statement changes 0.
-- Expected changes vector (in order): [1,1,1,1,1,1,1,1]

-- ── case: survivor #114511 Taiwan Semiconductor Company Limited ← #95111
-- [M1 redirect 95111→114511] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 95111, 114511, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 95111 AND lei IS NULL AND type = 'operating' AND name = 'Taiwan Semiconductor Co Ltd'
                AND normalized_name = 'TAIWAN SEMICONDUCTOR CO' AND cik IS NULL AND updated_at = '2026-09-06 04:02:31')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 114511 AND type = 'operating' AND normalized_name = 'TAIWAN SEMICONDUCTOR COMPANY'
                AND lei IS NULL AND cik IS NULL AND updated_at = '2026-07-29 07:32:03')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 95111) = 1
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 95111 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 95111) = 4
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 33 AND weight_sum = 0.005681851328)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 33)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 238 AND weight_sum = 0.01187982608)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 238)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 244 AND weight_sum = 0.003582876833)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 244)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 246 AND weight_sum = 0.000971582853)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 246)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (95111, 114511))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SEMICONDUCTOR CO' AND type = 'operating' AND entity_id <> 95111);
-- [M2 iem TW0005425003] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 114511 WHERE instrument_key = 'TW0005425003' AND entity_id = 95111 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP');
-- [M3 exposure move 2026-04/33] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 114511 WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 33 AND weight_sum = 0.005681851328 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 33);
-- [M3 exposure move 2026-04/238] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 114511 WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 238 AND weight_sum = 0.01187982608 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 238);
-- [M3 exposure move 2026-04/244] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 114511 WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 244 AND weight_sum = 0.003582876833 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 244);
-- [M3 exposure move 2026-04/246] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 114511 WHERE report_month = '2026-04' AND entity_id = 95111 AND holder_entity_id = 246 AND weight_sum = 0.000971582853 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 114511 AND holder_entity_id = 246);
-- [M4 queue 95111] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 95111 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 95111] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 95111 AND lei IS NULL AND normalized_name = 'TAIWAN SEMICONDUCTOR CO' AND updated_at = '2026-09-06 04:02:31' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 95111 AND survivor_id = 114511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 95111)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 95111);
