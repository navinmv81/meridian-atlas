EXPLAIN QUERY PLAN SELECT COUNT(*) AS n, COUNT(DISTINCT cusip) AS cusips FROM fund_holdings_monthly WHERE security_ticker = 'NVDA';
