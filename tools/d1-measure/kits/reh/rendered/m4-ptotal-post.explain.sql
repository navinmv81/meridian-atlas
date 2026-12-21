EXPLAIN QUERY PLAN SELECT COUNT(*) AS n, SUM(value_text LIKE '%before expenses%') AS before_exp FROM bond_offering_fact WHERE field = 'proceeds_total' AND parser_version = 'bonds-offering-1.2.1';
