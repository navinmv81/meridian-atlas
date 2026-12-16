# tools/d1-measure — the one tool for live D1 measurement calls (MA-DEC-D1TOOL)

Every live D1 measurement (MEASURE day 1, day 2, the Exposure day, runbook v5's live checks) runs through `d1m.mjs`
with a plan file, so a Control names the tool and a plan instead of describing commands in prose.

```
node tools/d1-measure/d1m.mjs dry-run tools/d1-measure/plans/day1.json [--show-sql]     # no D1, no HTTP
node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/day1.json --ledger <scratch dir outside the repo>
```

`run` needs `CLOUDFLARE_ACCOUNT_ID` exported and a logged-in wrangler (`npx wrangler whoami`). Exit codes: 0 complete,
2 refused before any call (usage, plan, ledger path, draft plan), 3 stopped (ledger and summary written first).

## What it enforces (each has a test in `test/d1m.test.mjs`)
- **Transport:** the only command is `npx wrangler d1 execute meridian-etf --remote --json --command <sql>`; one statement
  per call; `SELECT`, `WITH` or `EXPLAIN QUERY PLAN` only.
- **Rendering:** `render.mjs`, shared with the measurement kit (`App/ETF Refresh/tests/fixtures/measure-d1/build-kit.mjs`):
  `?N` and bare `?`, quoted literals, no leftover placeholder, output re-checked against the statement, sha256 recorded.
- **Gates before each call:** account id; window (not Sunday; not 04:00–05:00, 05:50–07:10, 11:40–12:10, 17:40–18:10,
  23:50–00:10Z); `d1-today` below the plan's threshold; spent today + budget ≤ day cap; projection (previous rung's ratio
  for the statement × rows_in; a first rung uses its budget) ≤ budget; rows_in ≤ 10 × previous rung; a `largest` rung
  only after the ratio held on two rungs in a row; a step id already in the ledger is never run again.
- **Stops after each call:** wrangler or D1 error; any write; rows_read > 2 × budget; ratio > 1.5 × previous rung; a step's
  `stop_at_rows_read`; M-S1 plan rules (plan's allowlist, Bloom notes ignored) and baseline trees; months that moved.
- **Plan files** are strict: a field the tool does not know is refused.
- **Ledger** (`ledger.jsonl`, `attempts.jsonl`, `out/`, `summary-<run>.json`) must be outside the repo.

## Plans
- `plans/day1.json` — runnable: M0 (8 shipped explains, trees must equal the MEASURE v2 D1 trees), R0 (≈ 250 pick),
  R (XLE, EEM, the pick), C1 → C2 → C3 for changes, overlap, compare-fund, compare-pair.
- `plans/day2.json`, `plans/exposure.json` — drafts (`runnable: false`) with their inputs listed; not runnable until filled.

## Tests
`node --test --no-warnings tools/d1-measure/test/*.test.mjs` — uses `test/fake-wrangler.mjs` (only through the test-only
`D1M_TEST_*` variables, which the CLI refuses unless `NODE_ENV=test`) and recorded D1 plan JSON in `test/fixtures/d1-plans/`.
