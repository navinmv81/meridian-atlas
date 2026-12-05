-- MA-DEC-HLD.UIT item 3 — rollback for ma-dec-hld-uit-link-2-apply.sql. Sets series_id back to NULL on exactly the rows
-- the apply wrote (symbol AND key both match); other columns untouched. EXPECT: changes 4 (re-run: 0).
-- Exposure rows the 06:00 back-fill may already have written for these holders (entity_exposure_monthly /
-- fund_exposure_coverage, holder_entity_id = the 4 entity_ids) are NOT removed by this file: they are correct facts
-- for the stored holdings. If they must go too, that is a separate, reviewed delete (Entities PL).
UPDATE fund_entity_link SET series_id = NULL
WHERE (etf_symbol = 'SPY' AND series_id = 'C0000884394') OR (etf_symbol = 'QQQ' AND series_id = 'S000101292')
   OR (etf_symbol = 'DIA' AND series_id = 'C0001041130') OR (etf_symbol = 'MDY' AND series_id = 'C0000936958');
