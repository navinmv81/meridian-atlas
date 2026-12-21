# MA-DEC-DIFF.MEASURE.CTRY — Report

```text
PACKET:     MA-DEC-DIFF.MEASURE.CTRY · Control v1 (sha256 5bc884c1…a95a469) · Task v1 (sha256 cf6f0cdc…5539f39)
EXECUTED BY: Independent Ops/Tech-Ops measurer — interactive Claude Code, LANE_OPENER_v4 (sha256 fc17f98b…6adb707)
DISPATCH:   run r-20261221T075135Z-dbd1 (BEGIN 07:51:35Z)
TOOL RUN:   d1m-20261221T075203Z-1869 · plan ctry2 · 07:52:03.776Z → 07:52:10.210Z · exit 0 · status complete · stop_reason null
WRITES:     this report only. No commit, no code/plan edit, no switch flip, no deploy, no docs/, no D1 write, no /run, no HTTP to D1-backed routes.
```

## 1. Result in one line
The full Exposure country search for `US` (shipped `EXPOSURE_COUNTRY_SQL`, limit 50) read **539,394 rows**, which is **within its 780,000 budget** (69.2%) and within the plan's computed bound of ≈ 766,041 for today's served set. It returned 50 `r` rows and one `a` row, and wrote 0 rows. No step stopped.

## 2. Preconditions (Control "What" 1): all passed, 07:51–07:52Z
| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD = `git ls-remote origin refs/heads/December-2026` | both `02ab5488400a09262023aa69a96957682726e68c` |
| `tools/d1-measure/plans/ctry2.json` sha256 | `94c36c8718c0b37cd027b765ade054f3e43ce51acaba6bcaa609d41ad181edaa` (matches) |
| Control / Task sha256 vs `_Status.json` and Start Approval | match (`5bc884c1…`, `cf6f0cdc…`) |
| Ledger before run | `ledger.jsonl` **60 lines**, sha256 `020bf443bcf3601afaac778eb5d4f75a7025ede40dfe05054aea4395eb2181a8`. The last run is `d1m-20261219T085001Z-9b31` (plan `e1d`, 19 Dec 08:50Z). **No `d1m run` since MEASURE.E1D.** |
| `npx wrangler whoami` | logged in (OAuth). Wrangler warns that the `account:read` and `secrets_store:write` scopes are missing; this does not affect D1. No D1 call. |
| Session env | `CLOUDFLARE_ACCOUNT_ID=ea36…0b` exported. `NODE_ENV` is unset, and no `D1M_TEST_*` is set. |
| `ctry.json` | **not run** (R-1) |

## 3. Run (Control "What" 2): one invocation, not re-run
`node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/ctry2.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`

The summary shows `"test_hooks": []` and `"node_env": null`, so the run is **valid**. Wrangler 4.96.0. Every call was served by `v3-prod` WEUR/AMS, primary.

| Step | Kind | Budget | rows_read | rows_written | Running total | Rows returned |
|---|---|---:|---:|---:|---:|---|
| CT2-M0-served | explain | 0 | 0 | 0 | 0 | tree (M-S1 passed) |
| CT2-served | query | 5,000 | **3,471** | 0 | 3,471 | z 1, ok 1 |
| CT2-M0-one-series | explain | 0 | 0 | 0 | 3,471 | tree |
| CT2-M0-full | explain | 0 | 0 | 0 | 3,471 | tree |
| CT2-p-US-IVV | query | 2,000 | **1,475** | 0 | 4,946 | r 1, a 1 |
| CT2-full-US | query | 780,000 | **539,394** | 0 | **544,340** | r 50, a 1 |

- **`d1-today` gate.** The account-wide `d1_today_rows_read` was **1,001,420** at every step, already at 07:52Z on the fresh UTC day (cron and site reads). It stayed below the full step's 2,000,000 gate, so the gate passed. The account is ≈ 1.55M after the run, well under the 5M limit. Note: the Control's C-4 arithmetic assumed a near-zero start. The real start was ≈ 1.0M, and the worst case still stays under 5M.
- **Plan trees (M0).** The served-set check ran on headers only: `SCAN s USING INDEX idx_snapshot_series` plus an EXISTS on `idx_holdings_status_series_month`, with no `fund_holdings_monthly` scan. The one-series statement and the full statement both use `SEARCH h USING INDEX idx_holdings_series_month (series_id=? AND report_month=?)` and `SEARCH m USING INDEX sqlite_autoindex_etf_master_1`. There is no `SCAN fund_holdings_monthly` and no `CORRELATED`, so M-S1 holds.

## 4. Served-set result (R-4, R-5): passed
`CT2-served` returned both a `z` row and an `ok` row with identical values, so the required `ok` row is present.

| Col | Meaning | Value | 19 Dec reference |
|---|---|---:|---|
| c1 | served series (the \|g\| proxy, R-5) | **245** | 245 |
| c2 | S = Σ served holdings_count | **237,078** | 231,771 ≤ S ≤ 239,541 |
| c3 | header rows | **747** | 744 |
| c4 / c5 | newest served month / newest header month | 2026-09 / 2026-09 | 2026-09 |
| c6 | served headers with no holdings_count | 0 | — |
| c7 | Σ every header's holdings_count | 744,866 | 740,009 |
| c8 | delta = (237,078 − 231,771) × 1.0513 + 2 × (747 − 744) | **5,585.25** | — |
| c9 | threshold | 8,968 | — |

- **delta 5,585.25 ≤ 8,968, so the full step's bound stays valid.** The 3 extra headers are consistent with the Sunday 20 Dec 04:00Z holdings cron.
- **Computed bound for today:** 3.0099 × (248,515 + 5,585.25) + 5 × 245 ≈ **766,041** ≤ 780,000.

## 5. R-2: the IVV one-series rung
`CT2-p-US-IVV` (IVV `S000004310`, month 2026-03, rows_in 507) returned one `r` row: c6 (US weight) 97.07%, **c7 = M_IVV = 477** matching holdings.

- rows_read = **1,475** ≤ 1,541 (the ctry.json bound), and below the 1,600 stop.
- **k = (1,475 − 517 − 3) ÷ 477 = 955 ÷ 477 = 2.0021.** The plan note's form, without the −3, gives (1,475 − 517) ÷ 477 = 2.0084.
- k is slightly above 2. However, it is below the per-matched-row coefficient the bound actually uses, 1 + 1.0099 = 2.0099 (from X + M + 1.0099·M).
- **R-2 proof condition: rows_read 1,475 ≤ 1,541, so the full step's 780,000 is proven.** M_IVV = 477 < 502, so only the first criterion holds, and one is enough.

## 6. Full search `CT2-full-US` (`?country=US`, limit 50)
- **rows_read 539,394 vs budget/projection 780,000: 69.2%.** That is 240,606 rows of headroom, and 226,647 below today's computed bound of ≈ 766,041. There was **no budget overrun**, and the 1,560,000 after-call stop was not reached.
- The ratio is 1.4876 rows read per rows_in (362,593). For comparison, E1D-full-APPLE read 248,515 on 19 Dec. The difference is the country stage over M (the US-matched rows).
- **Hits:** 50 `r` rows (the limit) and 1 `a` row. The `a` row has c1 = 13,724,702,864,135.4 and c2 (newest filing_date) = 2026-11-27.
- **Top 10 by country_weight (c6, %):** SQQQ 200.23 · SMMD 136.92 · LABU 126.33 · TZA 122.45 · TNA 118.50 · SOXL 118.18 · SOXS 115.10 · IWC 113.35 · SPXS 112.02 · AOM 109.02.
- 50th row: VO 100.06.
- Asset classes in the 50: US Equity 32, Leveraged 9, Fixed Income 5, Multi-Asset 3, Alternatives 1. 
- IVV (97.07%) is **not** in the top 50, because every listed fund's positive US weight sums to ≥ 100.06%.

**Observations** (outside this packet's scope; for the Main Lane, no action taken):
1. **Ranking quality.** `SUM(weight_pct) WHERE weight_pct > 0` lets leveraged and inverse funds (swap legs, cash or T-bill collateral) exceed 100%, so they lead the US list. A broad core fund like IVV does not appear. This is a product-ranking question, not a cost question.
2. **The `a` row's c1 is not a total asset figure.** It is `SUM(m.net_assets)` per group: the alphabetically first fund's net_assets × its matching holding count. The IVV rung shows this: 720,543,356,320.99 × 477 ≈ 3.437e14. If the page shows it as "assets", the figure is misleading. This is a pre-existing property of the shipped SQL and was not changed here.
3. **US is the worst-case country.** M (rows that pass the country filter) is largest for `US` in this US-heavy holdings set. Every other `?country=` value has the same X and a smaller M, so it should read ≤ the US figure.

## 7. R-3 (no writes during the window)
This session made no holdings or ETF-refresh `/run`, no D1 write, and no HTTP call to a D1-backed route. Every step reports `rows_written` 0. I cannot see manual actions taken outside this session. The served set changed only by the expected 3 headers (§4).

## 8. Recommendation (*proposal*)
**Turn the Exposure country switch on** (`EXPOSURE_COUNTRY_ENABLED`, `App/ETF Refresh/src/index.js:35`), through the separate reviewed build and deploy the Control requires. Reasons:
- the measured worst-case country (`US`) read 539,394, under the 780,000 claim reserve that already gates Exposure;
- the bound is proven by R-2 (1,475 ≤ 1,541) and the served-set check (delta 5,585 ≤ 8,968);
- the plans are index-only.

Conditions for that build:
- **(a)** `?country=` claims the same `EXPOSURE_CLAIM_RESERVE = 780,000` per uncached call as `?stock=`. A US search costs ≈ 0.54M of the 5M daily read limit, so the reserve or claim meter is what keeps repeat searches from exhausting the account.
- **(b)** The bound stays valid only while the served set grows by no more than 8,968 delta-units from 19 Dec. Today it has used 5,585. The next Sunday holdings crons (27 Dec onward) need a re-check before the bound is relied on again.
- **(c)** The ranking and `a`-row observations in §6 go to the product owner before release. They do not block the cost decision.

## 9. Ledger and artifacts
- Ledger after run: `ledger.jsonl` **66 lines** (+6: lines 61–66, all `d1m-20261221T075203Z-1869`), sha256 `c2688df4380b61b6e9cf0d501e63c73b547647a817c892106bba7729013e1a7c`.
- Summary `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger/summary-d1m-20261221T075203Z-1869.json`, sha256 `39f21704bd8b77663f3d60a05612aa97d4ba19a2a86224f21be4f4be983ddb1e`.
- Outputs in `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger/out/`: `CT2-served.json` `4e69c76d…`, `CT2-p-US-IVV.json` `85a49df8…`, `CT2-full-US.json` `90922254…`, `CT2-M0-served.json` `1e06e5a1…`, `CT2-M0-one-series.json` `d17b4432…`, `CT2-M0-full.json` `19e6b9ba…` (and `.tree.txt` for each M0).

### 9a. Ledger lines 61–66 (verbatim)
```json
{"run_id":"d1m-20261221T075203Z-1869","plan":"ctry2","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"CT2-M0-served","kind":"explain","statement":"served-set-check","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/served-set-check.sql","statement_sha256":"824311cf903f5e9af917ffd9dc884a120b7a4fb91c3eea0b832cd4c4b0fb1e80","params":[231771,744,1.0513,8968],"sha256":"c5901334b3a90882bcba8204bfa182e7a4e102bb240a126051c2299587feb78b","t_start":"2026-12-21T07:52:04.504Z","t_end":"2026-12-21T07:52:05.404Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.5285,"served_by":"WEUR","n_results":16,"d1_today_rows_read":1001420,"error":null,"running_total":0,"tree_sha256":"13abea2b20bb9ea3068a86d302dd60e1004df9cc0c4dd449788e6b0a24ae8420","m_s1":[],"stop":null}
{"run_id":"d1m-20261221T075203Z-1869","plan":"ctry2","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"CT2-served","kind":"query","statement":"served-set-check","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/served-set-check.sql","statement_sha256":"824311cf903f5e9af917ffd9dc884a120b7a4fb91c3eea0b832cd4c4b0fb1e80","params":[231771,744,1.0513,8968],"sha256":"5c5ffade46c6c13c3b2e1ca54e2e4d0eb0402800f89d3324bad857955f5f5380","t_start":"2026-12-21T07:52:05.868Z","t_end":"2026-12-21T07:52:06.598Z","budget":5000,"rows_in":null,"projection":5000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":3471,"rows_written":0,"duration_ms":72.3175,"served_by":"WEUR","n_results":2,"d1_today_rows_read":1001420,"error":null,"running_total":3471,"row_kinds":{"z":1,"ok":1},"stop":null}
{"run_id":"d1m-20261221T075203Z-1869","plan":"ctry2","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"CT2-M0-one-series","kind":"explain","statement":"exposure-country-one-series","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-country-one-series.sql","statement_sha256":"e9334679e602b3430b464fb3a5aa386776d198f8dc39e6454b3361d9a8f2c1f5","params":["US",50,"S000004310"],"sha256":"63a0933fc89c1a6ccfa6944aeb4dbf837713e920877b1ef1826384ece46b6327","t_start":"2026-12-21T07:52:06.704Z","t_end":"2026-12-21T07:52:07.312Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.6444,"served_by":"WEUR","n_results":21,"d1_today_rows_read":1001420,"error":null,"running_total":3471,"tree_sha256":"b36ed4eaa2ab2918d56839a025d04a3d3cd6e34acecae2e379218b1a8e96039e","m_s1":[],"stop":null}
{"run_id":"d1m-20261221T075203Z-1869","plan":"ctry2","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"CT2-M0-full","kind":"explain","statement":"exposure-country","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-country.sql","statement_sha256":"5af16436a4d159014e9697b13348bdffe7ba840f67b534aa5da7cf395dbd2e10","params":["US",50],"sha256":"578b0ba239d25fbcd9867ebaa2d0d73276de75c560657ec7256a9e8f7137469c","t_start":"2026-12-21T07:52:07.413Z","t_end":"2026-12-21T07:52:08.057Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.5303,"served_by":"WEUR","n_results":21,"d1_today_rows_read":1001420,"error":null,"running_total":3471,"tree_sha256":"b4afa3f31da03ce46b0953b158d7f046bbb501bcaccf2db1c866aecafb874f7b","m_s1":[],"stop":null}
{"run_id":"d1m-20261221T075203Z-1869","plan":"ctry2","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"CT2-p-US-IVV","kind":"query","statement":"exposure-country-one-series","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-country-one-series.sql","statement_sha256":"e9334679e602b3430b464fb3a5aa386776d198f8dc39e6454b3361d9a8f2c1f5","params":["US",50,"S000004310"],"sha256":"7d40f00a77cac4b1e0148c19be3c41d2cb7fa19170c923191a89189bb65e9cf1","t_start":"2026-12-21T07:52:08.162Z","t_end":"2026-12-21T07:52:08.764Z","budget":2000,"rows_in":507,"projection":2000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":1475,"rows_written":0,"duration_ms":4.2046,"served_by":"WEUR","n_results":2,"d1_today_rows_read":1001420,"error":null,"running_total":4946,"ratio":2.9092702169625246,"row_kinds":{"r":1,"a":1},"stop":null}
{"run_id":"d1m-20261221T075203Z-1869","plan":"ctry2","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"CT2-full-US","kind":"query","statement":"exposure-country","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-country.sql","statement_sha256":"5af16436a4d159014e9697b13348bdffe7ba840f67b534aa5da7cf395dbd2e10","params":["US",50],"sha256":"d40be5a7246e2482f7a4ba7a8f7927d9785e208b8abf073909e357a52e1d9aaa","t_start":"2026-12-21T07:52:08.852Z","t_end":"2026-12-21T07:52:10.209Z","budget":780000,"rows_in":362593,"projection":780000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":539394,"rows_written":0,"duration_ms":631.4481,"served_by":"WEUR","n_results":51,"d1_today_rows_read":1001420,"error":null,"running_total":544340,"ratio":1.4876018014688646,"row_kinds":{"r":50,"a":1},"stop":null}
```

### 9b. Summary JSON (verbatim)
```json
{
  "run_id": "d1m-20261221T075203Z-1869",
  "plan": "ctry2",
  "plan_sha256": "94c36c8718c0b37cd027b765ade054f3e43ce51acaba6bcaa609d41ad181edaa",
  "ledger": "/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger",
  "test_hooks": [],
  "node_env": null,
  "wrangler_version": "4.96.0",
  "started": "2026-12-21T07:52:03.776Z",
  "status": "complete",
  "stop_reason": null,
  "steps": [
    {
      "step": "CT2-M0-served",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 0,
      "outputs": null,
      "stop": null
    },
    {
      "step": "CT2-served",
      "rows_read": 3471,
      "rows_written": 0,
      "projection": 5000,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 3471,
      "outputs": null,
      "stop": null
    },
    {
      "step": "CT2-M0-one-series",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 3471,
      "outputs": null,
      "stop": null
    },
    {
      "step": "CT2-M0-full",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 3471,
      "outputs": null,
      "stop": null
    },
    {
      "step": "CT2-p-US-IVV",
      "rows_read": 1475,
      "rows_written": 0,
      "projection": 2000,
      "ratio": 2.9092702169625246,
      "max_ratio_rise": 1.5,
      "running_total": 4946,
      "outputs": null,
      "stop": null
    },
    {
      "step": "CT2-full-US",
      "rows_read": 539394,
      "rows_written": 0,
      "projection": 780000,
      "ratio": 1.4876018014688646,
      "max_ratio_rise": 1.5,
      "running_total": 544340,
      "outputs": null,
      "stop": null
    }
  ],
  "values": {
    "input": {}
  },
  "ledger_records": 66,
  "ratios": {
    "r0-pick": [],
    "resolve-months": [],
    "changes": [
      {
        "step": "C1-changes",
        "rows_in": 51,
        "rows_read": 1002,
        "ratio": 19.647058823529413
      },
      {
        "step": "C2-changes",
        "rows_in": 495,
        "rows_read": 10488,
        "ratio": 21.187878787878788
      },
      {
        "step": "C3-changes",
        "rows_in": 2475,
        "rows_read": 88810,
        "ratio": 35.882828282828285
      },
      {
        "step": "D2b-C3s-changes",
        "rows_in": 2049,
        "rows_read": 119192,
        "ratio": 58.17081503172279
      },
      {
        "step": "D2c-changes-IVV",
        "rows_in": 1014,
        "rows_read": 22287,
        "ratio": 21.9792899408284
      },
      {
        "step": "D2c-changes-VOO",
        "rows_in": 1037,
        "rows_read": 16547,
        "ratio": 15.956605593056896
      }
    ],
    "overlap": [
      {
        "step": "C1-overlap",
        "rows_in": 51,
        "rows_read": 1042,
        "ratio": 20.431372549019606
      },
      {
        "step": "C2-overlap",
        "rows_in": 495,
        "rows_read": 11328,
        "ratio": 22.884848484848487
      },
      {
        "step": "D2c-overlap-IVV-VOO",
        "rows_in": 1026,
        "rows_read": 21060,
        "ratio": 20.526315789473685
      }
    ],
    "compare-fund": [
      {
        "step": "C1-compare-fund",
        "rows_in": 25,
        "rows_read": 335,
        "ratio": 13.4
      },
      {
        "step": "C2-compare-fund",
        "rows_in": 248,
        "rows_read": 3249,
        "ratio": 13.100806451612904
      },
      {
        "step": "D2c-compare-fund-IVV",
        "rows_in": 507,
        "rows_read": 6622,
        "ratio": 13.061143984220907
      },
      {
        "step": "D2c-compare-fund-VOO",
        "rows_in": 519,
        "rows_read": 6736,
        "ratio": 12.978805394990365
      }
    ],
    "compare-pair": [
      {
        "step": "C1-compare-pair",
        "rows_in": 51,
        "rows_read": 357,
        "ratio": 7
      },
      {
        "step": "C2-compare-pair",
        "rows_in": 495,
        "rows_read": 4011,
        "ratio": 8.103030303030303
      },
      {
        "step": "D2c-compare-pair-IVV-VOO",
        "rows_in": 1026,
        "rows_read": 7554,
        "ratio": 7.362573099415204
      }
    ],
    "size-distribution": [],
    "composition": [
      {
        "step": "D2-comp-EEM-2026-02",
        "rows_in": 1231,
        "rows_read": 2463,
        "ratio": 2.000812347684809
      },
      {
        "step": "D2b-comp-EEM-2025-11",
        "rows_in": 1244,
        "rows_read": 2489,
        "ratio": 2.0008038585209005
      },
      {
        "step": "D2b-comp-c2-2026-06",
        "rows_in": 248,
        "rows_read": 497,
        "ratio": 2.004032258064516
      },
      {
        "step": "D2b-comp-c2-2026-03",
        "rows_in": 247,
        "rows_read": 495,
        "ratio": 2.0040485829959516
      },
      {
        "step": "D2b-comp-XLE-2026-06",
        "rows_in": 25,
        "rows_read": 51,
        "ratio": 2.04
      },
      {
        "step": "D2b-comp-XLE-2026-03",
        "rows_in": 26,
        "rows_read": 53,
        "ratio": 2.0384615384615383
      }
    ],
    "resolve-size": [],
    "coverage": [],
    "changes-pairs": [
      {
        "step": "E-changes-pairs-IVV",
        "rows_in": 1014,
        "rows_read": 7559,
        "ratio": 7.454635108481263
      },
      {
        "step": "E-changes-pairs-VOO",
        "rows_in": 1037,
        "rows_read": 6658,
        "ratio": 6.420443587270974
      }
    ],
    "overlap-pairs": [
      {
        "step": "E-overlap-pairs-IVV-VOO",
        "rows_in": 1026,
        "rows_read": 6500,
        "ratio": 6.3352826510721245
      }
    ],
    "compare-pair-pairs": [
      {
        "step": "E-compare-pair-pairs-IVV-VOO",
        "rows_in": 1026,
        "rows_read": 6500,
        "ratio": 6.3352826510721245
      }
    ],
    "exposure-e0-ticker": [],
    "exposure-e0-name": [],
    "exposure-one-series": [
      {
        "step": "E1-p-APPLE-IVV",
        "rows_in": 507,
        "rows_read": 533,
        "ratio": 1.0512820512820513
      }
    ],
    "exposure-diag-tickers": [
      {
        "step": "E1D-diag-tickers-IVV",
        "rows_in": 507,
        "rows_read": 1029,
        "ratio": 2.029585798816568
      }
    ],
    "exposure-diag-name": [
      {
        "step": "E1D-diag-name-IVV",
        "rows_in": 507,
        "rows_read": 517,
        "ratio": 1.0197238658777121
      }
    ],
    "exposure-stock": [
      {
        "step": "E1D-full-APPLE",
        "rows_in": 362593,
        "rows_read": 248515,
        "ratio": 0.6853827845545832
      }
    ],
    "served-set-check": [],
    "exposure-country-one-series": [
      {
        "step": "CT2-p-US-IVV",
        "rows_in": 507,
        "rows_read": 1475,
        "ratio": 2.9092702169625246
      }
    ],
    "exposure-country": [
      {
        "step": "CT2-full-US",
        "rows_in": 362593,
        "rows_read": 539394,
        "ratio": 1.4876018014688646
      }
    ]
  },
  "ended": "2026-12-21T07:52:10.210Z"
}

```
