-- MA-DEC-EXP.DUP — apply, set D: S1: 6 I-1 pairs (Data-Identity signature required)
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
-- 6 merges, 23 statements, estimated 93 D1 row writes (006 basis). Every statement is self-guarded:
-- step 1 inserts the redirect row only if the whole pre-image still holds; every later write needs that row (T) plus its own
-- pre-image CAS, so a raced merge changes nothing, and a partial execution leaves only whole merges. Re-run: the redirect
-- INSERT on an already-merged id matches nothing (its NOT EXISTS redirect guard), so every statement changes 0.
-- Expected changes vector (in order): [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]

-- ── case: survivor #26150 REZOLVE AI LIMITED ← #230822 · re-key → 'REZOLVE AI'
-- [M1 redirect 230822→26150] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 230822, 26150, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 230822 AND lei IS NULL AND type = 'operating' AND name = 'Rezolve AI plc'
                AND normalized_name = 'REZOLVE AI' AND cik IS NULL AND updated_at = '2026-09-06 04:02:55')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 26150 AND type = 'operating' AND normalized_name = 'REZOLVE AI LIMITED'
                AND lei = '2138007EPO6C1AEMWX44' AND cik = '0001920294' AND updated_at = '2026-06-23 02:50:16')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 230822) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 230822 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 230822) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (230822, 26150))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'REZOLVE AI' AND type = 'operating' AND entity_id <> 230822);
-- [M4 queue 230822] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 230822 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 230822 AND survivor_id = 26150 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 230822] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 230822 AND lei IS NULL AND normalized_name = 'REZOLVE AI' AND updated_at = '2026-09-06 04:02:55' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 230822 AND survivor_id = 26150 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 230822)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 230822);
-- [M6 re-key 26150] expect changes = 1
UPDATE entity_master SET normalized_name = 'REZOLVE AI' WHERE entity_id = 26150 AND normalized_name = 'REZOLVE AI LIMITED' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 230822 AND survivor_id = 26150 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'REZOLVE AI' AND type = 'operating');

-- ── case: survivor #27008 JDE Peet's B.V. ← #226582 · re-key → 'JDE PEET'S'
-- [M1 redirect 226582→27008] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 226582, 27008, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 226582 AND lei IS NULL AND type = 'operating' AND name = 'JDE Peet''s NV'
                AND normalized_name = 'JDE PEET''S' AND cik IS NULL AND updated_at = '2026-09-06 04:02:20')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27008 AND type = 'operating' AND normalized_name = 'JDE PEET''S BV'
                AND lei = '724500EHG519SE5ZRT89' AND cik IS NULL AND updated_at = '2026-06-23 19:50:34')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 226582) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 226582 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 226582) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (226582, 27008))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'JDE PEET''S' AND type = 'operating' AND entity_id <> 226582);
-- [M4 queue 226582] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 226582 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 226582 AND survivor_id = 27008 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 226582] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 226582 AND lei IS NULL AND normalized_name = 'JDE PEET''S' AND updated_at = '2026-09-06 04:02:20' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 226582 AND survivor_id = 27008 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 226582)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 226582);
-- [M6 re-key 27008] expect changes = 1
UPDATE entity_master SET normalized_name = 'JDE PEET''S' WHERE entity_id = 27008 AND normalized_name = 'JDE PEET''S BV' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 226582 AND survivor_id = 27008 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'JDE PEET''S' AND type = 'operating');

-- ── case: survivor #27067 Ferrovial N.V. ← #227046 · re-key → 'FERROVIAL'
-- [M1 redirect 227046→27067] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 227046, 27067, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 227046 AND lei IS NULL AND type = 'operating' AND name = 'Ferrovial SE'
                AND normalized_name = 'FERROVIAL' AND cik IS NULL AND updated_at = '2026-09-06 04:02:24')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27067 AND type = 'operating' AND normalized_name = 'FERROVIAL NV'
                AND lei = '72450022R2ZFL41Y6I04' AND cik = '0001468522' AND updated_at = '2026-08-16 04:01:45')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 227046) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 227046 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 227046) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (227046, 27067))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'FERROVIAL' AND type = 'operating' AND entity_id <> 227046);
-- [M4 queue 227046] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 227046 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 227046 AND survivor_id = 27067 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 227046] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 227046 AND lei IS NULL AND normalized_name = 'FERROVIAL' AND updated_at = '2026-09-06 04:02:24' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 227046 AND survivor_id = 27067 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 227046)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 227046);
-- [M6 re-key 27067] expect changes = 1
UPDATE entity_master SET normalized_name = 'FERROVIAL' WHERE entity_id = 27067 AND normalized_name = 'FERROVIAL NV' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 227046 AND survivor_id = 27067 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'FERROVIAL' AND type = 'operating');

-- ── case: survivor #27580 CHARTER HALL LIMITED ← #223774 · re-key → 'CHARTER HALL'
-- [M1 redirect 223774→27580] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 223774, 27580, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 223774 AND lei IS NULL AND type = 'operating' AND name = 'Charter Hall Group'
                AND normalized_name = 'CHARTER HALL' AND cik IS NULL AND updated_at = '2026-09-06 04:01:57')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 27580 AND type = 'operating' AND normalized_name = 'CHARTER HALL LIMITED'
                AND lei = '254900PJ75X7THUAD153' AND cik IS NULL AND updated_at = '2026-06-24 07:50:37')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 223774) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 223774 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 223774) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (223774, 27580))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'CHARTER HALL' AND type = 'operating' AND entity_id <> 223774);
-- [M4 queue 223774] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 223774 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 223774 AND survivor_id = 27580 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 223774] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 223774 AND lei IS NULL AND normalized_name = 'CHARTER HALL' AND updated_at = '2026-09-06 04:01:57' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 223774 AND survivor_id = 27580 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 223774)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 223774);
-- [M6 re-key 27580] expect changes = 1
UPDATE entity_master SET normalized_name = 'CHARTER HALL' WHERE entity_id = 27580 AND normalized_name = 'CHARTER HALL LIMITED' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 223774 AND survivor_id = 27580 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'CHARTER HALL' AND type = 'operating');

-- ── case: survivor #29350 AXIA ENERGIA S.A. ← #229248 · re-key → 'AXIA ENERGIA'
-- [M1 redirect 229248→29350] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 229248, 29350, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 229248 AND lei IS NULL AND type = 'operating' AND name = 'Axia Energia'
                AND normalized_name = 'AXIA ENERGIA' AND cik IS NULL AND updated_at = '2026-09-06 04:02:43')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 29350 AND type = 'operating' AND normalized_name = 'AXIA ENERGIA SA'
                AND lei = '254900I8KYDELP4B4Z08' AND cik = '0001439124' AND updated_at = '2026-08-16 04:02:05')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 229248) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 229248 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 229248) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (229248, 29350))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'AXIA ENERGIA' AND type = 'operating' AND entity_id <> 229248);
-- [M4 queue 229248] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 229248 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 229248 AND survivor_id = 29350 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 229248] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 229248 AND lei IS NULL AND normalized_name = 'AXIA ENERGIA' AND updated_at = '2026-09-06 04:02:43' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 229248 AND survivor_id = 29350 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 229248)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 229248);
-- [M6 re-key 29350] expect changes = 1
UPDATE entity_master SET normalized_name = 'AXIA ENERGIA' WHERE entity_id = 29350 AND normalized_name = 'AXIA ENERGIA SA' AND type = 'operating'
  AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 229248 AND survivor_id = 29350 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'AXIA ENERGIA' AND type = 'operating');

-- ── case: survivor #92126 Taiwan Speciality Chemicals Co ← #107305
-- [M1 redirect 107305→92126] expect changes = 1
INSERT INTO entity_merge_redirect (duplicate_id, survivor_id, merged_at, packet)
SELECT 107305, 92126, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'MA-DEC-EXP.DUP'
WHERE EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 107305 AND lei IS NULL AND type = 'operating' AND name = 'Taiwan Speciality Chemicals Corporation'
                AND normalized_name = 'TAIWAN SPECIALITY CHEMICALS CORPORATION' AND cik IS NULL AND updated_at = '2026-07-29 07:31:59')
  AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = 92126 AND type = 'operating' AND normalized_name = 'TAIWAN SPECIALITY CHEMICALS'
                AND lei IS NULL AND cik IS NULL AND updated_at = '2026-09-06 04:02:06')
  AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = 107305) = 0
  AND EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 107305 AND status = 'pending')
  AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = 107305) = 0
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id IN (107305, 92126))
  AND NOT EXISTS (SELECT 1 FROM entity_master WHERE normalized_name = 'TAIWAN SPECIALITY CHEMICALS CORPORATION' AND type = 'operating' AND entity_id <> 107305);
-- [M4 queue 107305] expect changes = 1
DELETE FROM entity_enrichment_queue WHERE entity_id = 107305 AND status = 'pending' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107305 AND survivor_id = 92126 AND packet = 'MA-DEC-EXP.DUP');
-- [M5 delete 107305] expect changes = 1
DELETE FROM entity_master WHERE entity_id = 107305 AND lei IS NULL AND normalized_name = 'TAIWAN SPECIALITY CHEMICALS CORPORATION' AND updated_at = '2026-07-29 07:31:59' AND EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = 107305 AND survivor_id = 92126 AND packet = 'MA-DEC-EXP.DUP')
  AND NOT EXISTS (SELECT 1 FROM instrument_entity_map WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_enrichment_queue WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = 107305)
  AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = 107305);
