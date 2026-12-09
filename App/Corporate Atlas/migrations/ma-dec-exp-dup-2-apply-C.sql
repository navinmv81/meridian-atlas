-- MA-DEC-EXP.DUP — apply, set C: S2: 48 three-way cases (96 twins) + OTP, LEI holder survives
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08; refreshed Wed 2026-12-09 19:35Z after the 06:00 back-fill). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
-- 97 merges, 358 statements, estimated 1446 D1 row writes (006 basis). Every statement is self-guarded:
-- step 1 inserts the redirect row only if the whole pre-image still holds; every later write needs that row (T) plus its own
-- pre-image CAS, so a raced merge changes nothing, and a partial execution leaves only whole merges. Re-run: the redirect
-- INSERT on an already-merged id matches nothing (its NOT EXISTS redirect guard), so every statement changes 0.
-- Expected changes vector (in order): [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]

-- ── case: survivor #25431 いすゞ自動車株式会社 ← #2791, #253109 · re-key → 'ISUZU MOTORS'
-- [M1 redirect 2791→25431] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2791, 25431, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2791 AND lei IS NULL AND type = 'operating' AND name = 'ISUZU MOTORS LIMITED'
                AND normalized_name = 'ISUZU MOTORS LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25431 AND type = 'operating' AND normalized_name = 'いすゞ自動車株式会社'
                AND lei = '529900C0QSXVCC7AR494' AND cik IS NULL AND updated_at = '2026-06-22 13:50:34')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2791) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2791 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2791) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2791, 25431))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ISUZU MOTORS LIMITED' AND type = 'operating' AND entity_id <> 2791);
-- [M4 queue 2791] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2791 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2791 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2791] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2791 AND lei IS NULL AND normalized_name = 'ISUZU MOTORS LIMITED' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2791 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2791)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2791);
-- [M1 redirect 253109→25431] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 253109, 25431, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 253109 AND lei IS NULL AND type = 'operating' AND name = 'Isuzu Motors Ltd'
                AND normalized_name = 'ISUZU MOTORS' AND cik IS NULL AND updated_at = '2026-09-06 04:01:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25431 AND type = 'operating' AND normalized_name = 'いすゞ自動車株式会社'
                AND lei = '529900C0QSXVCC7AR494' AND cik IS NULL AND updated_at = '2026-06-22 13:50:34')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 253109) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 253109 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 253109) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (253109, 25431))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ISUZU MOTORS' AND type = 'operating' AND entity_id <> 253109);
-- [M4 queue 253109] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 253109 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253109 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 253109] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 253109 AND lei IS NULL AND normalized_name = 'ISUZU MOTORS' AND updated_at = '2026-09-06 04:01:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253109 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 253109)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 253109);
-- [M6 re-key 25431] expect changes = 1
UPDATE entity_master SET normalized_name = 'ISUZU MOTORS' WHERE entity_id = 25431 AND normalized_name = 'いすゞ自動車株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2791 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253109 AND survivor_id = 25431 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ISUZU MOTORS' AND type = 'operating');

-- ── case: survivor #25435 ニデック株式会社 ← #2795, #251306 · re-key → 'NIDEC'
-- [M1 redirect 2795→25435] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2795, 25435, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2795 AND lei IS NULL AND type = 'operating' AND name = 'NIDEC CORPORATION'
                AND normalized_name = 'NIDEC CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25435 AND type = 'operating' AND normalized_name = 'ニデック株式会社'
                AND lei = '353800IF171MZTNL6Y31' AND cik IS NULL AND updated_at = '2026-06-22 13:50:36')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2795) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2795 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2795) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2795, 25435))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIDEC CORPORATION' AND type = 'operating' AND entity_id <> 2795);
-- [M4 queue 2795] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2795 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2795 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2795] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2795 AND lei IS NULL AND normalized_name = 'NIDEC CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2795 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2795)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2795);
-- [M1 redirect 251306→25435] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 251306, 25435, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251306 AND lei IS NULL AND type = 'operating' AND name = 'NIDEC CORP'
                AND normalized_name = 'NIDEC' AND cik IS NULL AND updated_at = '2026-09-06 04:01:39')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25435 AND type = 'operating' AND normalized_name = 'ニデック株式会社'
                AND lei = '353800IF171MZTNL6Y31' AND cik IS NULL AND updated_at = '2026-06-22 13:50:36')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 251306) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251306 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 251306) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (251306, 25435))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIDEC' AND type = 'operating' AND entity_id <> 251306);
-- [M4 queue 251306] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 251306 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251306 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 251306] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 251306 AND lei IS NULL AND normalized_name = 'NIDEC' AND updated_at = '2026-09-06 04:01:39' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251306 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 251306)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 251306);
-- [M6 re-key 25435] expect changes = 1
UPDATE entity_master SET normalized_name = 'NIDEC' WHERE entity_id = 25435 AND normalized_name = 'ニデック株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2795 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251306 AND survivor_id = 25435 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIDEC' AND type = 'operating');

-- ── case: survivor #25443 スズキ株式会社 ← #2803, #251811 · re-key → 'SUZUKI MOTOR'
-- [M1 redirect 2803→25443] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2803, 25443, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2803 AND lei IS NULL AND type = 'operating' AND name = 'SUZUKI MOTOR CORPORATION'
                AND normalized_name = 'SUZUKI MOTOR CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25443 AND type = 'operating' AND normalized_name = 'スズキ株式会社'
                AND lei = '353800D83H0V3ZV1SV24' AND cik IS NULL AND updated_at = '2026-06-22 13:50:42')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2803) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2803 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2803) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2803, 25443))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUZUKI MOTOR CORPORATION' AND type = 'operating' AND entity_id <> 2803);
-- [M4 queue 2803] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2803 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2803 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2803] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2803 AND lei IS NULL AND normalized_name = 'SUZUKI MOTOR CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2803 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2803)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2803);
-- [M1 redirect 251811→25443] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 251811, 25443, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251811 AND lei IS NULL AND type = 'operating' AND name = 'Suzuki Motor Corp'
                AND normalized_name = 'SUZUKI MOTOR' AND cik IS NULL AND updated_at = '2026-09-06 04:01:43')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25443 AND type = 'operating' AND normalized_name = 'スズキ株式会社'
                AND lei = '353800D83H0V3ZV1SV24' AND cik IS NULL AND updated_at = '2026-06-22 13:50:42')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 251811) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251811 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 251811) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (251811, 25443))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUZUKI MOTOR' AND type = 'operating' AND entity_id <> 251811);
-- [M4 queue 251811] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 251811 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251811 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 251811] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 251811 AND lei IS NULL AND normalized_name = 'SUZUKI MOTOR' AND updated_at = '2026-09-06 04:01:43' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251811 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 251811)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 251811);
-- [M6 re-key 25443] expect changes = 1
UPDATE entity_master SET normalized_name = 'SUZUKI MOTOR' WHERE entity_id = 25443 AND normalized_name = 'スズキ株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2803 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251811 AND survivor_id = 25443 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUZUKI MOTOR' AND type = 'operating');

-- ── case: survivor #25445 シスメックス株式会社 ← #2804, #250915 · re-key → 'SYSMEX'
-- [M1 redirect 2804→25445] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2804, 25445, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2804 AND lei IS NULL AND type = 'operating' AND name = 'SYSMEX CORPORATION'
                AND normalized_name = 'SYSMEX CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25445 AND type = 'operating' AND normalized_name = 'シスメックス株式会社'
                AND lei = '5299001ZO4CKWACMZI55' AND cik IS NULL AND updated_at = '2026-06-22 14:50:11')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2804) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2804 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2804) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2804, 25445))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SYSMEX CORPORATION' AND type = 'operating' AND entity_id <> 2804);
-- [M4 queue 2804] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2804 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2804 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2804] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2804 AND lei IS NULL AND normalized_name = 'SYSMEX CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2804 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2804)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2804);
-- [M1 redirect 250915→25445] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 250915, 25445, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 250915 AND lei IS NULL AND type = 'operating' AND name = 'Sysmex Corp'
                AND normalized_name = 'SYSMEX' AND cik IS NULL AND updated_at = '2026-09-06 04:01:36')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25445 AND type = 'operating' AND normalized_name = 'シスメックス株式会社'
                AND lei = '5299001ZO4CKWACMZI55' AND cik IS NULL AND updated_at = '2026-06-22 14:50:11')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 250915) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 250915 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 250915) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (250915, 25445))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SYSMEX' AND type = 'operating' AND entity_id <> 250915);
-- [M4 queue 250915] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 250915 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 250915 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 250915] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 250915 AND lei IS NULL AND normalized_name = 'SYSMEX' AND updated_at = '2026-09-06 04:01:36' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 250915 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 250915)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 250915);
-- [M6 re-key 25445] expect changes = 1
UPDATE entity_master SET normalized_name = 'SYSMEX' WHERE entity_id = 25445 AND normalized_name = 'シスメックス株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2804 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 250915 AND survivor_id = 25445 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SYSMEX' AND type = 'operating');

-- ── case: survivor #25449 日東電工株式会社 ← #2808, #255499 · re-key → 'NITTO DENKO' · cik 0000353991
-- [M1 redirect 2808→25449] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2808, 25449, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2808 AND lei IS NULL AND type = 'operating' AND name = 'NITTO DENKO CORPORATION'
                AND normalized_name = 'NITTO DENKO CORPORATION' AND cik = '0000353991' AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25449 AND type = 'operating' AND normalized_name = '日東電工株式会社'
                AND lei = '3538009GX5P09USH2J25' AND cik IS NULL AND updated_at = '2026-06-22 14:50:14')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2808) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2808 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2808) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2808, 25449))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NITTO DENKO CORPORATION' AND type = 'operating' AND entity_id <> 2808);
-- [M4 queue 2808] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2808 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2808 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2808] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2808 AND lei IS NULL AND normalized_name = 'NITTO DENKO CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2808 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2808)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2808);
-- [M1 redirect 255499→25449] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 255499, 25449, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255499 AND lei IS NULL AND type = 'operating' AND name = 'Nitto Denko Corp'
                AND normalized_name = 'NITTO DENKO' AND cik IS NULL AND updated_at = '2026-09-06 04:02:13')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25449 AND type = 'operating' AND normalized_name = '日東電工株式会社'
                AND lei = '3538009GX5P09USH2J25' AND cik IS NULL AND updated_at = '2026-06-22 14:50:14')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 255499) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255499 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 255499) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (255499, 25449))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NITTO DENKO' AND type = 'operating' AND entity_id <> 255499);
-- [M4 queue 255499] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 255499 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255499 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 255499] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 255499 AND lei IS NULL AND normalized_name = 'NITTO DENKO' AND updated_at = '2026-09-06 04:02:13' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255499 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255499)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255499);
-- [M6 re-key 25449] expect changes = 1
UPDATE entity_master SET normalized_name = 'NITTO DENKO' WHERE entity_id = 25449 AND normalized_name = '日東電工株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2808 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255499 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NITTO DENKO' AND type = 'operating');
-- [M7 cik 25449] expect changes = 1
UPDATE entity_master SET cik = '0000353991' WHERE entity_id = 25449 AND cik IS NULL AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2808 AND survivor_id = 25449 AND packet = 'MA-DEC-EXP.DUP');

-- ── case: survivor #25452 株式会社アドバンテスト ← #2810, #252480 · re-key → 'ADVANTEST' · cik 0001158838
-- [M1 redirect 2810→25452] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2810, 25452, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2810 AND lei IS NULL AND type = 'operating' AND name = 'ADVANTEST CORPORATION'
                AND normalized_name = 'ADVANTEST CORPORATION' AND cik = '0001158838' AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25452 AND type = 'operating' AND normalized_name = '株式会社アドバンテスト'
                AND lei = '353800EMK32PDKS9XR54' AND cik IS NULL AND updated_at = '2026-06-22 14:50:16')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2810) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2810 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2810) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2810, 25452))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ADVANTEST CORPORATION' AND type = 'operating' AND entity_id <> 2810);
-- [M4 queue 2810] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2810 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2810 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2810] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2810 AND lei IS NULL AND normalized_name = 'ADVANTEST CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2810 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2810)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2810);
-- [M1 redirect 252480→25452] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 252480, 25452, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252480 AND lei IS NULL AND type = 'operating' AND name = 'Advantest Corp'
                AND normalized_name = 'ADVANTEST' AND cik IS NULL AND updated_at = '2026-09-06 04:01:48')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25452 AND type = 'operating' AND normalized_name = '株式会社アドバンテスト'
                AND lei = '353800EMK32PDKS9XR54' AND cik IS NULL AND updated_at = '2026-06-22 14:50:16')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 252480) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252480 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 252480) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (252480, 25452))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ADVANTEST' AND type = 'operating' AND entity_id <> 252480);
-- [M4 queue 252480] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 252480 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252480 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 252480] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 252480 AND lei IS NULL AND normalized_name = 'ADVANTEST' AND updated_at = '2026-09-06 04:01:48' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252480 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252480)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252480);
-- [M6 re-key 25452] expect changes = 1
UPDATE entity_master SET normalized_name = 'ADVANTEST' WHERE entity_id = 25452 AND normalized_name = '株式会社アドバンテスト' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2810 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252480 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ADVANTEST' AND type = 'operating');
-- [M7 cik 25452] expect changes = 1
UPDATE entity_master SET cik = '0001158838' WHERE entity_id = 25452 AND cik IS NULL AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2810 AND survivor_id = 25452 AND packet = 'MA-DEC-EXP.DUP');

-- ── case: survivor #25455 横河電機株式会社 ← #2813, #257557 · re-key → 'YOKOGAWA ELECTRIC'
-- [M1 redirect 2813→25455] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2813, 25455, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2813 AND lei IS NULL AND type = 'operating' AND name = 'Yokogawa Electric Corporation'
                AND normalized_name = 'YOKOGAWA ELECTRIC CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25455 AND type = 'operating' AND normalized_name = '横河電機株式会社'
                AND lei = '529900MV0U7C9WWF4L22' AND cik IS NULL AND updated_at = '2026-06-22 14:50:18')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2813) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2813 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2813) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2813, 25455))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'YOKOGAWA ELECTRIC CORPORATION' AND type = 'operating' AND entity_id <> 2813);
-- [M4 queue 2813] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2813 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2813 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2813] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2813 AND lei IS NULL AND normalized_name = 'YOKOGAWA ELECTRIC CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2813 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2813)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2813);
-- [M1 redirect 257557→25455] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 257557, 25455, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257557 AND lei IS NULL AND type = 'operating' AND name = 'Yokogawa Electric Corp'
                AND normalized_name = 'YOKOGAWA ELECTRIC' AND cik IS NULL AND updated_at = '2026-09-06 04:02:30')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25455 AND type = 'operating' AND normalized_name = '横河電機株式会社'
                AND lei = '529900MV0U7C9WWF4L22' AND cik IS NULL AND updated_at = '2026-06-22 14:50:18')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 257557) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257557 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 257557) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (257557, 25455))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'YOKOGAWA ELECTRIC' AND type = 'operating' AND entity_id <> 257557);
-- [M4 queue 257557] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 257557 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257557 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 257557] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 257557 AND lei IS NULL AND normalized_name = 'YOKOGAWA ELECTRIC' AND updated_at = '2026-09-06 04:02:30' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257557 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257557)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257557);
-- [M6 re-key 25455] expect changes = 1
UPDATE entity_master SET normalized_name = 'YOKOGAWA ELECTRIC' WHERE entity_id = 25455 AND normalized_name = '横河電機株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2813 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257557 AND survivor_id = 25455 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'YOKOGAWA ELECTRIC' AND type = 'operating');

-- ── case: survivor #25456 ルネサスエレクトロニクス株式会社 ← #2814, #251021 · re-key → 'RENESAS ELECTRONICS'
-- [M1 redirect 2814→25456] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2814, 25456, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2814 AND lei IS NULL AND type = 'operating' AND name = 'Renesas Electronics Corporation'
                AND normalized_name = 'RENESAS ELECTRONICS CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25456 AND type = 'operating' AND normalized_name = 'ルネサスエレクトロニクス株式会社'
                AND lei = '5299000EPC47VJQOFB81' AND cik IS NULL AND updated_at = '2026-06-22 14:50:19')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2814) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2814 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2814) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2814, 25456))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'RENESAS ELECTRONICS CORPORATION' AND type = 'operating' AND entity_id <> 2814);
-- [M4 queue 2814] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2814 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2814 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2814] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2814 AND lei IS NULL AND normalized_name = 'RENESAS ELECTRONICS CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2814 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2814)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2814);
-- [M1 redirect 251021→25456] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 251021, 25456, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251021 AND lei IS NULL AND type = 'operating' AND name = 'Renesas Electronics Corp'
                AND normalized_name = 'RENESAS ELECTRONICS' AND cik IS NULL AND updated_at = '2026-09-06 04:01:37')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25456 AND type = 'operating' AND normalized_name = 'ルネサスエレクトロニクス株式会社'
                AND lei = '5299000EPC47VJQOFB81' AND cik IS NULL AND updated_at = '2026-06-22 14:50:19')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 251021) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251021 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 251021) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (251021, 25456))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'RENESAS ELECTRONICS' AND type = 'operating' AND entity_id <> 251021);
-- [M4 queue 251021] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 251021 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251021 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 251021] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 251021 AND lei IS NULL AND normalized_name = 'RENESAS ELECTRONICS' AND updated_at = '2026-09-06 04:01:37' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251021 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 251021)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 251021);
-- [M6 re-key 25456] expect changes = 1
UPDATE entity_master SET normalized_name = 'RENESAS ELECTRONICS' WHERE entity_id = 25456 AND normalized_name = 'ルネサスエレクトロニクス株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2814 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251021 AND survivor_id = 25456 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'RENESAS ELECTRONICS' AND type = 'operating');

-- ── case: survivor #25457 キッコーマン株式会社 ← #2815, #253856 · re-key → 'KIKKOMAN'
-- [M1 redirect 2815→25457] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2815, 25457, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2815 AND lei IS NULL AND type = 'operating' AND name = 'KIKKOMAN CORPORATION'
                AND normalized_name = 'KIKKOMAN CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25457 AND type = 'operating' AND normalized_name = 'キッコーマン株式会社'
                AND lei = '529900T9K5UH9HXOND47' AND cik IS NULL AND updated_at = '2026-06-22 14:50:20')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2815) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2815 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2815) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2815, 25457))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KIKKOMAN CORPORATION' AND type = 'operating' AND entity_id <> 2815);
-- [M4 queue 2815] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2815 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2815 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2815] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2815 AND lei IS NULL AND normalized_name = 'KIKKOMAN CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2815 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2815)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2815);
-- [M1 redirect 253856→25457] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 253856, 25457, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 253856 AND lei IS NULL AND type = 'operating' AND name = 'Kikkoman Corp'
                AND normalized_name = 'KIKKOMAN' AND cik IS NULL AND updated_at = '2026-09-06 04:01:59')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25457 AND type = 'operating' AND normalized_name = 'キッコーマン株式会社'
                AND lei = '529900T9K5UH9HXOND47' AND cik IS NULL AND updated_at = '2026-06-22 14:50:20')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 253856) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 253856 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 253856) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (253856, 25457))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KIKKOMAN' AND type = 'operating' AND entity_id <> 253856);
-- [M4 queue 253856] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 253856 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253856 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 253856] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 253856 AND lei IS NULL AND normalized_name = 'KIKKOMAN' AND updated_at = '2026-09-06 04:01:59' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253856 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 253856)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 253856);
-- [M6 re-key 25457] expect changes = 1
UPDATE entity_master SET normalized_name = 'KIKKOMAN' WHERE entity_id = 25457 AND normalized_name = 'キッコーマン株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2815 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 253856 AND survivor_id = 25457 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KIKKOMAN' AND type = 'operating');

-- ── case: survivor #25458 住友商事株式会社 ← #2816, #252616 · re-key → 'SUMITOMO'
-- [M1 redirect 2816→25458] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2816, 25458, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2816 AND lei IS NULL AND type = 'operating' AND name = 'SUMITOMO CORPORATION'
                AND normalized_name = 'SUMITOMO CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25458 AND type = 'operating' AND normalized_name = '住友商事株式会社'
                AND lei = 'V82KK8NH1P0JS71FJC05' AND cik IS NULL AND updated_at = '2026-06-22 14:50:20')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2816) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2816 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2816) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2816, 25458))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO CORPORATION' AND type = 'operating' AND entity_id <> 2816);
-- [M4 queue 2816] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2816 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2816 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2816] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2816 AND lei IS NULL AND normalized_name = 'SUMITOMO CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2816 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2816)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2816);
-- [M1 redirect 252616→25458] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 252616, 25458, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252616 AND lei IS NULL AND type = 'operating' AND name = 'Sumitomo Corp'
                AND normalized_name = 'SUMITOMO' AND cik IS NULL AND updated_at = '2026-09-06 04:01:50')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25458 AND type = 'operating' AND normalized_name = '住友商事株式会社'
                AND lei = 'V82KK8NH1P0JS71FJC05' AND cik IS NULL AND updated_at = '2026-06-22 14:50:20')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 252616) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252616 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 252616) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (252616, 25458))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO' AND type = 'operating' AND entity_id <> 252616);
-- [M4 queue 252616] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 252616 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252616 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 252616] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 252616 AND lei IS NULL AND normalized_name = 'SUMITOMO' AND updated_at = '2026-09-06 04:01:50' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252616 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252616)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252616);
-- [M6 re-key 25458] expect changes = 1
UPDATE entity_master SET normalized_name = 'SUMITOMO' WHERE entity_id = 25458 AND normalized_name = '住友商事株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2816 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252616 AND survivor_id = 25458 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO' AND type = 'operating');

-- ── case: survivor #25460 三菱電機株式会社 ← #2818, #258022 · re-key → 'MITSUBISHI ELECTRIC'
-- [M1 redirect 2818→25460] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2818, 25460, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2818 AND lei IS NULL AND type = 'operating' AND name = 'Mitsubishi Electric Corporation'
                AND normalized_name = 'MITSUBISHI ELECTRIC CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25460 AND type = 'operating' AND normalized_name = '三菱電機株式会社'
                AND lei = '549300TRXM9Y6561AX39' AND cik IS NULL AND updated_at = '2026-06-22 14:50:22')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2818) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2818 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2818) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2818, 25460))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI ELECTRIC CORPORATION' AND type = 'operating' AND entity_id <> 2818);
-- [M4 queue 2818] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2818 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2818 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2818] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2818 AND lei IS NULL AND normalized_name = 'MITSUBISHI ELECTRIC CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2818 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2818)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2818);
-- [M1 redirect 258022→25460] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 258022, 25460, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258022 AND lei IS NULL AND type = 'operating' AND name = 'Mitsubishi Electric Corp'
                AND normalized_name = 'MITSUBISHI ELECTRIC' AND cik IS NULL AND updated_at = '2026-09-06 04:02:34')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25460 AND type = 'operating' AND normalized_name = '三菱電機株式会社'
                AND lei = '549300TRXM9Y6561AX39' AND cik IS NULL AND updated_at = '2026-06-22 14:50:22')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 258022) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258022 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 258022) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (258022, 25460))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI ELECTRIC' AND type = 'operating' AND entity_id <> 258022);
-- [M4 queue 258022] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 258022 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258022 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 258022] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 258022 AND lei IS NULL AND normalized_name = 'MITSUBISHI ELECTRIC' AND updated_at = '2026-09-06 04:02:34' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258022 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258022)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258022);
-- [M6 re-key 25460] expect changes = 1
UPDATE entity_master SET normalized_name = 'MITSUBISHI ELECTRIC' WHERE entity_id = 25460 AND normalized_name = '三菱電機株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2818 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258022 AND survivor_id = 25460 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI ELECTRIC' AND type = 'operating');

-- ── case: survivor #25472 株式会社アシックス ← #2829, #258381 · re-key → 'ASICS'
-- [M1 redirect 2829→25472] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2829, 25472, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2829 AND lei IS NULL AND type = 'operating' AND name = 'ASICS Corporation'
                AND normalized_name = 'ASICS CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25472 AND type = 'operating' AND normalized_name = '株式会社アシックス'
                AND lei = '3538002LJMRZ83SU0B85' AND cik IS NULL AND updated_at = '2026-06-22 14:50:30')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2829) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2829 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2829) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2829, 25472))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASICS CORPORATION' AND type = 'operating' AND entity_id <> 2829);
-- [M4 queue 2829] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2829 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2829 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2829] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2829 AND lei IS NULL AND normalized_name = 'ASICS CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2829 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2829)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2829);
-- [M1 redirect 258381→25472] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 258381, 25472, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258381 AND lei IS NULL AND type = 'operating' AND name = 'Asics Corp'
                AND normalized_name = 'ASICS' AND cik IS NULL AND updated_at = '2026-09-06 04:02:37')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25472 AND type = 'operating' AND normalized_name = '株式会社アシックス'
                AND lei = '3538002LJMRZ83SU0B85' AND cik IS NULL AND updated_at = '2026-06-22 14:50:30')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 258381) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258381 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 258381) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (258381, 25472))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASICS' AND type = 'operating' AND entity_id <> 258381);
-- [M4 queue 258381] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 258381 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258381 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 258381] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 258381 AND lei IS NULL AND normalized_name = 'ASICS' AND updated_at = '2026-09-06 04:02:37' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258381 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258381)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258381);
-- [M6 re-key 25472] expect changes = 1
UPDATE entity_master SET normalized_name = 'ASICS' WHERE entity_id = 25472 AND normalized_name = '株式会社アシックス' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2829 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258381 AND survivor_id = 25472 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASICS' AND type = 'operating');

-- ── case: survivor #25479 三菱ケミカルグループ株式会社 ← #2833, #255736 · re-key → 'MITSUBISHI CHEMICAL GROUP'
-- [M1 redirect 2833→25479] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2833, 25479, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2833 AND lei IS NULL AND type = 'operating' AND name = 'Mitsubishi Chemical Group Corporation'
                AND normalized_name = 'MITSUBISHI CHEMICAL GROUP CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25479 AND type = 'operating' AND normalized_name = '三菱ケミカルグループ株式会社'
                AND lei = '353800YNKX4RQUGAR072' AND cik IS NULL AND updated_at = '2026-06-22 14:50:34')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2833) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2833 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2833) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2833, 25479))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI CHEMICAL GROUP CORPORATION' AND type = 'operating' AND entity_id <> 2833);
-- [M4 queue 2833] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2833 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2833 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2833] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2833 AND lei IS NULL AND normalized_name = 'MITSUBISHI CHEMICAL GROUP CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2833 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2833)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2833);
-- [M1 redirect 255736→25479] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 255736, 25479, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255736 AND lei IS NULL AND type = 'operating' AND name = 'Mitsubishi Chemical Group Corp'
                AND normalized_name = 'MITSUBISHI CHEMICAL GROUP' AND cik IS NULL AND updated_at = '2026-09-06 04:02:15')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25479 AND type = 'operating' AND normalized_name = '三菱ケミカルグループ株式会社'
                AND lei = '353800YNKX4RQUGAR072' AND cik IS NULL AND updated_at = '2026-06-22 14:50:34')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 255736) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255736 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 255736) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (255736, 25479))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI CHEMICAL GROUP' AND type = 'operating' AND entity_id <> 255736);
-- [M4 queue 255736] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 255736 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255736 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 255736] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 255736 AND lei IS NULL AND normalized_name = 'MITSUBISHI CHEMICAL GROUP' AND updated_at = '2026-09-06 04:02:15' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255736 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255736)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255736);
-- [M6 re-key 25479] expect changes = 1
UPDATE entity_master SET normalized_name = 'MITSUBISHI CHEMICAL GROUP' WHERE entity_id = 25479 AND normalized_name = '三菱ケミカルグループ株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2833 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255736 AND survivor_id = 25479 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUBISHI CHEMICAL GROUP' AND type = 'operating');

-- ── case: survivor #25492 ソニーグループ株式会社 ← #2842, #252877 · re-key → 'SONY GROUP' · cik 0000313838
-- [M1 redirect 2842→25492] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2842, 25492, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2842 AND lei IS NULL AND type = 'operating' AND name = 'Sony Group Corporation'
                AND normalized_name = 'SONY GROUP CORPORATION' AND cik = '0000313838' AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25492 AND type = 'operating' AND normalized_name = 'ソニーグループ株式会社'
                AND lei = '529900R5WX9N2OI2N910' AND cik IS NULL AND updated_at = '2026-06-22 15:50:11')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2842) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2842 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2842) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2842, 25492))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SONY GROUP CORPORATION' AND type = 'operating' AND entity_id <> 2842);
-- [M4 queue 2842] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2842 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2842 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2842] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2842 AND lei IS NULL AND normalized_name = 'SONY GROUP CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2842 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2842)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2842);
-- [M1 redirect 252877→25492] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 252877, 25492, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252877 AND lei IS NULL AND type = 'operating' AND name = 'Sony Group Corp'
                AND normalized_name = 'SONY GROUP' AND cik IS NULL AND updated_at = '2026-09-06 04:01:51')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25492 AND type = 'operating' AND normalized_name = 'ソニーグループ株式会社'
                AND lei = '529900R5WX9N2OI2N910' AND cik IS NULL AND updated_at = '2026-06-22 15:50:11')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 252877) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252877 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 252877) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (252877, 25492))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SONY GROUP' AND type = 'operating' AND entity_id <> 252877);
-- [M4 queue 252877] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 252877 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252877 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 252877] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 252877 AND lei IS NULL AND normalized_name = 'SONY GROUP' AND updated_at = '2026-09-06 04:01:51' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252877 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252877)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252877);
-- [M6 re-key 25492] expect changes = 1
UPDATE entity_master SET normalized_name = 'SONY GROUP' WHERE entity_id = 25492 AND normalized_name = 'ソニーグループ株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2842 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252877 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SONY GROUP' AND type = 'operating');
-- [M7 cik 25492] expect changes = 1
UPDATE entity_master SET cik = '0000313838' WHERE entity_id = 25492 AND cik IS NULL AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2842 AND survivor_id = 25492 AND packet = 'MA-DEC-EXP.DUP');

-- ── case: survivor #25493 旭化成株式会社 ← #2843, #255865 · re-key → 'ASAHI KASEI'
-- [M1 redirect 2843→25493] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2843, 25493, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2843 AND lei IS NULL AND type = 'operating' AND name = 'ASAHI KASEI CORPORATION'
                AND normalized_name = 'ASAHI KASEI CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25493 AND type = 'operating' AND normalized_name = '旭化成株式会社'
                AND lei = '353800GPI4Z3MGDGN142' AND cik IS NULL AND updated_at = '2026-06-22 15:50:12')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2843) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2843 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2843) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2843, 25493))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASAHI KASEI CORPORATION' AND type = 'operating' AND entity_id <> 2843);
-- [M4 queue 2843] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2843 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2843 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2843] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2843 AND lei IS NULL AND normalized_name = 'ASAHI KASEI CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2843 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2843)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2843);
-- [M1 redirect 255865→25493] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 255865, 25493, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255865 AND lei IS NULL AND type = 'operating' AND name = 'Asahi Kasei Corp'
                AND normalized_name = 'ASAHI KASEI' AND cik IS NULL AND updated_at = '2026-09-06 04:02:16')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25493 AND type = 'operating' AND normalized_name = '旭化成株式会社'
                AND lei = '353800GPI4Z3MGDGN142' AND cik IS NULL AND updated_at = '2026-06-22 15:50:12')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 255865) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255865 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 255865) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (255865, 25493))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASAHI KASEI' AND type = 'operating' AND entity_id <> 255865);
-- [M4 queue 255865] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 255865 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255865 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 255865] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 255865 AND lei IS NULL AND normalized_name = 'ASAHI KASEI' AND updated_at = '2026-09-06 04:02:16' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255865 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255865)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255865);
-- [M6 re-key 25493] expect changes = 1
UPDATE entity_master SET normalized_name = 'ASAHI KASEI' WHERE entity_id = 25493 AND normalized_name = '旭化成株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2843 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255865 AND survivor_id = 25493 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ASAHI KASEI' AND type = 'operating');

-- ── case: survivor #25501 トヨタ自動車株式会社 ← #2848, #245531 · re-key → 'TOYOTA MOTOR'
-- [M1 redirect 2848→25501] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2848, 25501, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2848 AND lei IS NULL AND type = 'operating' AND name = 'TOYOTA MOTOR CORPORATION'
                AND normalized_name = 'TOYOTA MOTOR CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25501 AND type = 'operating' AND normalized_name = 'トヨタ自動車株式会社'
                AND lei = '5493006W3QUS5LMH6R84' AND cik IS NULL AND updated_at = '2026-06-22 15:50:17')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2848) = 1
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2848 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2848) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2848, 25501))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA MOTOR CORPORATION' AND type = 'operating' AND entity_id <> 2848);
-- [M2 iem US892331AM12] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 25501 WHERE instrument_key = 'US892331AM12' AND entity_id = 2848 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2848 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP');
-- [M4 queue 2848] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2848 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2848 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2848] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2848 AND lei IS NULL AND normalized_name = 'TOYOTA MOTOR CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2848 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2848)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2848);
-- [M1 redirect 245531→25501] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 245531, 25501, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 245531 AND lei IS NULL AND type = 'operating' AND name = 'Toyota Motor Corp'
                AND normalized_name = 'TOYOTA MOTOR' AND cik IS NULL AND updated_at = '2026-09-06 04:00:50')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25501 AND type = 'operating' AND normalized_name = 'トヨタ自動車株式会社'
                AND lei = '5493006W3QUS5LMH6R84' AND cik IS NULL AND updated_at = '2026-06-22 15:50:17')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 245531) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 245531 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 245531) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (245531, 25501))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA MOTOR' AND type = 'operating' AND entity_id <> 245531);
-- [M4 queue 245531] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 245531 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245531 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 245531] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 245531 AND lei IS NULL AND normalized_name = 'TOYOTA MOTOR' AND updated_at = '2026-09-06 04:00:50' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245531 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 245531)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 245531);
-- [M6 re-key 25501] expect changes = 1
UPDATE entity_master SET normalized_name = 'TOYOTA MOTOR' WHERE entity_id = 25501 AND normalized_name = 'トヨタ自動車株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2848 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245531 AND survivor_id = 25501 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA MOTOR' AND type = 'operating');

-- ── case: survivor #25505 丸紅株式会社 ← #2852, #257901 · re-key → 'MARUBENI' · cik 0000801645
-- [M1 redirect 2852→25505] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2852, 25505, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2852 AND lei IS NULL AND type = 'operating' AND name = 'Marubeni Corporation'
                AND normalized_name = 'MARUBENI CORPORATION' AND cik = '0000801645' AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25505 AND type = 'operating' AND normalized_name = '丸紅株式会社'
                AND lei = '4P4N3ORD02UGQT1T1W12' AND cik IS NULL AND updated_at = '2026-06-22 15:50:20')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2852) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2852 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2852) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2852, 25505))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MARUBENI CORPORATION' AND type = 'operating' AND entity_id <> 2852);
-- [M4 queue 2852] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2852 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2852 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2852] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2852 AND lei IS NULL AND normalized_name = 'MARUBENI CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2852 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2852)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2852);
-- [M1 redirect 257901→25505] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 257901, 25505, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257901 AND lei IS NULL AND type = 'operating' AND name = 'Marubeni Corp'
                AND normalized_name = 'MARUBENI' AND cik IS NULL AND updated_at = '2026-09-06 04:02:33')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25505 AND type = 'operating' AND normalized_name = '丸紅株式会社'
                AND lei = '4P4N3ORD02UGQT1T1W12' AND cik IS NULL AND updated_at = '2026-06-22 15:50:20')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 257901) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257901 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 257901) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (257901, 25505))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MARUBENI' AND type = 'operating' AND entity_id <> 257901);
-- [M4 queue 257901] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 257901 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257901 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 257901] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 257901 AND lei IS NULL AND normalized_name = 'MARUBENI' AND updated_at = '2026-09-06 04:02:33' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257901 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257901)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257901);
-- [M6 re-key 25505] expect changes = 1
UPDATE entity_master SET normalized_name = 'MARUBENI' WHERE entity_id = 25505 AND normalized_name = '丸紅株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2852 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257901 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MARUBENI' AND type = 'operating');
-- [M7 cik 25505] expect changes = 1
UPDATE entity_master SET cik = '0000801645' WHERE entity_id = 25505 AND cik IS NULL AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2852 AND survivor_id = 25505 AND packet = 'MA-DEC-EXP.DUP');

-- ── case: survivor #25509 株式会社クボタ ← #2855, #257577 · re-key → 'KUBOTA'
-- [M1 redirect 2855→25509] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2855, 25509, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2855 AND lei IS NULL AND type = 'operating' AND name = 'KUBOTA CORPORATION'
                AND normalized_name = 'KUBOTA CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25509 AND type = 'operating' AND normalized_name = '株式会社クボタ'
                AND lei = '549300CSY4INHEHQQT13' AND cik IS NULL AND updated_at = '2026-06-22 15:50:22')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2855) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2855 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2855) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2855, 25509))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KUBOTA CORPORATION' AND type = 'operating' AND entity_id <> 2855);
-- [M4 queue 2855] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2855 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2855 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2855] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2855 AND lei IS NULL AND normalized_name = 'KUBOTA CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2855 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2855)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2855);
-- [M1 redirect 257577→25509] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 257577, 25509, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257577 AND lei IS NULL AND type = 'operating' AND name = 'Kubota Corp'
                AND normalized_name = 'KUBOTA' AND cik IS NULL AND updated_at = '2026-09-06 04:02:30')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25509 AND type = 'operating' AND normalized_name = '株式会社クボタ'
                AND lei = '549300CSY4INHEHQQT13' AND cik IS NULL AND updated_at = '2026-06-22 15:50:22')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 257577) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257577 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 257577) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (257577, 25509))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KUBOTA' AND type = 'operating' AND entity_id <> 257577);
-- [M4 queue 257577] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 257577 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257577 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 257577] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 257577 AND lei IS NULL AND normalized_name = 'KUBOTA' AND updated_at = '2026-09-06 04:02:30' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257577 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257577)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257577);
-- [M6 re-key 25509] expect changes = 1
UPDATE entity_master SET normalized_name = 'KUBOTA' WHERE entity_id = 25509 AND normalized_name = '株式会社クボタ' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2855 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257577 AND survivor_id = 25509 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KUBOTA' AND type = 'operating');

-- ── case: survivor #25511 日本酸素ホールディングス株式会社 ← #2856, #258393 · re-key → 'NIPPON SANSO HOLDINGS'
-- [M1 redirect 2856→25511] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2856, 25511, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2856 AND lei IS NULL AND type = 'operating' AND name = 'NIPPON SANSO HOLDINGS CORPORATION'
                AND normalized_name = 'NIPPON SANSO HOLDINGS CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25511 AND type = 'operating' AND normalized_name = '日本酸素ホールディングス株式会社'
                AND lei = '353800F1K6653B4VPY57' AND cik IS NULL AND updated_at = '2026-06-22 15:50:24')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2856) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2856 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2856) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2856, 25511))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIPPON SANSO HOLDINGS CORPORATION' AND type = 'operating' AND entity_id <> 2856);
-- [M4 queue 2856] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2856 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2856 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2856] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2856 AND lei IS NULL AND normalized_name = 'NIPPON SANSO HOLDINGS CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2856 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2856)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2856);
-- [M1 redirect 258393→25511] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 258393, 25511, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258393 AND lei IS NULL AND type = 'operating' AND name = 'Nippon Sanso Holdings Corp'
                AND normalized_name = 'NIPPON SANSO HOLDINGS' AND cik IS NULL AND updated_at = '2026-09-06 04:02:37')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25511 AND type = 'operating' AND normalized_name = '日本酸素ホールディングス株式会社'
                AND lei = '353800F1K6653B4VPY57' AND cik IS NULL AND updated_at = '2026-06-22 15:50:24')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 258393) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258393 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 258393) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (258393, 25511))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIPPON SANSO HOLDINGS' AND type = 'operating' AND entity_id <> 258393);
-- [M4 queue 258393] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 258393 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258393 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 258393] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 258393 AND lei IS NULL AND normalized_name = 'NIPPON SANSO HOLDINGS' AND updated_at = '2026-09-06 04:02:37' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258393 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258393)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258393);
-- [M6 re-key 25511] expect changes = 1
UPDATE entity_master SET normalized_name = 'NIPPON SANSO HOLDINGS' WHERE entity_id = 25511 AND normalized_name = '日本酸素ホールディングス株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2856 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258393 AND survivor_id = 25511 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NIPPON SANSO HOLDINGS' AND type = 'operating');

-- ── case: survivor #25526 ファナック株式会社 ← #2866, #257768 · re-key → 'FANUC'
-- [M1 redirect 2866→25526] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2866, 25526, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2866 AND lei IS NULL AND type = 'operating' AND name = 'FANUC CORPORATION'
                AND normalized_name = 'FANUC CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25526 AND type = 'operating' AND normalized_name = 'ファナック株式会社'
                AND lei = '529900QTSW745LOKW705' AND cik IS NULL AND updated_at = '2026-06-22 15:50:34')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2866) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2866 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2866) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2866, 25526))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'FANUC CORPORATION' AND type = 'operating' AND entity_id <> 2866);
-- [M4 queue 2866] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2866 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2866 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2866] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2866 AND lei IS NULL AND normalized_name = 'FANUC CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2866 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2866)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2866);
-- [M1 redirect 257768→25526] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 257768, 25526, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257768 AND lei IS NULL AND type = 'operating' AND name = 'FANUC Corp'
                AND normalized_name = 'FANUC' AND cik IS NULL AND updated_at = '2026-09-06 04:02:32')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25526 AND type = 'operating' AND normalized_name = 'ファナック株式会社'
                AND lei = '529900QTSW745LOKW705' AND cik IS NULL AND updated_at = '2026-06-22 15:50:34')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 257768) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257768 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 257768) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (257768, 25526))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'FANUC' AND type = 'operating' AND entity_id <> 257768);
-- [M4 queue 257768] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 257768 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257768 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 257768] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 257768 AND lei IS NULL AND normalized_name = 'FANUC' AND updated_at = '2026-09-06 04:02:32' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257768 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257768)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257768);
-- [M6 re-key 25526] expect changes = 1
UPDATE entity_master SET normalized_name = 'FANUC' WHERE entity_id = 25526 AND normalized_name = 'ファナック株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2866 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257768 AND survivor_id = 25526 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'FANUC' AND type = 'operating');

-- ── case: survivor #25528 株式会社ＩＨＩ ← #2868, #251734 · re-key → 'IHI' · cik 0001567526
-- [M1 redirect 2868→25528] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2868, 25528, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2868 AND lei IS NULL AND type = 'operating' AND name = 'IHI Corporation'
                AND normalized_name = 'IHI CORPORATION' AND cik = '0001567526' AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25528 AND type = 'operating' AND normalized_name = '株式会社ＩＨＩ'
                AND lei = '549300ETQIESIUQ2OE26' AND cik IS NULL AND updated_at = '2026-06-22 15:50:35')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2868) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2868 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2868) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2868, 25528))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'IHI CORPORATION' AND type = 'operating' AND entity_id <> 2868);
-- [M4 queue 2868] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2868 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2868 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2868] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2868 AND lei IS NULL AND normalized_name = 'IHI CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2868 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2868)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2868);
-- [M1 redirect 251734→25528] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 251734, 25528, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 251734 AND lei IS NULL AND type = 'operating' AND name = 'IHI Corp'
                AND normalized_name = 'IHI' AND cik IS NULL AND updated_at = '2026-09-06 04:01:42')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25528 AND type = 'operating' AND normalized_name = '株式会社ＩＨＩ'
                AND lei = '549300ETQIESIUQ2OE26' AND cik IS NULL AND updated_at = '2026-06-22 15:50:35')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 251734) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251734 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 251734) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (251734, 25528))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'IHI' AND type = 'operating' AND entity_id <> 251734);
-- [M4 queue 251734] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 251734 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251734 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 251734] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 251734 AND lei IS NULL AND normalized_name = 'IHI' AND updated_at = '2026-09-06 04:01:42' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251734 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 251734)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 251734);
-- [M6 re-key 25528] expect changes = 1
UPDATE entity_master SET normalized_name = 'IHI' WHERE entity_id = 25528 AND normalized_name = '株式会社ＩＨＩ' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2868 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 251734 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'IHI' AND type = 'operating');
-- [M7 cik 25528] expect changes = 1
UPDATE entity_master SET cik = '0001567526' WHERE entity_id = 25528 AND cik IS NULL AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2868 AND survivor_id = 25528 AND packet = 'MA-DEC-EXP.DUP');

-- ── case: survivor #25538 株式会社アイシン ← #2874, #257553 · re-key → 'AISIN'
-- [M1 redirect 2874→25538] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2874, 25538, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2874 AND lei IS NULL AND type = 'operating' AND name = 'AISIN CORPORATION'
                AND normalized_name = 'AISIN CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25538 AND type = 'operating' AND normalized_name = '株式会社アイシン'
                AND lei = '3538004IOK08PDY6I723' AND cik IS NULL AND updated_at = '2026-06-22 16:50:11')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2874) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2874 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2874) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2874, 25538))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'AISIN CORPORATION' AND type = 'operating' AND entity_id <> 2874);
-- [M4 queue 2874] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2874 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2874 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2874] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2874 AND lei IS NULL AND normalized_name = 'AISIN CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2874 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2874)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2874);
-- [M1 redirect 257553→25538] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 257553, 25538, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 257553 AND lei IS NULL AND type = 'operating' AND name = 'Aisin Corp'
                AND normalized_name = 'AISIN' AND cik IS NULL AND updated_at = '2026-09-06 04:02:30')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25538 AND type = 'operating' AND normalized_name = '株式会社アイシン'
                AND lei = '3538004IOK08PDY6I723' AND cik IS NULL AND updated_at = '2026-06-22 16:50:11')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 257553) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257553 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 257553) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (257553, 25538))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'AISIN' AND type = 'operating' AND entity_id <> 257553);
-- [M4 queue 257553] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 257553 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257553 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 257553] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 257553 AND lei IS NULL AND normalized_name = 'AISIN' AND updated_at = '2026-09-06 04:02:30' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257553 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 257553)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 257553);
-- [M6 re-key 25538] expect changes = 1
UPDATE entity_master SET normalized_name = 'AISIN' WHERE entity_id = 25538 AND normalized_name = '株式会社アイシン' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2874 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 257553 AND survivor_id = 25538 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'AISIN' AND type = 'operating');

-- ── case: survivor #25543 大成建設株式会社 ← #2877, #252733 · re-key → 'TAISEI'
-- [M1 redirect 2877→25543] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2877, 25543, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2877 AND lei IS NULL AND type = 'operating' AND name = 'TAISEI CORPORATION'
                AND normalized_name = 'TAISEI CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25543 AND type = 'operating' AND normalized_name = '大成建設株式会社'
                AND lei = '529900TF7XJKIOWMLQ79' AND cik IS NULL AND updated_at = '2026-06-22 16:50:14')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2877) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2877 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2877) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2877, 25543))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAISEI CORPORATION' AND type = 'operating' AND entity_id <> 2877);
-- [M4 queue 2877] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2877 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2877 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2877] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2877 AND lei IS NULL AND normalized_name = 'TAISEI CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2877 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2877)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2877);
-- [M1 redirect 252733→25543] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 252733, 25543, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252733 AND lei IS NULL AND type = 'operating' AND name = 'Taisei Corp'
                AND normalized_name = 'TAISEI' AND cik IS NULL AND updated_at = '2026-09-06 04:01:50')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25543 AND type = 'operating' AND normalized_name = '大成建設株式会社'
                AND lei = '529900TF7XJKIOWMLQ79' AND cik IS NULL AND updated_at = '2026-06-22 16:50:14')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 252733) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252733 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 252733) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (252733, 25543))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAISEI' AND type = 'operating' AND entity_id <> 252733);
-- [M4 queue 252733] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 252733 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252733 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 252733] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 252733 AND lei IS NULL AND normalized_name = 'TAISEI' AND updated_at = '2026-09-06 04:01:50' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252733 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252733)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252733);
-- [M6 re-key 25543] expect changes = 1
UPDATE entity_master SET normalized_name = 'TAISEI' WHERE entity_id = 25543 AND normalized_name = '大成建設株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2877 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252733 AND survivor_id = 25543 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAISEI' AND type = 'operating');

-- ── case: survivor #25556 オリックス株式会社 ← #2885, #245688 · re-key → 'ORIX' · cik 0001070304
-- [M1 redirect 2885→25556] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2885, 25556, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2885 AND lei IS NULL AND type = 'operating' AND name = 'ORIX CORPORATION'
                AND normalized_name = 'ORIX CORPORATION' AND cik = '0001070304' AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25556 AND type = 'operating' AND normalized_name = 'オリックス株式会社'
                AND lei = '35380016EMHNBOVYE123' AND cik IS NULL AND updated_at = '2026-06-22 16:50:22')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2885) = 1
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2885 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2885) = 1
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-06' AND entity_id = 2885 AND holder_entity_id = 143 AND weight_sum = 0.022461506713)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-06' AND entity_id = 25556 AND holder_entity_id = 143 AND weight_sum = 0.100551578448 AND aum_weighted IS NULL)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2885, 25556))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ORIX CORPORATION' AND type = 'operating' AND entity_id <> 2885);
-- [M2 iem XS1527515321] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 25556 WHERE instrument_key = 'XS1527515321' AND entity_id = 2885 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP');
-- [M3 exposure merge-sum 2026-06/143] expect changes = 1
UPDATE entity_exposure_monthly SET weight_sum = weight_sum + 0.022461506713, aum_weighted = NULL
WHERE report_month = '2026-06' AND entity_id = 25556 AND holder_entity_id = 143 AND weight_sum = 0.100551578448 AND aum_weighted IS NULL AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP')
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-06' AND entity_id = 2885 AND holder_entity_id = 143 AND weight_sum = 0.022461506713);
-- [M3 exposure fold-delete 2026-06/143] expect changes = 1
DELETE FROM entity_exposure_monthly WHERE report_month = '2026-06' AND entity_id = 2885 AND holder_entity_id = 143 AND weight_sum = 0.022461506713 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP')
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-06' AND entity_id = 25556 AND holder_entity_id = 143 AND weight_sum = (0.100551578448 + 0.022461506713));
-- [M4 queue 2885] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2885 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2885] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2885 AND lei IS NULL AND normalized_name = 'ORIX CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2885)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2885);
-- [M1 redirect 245688→25556] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 245688, 25556, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 245688 AND lei IS NULL AND type = 'operating' AND name = 'ORIX Corp'
                AND normalized_name = 'ORIX' AND cik IS NULL AND updated_at = '2026-09-06 04:00:51')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25556 AND type = 'operating' AND normalized_name = 'オリックス株式会社'
                AND lei = '35380016EMHNBOVYE123' AND cik IS NULL AND updated_at = '2026-06-22 16:50:22')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 245688) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 245688 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 245688) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (245688, 25556))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ORIX' AND type = 'operating' AND entity_id <> 245688);
-- [M4 queue 245688] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 245688 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245688 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 245688] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 245688 AND lei IS NULL AND normalized_name = 'ORIX' AND updated_at = '2026-09-06 04:00:51' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245688 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 245688)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 245688);
-- [M6 re-key 25556] expect changes = 1
UPDATE entity_master SET normalized_name = 'ORIX' WHERE entity_id = 25556 AND normalized_name = 'オリックス株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 245688 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ORIX' AND type = 'operating');
-- [M7 cik 25556] expect changes = 1
UPDATE entity_master SET cik = '0001070304' WHERE entity_id = 25556 AND cik IS NULL AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2885 AND survivor_id = 25556 AND packet = 'MA-DEC-EXP.DUP');

-- ── case: survivor #25562 コナミグループ株式会社 ← #2889, #256506 · re-key → 'KONAMI GROUP'
-- [M1 redirect 2889→25562] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2889, 25562, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2889 AND lei IS NULL AND type = 'operating' AND name = 'KONAMI GROUP CORPORATION'
                AND normalized_name = 'KONAMI GROUP CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25562 AND type = 'operating' AND normalized_name = 'コナミグループ株式会社'
                AND lei = '353800FC4A5QCMIZFV94' AND cik IS NULL AND updated_at = '2026-06-22 16:50:26')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2889) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2889 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2889) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2889, 25562))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KONAMI GROUP CORPORATION' AND type = 'operating' AND entity_id <> 2889);
-- [M4 queue 2889] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2889 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2889 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2889] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2889 AND lei IS NULL AND normalized_name = 'KONAMI GROUP CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2889 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2889)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2889);
-- [M1 redirect 256506→25562] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 256506, 25562, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 256506 AND lei IS NULL AND type = 'operating' AND name = 'Konami Group Corp'
                AND normalized_name = 'KONAMI GROUP' AND cik IS NULL AND updated_at = '2026-09-06 04:02:22')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25562 AND type = 'operating' AND normalized_name = 'コナミグループ株式会社'
                AND lei = '353800FC4A5QCMIZFV94' AND cik IS NULL AND updated_at = '2026-06-22 16:50:26')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 256506) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 256506 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 256506) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (256506, 25562))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KONAMI GROUP' AND type = 'operating' AND entity_id <> 256506);
-- [M4 queue 256506] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 256506 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 256506 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 256506] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 256506 AND lei IS NULL AND normalized_name = 'KONAMI GROUP' AND updated_at = '2026-09-06 04:02:22' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 256506 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 256506)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 256506);
-- [M6 re-key 25562] expect changes = 1
UPDATE entity_master SET normalized_name = 'KONAMI GROUP' WHERE entity_id = 25562 AND normalized_name = 'コナミグループ株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2889 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 256506 AND survivor_id = 25562 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'KONAMI GROUP' AND type = 'operating');

-- ── case: survivor #25564 豊田通商株式会社 ← #2891, #252839 · re-key → 'TOYOTA TSUSHO'
-- [M1 redirect 2891→25564] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2891, 25564, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2891 AND lei IS NULL AND type = 'operating' AND name = 'TOYOTA TSUSHO CORPORATION'
                AND normalized_name = 'TOYOTA TSUSHO CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25564 AND type = 'operating' AND normalized_name = '豊田通商株式会社'
                AND lei = '549300CEE2ENIUJNXB84' AND cik IS NULL AND updated_at = '2026-06-22 16:50:27')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2891) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2891 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2891) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2891, 25564))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA TSUSHO CORPORATION' AND type = 'operating' AND entity_id <> 2891);
-- [M4 queue 2891] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2891 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2891 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2891] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2891 AND lei IS NULL AND normalized_name = 'TOYOTA TSUSHO CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2891 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2891)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2891);
-- [M1 redirect 252839→25564] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 252839, 25564, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252839 AND lei IS NULL AND type = 'operating' AND name = 'Toyota Tsusho Corp'
                AND normalized_name = 'TOYOTA TSUSHO' AND cik IS NULL AND updated_at = '2026-09-06 04:01:51')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25564 AND type = 'operating' AND normalized_name = '豊田通商株式会社'
                AND lei = '549300CEE2ENIUJNXB84' AND cik IS NULL AND updated_at = '2026-06-22 16:50:27')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 252839) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252839 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 252839) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (252839, 25564))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA TSUSHO' AND type = 'operating' AND entity_id <> 252839);
-- [M4 queue 252839] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 252839 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252839 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 252839] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 252839 AND lei IS NULL AND normalized_name = 'TOYOTA TSUSHO' AND updated_at = '2026-09-06 04:01:51' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252839 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252839)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252839);
-- [M6 re-key 25564] expect changes = 1
UPDATE entity_master SET normalized_name = 'TOYOTA TSUSHO' WHERE entity_id = 25564 AND normalized_name = '豊田通商株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2891 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252839 AND survivor_id = 25564 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYOTA TSUSHO' AND type = 'operating');

-- ── case: survivor #25565 パナソニックホールディングス株式会社 ← #2892, #258167 · re-key → 'PANASONIC HOLDINGS'
-- [M1 redirect 2892→25565] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2892, 25565, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2892 AND lei IS NULL AND type = 'operating' AND name = 'Panasonic Holdings Corporation'
                AND normalized_name = 'PANASONIC HOLDINGS CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25565 AND type = 'operating' AND normalized_name = 'パナソニックホールディングス株式会社'
                AND lei = '254900GE1G59KGWPHX32' AND cik IS NULL AND updated_at = '2026-06-22 16:50:28')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2892) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2892 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2892) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2892, 25565))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PANASONIC HOLDINGS CORPORATION' AND type = 'operating' AND entity_id <> 2892);
-- [M4 queue 2892] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2892 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2892 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2892] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2892 AND lei IS NULL AND normalized_name = 'PANASONIC HOLDINGS CORPORATION' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2892 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2892)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2892);
-- [M1 redirect 258167→25565] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 258167, 25565, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258167 AND lei IS NULL AND type = 'operating' AND name = 'Panasonic Holdings Corp'
                AND normalized_name = 'PANASONIC HOLDINGS' AND cik IS NULL AND updated_at = '2026-09-06 04:02:35')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25565 AND type = 'operating' AND normalized_name = 'パナソニックホールディングス株式会社'
                AND lei = '254900GE1G59KGWPHX32' AND cik IS NULL AND updated_at = '2026-06-22 16:50:28')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 258167) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258167 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 258167) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (258167, 25565))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PANASONIC HOLDINGS' AND type = 'operating' AND entity_id <> 258167);
-- [M4 queue 258167] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 258167 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258167 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 258167] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 258167 AND lei IS NULL AND normalized_name = 'PANASONIC HOLDINGS' AND updated_at = '2026-09-06 04:02:35' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258167 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258167)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258167);
-- [M6 re-key 25565] expect changes = 1
UPDATE entity_master SET normalized_name = 'PANASONIC HOLDINGS' WHERE entity_id = 25565 AND normalized_name = 'パナソニックホールディングス株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2892 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258167 AND survivor_id = 25565 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PANASONIC HOLDINGS' AND type = 'operating');

-- ── case: survivor #25446 サントリー食品インターナショナル株式会社 ← #16087, #255272 · re-key → 'SUNTORY BEVERAGE & FOOD'
-- [M1 redirect 16087→25446] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 16087, 25446, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 16087 AND lei IS NULL AND type = 'operating' AND name = 'Suntory Beverage & Food Limited'
                AND normalized_name = 'SUNTORY BEVERAGE & FOOD LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25446 AND type = 'operating' AND normalized_name = 'サントリー食品インターナショナル株式会社'
                AND lei = '549300FONLMVK7YYYH41' AND cik IS NULL AND updated_at = '2026-06-22 14:50:12')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 16087) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 16087 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 16087) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (16087, 25446))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUNTORY BEVERAGE & FOOD LIMITED' AND type = 'operating' AND entity_id <> 16087);
-- [M4 queue 16087] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 16087 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16087 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 16087] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 16087 AND lei IS NULL AND normalized_name = 'SUNTORY BEVERAGE & FOOD LIMITED' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16087 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 16087)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 16087);
-- [M1 redirect 255272→25446] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 255272, 25446, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255272 AND lei IS NULL AND type = 'operating' AND name = 'Suntory Beverage & Food Ltd'
                AND normalized_name = 'SUNTORY BEVERAGE & FOOD' AND cik IS NULL AND updated_at = '2026-09-06 04:02:11')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25446 AND type = 'operating' AND normalized_name = 'サントリー食品インターナショナル株式会社'
                AND lei = '549300FONLMVK7YYYH41' AND cik IS NULL AND updated_at = '2026-06-22 14:50:12')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 255272) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255272 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 255272) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (255272, 25446))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUNTORY BEVERAGE & FOOD' AND type = 'operating' AND entity_id <> 255272);
-- [M4 queue 255272] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 255272 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255272 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 255272] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 255272 AND lei IS NULL AND normalized_name = 'SUNTORY BEVERAGE & FOOD' AND updated_at = '2026-09-06 04:02:11' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255272 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255272)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255272);
-- [M6 re-key 25446] expect changes = 1
UPDATE entity_master SET normalized_name = 'SUNTORY BEVERAGE & FOOD' WHERE entity_id = 25446 AND normalized_name = 'サントリー食品インターナショナル株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16087 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255272 AND survivor_id = 25446 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUNTORY BEVERAGE & FOOD' AND type = 'operating');

-- ── case: survivor #25596 ABSA GROUP ← #16748, #258754 · re-key → 'ABSA GROUP'
-- [M1 redirect 16748→25596] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 16748, 25596, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 16748 AND lei IS NULL AND type = 'operating' AND name = 'ABSA GROUP LIMITED'
                AND normalized_name = 'ABSA GROUP LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25596 AND type = 'operating' AND normalized_name = 'ABSA'
                AND lei = '2138006IPPRD4N6XLT30' AND cik IS NULL AND updated_at = '2026-06-22 16:50:39')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 16748) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 16748 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 16748) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (16748, 25596))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ABSA GROUP LIMITED' AND type = 'operating' AND entity_id <> 16748);
-- [M4 queue 16748] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 16748 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16748 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 16748] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 16748 AND lei IS NULL AND normalized_name = 'ABSA GROUP LIMITED' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16748 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 16748)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 16748);
-- [M1 redirect 258754→25596] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 258754, 25596, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 258754 AND lei IS NULL AND type = 'operating' AND name = 'Absa Group Ltd'
                AND normalized_name = 'ABSA GROUP' AND cik IS NULL AND updated_at = '2026-09-06 04:02:40')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25596 AND type = 'operating' AND normalized_name = 'ABSA'
                AND lei = '2138006IPPRD4N6XLT30' AND cik IS NULL AND updated_at = '2026-06-22 16:50:39')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 258754) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258754 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 258754) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (258754, 25596))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ABSA GROUP' AND type = 'operating' AND entity_id <> 258754);
-- [M4 queue 258754] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 258754 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258754 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 258754] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 258754 AND lei IS NULL AND normalized_name = 'ABSA GROUP' AND updated_at = '2026-09-06 04:02:40' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258754 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 258754)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 258754);
-- [M6 re-key 25596] expect changes = 1
UPDATE entity_master SET normalized_name = 'ABSA GROUP' WHERE entity_id = 25596 AND normalized_name = 'ABSA' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 16748 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 258754 AND survivor_id = 25596 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ABSA GROUP' AND type = 'operating');

-- ── case: survivor #25634 OUTSURANCE GROUP ← #17102, #255129 · re-key → 'OUTSURANCE GROUP'
-- [M1 redirect 17102→25634] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 17102, 25634, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 17102 AND lei IS NULL AND type = 'operating' AND name = 'OUTsurance Group Limited'
                AND normalized_name = 'OUTSURANCE GROUP LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25634 AND type = 'operating' AND normalized_name = 'OUTSURANCE'
                AND lei = '984500AC307E8L2D9X52' AND cik IS NULL AND updated_at = '2026-06-22 17:50:48')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 17102) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 17102 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 17102) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (17102, 25634))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'OUTSURANCE GROUP LIMITED' AND type = 'operating' AND entity_id <> 17102);
-- [M4 queue 17102] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 17102 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17102 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 17102] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 17102 AND lei IS NULL AND normalized_name = 'OUTSURANCE GROUP LIMITED' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17102 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 17102)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 17102);
-- [M1 redirect 255129→25634] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 255129, 25634, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255129 AND lei IS NULL AND type = 'operating' AND name = 'OUTsurance Group Ltd'
                AND normalized_name = 'OUTSURANCE GROUP' AND cik IS NULL AND updated_at = '2026-09-06 04:02:10')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25634 AND type = 'operating' AND normalized_name = 'OUTSURANCE'
                AND lei = '984500AC307E8L2D9X52' AND cik IS NULL AND updated_at = '2026-06-22 17:50:48')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 255129) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255129 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 255129) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (255129, 25634))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'OUTSURANCE GROUP' AND type = 'operating' AND entity_id <> 255129);
-- [M4 queue 255129] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 255129 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255129 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 255129] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 255129 AND lei IS NULL AND normalized_name = 'OUTSURANCE GROUP' AND updated_at = '2026-09-06 04:02:10' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255129 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255129)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255129);
-- [M6 re-key 25634] expect changes = 1
UPDATE entity_master SET normalized_name = 'OUTSURANCE GROUP' WHERE entity_id = 25634 AND normalized_name = 'OUTSURANCE' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17102 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255129 AND survivor_id = 25634 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'OUTSURANCE GROUP' AND type = 'operating');

-- ── case: survivor #25654 MTN GROUP ← #17254, #255330 · re-key → 'MTN GROUP'
-- [M1 redirect 17254→25654] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 17254, 25654, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 17254 AND lei IS NULL AND type = 'operating' AND name = 'MTN GROUP LIMITED'
                AND normalized_name = 'MTN GROUP LIMITED' AND cik = '0001163420' AND updated_at = '2026-07-29 07:31:54')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25654 AND type = 'operating' AND normalized_name = 'MTN'
                AND lei = '2549009JD6Q6XHZS5E05' AND cik = '0001163420' AND updated_at = '2026-06-22 17:51:02')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 17254) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 17254 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 17254) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (17254, 25654))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MTN GROUP LIMITED' AND type = 'operating' AND entity_id <> 17254);
-- [M4 queue 17254] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 17254 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17254 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 17254] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 17254 AND lei IS NULL AND normalized_name = 'MTN GROUP LIMITED' AND updated_at = '2026-07-29 07:31:54' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17254 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 17254)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 17254);
-- [M1 redirect 255330→25654] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 255330, 25654, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 255330 AND lei IS NULL AND type = 'operating' AND name = 'MTN Group Ltd'
                AND normalized_name = 'MTN GROUP' AND cik IS NULL AND updated_at = '2026-09-06 04:02:12')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25654 AND type = 'operating' AND normalized_name = 'MTN'
                AND lei = '2549009JD6Q6XHZS5E05' AND cik = '0001163420' AND updated_at = '2026-06-22 17:51:02')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 255330) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255330 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 255330) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (255330, 25654))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MTN GROUP' AND type = 'operating' AND entity_id <> 255330);
-- [M4 queue 255330] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 255330 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255330 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 255330] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 255330 AND lei IS NULL AND normalized_name = 'MTN GROUP' AND updated_at = '2026-09-06 04:02:12' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255330 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 255330)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 255330);
-- [M6 re-key 25654] expect changes = 1
UPDATE entity_master SET normalized_name = 'MTN GROUP' WHERE entity_id = 25654 AND normalized_name = 'MTN' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17254 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 255330 AND survivor_id = 25654 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MTN GROUP' AND type = 'operating');

-- ── case: survivor #25675 ΕΘΝΙΚΗ ΤΡΑΠΕΖΑ ΤΗΣ ΕΛΛΑΔΟΣ Α.Ε. ← #17425, #252760 · re-key → 'NATIONAL BANK OF GREECE'
-- [M1 redirect 17425→25675] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 17425, 25675, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 17425 AND lei IS NULL AND type = 'operating' AND name = 'NATIONAL BANK OF GREECE S.A.'
                AND normalized_name = 'NATIONAL BANK OF GREECE SA' AND cik IS NULL AND updated_at = '2026-08-16 04:01:47')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25675 AND type = 'operating' AND normalized_name = 'ΕΘΝΙΚΗ ΤΡΑΠΕΖΑ ΤΗΣ ΕΛΛΑΔΟΣ ΑΕ'
                AND lei = '5UMCZOEYKCVFAW8ZLO05' AND cik IS NULL AND updated_at = '2026-06-22 17:51:25')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 17425) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 17425 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 17425) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (17425, 25675))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NATIONAL BANK OF GREECE SA' AND type = 'operating' AND entity_id <> 17425);
-- [M4 queue 17425] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 17425 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17425 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 17425] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 17425 AND lei IS NULL AND normalized_name = 'NATIONAL BANK OF GREECE SA' AND updated_at = '2026-08-16 04:01:47' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17425 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 17425)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 17425);
-- [M1 redirect 252760→25675] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 252760, 25675, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 252760 AND lei IS NULL AND type = 'operating' AND name = 'National Bank of Greece SA'
                AND normalized_name = 'NATIONAL BANK OF GREECE' AND cik IS NULL AND updated_at = '2026-09-06 04:01:50')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 25675 AND type = 'operating' AND normalized_name = 'ΕΘΝΙΚΗ ΤΡΑΠΕΖΑ ΤΗΣ ΕΛΛΑΔΟΣ ΑΕ'
                AND lei = '5UMCZOEYKCVFAW8ZLO05' AND cik IS NULL AND updated_at = '2026-06-22 17:51:25')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 252760) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252760 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 252760) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (252760, 25675))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NATIONAL BANK OF GREECE' AND type = 'operating' AND entity_id <> 252760);
-- [M4 queue 252760] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 252760 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252760 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 252760] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 252760 AND lei IS NULL AND normalized_name = 'NATIONAL BANK OF GREECE' AND updated_at = '2026-09-06 04:01:50' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252760 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 252760)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 252760);
-- [M6 re-key 25675] expect changes = 1
UPDATE entity_master SET normalized_name = 'NATIONAL BANK OF GREECE' WHERE entity_id = 25675 AND normalized_name = 'ΕΘΝΙΚΗ ΤΡΑΠΕΖΑ ΤΗΣ ΕΛΛΑΔΟΣ ΑΕ' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 17425 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 252760 AND survivor_id = 25675 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'NATIONAL BANK OF GREECE' AND type = 'operating');

-- ── case: survivor #210877 GLADSTONE INVESTMENT CORPORATION ← #100356, #232376
-- [M1 redirect 100356→210877] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 100356, 210877, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 100356 AND lei IS NULL AND type = 'operating' AND name = 'Gladstone Investment Corporation'
                AND normalized_name = 'GLADSTONE INVESTMENT CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:55')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 210877 AND type = 'holding' AND normalized_name = '549300HFFTVIBC98Z362'
                AND lei = '549300HFFTVIBC98Z362' AND cik IS NULL AND updated_at = '2026-08-20 21:02:18')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 100356) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 100356 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 100356) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (100356, 210877))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'GLADSTONE INVESTMENT CORPORATION' AND type = 'operating' AND entity_id <> 100356);
-- [M4 queue 100356] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 100356 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 100356 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 100356] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 100356 AND lei IS NULL AND normalized_name = 'GLADSTONE INVESTMENT CORPORATION' AND updated_at = '2026-07-29 07:31:55' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 100356 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 100356)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 100356);
-- [M1 redirect 232376→210877] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 232376, 210877, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 232376 AND lei IS NULL AND type = 'operating' AND name = 'Gladstone Investment Corporation'
                AND normalized_name = 'GLADSTONE INVESTMENT' AND cik IS NULL AND updated_at = '2026-09-06 04:03:08')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 210877 AND type = 'holding' AND normalized_name = '549300HFFTVIBC98Z362'
                AND lei = '549300HFFTVIBC98Z362' AND cik IS NULL AND updated_at = '2026-08-20 21:02:18')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 232376) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 232376 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 232376) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (232376, 210877))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'GLADSTONE INVESTMENT' AND type = 'operating' AND entity_id <> 232376);
-- [M4 queue 232376] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 232376 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 232376 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 232376] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 232376 AND lei IS NULL AND normalized_name = 'GLADSTONE INVESTMENT' AND updated_at = '2026-09-06 04:03:08' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 232376 AND survivor_id = 210877 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 232376)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 232376);

-- ── case: survivor #28133 三井住友信託銀行株式会社 ← #104001, #265686 · re-key → 'SUMITOMO MITSUI TRUST BANK'
-- [M1 redirect 104001→28133] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 104001, 28133, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 104001 AND lei IS NULL AND type = 'operating' AND name = 'SUMITOMO MITSUI TRUST BANK LIMITED'
                AND normalized_name = 'SUMITOMO MITSUI TRUST BANK LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:31:57')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28133 AND type = 'operating' AND normalized_name = '三井住友信託銀行株式会社'
                AND lei = '5493006GGLR4BTEL8O61' AND cik IS NULL AND updated_at = '2026-06-24 19:50:15')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 104001) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 104001 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 104001) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (104001, 28133))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO MITSUI TRUST BANK LIMITED' AND type = 'operating' AND entity_id <> 104001);
-- [M4 queue 104001] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 104001 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 104001 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 104001] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 104001 AND lei IS NULL AND normalized_name = 'SUMITOMO MITSUI TRUST BANK LIMITED' AND updated_at = '2026-07-29 07:31:57' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 104001 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 104001)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 104001);
-- [M1 redirect 265686→28133] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 265686, 28133, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 265686 AND lei IS NULL AND type = 'operating' AND name = 'SUMITOMO MITSUI TRUST BANK LIMITED'
                AND normalized_name = 'SUMITOMO MITSUI TRUST BANK' AND cik IS NULL AND updated_at = '2026-09-06 04:03:37')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28133 AND type = 'operating' AND normalized_name = '三井住友信託銀行株式会社'
                AND lei = '5493006GGLR4BTEL8O61' AND cik IS NULL AND updated_at = '2026-06-24 19:50:15')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 265686) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 265686 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 265686) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (265686, 28133))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO MITSUI TRUST BANK' AND type = 'operating' AND entity_id <> 265686);
-- [M4 queue 265686] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 265686 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 265686 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 265686] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 265686 AND lei IS NULL AND normalized_name = 'SUMITOMO MITSUI TRUST BANK' AND updated_at = '2026-09-06 04:03:37' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 265686 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 265686)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 265686);
-- [M6 re-key 28133] expect changes = 1
UPDATE entity_master SET normalized_name = 'SUMITOMO MITSUI TRUST BANK' WHERE entity_id = 28133 AND normalized_name = '三井住友信託銀行株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 104001 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 265686 AND survivor_id = 28133 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SUMITOMO MITSUI TRUST BANK' AND type = 'operating');

-- ── case: survivor #29379 Compañía Cervecerías Unidas S.A. ← #106802, #238602 · re-key → 'COMPANIA CERVECERIAS UNIDAS'
-- [M1 redirect 106802→29379] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 106802, 29379, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 106802 AND lei IS NULL AND type = 'operating' AND name = 'COMPANIA CERVECERIAS UNIDAS S.A.'
                AND normalized_name = 'COMPANIA CERVECERIAS UNIDAS SA' AND cik IS NULL AND updated_at = '2026-08-16 04:02:15')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 29379 AND type = 'operating' AND normalized_name = 'COMPAÑÍA CERVECERÍAS UNIDAS SA'
                AND lei = '529900BJW9B0O6LI2R39' AND cik IS NULL AND updated_at = '2026-06-25 21:50:33')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 106802) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 106802 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 106802) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (106802, 29379))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COMPANIA CERVECERIAS UNIDAS SA' AND type = 'operating' AND entity_id <> 106802);
-- [M4 queue 106802] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 106802 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 106802 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 106802] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 106802 AND lei IS NULL AND normalized_name = 'COMPANIA CERVECERIAS UNIDAS SA' AND updated_at = '2026-08-16 04:02:15' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 106802 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 106802)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 106802);
-- [M1 redirect 238602→29379] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 238602, 29379, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 238602 AND lei IS NULL AND type = 'operating' AND name = 'COMPANIA CERVECERIAS UNIDAS S.A.'
                AND normalized_name = 'COMPANIA CERVECERIAS UNIDAS' AND cik IS NULL AND updated_at = '2026-09-06 04:04:00')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 29379 AND type = 'operating' AND normalized_name = 'COMPAÑÍA CERVECERÍAS UNIDAS SA'
                AND lei = '529900BJW9B0O6LI2R39' AND cik IS NULL AND updated_at = '2026-06-25 21:50:33')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 238602) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 238602 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 238602) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (238602, 29379))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COMPANIA CERVECERIAS UNIDAS' AND type = 'operating' AND entity_id <> 238602);
-- [M4 queue 238602] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 238602 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238602 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 238602] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 238602 AND lei IS NULL AND normalized_name = 'COMPANIA CERVECERIAS UNIDAS' AND updated_at = '2026-09-06 04:04:00' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238602 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 238602)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 238602);
-- [M6 re-key 29379] expect changes = 1
UPDATE entity_master SET normalized_name = 'COMPANIA CERVECERIAS UNIDAS' WHERE entity_id = 29379 AND normalized_name = 'COMPAÑÍA CERVECERÍAS UNIDAS SA' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 106802 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238602 AND survivor_id = 29379 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COMPANIA CERVECERIAS UNIDAS' AND type = 'operating');

-- ── case: survivor #28872 ΜΟΤΟΡ ΟΙΛ (ΕΛΛΑΣ) ΔΙΥΛΙΣΤΗΡΙΑ ΚΟΡΙΝΘΟΥ Α.Ε. ← #107142, #238776 · re-key → 'MOTOR OIL (HELLAS) CORINTH REFINERIES'
-- [M1 redirect 107142→28872] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 107142, 28872, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 107142 AND lei IS NULL AND type = 'operating' AND name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES S.A.'
                AND normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES SA' AND cik IS NULL AND updated_at = '2026-08-16 04:02:16')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28872 AND type = 'operating' AND normalized_name = 'ΜΟΤΟΡ ΟΙΛ (ΕΛΛΑΣ) ΔΙΥΛΙΣΤΗΡΙΑ ΚΟΡΙΝΘΟΥ ΑΕ'
                AND lei = '213800U3Y9UL7Y4QVM11' AND cik IS NULL AND updated_at = '2026-06-25 10:50:36')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 107142) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 107142 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 107142) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (107142, 28872))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES SA' AND type = 'operating' AND entity_id <> 107142);
-- [M4 queue 107142] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 107142 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107142 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 107142] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 107142 AND lei IS NULL AND normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES SA' AND updated_at = '2026-08-16 04:02:16' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107142 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 107142)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 107142);
-- [M1 redirect 238776→28872] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 238776, 28872, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 238776 AND lei IS NULL AND type = 'operating' AND name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES S.A.'
                AND normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES' AND cik IS NULL AND updated_at = '2026-09-06 04:04:02')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28872 AND type = 'operating' AND normalized_name = 'ΜΟΤΟΡ ΟΙΛ (ΕΛΛΑΣ) ΔΙΥΛΙΣΤΗΡΙΑ ΚΟΡΙΝΘΟΥ ΑΕ'
                AND lei = '213800U3Y9UL7Y4QVM11' AND cik IS NULL AND updated_at = '2026-06-25 10:50:36')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 238776) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 238776 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 238776) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (238776, 28872))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES' AND type = 'operating' AND entity_id <> 238776);
-- [M4 queue 238776] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 238776 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238776 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 238776] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 238776 AND lei IS NULL AND normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES' AND updated_at = '2026-09-06 04:04:02' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238776 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 238776)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 238776);
-- [M6 re-key 28872] expect changes = 1
UPDATE entity_master SET normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES' WHERE entity_id = 28872 AND normalized_name = 'ΜΟΤΟΡ ΟΙΛ (ΕΛΛΑΣ) ΔΙΥΛΙΣΤΗΡΙΑ ΚΟΡΙΝΘΟΥ ΑΕ' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107142 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 238776 AND survivor_id = 28872 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MOTOR OIL (HELLAS) CORINTH REFINERIES' AND type = 'operating');

-- ── case: survivor #939 Cheesecake Factory Inc/The ← #110097, #241342 · re-key → 'THE CHEESECAKE FACTORY'
-- [M1 redirect 110097→939] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 110097, 939, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110097 AND lei IS NULL AND type = 'operating' AND name = 'THE CHEESECAKE FACTORY INCORPORATED'
                AND normalized_name = 'THE CHEESECAKE FACTORY INCORPORATED' AND cik IS NULL AND updated_at = '2026-07-29 07:32:00')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 939 AND type = 'operating' AND normalized_name = 'CHEESECAKE FACTORY INC/THE'
                AND lei = '529900872XMLK10SY247' AND cik = '0000887596' AND updated_at = '2026-09-06 04:01:10')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 110097) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110097 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 110097) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (110097, 939))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHEESECAKE FACTORY INCORPORATED' AND type = 'operating' AND entity_id <> 110097);
-- [M4 queue 110097] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 110097 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110097 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 110097] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 110097 AND lei IS NULL AND normalized_name = 'THE CHEESECAKE FACTORY INCORPORATED' AND updated_at = '2026-07-29 07:32:00' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110097 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110097)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110097);
-- [M1 redirect 241342→939] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 241342, 939, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241342 AND lei IS NULL AND type = 'operating' AND name = 'THE CHEESECAKE FACTORY INCORPORATED'
                AND normalized_name = 'THE CHEESECAKE FACTORY' AND cik IS NULL AND updated_at = '2026-09-06 04:04:22')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 939 AND type = 'operating' AND normalized_name = 'CHEESECAKE FACTORY INC/THE'
                AND lei = '529900872XMLK10SY247' AND cik = '0000887596' AND updated_at = '2026-09-06 04:01:10')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 241342) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241342 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 241342) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (241342, 939))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHEESECAKE FACTORY' AND type = 'operating' AND entity_id <> 241342);
-- [M4 queue 241342] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 241342 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241342 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 241342] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 241342 AND lei IS NULL AND normalized_name = 'THE CHEESECAKE FACTORY' AND updated_at = '2026-09-06 04:04:22' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241342 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241342)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241342);
-- [M6 re-key 939] expect changes = 1
UPDATE entity_master SET normalized_name = 'THE CHEESECAKE FACTORY' WHERE entity_id = 939 AND normalized_name = 'CHEESECAKE FACTORY INC/THE' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110097 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241342 AND survivor_id = 939 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHEESECAKE FACTORY' AND type = 'operating');

-- ── case: survivor #27374 デンカ株式会社 ← #110215, #241417 · re-key → 'DENKA COMPANY'
-- [M1 redirect 110215→27374] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 110215, 27374, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110215 AND lei IS NULL AND type = 'operating' AND name = 'Denka Company Limited'
                AND normalized_name = 'DENKA COMPANY LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:32:00')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27374 AND type = 'operating' AND normalized_name = 'デンカ株式会社'
                AND lei = '353800Y94EKQEH8MVD43' AND cik IS NULL AND updated_at = '2026-06-24 03:50:22')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 110215) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110215 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 110215) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (110215, 27374))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'DENKA COMPANY LIMITED' AND type = 'operating' AND entity_id <> 110215);
-- [M4 queue 110215] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 110215 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110215 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 110215] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 110215 AND lei IS NULL AND normalized_name = 'DENKA COMPANY LIMITED' AND updated_at = '2026-07-29 07:32:00' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110215 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110215)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110215);
-- [M1 redirect 241417→27374] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 241417, 27374, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241417 AND lei IS NULL AND type = 'operating' AND name = 'Denka Company Limited'
                AND normalized_name = 'DENKA COMPANY' AND cik IS NULL AND updated_at = '2026-09-06 04:04:23')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27374 AND type = 'operating' AND normalized_name = 'デンカ株式会社'
                AND lei = '353800Y94EKQEH8MVD43' AND cik IS NULL AND updated_at = '2026-06-24 03:50:22')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 241417) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241417 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 241417) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (241417, 27374))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'DENKA COMPANY' AND type = 'operating' AND entity_id <> 241417);
-- [M4 queue 241417] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 241417 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241417 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 241417] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 241417 AND lei IS NULL AND normalized_name = 'DENKA COMPANY' AND updated_at = '2026-09-06 04:04:23' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241417 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241417)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241417);
-- [M6 re-key 27374] expect changes = 1
UPDATE entity_master SET normalized_name = 'DENKA COMPANY' WHERE entity_id = 27374 AND normalized_name = 'デンカ株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110215 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241417 AND survivor_id = 27374 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'DENKA COMPANY' AND type = 'operating');

-- ── case: survivor #27518 東京電力ホールディングス株式会社 ← #110247, #241443 · re-key → 'TOKYO ELECTRIC POWER COMPANY HOLDINGS'
-- [M1 redirect 110247→27518] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 110247, 27518, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110247 AND lei IS NULL AND type = 'operating' AND name = 'Tokyo Electric Power Company Holdings, Incorporated'
                AND normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS INCORPORATED' AND cik IS NULL AND updated_at = '2026-07-29 07:32:00')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27518 AND type = 'operating' AND normalized_name = '東京電力ホールディングス株式会社'
                AND lei = '5299004EMJ3R4RVR5Y75' AND cik IS NULL AND updated_at = '2026-06-24 06:50:26')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 110247) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110247 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 110247) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (110247, 27518))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS INCORPORATED' AND type = 'operating' AND entity_id <> 110247);
-- [M4 queue 110247] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 110247 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110247 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 110247] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 110247 AND lei IS NULL AND normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS INCORPORATED' AND updated_at = '2026-07-29 07:32:00' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110247 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110247)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110247);
-- [M1 redirect 241443→27518] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 241443, 27518, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241443 AND lei IS NULL AND type = 'operating' AND name = 'Tokyo Electric Power Company Holdings, Incorporated'
                AND normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS' AND cik IS NULL AND updated_at = '2026-09-06 04:04:23')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27518 AND type = 'operating' AND normalized_name = '東京電力ホールディングス株式会社'
                AND lei = '5299004EMJ3R4RVR5Y75' AND cik IS NULL AND updated_at = '2026-06-24 06:50:26')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 241443) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241443 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 241443) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (241443, 27518))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS' AND type = 'operating' AND entity_id <> 241443);
-- [M4 queue 241443] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 241443 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241443 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 241443] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 241443 AND lei IS NULL AND normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS' AND updated_at = '2026-09-06 04:04:23' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241443 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241443)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241443);
-- [M6 re-key 27518] expect changes = 1
UPDATE entity_master SET normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS' WHERE entity_id = 27518 AND normalized_name = '東京電力ホールディングス株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110247 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241443 AND survivor_id = 27518 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOKYO ELECTRIC POWER COMPANY HOLDINGS' AND type = 'operating');

-- ── case: survivor #26607 SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTÃO, SGPS, S.A. ← #110471, #241592 · re-key → 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS'
-- [M1 redirect 110471→26607] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 110471, 26607, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110471 AND lei IS NULL AND type = 'operating' AND name = 'SEMAPA - Sociedade de Investimento e Gestao, SGPS, S.A.'
                AND normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS SA' AND cik IS NULL AND updated_at = '2026-08-16 04:02:26')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 26607 AND type = 'operating' AND normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTÃO SGPS SA'
                AND lei = '549300HNGOW85KIOH584' AND cik IS NULL AND updated_at = '2026-06-23 11:50:35')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 110471) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110471 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 110471) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (110471, 26607))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS SA' AND type = 'operating' AND entity_id <> 110471);
-- [M4 queue 110471] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 110471 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110471 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 110471] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 110471 AND lei IS NULL AND normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS SA' AND updated_at = '2026-08-16 04:02:26' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110471 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110471)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110471);
-- [M1 redirect 241592→26607] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 241592, 26607, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241592 AND lei IS NULL AND type = 'operating' AND name = 'SEMAPA - Sociedade de Investimento e Gestao, SGPS, S.A.'
                AND normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS' AND cik IS NULL AND updated_at = '2026-09-06 04:04:25')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 26607 AND type = 'operating' AND normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTÃO SGPS SA'
                AND lei = '549300HNGOW85KIOH584' AND cik IS NULL AND updated_at = '2026-06-23 11:50:35')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 241592) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241592 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 241592) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (241592, 26607))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS' AND type = 'operating' AND entity_id <> 241592);
-- [M4 queue 241592] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 241592 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241592 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 241592] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 241592 AND lei IS NULL AND normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS' AND updated_at = '2026-09-06 04:04:25' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241592 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241592)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241592);
-- [M6 re-key 26607] expect changes = 1
UPDATE entity_master SET normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS' WHERE entity_id = 26607 AND normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTÃO SGPS SA' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110471 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241592 AND survivor_id = 26607 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'SEMAPA - SOCIEDADE DE INVESTIMENTO E GESTAO SGPS' AND type = 'operating');

-- ── case: survivor #28453 東邦チタニウム株式会社 ← #110589, #241675 · re-key → 'TOHO TITANIUM COMPANY'
-- [M1 redirect 110589→28453] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 110589, 28453, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110589 AND lei IS NULL AND type = 'operating' AND name = 'TOHO TITANIUM COMPANY, LIMITED'
                AND normalized_name = 'TOHO TITANIUM COMPANY LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:32:00')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28453 AND type = 'operating' AND normalized_name = '東邦チタニウム株式会社'
                AND lei = '353800CQ82BJ87SIZZ65' AND cik IS NULL AND updated_at = '2026-06-25 01:50:28')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 110589) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110589 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 110589) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (110589, 28453))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOHO TITANIUM COMPANY LIMITED' AND type = 'operating' AND entity_id <> 110589);
-- [M4 queue 110589] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 110589 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110589 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 110589] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 110589 AND lei IS NULL AND normalized_name = 'TOHO TITANIUM COMPANY LIMITED' AND updated_at = '2026-07-29 07:32:00' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110589 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110589)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110589);
-- [M1 redirect 241675→28453] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 241675, 28453, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241675 AND lei IS NULL AND type = 'operating' AND name = 'TOHO TITANIUM COMPANY, LIMITED'
                AND normalized_name = 'TOHO TITANIUM COMPANY' AND cik IS NULL AND updated_at = '2026-09-06 04:04:26')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28453 AND type = 'operating' AND normalized_name = '東邦チタニウム株式会社'
                AND lei = '353800CQ82BJ87SIZZ65' AND cik IS NULL AND updated_at = '2026-06-25 01:50:28')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 241675) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241675 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 241675) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (241675, 28453))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOHO TITANIUM COMPANY' AND type = 'operating' AND entity_id <> 241675);
-- [M4 queue 241675] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 241675 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241675 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 241675] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 241675 AND lei IS NULL AND normalized_name = 'TOHO TITANIUM COMPANY' AND updated_at = '2026-09-06 04:04:26' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241675 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241675)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241675);
-- [M6 re-key 28453] expect changes = 1
UPDATE entity_master SET normalized_name = 'TOHO TITANIUM COMPANY' WHERE entity_id = 28453 AND normalized_name = '東邦チタニウム株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110589 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241675 AND survivor_id = 28453 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOHO TITANIUM COMPANY' AND type = 'operating');

-- ── case: survivor #27357 中国電力株式会社 ← #110844, #241857 · re-key → 'THE CHUGOKU ELECTRIC POWER COMPANY'
-- [M1 redirect 110844→27357] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 110844, 27357, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110844 AND lei IS NULL AND type = 'operating' AND name = 'The Chugoku Electric Power Company, Incorporated'
                AND normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY INCORPORATED' AND cik IS NULL AND updated_at = '2026-07-29 07:32:01')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27357 AND type = 'operating' AND normalized_name = '中国電力株式会社'
                AND lei = '353800MV866ELME96Q46' AND cik IS NULL AND updated_at = '2026-06-24 03:50:13')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 110844) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110844 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 110844) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (110844, 27357))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY INCORPORATED' AND type = 'operating' AND entity_id <> 110844);
-- [M4 queue 110844] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 110844 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110844 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 110844] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 110844 AND lei IS NULL AND normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY INCORPORATED' AND updated_at = '2026-07-29 07:32:01' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110844 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110844)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110844);
-- [M1 redirect 241857→27357] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 241857, 27357, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241857 AND lei IS NULL AND type = 'operating' AND name = 'The Chugoku Electric Power Company, Incorporated'
                AND normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY' AND cik IS NULL AND updated_at = '2026-09-06 04:04:27')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27357 AND type = 'operating' AND normalized_name = '中国電力株式会社'
                AND lei = '353800MV866ELME96Q46' AND cik IS NULL AND updated_at = '2026-06-24 03:50:13')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 241857) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241857 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 241857) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (241857, 27357))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY' AND type = 'operating' AND entity_id <> 241857);
-- [M4 queue 241857] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 241857 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241857 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 241857] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 241857 AND lei IS NULL AND normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY' AND updated_at = '2026-09-06 04:04:27' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241857 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241857)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241857);
-- [M6 re-key 27357] expect changes = 1
UPDATE entity_master SET normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY' WHERE entity_id = 27357 AND normalized_name = '中国電力株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110844 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241857 AND survivor_id = 27357 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'THE CHUGOKU ELECTRIC POWER COMPANY' AND type = 'operating');

-- ── case: survivor #28924 株式会社東陽 ← #110852, #241864 · re-key → 'TOYO'
-- [M1 redirect 110852→28924] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 110852, 28924, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110852 AND lei IS NULL AND type = 'operating' AND name = 'TOYO Corporation'
                AND normalized_name = 'TOYO CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:32:01')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28924 AND type = 'operating' AND normalized_name = '株式会社東陽'
                AND lei = '353800VC4G4HEJ7M0D90' AND cik IS NULL AND updated_at = '2026-06-25 12:50:10')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 110852) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110852 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 110852) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (110852, 28924))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYO CORPORATION' AND type = 'operating' AND entity_id <> 110852);
-- [M4 queue 110852] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 110852 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110852 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 110852] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 110852 AND lei IS NULL AND normalized_name = 'TOYO CORPORATION' AND updated_at = '2026-07-29 07:32:01' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110852 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110852)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110852);
-- [M1 redirect 241864→28924] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 241864, 28924, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241864 AND lei IS NULL AND type = 'operating' AND name = 'TOYO Corporation'
                AND normalized_name = 'TOYO' AND cik IS NULL AND updated_at = '2026-09-06 04:04:28')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28924 AND type = 'operating' AND normalized_name = '株式会社東陽'
                AND lei = '353800VC4G4HEJ7M0D90' AND cik IS NULL AND updated_at = '2026-06-25 12:50:10')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 241864) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241864 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 241864) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (241864, 28924))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYO' AND type = 'operating' AND entity_id <> 241864);
-- [M4 queue 241864] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 241864 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241864 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 241864] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 241864 AND lei IS NULL AND normalized_name = 'TOYO' AND updated_at = '2026-09-06 04:04:28' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241864 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241864)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241864);
-- [M6 re-key 28924] expect changes = 1
UPDATE entity_master SET normalized_name = 'TOYO' WHERE entity_id = 28924 AND normalized_name = '株式会社東陽' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110852 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241864 AND survivor_id = 28924 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TOYO' AND type = 'operating');

-- ── case: survivor #27031 PROSEGUR COMPAÑIA DE SEGURIDAD, S.A. ← #110904, #241900 · re-key → 'PROSEGUR COMPANIA DE SEGURIDAD'
-- [M1 redirect 110904→27031] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 110904, 27031, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 110904 AND lei IS NULL AND type = 'operating' AND name = 'PROSEGUR COMPANIA DE SEGURIDAD, S.A.'
                AND normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD SA' AND cik IS NULL AND updated_at = '2026-08-16 04:02:27')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27031 AND type = 'operating' AND normalized_name = 'PROSEGUR COMPAÑIA DE SEGURIDAD SA'
                AND lei = '549300N94L4D5NDBFG97' AND cik IS NULL AND updated_at = '2026-06-23 20:50:20')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 110904) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110904 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 110904) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (110904, 27031))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD SA' AND type = 'operating' AND entity_id <> 110904);
-- [M4 queue 110904] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 110904 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110904 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 110904] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 110904 AND lei IS NULL AND normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD SA' AND updated_at = '2026-08-16 04:02:27' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110904 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 110904)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 110904);
-- [M1 redirect 241900→27031] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 241900, 27031, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 241900 AND lei IS NULL AND type = 'operating' AND name = 'PROSEGUR COMPANIA DE SEGURIDAD, S.A.'
                AND normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD' AND cik IS NULL AND updated_at = '2026-09-06 04:04:28')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27031 AND type = 'operating' AND normalized_name = 'PROSEGUR COMPAÑIA DE SEGURIDAD SA'
                AND lei = '549300N94L4D5NDBFG97' AND cik IS NULL AND updated_at = '2026-06-23 20:50:20')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 241900) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241900 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 241900) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (241900, 27031))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD' AND type = 'operating' AND entity_id <> 241900);
-- [M4 queue 241900] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 241900 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241900 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 241900] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 241900 AND lei IS NULL AND normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD' AND updated_at = '2026-09-06 04:04:28' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241900 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 241900)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 241900);
-- [M6 re-key 27031] expect changes = 1
UPDATE entity_master SET normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD' WHERE entity_id = 27031 AND normalized_name = 'PROSEGUR COMPAÑIA DE SEGURIDAD SA' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 110904 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 241900 AND survivor_id = 27031 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'PROSEGUR COMPANIA DE SEGURIDAD' AND type = 'operating');

-- ── case: survivor #27542 コスモエネルギーホールディングス株式会社 ← #111181, #242088 · re-key → 'COSMO ENERGY HOLDINGS COMPANY'
-- [M1 redirect 111181→27542] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 111181, 27542, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 111181 AND lei IS NULL AND type = 'operating' AND name = 'COSMO ENERGY HOLDINGS COMPANY, LIMITED'
                AND normalized_name = 'COSMO ENERGY HOLDINGS COMPANY LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:32:01')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27542 AND type = 'operating' AND normalized_name = 'コスモエネルギーホールディングス株式会社'
                AND lei = '353800Y4GZ7KR5X7L150' AND cik IS NULL AND updated_at = '2026-06-24 07:50:12')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 111181) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 111181 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 111181) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (111181, 27542))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COSMO ENERGY HOLDINGS COMPANY LIMITED' AND type = 'operating' AND entity_id <> 111181);
-- [M4 queue 111181] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 111181 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111181 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 111181] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 111181 AND lei IS NULL AND normalized_name = 'COSMO ENERGY HOLDINGS COMPANY LIMITED' AND updated_at = '2026-07-29 07:32:01' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111181 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 111181)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 111181);
-- [M1 redirect 242088→27542] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 242088, 27542, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 242088 AND lei IS NULL AND type = 'operating' AND name = 'COSMO ENERGY HOLDINGS COMPANY, LIMITED'
                AND normalized_name = 'COSMO ENERGY HOLDINGS COMPANY' AND cik IS NULL AND updated_at = '2026-09-06 04:04:29')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27542 AND type = 'operating' AND normalized_name = 'コスモエネルギーホールディングス株式会社'
                AND lei = '353800Y4GZ7KR5X7L150' AND cik IS NULL AND updated_at = '2026-06-24 07:50:12')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 242088) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 242088 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 242088) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (242088, 27542))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COSMO ENERGY HOLDINGS COMPANY' AND type = 'operating' AND entity_id <> 242088);
-- [M4 queue 242088] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 242088 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242088 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 242088] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 242088 AND lei IS NULL AND normalized_name = 'COSMO ENERGY HOLDINGS COMPANY' AND updated_at = '2026-09-06 04:04:29' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242088 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 242088)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 242088);
-- [M6 re-key 27542] expect changes = 1
UPDATE entity_master SET normalized_name = 'COSMO ENERGY HOLDINGS COMPANY' WHERE entity_id = 27542 AND normalized_name = 'コスモエネルギーホールディングス株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111181 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242088 AND survivor_id = 27542 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'COSMO ENERGY HOLDINGS COMPANY' AND type = 'operating');

-- ── case: survivor #27438 三井金属株式会社 ← #111358, #242201 · re-key → 'MITSUI KINZOKU COMPANY'
-- [M1 redirect 111358→27438] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 111358, 27438, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 111358 AND lei IS NULL AND type = 'operating' AND name = 'Mitsui Kinzoku Company, Limited'
                AND normalized_name = 'MITSUI KINZOKU COMPANY LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:32:01')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27438 AND type = 'operating' AND normalized_name = '三井金属株式会社'
                AND lei = '35380021EYAHSQM25559' AND cik IS NULL AND updated_at = '2026-06-24 04:50:35')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 111358) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 111358 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 111358) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (111358, 27438))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUI KINZOKU COMPANY LIMITED' AND type = 'operating' AND entity_id <> 111358);
-- [M4 queue 111358] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 111358 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111358 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 111358] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 111358 AND lei IS NULL AND normalized_name = 'MITSUI KINZOKU COMPANY LIMITED' AND updated_at = '2026-07-29 07:32:01' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111358 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 111358)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 111358);
-- [M1 redirect 242201→27438] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 242201, 27438, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 242201 AND lei IS NULL AND type = 'operating' AND name = 'Mitsui Kinzoku Company, Limited'
                AND normalized_name = 'MITSUI KINZOKU COMPANY' AND cik IS NULL AND updated_at = '2026-09-06 04:04:30')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27438 AND type = 'operating' AND normalized_name = '三井金属株式会社'
                AND lei = '35380021EYAHSQM25559' AND cik IS NULL AND updated_at = '2026-06-24 04:50:35')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 242201) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 242201 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 242201) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (242201, 27438))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUI KINZOKU COMPANY' AND type = 'operating' AND entity_id <> 242201);
-- [M4 queue 242201] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 242201 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242201 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 242201] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 242201 AND lei IS NULL AND normalized_name = 'MITSUI KINZOKU COMPANY' AND updated_at = '2026-09-06 04:04:30' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242201 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 242201)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 242201);
-- [M6 re-key 27438] expect changes = 1
UPDATE entity_master SET normalized_name = 'MITSUI KINZOKU COMPANY' WHERE entity_id = 27438 AND normalized_name = '三井金属株式会社' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 111358 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 242201 AND survivor_id = 27438 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'MITSUI KINZOKU COMPANY' AND type = 'operating');

-- ── case: survivor #28864 EΛΒΑΛΧΑΛΚΟΡ ΕΛΛΗΝΙΚΗ ΒΙΟΜΗΧΑΝΙΑ ΧΑΛΚΟΥ ΚΑΙ ΑΛΟΥΜΙΝΙΟΥ ΑΝΩΝΥΜΟΣ ΕΤΑΙΡΕΙΑ ← #112749, #243292 · re-key → 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY'
-- [M1 redirect 112749→28864] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 112749, 28864, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 112749 AND lei IS NULL AND type = 'operating' AND name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY S.A.'
                AND normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY SA' AND cik IS NULL AND updated_at = '2026-08-16 04:02:32')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28864 AND type = 'operating' AND normalized_name = 'EΛΒΑΛΧΑΛΚΟΡ ΕΛΛΗΝΙΚΗ ΒΙΟΜΗΧΑΝΙΑ ΧΑΛΚΟΥ ΚΑΙ ΑΛΟΥΜΙΝΙΟΥ ΑΝΩΝΥΜΟΣ ΕΤΑΙΡΕΙΑ'
                AND lei = '213800EYWS2GY56AWP42' AND cik IS NULL AND updated_at = '2026-06-25 10:50:31')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 112749) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 112749 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 112749) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (112749, 28864))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY SA' AND type = 'operating' AND entity_id <> 112749);
-- [M4 queue 112749] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 112749 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 112749 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 112749] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 112749 AND lei IS NULL AND normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY SA' AND updated_at = '2026-08-16 04:02:32' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 112749 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 112749)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 112749);
-- [M1 redirect 243292→28864] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 243292, 28864, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 243292 AND lei IS NULL AND type = 'operating' AND name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY S.A.'
                AND normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY' AND cik IS NULL AND updated_at = '2026-09-06 04:04:39')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 28864 AND type = 'operating' AND normalized_name = 'EΛΒΑΛΧΑΛΚΟΡ ΕΛΛΗΝΙΚΗ ΒΙΟΜΗΧΑΝΙΑ ΧΑΛΚΟΥ ΚΑΙ ΑΛΟΥΜΙΝΙΟΥ ΑΝΩΝΥΜΟΣ ΕΤΑΙΡΕΙΑ'
                AND lei = '213800EYWS2GY56AWP42' AND cik IS NULL AND updated_at = '2026-06-25 10:50:31')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 243292) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 243292 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 243292) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (243292, 28864))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY' AND type = 'operating' AND entity_id <> 243292);
-- [M4 queue 243292] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 243292 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 243292 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 243292] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 243292 AND lei IS NULL AND normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY' AND updated_at = '2026-09-06 04:04:39' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 243292 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 243292)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 243292);
-- [M6 re-key 28864] expect changes = 1
UPDATE entity_master SET normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY' WHERE entity_id = 28864 AND normalized_name = 'EΛΒΑΛΧΑΛΚΟΡ ΕΛΛΗΝΙΚΗ ΒΙΟΜΗΧΑΝΙΑ ΧΑΛΚΟΥ ΚΑΙ ΑΛΟΥΜΙΝΙΟΥ ΑΝΩΝΥΜΟΣ ΕΤΑΙΡΕΙΑ' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 112749 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 243292 AND survivor_id = 28864 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'ELVALHALCOR HELLENIC COPPER AND ALUMINIUM INDUSTRY' AND type = 'operating');

-- ── case: survivor #29285 บริษัท ธนาคารกรุงเทพ จำกัด (มหาชน) ← #113907, #244254 · re-key → 'BANGKOK BANK PUBLIC COMPANY'
-- [M1 redirect 113907→29285] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 113907, 29285, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 113907 AND lei IS NULL AND type = 'operating' AND name = 'Bangkok Bank Public Company Limited'
                AND normalized_name = 'BANGKOK BANK PUBLIC COMPANY LIMITED' AND cik IS NULL AND updated_at = '2026-07-29 07:32:02')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 29285 AND type = 'operating' AND normalized_name = 'บริษัท ธนาคารกรุงเทพ จำกัด (มหาชน)'
                AND lei = '549300CCL2BKJGMYXV60' AND cik IS NULL AND updated_at = '2026-06-25 19:50:36')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 113907) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 113907 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 113907) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (113907, 29285))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'BANGKOK BANK PUBLIC COMPANY LIMITED' AND type = 'operating' AND entity_id <> 113907);
-- [M4 queue 113907] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 113907 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 113907 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 113907] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 113907 AND lei IS NULL AND normalized_name = 'BANGKOK BANK PUBLIC COMPANY LIMITED' AND updated_at = '2026-07-29 07:32:02' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 113907 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 113907)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 113907);
-- [M1 redirect 244254→29285] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 244254, 29285, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 244254 AND lei IS NULL AND type = 'operating' AND name = 'Bangkok Bank Public Company Limited'
                AND normalized_name = 'BANGKOK BANK PUBLIC COMPANY' AND cik IS NULL AND updated_at = '2026-09-06 04:04:47')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 29285 AND type = 'operating' AND normalized_name = 'บริษัท ธนาคารกรุงเทพ จำกัด (มหาชน)'
                AND lei = '549300CCL2BKJGMYXV60' AND cik IS NULL AND updated_at = '2026-06-25 19:50:36')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 244254) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 244254 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 244254) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (244254, 29285))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'BANGKOK BANK PUBLIC COMPANY' AND type = 'operating' AND entity_id <> 244254);
-- [M4 queue 244254] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 244254 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 244254 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 244254] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 244254 AND lei IS NULL AND normalized_name = 'BANGKOK BANK PUBLIC COMPANY' AND updated_at = '2026-09-06 04:04:47' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 244254 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 244254)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 244254);
-- [M6 re-key 29285] expect changes = 1
UPDATE entity_master SET normalized_name = 'BANGKOK BANK PUBLIC COMPANY' WHERE entity_id = 29285 AND normalized_name = 'บริษัท ธนาคารกรุงเทพ จำกัด (มหาชน)' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 113907 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP') AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 244254 AND survivor_id = 29285 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'BANGKOK BANK PUBLIC COMPANY' AND type = 'operating');

-- ── case: survivor #467290 OTP Bank Nyrt. ← #2019
-- [M1 redirect 2019→467290] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 2019, 467290, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 2019 AND lei IS NULL AND type = 'operating' AND name = 'OTP Bank Nyrt'
                AND normalized_name = 'OTP BANK NYRT' AND cik IS NULL AND updated_at = '2026-09-06 04:02:19')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 467290 AND type = 'holding' AND normalized_name = 'OTP BANK NYRT'
                AND lei = '529900W3MOO00A18X956' AND cik IS NULL AND updated_at = '2026-10-06 10:55:28')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 2019) = 1
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2019 AND status = 'failed')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 2019) = 9
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 1 AND weight_sum = 0.033982610572)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 1)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 33 AND weight_sum = 0.161660630653)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 33)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 244 AND weight_sum = 0.26675675087)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 244)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 246 AND weight_sum = 0.071846758876)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 246)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2019 AND holder_entity_id = 42 AND weight_sum = 0.321306727795)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 467290 AND holder_entity_id = 42)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2019 AND holder_entity_id = 95 AND weight_sum = 0.213272479666)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 467290 AND holder_entity_id = 95)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 2019 AND holder_entity_id = 167 AND weight_sum = 0.294992648408)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 467290 AND holder_entity_id = 167)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 2019 AND holder_entity_id = 95 AND weight_sum = 0.224883771836)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 467290 AND holder_entity_id = 95)
  AND EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 2019 AND holder_entity_id = 167 AND weight_sum = 0.302406189245)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 467290 AND holder_entity_id = 167)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (2019, 467290))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'OTP BANK NYRT' AND type = 'operating' AND entity_id <> 2019);
-- [M2 iem HU0000061726] expect changes = 1
UPDATE instrument_entity_map SET entity_id = 467290 WHERE instrument_key = 'HU0000061726' AND entity_id = 2019 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP');
-- [M3 exposure move 2026-04/1] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 467290 WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 1 AND weight_sum = 0.033982610572 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 1);
-- [M3 exposure move 2026-04/33] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 467290 WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 33 AND weight_sum = 0.161660630653 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 33);
-- [M3 exposure move 2026-04/244] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 467290 WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 244 AND weight_sum = 0.26675675087 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 244);
-- [M3 exposure move 2026-04/246] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 467290 WHERE report_month = '2026-04' AND entity_id = 2019 AND holder_entity_id = 246 AND weight_sum = 0.071846758876 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-04' AND entity_id = 467290 AND holder_entity_id = 246);
-- [M3 exposure move 2026-05/42] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 467290 WHERE report_month = '2026-05' AND entity_id = 2019 AND holder_entity_id = 42 AND weight_sum = 0.321306727795 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 467290 AND holder_entity_id = 42);
-- [M3 exposure move 2026-05/95] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 467290 WHERE report_month = '2026-05' AND entity_id = 2019 AND holder_entity_id = 95 AND weight_sum = 0.213272479666 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 467290 AND holder_entity_id = 95);
-- [M3 exposure move 2026-05/167] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 467290 WHERE report_month = '2026-05' AND entity_id = 2019 AND holder_entity_id = 167 AND weight_sum = 0.294992648408 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-05' AND entity_id = 467290 AND holder_entity_id = 167);
-- [M3 exposure move 2026-08/95] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 467290 WHERE report_month = '2026-08' AND entity_id = 2019 AND holder_entity_id = 95 AND weight_sum = 0.224883771836 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 467290 AND holder_entity_id = 95);
-- [M3 exposure move 2026-08/167] expect changes = 1
UPDATE entity_exposure_monthly SET entity_id = 467290 WHERE report_month = '2026-08' AND entity_id = 2019 AND holder_entity_id = 167 AND weight_sum = 0.302406189245 AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE report_month = '2026-08' AND entity_id = 467290 AND holder_entity_id = 167);
-- [M4 queue 2019] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 2019 AND status = 'failed' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 2019] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 2019 AND lei IS NULL AND normalized_name = 'OTP BANK NYRT' AND updated_at = '2026-09-06 04:02:19' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 2019 AND survivor_id = 467290 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 2019)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 2019);
