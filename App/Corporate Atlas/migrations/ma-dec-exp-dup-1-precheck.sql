-- MA-DEC-EXP.DUP — pre-check (read only; one statement; run with --command)
-- Rendered by App/Corporate Atlas/tests/ma-dec-exp-dup-plan.mjs from tests/fixtures/ma-dec-exp-dup-preimage.json
-- (live read-only pre-image, Tue 2026-12-08; refreshed Wed 2026-12-09 19:35Z after the 06:00 back-fill). NOT RUN. Running it needs a Founder-approved apply packet (not Sunday).
-- Run inside the apply window, minutes before the apply. Estimated reads ≈ 2 × 16 probes × 106 merges.
-- Also re-run before the apply (not in this file; they are scans or need the export): fund_entity_link (264-row scan), managermaster
-- (≈ 11.1k-row scan), financialfact_reported/issuereventstream by each duplicate CIK, and a CIK-uniqueness check from a fresh export.
-- P1 per merge (every row must read ok = 1; 106 rows). redirect probed by duplicate_id only (PK).
WITH p(d, s, n_iem, n_exp) AS (VALUES (97144, 413, 0, 0), (259478, 413, 0, 0), (2191, 413, 1, 10), (95111, 114511, 1, 4), (2791, 25431, 0, 0), (253109, 25431, 0, 0), (2795, 25435, 0, 0), (251306, 25435, 0, 0), (2803, 25443, 0, 0), (251811, 25443, 0, 0), (2804, 25445, 0, 0), (250915, 25445, 0, 0), (2808, 25449, 0, 0), (255499, 25449, 0, 0), (2810, 25452, 0, 0), (252480, 25452, 0, 0), (2813, 25455, 0, 0), (257557, 25455, 0, 0), (2814, 25456, 0, 0), (251021, 25456, 0, 0), (2815, 25457, 0, 0), (253856, 25457, 0, 0), (2816, 25458, 0, 0), (252616, 25458, 0, 0), (2818, 25460, 0, 0), (258022, 25460, 0, 0), (2829, 25472, 0, 0), (258381, 25472, 0, 0), (2833, 25479, 0, 0), (255736, 25479, 0, 0), (2842, 25492, 0, 0), (252877, 25492, 0, 0), (2843, 25493, 0, 0), (255865, 25493, 0, 0), (2848, 25501, 1, 0), (245531, 25501, 0, 0), (2852, 25505, 0, 0), (257901, 25505, 0, 0), (2855, 25509, 0, 0), (257577, 25509, 0, 0), (2856, 25511, 0, 0), (258393, 25511, 0, 0), (2866, 25526, 0, 0), (257768, 25526, 0, 0), (2868, 25528, 0, 0), (251734, 25528, 0, 0), (2874, 25538, 0, 0), (257553, 25538, 0, 0), (2877, 25543, 0, 0), (252733, 25543, 0, 0), (2885, 25556, 1, 1), (245688, 25556, 0, 0), (2889, 25562, 0, 0), (256506, 25562, 0, 0), (2891, 25564, 0, 0), (252839, 25564, 0, 0), (2892, 25565, 0, 0), (258167, 25565, 0, 0), (16087, 25446, 0, 0), (255272, 25446, 0, 0), (16748, 25596, 0, 0), (258754, 25596, 0, 0), (17102, 25634, 0, 0), (255129, 25634, 0, 0), (17254, 25654, 0, 0), (255330, 25654, 0, 0), (17425, 25675, 0, 0), (252760, 25675, 0, 0), (100356, 210877, 0, 0), (232376, 210877, 0, 0), (104001, 28133, 0, 0), (265686, 28133, 0, 0), (106802, 29379, 0, 0), (238602, 29379, 0, 0), (107142, 28872, 0, 0), (238776, 28872, 0, 0), (110097, 939, 0, 0), (241342, 939, 0, 0), (110215, 27374, 0, 0), (241417, 27374, 0, 0), (110247, 27518, 0, 0), (241443, 27518, 0, 0), (110471, 26607, 0, 0), (241592, 26607, 0, 0), (110589, 28453, 0, 0), (241675, 28453, 0, 0), (110844, 27357, 0, 0), (241857, 27357, 0, 0), (110852, 28924, 0, 0), (241864, 28924, 0, 0), (110904, 27031, 0, 0), (241900, 27031, 0, 0), (111181, 27542, 0, 0), (242088, 27542, 0, 0), (111358, 27438, 0, 0), (242201, 27438, 0, 0), (112749, 28864, 0, 0), (243292, 28864, 0, 0), (113907, 29285, 0, 0), (244254, 29285, 0, 0), (2019, 467290, 1, 9), (230822, 26150, 0, 0), (226582, 27008, 0, 0), (227046, 27067, 0, 0), (229248, 29350, 0, 0), (107305, 92126, 0, 0))
SELECT p.d, p.s,
  (EXISTS (SELECT 1 FROM entity_master WHERE entity_id = p.d AND lei IS NULL)
   AND EXISTS (SELECT 1 FROM entity_master WHERE entity_id = p.s)
   AND (SELECT COUNT(*) FROM instrument_entity_map WHERE entity_id = p.d) = p.n_iem
   AND (SELECT COUNT(*) FROM entity_exposure_monthly WHERE entity_id = p.d) = p.n_exp
   AND NOT EXISTS (SELECT 1 FROM entity_exposure_monthly WHERE holder_entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE child_entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_relationships WHERE parent_entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_isin_map WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM bond_issuer_link WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM managerissuerpositionquarterly WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM issuereventstream WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM issuerperiodsummary WHERE entity_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = p.d)
   AND NOT EXISTS (SELECT 1 FROM entity_merge_redirect WHERE duplicate_id = p.s)) AS ok
FROM p;
