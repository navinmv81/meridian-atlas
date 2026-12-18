# MA-DEC-DIFF.MEASURE — Report (Control v8 / Task v8)

```text
PACKET:     MA-DEC-DIFF.MEASURE · Control v8 (sha256 3e45be2f…6d8755c) · Task v8 (sha256 d3404730…eeca02)
RUN:        dispatcher run r-20261218T074451Z-38a9 · d1m run d1m-20261218T074504Z-76d6
BY:         Independent measurer (interactive Claude Code, LANE_OPENER_v4)
OUTCOME:    complete — all 9 plan steps ran, no stop; read-only, 0 rows written
WINDOW:     tool run 2026-12-18 07:45:05Z → 07:45:13Z (inside "now until 11:30Z")
```

## 1. Preconditions (Control "What" 1)

| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD = origin | `13d8ff508c62dfa6ff6d726a50bab7bc4b8ed1ef` = `ls-remote origin refs/heads/December-2026` |
| Plan sha256 | `607c3340609bac2856bec397174200fab6ef7f8bde3a14a2ff07a3765d831d3f` — matches |
| MV-1 ledger before run | `612d45521ba5aac0fa87466bbcebc726c510c4439676735f6132f7710b176b98`, 30 lines — prefix `612d4552` matches |
| `CLOUDFLARE_ACCOUNT_ID` | exported as given in the Control |
| `NODE_ENV` / `D1M_TEST_*` | unset / none |
| `npx wrangler whoami` | logged in (OAuth), scope includes `d1`; wrangler printed its usual "missing some expected OAuth scopes" warning (not D1) |

## 2. The run (Control "What" 2)

Command (once, repo root): `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/day2c.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger` — exit code 0, `status: complete`, `stop_reason: null`. Not re-run.

- **MV-1:** summary shows `"test_hooks": []` and `"node_env": null` — run valid. Ledger after run: 39 lines, sha256 `f94a21fbceb65e2197733ee98b8f87934b1a4a91a3bbc447c014b0bccfaf40e0`. Summary file `summary-d1m-20261218T074504Z-76d6.json`, sha256 `58de4d80342f3729376b107c6a230b59a10e9d31459de8bb1bcbcbfab3bd752c`.
- **Rows spent this run: 83,551 read, 0 written.** Tool running total for today 122,782 → **206,333** (cap 1,000,000; planned worst case 545,482). Account `d1_today_rows_read` at run start (the tool's `d1-today` read): 168,510.
- All calls served by WEUR (primary).

| Step | rows_in | projection | budget | rows_read | ratio | running total |
|---|---:|---:|---:|---:|---:|---:|
| D2c-coverage | — | 2,500 | 2,500 | **2,737** | — | 125,519 |
| D2c-R-IVV | — | 100 | 100 | 4 | — | 125,523 |
| D2c-R-VOO | — | 100 | 100 | 4 | — | 125,527 |
| D2c-compare-fund-IVV | 507 | 6,643 | 30,000 | 6,622 | 13.0611 | 132,149 |
| D2c-compare-fund-VOO | 519 | 6,779 | 30,000 | 6,736 | 12.9788 | 138,885 |
| D2c-compare-pair-IVV-VOO | 1,026 | 8,314 | 60,000 | 7,554 | 7.3626 | 146,439 |
| D2c-overlap-IVV-VOO | 1,026 | 23,480 | 100,000 | 21,060 | 20.5263 | 167,499 |
| D2c-changes-IVV | 1,014 | 58,986 | 100,000 | 22,287 | 21.9793 | 189,786 |
| D2c-changes-VOO | 1,037 | 60,324 | 100,000 | 16,547 | 15.9566 | 206,333 |

- **MV-4:** not triggered — Changes VOO's projection (60,324, from the 58.17 floor) was under its 100,000 budget, so it ran.
- **MV-5:** the coverage step's actual rows_read was **2,737** (budget 2,500; 1.09× budget, under the tool's 2× stop). D2-size read 1,740 for the same header rule; the extra ≈ 1,000 is the `etf_master` ticker join.
- **MV-6:** not triggered — both R steps landed inside 450–750.

## 3. IVV and VOO — served months and holdings

| Fund | series_id | newest served month | holdings | second month | holdings | Changes rows_in (a + b) |
|---|---|---|---:|---|---:|---:|
| IVV | S000004310 | 2026-03 | 507 | 2025-12 | 507 | 1,014 |
| VOO | S000002839 | 2026-03 | 519 | 2025-12 | 518 | 1,037 |

The November sizes (IVV 507, VOO 519) that the plan used as literals are confirmed as the newest served months.

## 4. Coverage (newest served header per series; 245 series, 0 with unknown holdings)

| Holdings ≤ | Series | Share of 245 |
|---:|---:|---:|
| 500 | 165 | 67.3% |
| 550 | 173 | 70.6% |
| 600 | 177 | 72.2% |
| 650 | 177 | 72.2% |
| 700 | 179 | 73.1% |
| 1,000 | 187 | 76.3% |

**Series with 450–750 holdings (22), sorted by size** — ticker, series_id, newest served month, holdings:

| Ticker | series_id | Month | Holdings |
|---|---|---|---:|
| VV | S000002843 | 2026-06 | 452 |
| PFF | S000013499 | 2026-06 | 457 |
| SPYX | S000051701 | 2026-03 | 491 |
| SCHM | S000026635 | 2026-08 | 494 |
| SMMD | S000057567 | 2026-03 | 499 |
| SPY | C0000884394 | 2026-09 | 504 |
| IVV | S000004310 | 2026-03 | 507 |
| RSP | S000060812 | 2026-04 | 508 |
| SPXL | S000022767 | 2026-04 | 516 |
| VOO | S000002839 | 2026-03 | 519 |
| UPRO | S000024919 | 2026-05 | 524 |
| SIZE | S000040204 | 2026-07 | 531 |
| FLOT | S000033136 | 2026-07 | 547 |
| RYH | S000009075 | 2026-07 | 553 |
| VBK | S000002846 | 2026-03 | 559 |
| SCHV | S000026634 | 2026-08 | 559 |
| MCHI | S000031717 | 2026-08 | 581 |
| EMB | S000019798 | 2026-04 | 682 |
| IJR | S000004313 | 2026-06 | 683 |
| EFA | S000004351 | 2026-04 | 710 |
| SRLN | S000033064 | 2026-03 | 735 |
| SCHX | S000026632 | 2026-08 | 750 |

No series has 601–650 holdings, which is why ≤ 600 and ≤ 650 are equal.

## 5. Per tab — rows_read, recomputed ratio (MV-3), cost per call

MV-3: the ratios are recomputed from the R steps' newest-month holdings (IVV 507, VOO 519, pair 1,026). These equal the November literals the plan used, so **recomputed and plan ratios are identical**.

| Tab | Call | rows_in (plan literal) | rows_in (recomputed from R) | rows_read | ratio (plan) | ratio (recomputed) | cost per call |
|---|---|---:|---:|---:|---:|---:|---:|
| Compare (one fund) | IVV 2026-03 | 507 | 507 | 6,622 | 13.0611 | 13.0611 | 6,622 rows |
| Compare (one fund) | VOO 2026-03 | 519 | 519 | 6,736 | 12.9788 | 12.9788 | 6,736 rows |
| Compare (pair) | IVV vs VOO | 1,026 | 1,026 | 7,554 | 7.3626 | 7.3626 | 7,554 rows |
| Overlap | IVV vs VOO | 1,026 | 1,026 | 21,060 | 20.5263 | 20.5263 | 21,060 rows |
| Changes | IVV 2026-03 vs 2025-12 | 1,014 (exact, from R) | 1,014 | 22,287 | 21.9793 | 21.9793 | 22,287 rows |
| Changes | VOO 2026-03 vs 2025-12 | 1,037 (exact, from R) | 1,037 | 16,547 | 15.9566 | 15.9566 | 16,547 rows |

All ratios on the S&P 500 funds are in line with the C1/C2 rungs (compare-fund 13.0–13.4, compare-pair 7.0–8.1, overlap 20.4–22.9). Changes on IVV/VOO (16.0–22.0) is near C1/C2 (19.6/21.2), well below the C3 (35.9) and C3s/ONEQ (58.2) rungs; the per-row cost of Changes varies by fund, not simply by size.

## 6. Size limit — *proposal* (measurer's proposal; the decision is the Main Lane's / Founder's)

**Proposal: a limit of 600 holdings per fund-month.**

- **Covers 177 of 245 series (72.2%)**, including both S&P 500 funds IVV (507) and VOO (519), and SPY (504), RSP (508), SPXL (516), UPRO (524), plus SIZE, FLOT, RYH, VBK, SCHV, MCHI and the five 450–500 series (VV, PFF, SPYX, SCHM, SMMD). 650 would cover nothing more (no series at 601–650).
- **Excluded among 450–750:** IJR 683, EMB 682, EFA 710, SRLN 735, SCHX 750 (a 700 limit would add only IJR and EMB → 179).

Worst-case rows per call at the 600 limit (one side 600 rows in; a pair or Changes 1,200), using the **highest ratio measured on any rung** of that tab:

| Tab | rows_in at limit | highest measured ratio (rung) | worst case per call | S&P-measured ratio → per call |
|---|---:|---|---:|---:|
| Compare (one fund) | 600 | 13.40 (C1) | **8,040** | 13.06 → 7,837 |
| Compare (pair) | 1,200 | 8.10 (C2) | **9,724** | 7.36 → 8,835 |
| Overlap | 1,200 | 22.88 (C2) | **27,462** | 20.53 → 24,632 |
| Changes | 1,200 | 58.17 (D2b-C3s, ONEQ) | **69,805** | 21.98 → 26,375 |

Changes is the outlier: its per-row cost ranged 16.0–58.2 across funds, so the conservative figure (69,805) uses the 58.17 floor the tool itself applies; on the S&P 500 funds actually measured, the cost was ≈ 22k per call. These are *proposals* from measured ratios, not a guarantee for unmeasured funds.

## 7. Rules kept

Only this report was written. No commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes (0 rows written on every call), no HTTP to D1-backed routes, no secrets or `.env*` read, no Status/board/Tower/LANE_OPENER/Main Lane record touched, no subagents, no in-session deviation.

## 8. Summary JSON (verbatim, `summary-d1m-20261218T074504Z-76d6.json`)

```json
{
  "run_id": "d1m-20261218T074504Z-76d6",
  "plan": "day2c",
  "plan_sha256": "607c3340609bac2856bec397174200fab6ef7f8bde3a14a2ff07a3765d831d3f",
  "ledger": "/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger",
  "test_hooks": [],
  "node_env": null,
  "wrangler_version": "4.96.0",
  "started": "2026-12-18T07:45:05.371Z",
  "status": "complete",
  "stop_reason": null,
  "steps": [
    {
      "step": "D2c-coverage",
      "rows_read": 2737,
      "rows_written": 0,
      "projection": 2500,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 125519,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2c-R-IVV",
      "rows_read": 4,
      "rows_written": 0,
      "projection": 100,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 125523,
      "outputs": {
        "ivv": {
          "series_id": "S000004310",
          "months": [
            "2026-03",
            "2025-12"
          ],
          "holdings": [
            507,
            507
          ],
          "rows_in": 1014
        }
      },
      "stop": null
    },
    {
      "step": "D2c-R-VOO",
      "rows_read": 4,
      "rows_written": 0,
      "projection": 100,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 125527,
      "outputs": {
        "voo": {
          "series_id": "S000002839",
          "months": [
            "2026-03",
            "2025-12"
          ],
          "holdings": [
            519,
            518
          ],
          "rows_in": 1037
        }
      },
      "stop": null
    },
    {
      "step": "D2c-compare-fund-IVV",
      "rows_read": 6622,
      "rows_written": 0,
      "projection": 6643,
      "ratio": 13.061143984220907,
      "max_ratio_rise": 3,
      "running_total": 132149,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2c-compare-fund-VOO",
      "rows_read": 6736,
      "rows_written": 0,
      "projection": 6779,
      "ratio": 12.978805394990365,
      "max_ratio_rise": 3,
      "running_total": 138885,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2c-compare-pair-IVV-VOO",
      "rows_read": 7554,
      "rows_written": 0,
      "projection": 8314,
      "ratio": 7.362573099415204,
      "max_ratio_rise": 3,
      "running_total": 146439,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2c-overlap-IVV-VOO",
      "rows_read": 21060,
      "rows_written": 0,
      "projection": 23480,
      "ratio": 20.526315789473685,
      "max_ratio_rise": 3,
      "running_total": 167499,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2c-changes-IVV",
      "rows_read": 22287,
      "rows_written": 0,
      "projection": 58986,
      "ratio": 21.9792899408284,
      "max_ratio_rise": 3,
      "running_total": 189786,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2c-changes-VOO",
      "rows_read": 16547,
      "rows_written": 0,
      "projection": 60324,
      "ratio": 15.956605593056896,
      "max_ratio_rise": 3,
      "running_total": 206333,
      "outputs": null,
      "stop": null
    }
  ],
  "values": {
    "input": {},
    "ivv": {
      "series_id": "S000004310",
      "months": [
        "2026-03",
        "2025-12"
      ],
      "holdings": [
        507,
        507
      ],
      "rows_in": 1014
    },
    "voo": {
      "series_id": "S000002839",
      "months": [
        "2026-03",
        "2025-12"
      ],
      "holdings": [
        519,
        518
      ],
      "rows_in": 1037
    }
  },
  "ledger_records": 39,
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
    "coverage": []
  },
  "ended": "2026-12-18T07:45:13.513Z"
}

```

## 9. Ledger lines added by this run (verbatim, lines 31–39 of `ledger.jsonl`)

```json
{"run_id":"d1m-20261218T074504Z-76d6","plan":"day2c","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2c-coverage","kind":"query","statement":"coverage","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/coverage.sql","statement_sha256":"ad2eec0e99688d88d34cb136105e769b874cfe7a7a2fa026dfdd886d5d7eafe4","params":[],"sha256":"bffb739591f0299b5b32e4243a8244174b5f6a3c15940f753312d81d2297dbce","t_start":"2026-12-18T07:45:05.883Z","t_end":"2026-12-18T07:45:06.820Z","budget":2500,"rows_in":null,"projection":2500,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":2737,"rows_written":0,"duration_ms":102.2448,"served_by":"WEUR","n_results":1,"d1_today_rows_read":168510,"error":null,"running_total":125519,"stop":null}
{"run_id":"d1m-20261218T074504Z-76d6","plan":"day2c","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2c-R-IVV","kind":"query","statement":"resolve-size","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/resolve-size.sql","statement_sha256":"bbca6c6d54ed3dae331e38bf62805d5c760f7f8408ab37da3118546a5dcf2160","params":["S000004310",2],"sha256":"63e7d306a0f8331f763a481686e97d3ca8939d6b34cf2e979b868aceca802636","t_start":"2026-12-18T07:45:07.067Z","t_end":"2026-12-18T07:45:08.025Z","budget":100,"rows_in":null,"projection":100,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":4,"rows_written":0,"duration_ms":0.2103,"served_by":"WEUR","n_results":2,"d1_today_rows_read":168510,"error":null,"running_total":125523,"outputs":{"ivv":{"series_id":"S000004310","months":["2026-03","2025-12"],"holdings":[507,507],"rows_in":1014}},"stop":null}
{"run_id":"d1m-20261218T074504Z-76d6","plan":"day2c","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2c-R-VOO","kind":"query","statement":"resolve-size","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/resolve-size.sql","statement_sha256":"bbca6c6d54ed3dae331e38bf62805d5c760f7f8408ab37da3118546a5dcf2160","params":["S000002839",2],"sha256":"accb0624fa38beccaeefff5398eb1d0cf293ef084d02585660f719a1632c0ebd","t_start":"2026-12-18T07:45:08.300Z","t_end":"2026-12-18T07:45:08.935Z","budget":100,"rows_in":null,"projection":100,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":4,"rows_written":0,"duration_ms":0.2633,"served_by":"WEUR","n_results":2,"d1_today_rows_read":168510,"error":null,"running_total":125527,"outputs":{"voo":{"series_id":"S000002839","months":["2026-03","2025-12"],"holdings":[519,518],"rows_in":1037}},"stop":null}
{"run_id":"d1m-20261218T074504Z-76d6","plan":"day2c","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2c-compare-fund-IVV","kind":"query","statement":"compare-fund","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-fund.sql","statement_sha256":"4f170d5e295aedc46cec516bde48a3fa730eaacf530f3c689eb31379f473e3f3","params":["S000004310","2026-03",20001,20000],"sha256":"e059e7c9abbb63331239dfc23b183ffef3edf771c13a363127c04146916db510","t_start":"2026-12-18T07:45:09.156Z","t_end":"2026-12-18T07:45:09.767Z","budget":30000,"rows_in":507,"projection":6643,"projection_basis":"C2-compare-fund ratio 13.1008 × rows_in 507","after_stop":null,"max_ratio_rise":3,"rows_read":6622,"rows_written":0,"duration_ms":5.3774,"served_by":"WEUR","n_results":17,"d1_today_rows_read":168510,"error":null,"running_total":132149,"ratio":13.061143984220907,"stop":null}
{"run_id":"d1m-20261218T074504Z-76d6","plan":"day2c","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2c-compare-fund-VOO","kind":"query","statement":"compare-fund","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-fund.sql","statement_sha256":"4f170d5e295aedc46cec516bde48a3fa730eaacf530f3c689eb31379f473e3f3","params":["S000002839","2026-03",20001,20000],"sha256":"7863790e2e0b9bfd0a76f2d0a8dd329200834632cf3761967a72a5f1ec973fd7","t_start":"2026-12-18T07:45:09.895Z","t_end":"2026-12-18T07:45:10.519Z","budget":30000,"rows_in":519,"projection":6779,"projection_basis":"D2c-compare-fund-IVV ratio 13.0611 × rows_in 519","after_stop":null,"max_ratio_rise":3,"rows_read":6736,"rows_written":0,"duration_ms":3.9428,"served_by":"WEUR","n_results":14,"d1_today_rows_read":168510,"error":null,"running_total":138885,"ratio":12.978805394990365,"stop":null}
{"run_id":"d1m-20261218T074504Z-76d6","plan":"day2c","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2c-compare-pair-IVV-VOO","kind":"query","statement":"compare-pair","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-pair.sql","statement_sha256":"b731bc7947fa09baa36b7cb0888cfd417ad5003b9b34026c30d62cd8a7c898a9","params":["S000004310","2026-03","S000002839","2026-03",20001,20000,40001,40000],"sha256":"f27f96eaa127e040a6d230a354e1b8cbee578f4889a6121d6a93b57253c9c4ab","t_start":"2026-12-18T07:45:10.661Z","t_end":"2026-12-18T07:45:11.268Z","budget":60000,"rows_in":1026,"projection":8314,"projection_basis":"C2-compare-pair ratio 8.1030 × rows_in 1026","after_stop":null,"max_ratio_rise":3,"rows_read":7554,"rows_written":0,"duration_ms":2.7892,"served_by":"WEUR","n_results":1,"d1_today_rows_read":168510,"error":null,"running_total":146439,"ratio":7.362573099415204,"stop":null}
{"run_id":"d1m-20261218T074504Z-76d6","plan":"day2c","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2c-overlap-IVV-VOO","kind":"query","statement":"overlap","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/overlap.sql","statement_sha256":"df01f12a0a39585c1fb6237e6f0e4a8d0df77f79ebe40e43664596c8cd24fd72","params":["S000004310","2026-03","S000002839","2026-03",20001,20000,40001,40000],"sha256":"96275e7ee146aa0bd9b83c7d3f8deec644c19d790b6dec4388b853b39043121c","t_start":"2026-12-18T07:45:11.397Z","t_end":"2026-12-18T07:45:12.027Z","budget":100000,"rows_in":1026,"projection":23480,"projection_basis":"C2-overlap ratio 22.8848 × rows_in 1026","after_stop":null,"max_ratio_rise":3,"rows_read":21060,"rows_written":0,"duration_ms":8.0842,"served_by":"WEUR","n_results":102,"d1_today_rows_read":168510,"error":null,"running_total":167499,"ratio":20.526315789473685,"stop":null}
{"run_id":"d1m-20261218T074504Z-76d6","plan":"day2c","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2c-changes-IVV","kind":"query","statement":"changes","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes.sql","statement_sha256":"933ce915c0b89b32f32c566fc92b84dd75ce5096faeee85cbe4fcdcc53ea6ce8","params":["S000004310","2026-03","2025-12",20001,20000,40001,40000],"sha256":"978f01b1857a5758812ad7073a81b1ca78fd7f0c5b0245dcd46752f37619b960","t_start":"2026-12-18T07:45:12.135Z","t_end":"2026-12-18T07:45:12.796Z","budget":100000,"rows_in":1014,"projection":58986,"projection_basis":"D2b-C3s-changes ratio 58.1708 (the stopped rung; after_stop) × rows_in 1014","after_stop":{"step":"D2b-C3s-changes","reason":"DML-1218-3 / DAY2C Control item 2f: Changes on the S&P 500 fund IVV (≈ 1,014 rows in) to cover a size limit of ≈ 600; projection from the stopped rung’s full-path ratio 58.17 (H-4 floor); rows_in ≤ 1.25 × 2,049 (H-2)"},"max_ratio_rise":3,"rows_read":22287,"rows_written":0,"duration_ms":9.361,"served_by":"WEUR","n_results":31,"d1_today_rows_read":168510,"error":null,"running_total":189786,"ratio":21.9792899408284,"stop":null}
{"run_id":"d1m-20261218T074504Z-76d6","plan":"day2c","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2c-changes-VOO","kind":"query","statement":"changes","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes.sql","statement_sha256":"933ce915c0b89b32f32c566fc92b84dd75ce5096faeee85cbe4fcdcc53ea6ce8","params":["S000002839","2026-03","2025-12",20001,20000,40001,40000],"sha256":"52787cb99647abc55c1741a076a9bfbbd18a1686df408e95cc510b68df31fb94","t_start":"2026-12-18T07:45:12.882Z","t_end":"2026-12-18T07:45:13.513Z","budget":100000,"rows_in":1037,"projection":60324,"projection_basis":"floor: D2b-C3s-changes ratio 58.1708 (stopped rung; previous rung D2c-changes-IVV 21.9793 is lower) × rows_in 1037","after_stop":null,"max_ratio_rise":3,"rows_read":16547,"rows_written":0,"duration_ms":8.6472,"served_by":"WEUR","n_results":31,"d1_today_rows_read":168510,"error":null,"running_total":206333,"ratio":15.956605593056896,"stop":null}
```

## 10. Coverage step result row (verbatim, `out/D2c-coverage.json` results)

```json
[
  {
    "series": 245,
    "unknown_holdings": 0,
    "le_500": 165,
    "le_550": 173,
    "le_600": 177,
    "le_650": 177,
    "le_700": 179,
    "le_1000": 187,
    "n_450_750": 22,
    "series_450_750": "SPY C0000884394 2026-09 504;VOO S000002839 2026-03 519;VV S000002843 2026-06 452;VBK S000002846 2026-03 559;IVV S000004310 2026-03 507;IJR S000004313 2026-06 683;EFA S000004351 2026-04 710;RYH S000009075 2026-07 553;PFF S000013499 2026-06 457;EMB S000019798 2026-04 682;SPXL S000022767 2026-04 516;UPRO S000024919 2026-05 524;SCHX S000026632 2026-08 750;SCHV S000026634 2026-08 559;SCHM S000026635 2026-08 494;MCHI S000031717 2026-08 581;SRLN S000033064 2026-03 735;FLOT S000033136 2026-07 547;SIZE S000040204 2026-07 531;SPYX S000051701 2026-03 491;SMMD S000057567 2026-03 499;RSP S000060812 2026-04 508"
  }
]
```
