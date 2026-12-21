SELECT series_id, COUNT(*) AS n FROM fund_entity_link
WHERE series_id IN ('C0000884394', 'S000101292', 'C0001041130', 'C0000936958') GROUP BY series_id ORDER BY series_id;
