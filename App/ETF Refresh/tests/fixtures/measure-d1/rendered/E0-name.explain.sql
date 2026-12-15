EXPLAIN QUERY PLAN SELECT COUNT(*) AS n, COUNT(DISTINCT cusip) AS cusips FROM fund_holdings_monthly WHERE UPPER(TRIM(security_name)) = 'APPLE INC';
