STOPPED AT GATE: D2b-C3s-changes: ratio 58.1708 rose > 1.5× from C3-changes (35.8828)

# MA-DEC-DIFF.MEASURE — Report (Control v7, Task v7) — day 2 finish via tools/d1-measure (plans/day2b.json)

```text
RUN:       r-20261218T071410Z-143d · interactive Claude Code via LANE_OPENER_v4 (sha256 fc17f98b…b707) · Fri 18 Dec 2026
ROLE:      Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL)
TOOL RUN:  d1m-20261218T071427Z-a439 · 07:14:27.577Z → 07:14:33.883Z (window 07:10–11:30Z) · exit 3 (stopped)
OUTCOME:   Safe early stop, the third one DAY2B.REVIEW V-3 names: "a C3s ratio above 53.8 (1.5 × 35.88) … stops after that call".
           7 of 10 steps ran. 122,782 rows read, 0 written. The plan's maximum was 603,930; the day cap is 1,000,000.
           D2b-C3-overlap, D2b-C3-compare-fund and D2b-C3-compare-pair did NOT run (MV-3: finishing needs a new reviewed plan).
```

## 1. Preconditions (Control "What" 1) — all ✓
- `ls .git/*.lock`: none. Branch `December-2026`.
- HEAD = `git ls-remote origin refs/heads/December-2026` = `c5e2f62a45fb9849f6f7f7b1d4473e62c08cd422`.
- Control v7 `9bf6a3cc…6df94` ✓ and Task v7 `625d41b3…fe4e` ✓ (= Status file).
- `dispatch.mjs check`: eligible = [MA-DEC-DIFF.MEASURE], running = []. `begin` → `BEGIN MA-DEC-DIFF.MEASURE run r-20261218T071410Z-143d`.
- `tools/d1-measure/plans/day2b.json` sha256 `182a8dfb7e1572add01298ec28226063da9d76d81e485a867f9f895b5e4edf8c` ✓. `git status --porcelain tools/` was empty.
- `npx wrangler whoami`: logged in (wrangler 4.96.0, `d1 (write)` scope listed). No D1 call.

## 2. MV-1 (run facts) — ✓
- Before the run: `ledger.jsonl` sha256 `0903791915cb8343adfc4dc6e5a3af279fe2e39456b833eadd544693d06a4d11`, 23 lines ✓. `attempts.jsonl` sha256 `6f062231e761488530f940ed09aa21c5b4954b70155e2d23c5fc040605c67d63`, 23 lines ✓.
- `CLOUDFLARE_ACCOUNT_ID` exported. `NODE_ENV` and all `D1M_TEST_*` unset (env checked empty, then unset defensively).
- Summary shows `"test_hooks": []` and `"node_env": null` → **the run is valid**.
- Command, run once from the repo root, not re-run: `node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/day2b.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`.
- After the run: `ledger.jsonl` 30 lines, sha256 `612d45521ba5aac0fa87466bbcebc726c510c4439676735f6132f7710b176b98`. `attempts.jsonl` 30 lines, sha256 `592ee2d534fbfb694adbe23bdb078e1ee29899f62cc057043f09f1e4143182f5`. Summary file `summary-d1m-20261218T071427Z-a439.json` sha256 `83cb644c72fe8546aab7c020dd42d35427b2ad5299aff135598eded518ed3cf6`.
- The tool's `d1-today` read showed the account at **45,728 rows read** for 2026-12-18 before the first call (crons; entities-enrich ran at 06:00 and 06:50).

## 3. MV-4
- **R-ONEQ:** series `S000006011`, two newest served months **2026-05 (1,025 holdings)** and **2026-02 (1,024 holdings)**. Both inside [1,000, 1,500], so the gate passed. 5 rows read.
- **C3s `rows_in` = 2,049** (1,025 + 1,024). This is within H-2's allowed bound (≤ 3,000).

## 4. Step results

| Step | Statement | rows_in | Projection | Budget | rows_read | Ratio | Result |
|---|---|---:|---:|---:|---:|---:|---|
| D2b-comp-EEM-2025-11 | composition | 1,244 | 2,490 | 2,538 | 2,489 | 2.0008 | ok |
| D2b-comp-c2-2026-06 | composition | 248 | 497 | 546 | 497 | 2.0040 | ok |
| D2b-comp-c2-2026-03 | composition | 247 | 495 | 544 | 495 | 2.0040 | ok |
| D2b-comp-XLE-2026-06 | composition | 25 | 51 | 100 | 51 | 2.0400 | ok |
| D2b-comp-XLE-2026-03 | composition | 26 | 54 | 102 | 53 | 2.0385 | ok |
| D2b-R-ONEQ | resolve-size | — | 100 | 100 | 5 | — | ok (pick passed) |
| D2b-C3s-changes | changes | 2,049 | 73,524 | 150,000 | **119,192** | **58.1708** | **STOP** (> 1.5 × 35.8828 = 53.82) |
| D2b-C3-overlap | overlap | 2,475 | — | 150,000 | — | — | not run |
| D2b-C3-compare-fund | compare-fund | 1,231 | — | 150,000 | — | — | not run |
| D2b-C3-compare-pair | compare-pair | 2,475 | — | 150,000 | — | — | not run |

- Composition overhead is k = 1 row per call on every rung (2 reads per holding + 1), far below the ≈ 29 that would trip the cross-fund rule.
- The C3s call read 119,192 rows against a projection of 73,524. That is within its 150,000 budget and below the 300,000 rows_read stop. All calls were served by WEUR/AMS (primary).

## 5. Composition, all 6 fund-months (day 2 + today)

| Fund (series) | Month | Holdings | Distinct CUSIPs | Rows in duplicate-CUSIP groups | Dup keys | Largest CUSIP group | NULL / blank / `000000000` CUSIP | No-CUSIP rows | rows_read |
|---|---|---:|---:|---:|---:|---:|---|---:|---:|
| EEM `S000004266` (day 2) | 2026-02 | 1,231 | 315 | 917 | 1 | **917** | 0 / 0 / 0 | 0 | 2,463 |
| EEM `S000004266` | 2025-11 | 1,244 | 316 | 929 | 1 | **929** | 0 / 0 / 0 | 0 | 2,489 |
| C2 fund `S000004308` | 2026-06 | 248 | 234 | 16 | 2 | 13 | 0 / 0 / 0 | 0 | 497 |
| C2 fund `S000004308` | 2026-03 | 247 | 232 | 17 | 2 | 14 | 0 / 0 / 0 | 0 | 495 |
| XLE `S000006410` | 2026-06 | 25 | 22 | 3 | 1 | 3 | 0 / 0 / 1 | 1 | 51 |
| XLE `S000006410` | 2026-03 | 26 | 23 | 3 | 1 | 3 | 0 / 0 / 1 | 1 | 53 |

- EEM has one CUSIP value shared by about 75% of its rows (917 of 1,231; 929 of 1,244). The C2 fund and XLE have only small groups.
- ONEQ had no composition step in this plan. Its Changes output shows the CUSIP text `N/A` on 13 of the 100 new/exited rows, so ONEQ also has at least one repeated, non-NULL placeholder CUSIP. Its group sizes are not measured.

## 6. ONEQ Changes ratio vs EEM and C2 — verdict: **data-driven**

| Rung | Fund | rows_in | rows_read | Ratio | `fits.ok` (z row, column d) | Output rows |
|---|---|---:|---:|---:|---|---|
| C1-changes (day 1) | XLE | 51 | 1,002 | 19.65 | 1 | x 1, w 20, z 1 |
| C2-changes (day 1) | C2 fund | 495 | 10,488 | **21.19** | 1 | n 6, x 4, w 20, z 1 |
| C3-changes (day 1) | EEM | 2,475 | 88,810 | **35.88** | **0** | z 1 only |
| D2b-C3s-changes (today) | ONEQ | 2,049 | 119,192 | **58.17** | 1 | n 50, x 50, w 20, z 1 |

- ONEQ / EEM = **1.62×**; ONEQ / C2 = **2.75×**.
- **Why data-driven.** ONEQ has fewer rows than EEM (2,049 vs 2,475) but costs 62% more per row. At the same size the cost per row depends on the fund, so size alone does not explain it.
- **The mechanism in EEM's case.** EEM's 917 × 929 rows that share one CUSIP join into roughly 850,000 candidate pairs. The `pairs` CTE stops at `LIMIT ?6` = 40,001, which fails the `fits` gate (pairs ≤ 40,000). The `n`/`x`/`w` sections are then filtered out by `WHERE fits.ok`, and EEM returned only the `z` row with d = 0.
- **What this means for 35.88.** EEM's 35.88 is the cost of the *gated-off* path. It is not the full Changes path, so the 1.5× rule here compared two different execution paths. ONEQ passed the gate and computed the full output. 58.17 is the only measured full-path ratio in the 1,000–1,500 band.
- **Caveat: a size effect inside the full path is not excluded.** The full-path points rise from 19.65 (51 rows) to 21.19 (495) to 58.17 (2,049). C2 and ONEQ are different funds, and ONEQ's `N/A` CUSIP groups (unmeasured) would add pair joins. These three points cannot separate a size term from a data term. Doing that needs a full-path same-fund pair at two sizes, or ONEQ's composition. Both need a new reviewed plan.

## 7. C3 ratios for overlap, compare-fund and compare-pair — **not measured**
The stop came before these three steps. No C3 ratio exists for them, from either day 1 or today. Only C1 and C2 values exist:

| Route | C1 ratio (rows_in) | C2 ratio (rows_in) | C3 |
|---|---|---|---|
| overlap | 20.43 (51) | 22.88 (495) | not run |
| compare-fund | 13.40 (25) | 13.10 (248) | not run |
| compare-pair | 7.00 (51) | 8.10 (495) | not run |

- Changes rose 2.75× from C2 to a full-path C3-size fund. **Treat the C2 values above as lower bounds** for any fund over 500 holdings.
- Overlap and compare-pair use EEM vs EEM in the plan. EEM's 917-row CUSIP group may also gate them off, as it did Changes. A C3 rung on EEM may therefore measure the gated path again, not the full path. A new plan should consider a fund like ONEQ for these routes.

## 8. Size limit — *proposal* (for the Founder's decision, DML-1217-4)
Day-2 size table (D2-size, 245 series):

| Holdings per month | Series | Cumulative | Cumulative % |
|---|---:|---:|---:|
| ≤ 500 | 165 | 165 | 67.3% |
| 501–1,000 | 22 | 187 | 76.3% |
| 1,001–1,500 | 14 | 201 | 82.0% |
| 1,501–2,500 | 16 | 217 | 88.6% |
| 2,501–5,000 | 18 | 235 | 95.9% |
| 5,001–10,000 | 7 | 242 | 98.8% |
| > 10,000 | 3 | 245 | 100% |

**Proposal: serve Changes, Overlap and Compare only where every month involved has ≤ 500 holdings.**
- **Coverage:** 165 of 245 series (67.3%). Measured funds inside the limit: XLE (25/26) and the C2 fund `S000004308` (247/248). Outside it: EEM (1,231/1,244) and ONEQ (1,024/1,025).
- **Why 500.** It is the only size at which all four routes have a ratio measured on the full path (C2, 247–248 holdings per month). Above 500, only Changes has a full-path value (58.17), and the others are unmeasured.
- **Worst-case rows per call** (two-month routes: rows_in ≤ 1,000; compare-fund ≤ 500):
  - "measured basis" uses the highest measured ratio at or below that size;
  - "conservative" uses ONEQ's 58.17 for Changes, as a hedge against a data-driven spike like ONEQ's.

| Route | Measured basis | Conservative |
|---|---|---|
| changes | 21.19 × 1,000 = **21,188** | 58.17 × 1,000 = **58,171** |
| overlap | 22.88 × 1,000 = **22,885** | — (no full-path value above C2) |
| compare-fund | 13.40 × 500 = **6,700** | — |
| compare-pair | 8.10 × 1,000 = **8,103** | — |

- **Alternatives, for comparison only.** C2 ratios are lower bounds there, so overlap, compare-fund and compare-pair are understated at these sizes:

| Limit | Coverage | changes (58.17×) | overlap (≥ 22.88×) | compare-fund (≥ 13.40×) | compare-pair (≥ 8.10×) |
|---|---|---:|---:|---:|---:|
| ≤ 1,000 | 187 (76.3%) | 116,342 | ≥ 45,770 | ≥ 13,400 | ≥ 16,206 |
| ≤ 1,500 | 201 (82.0%) | 174,512 | ≥ 68,654 | ≥ 20,100 | ≥ 24,309 |

- **Context:** the account limit is 5,000,000 rows read per UTC day, a hard stop since 1 Sep. One worst-case conservative Changes call at the ≤ 500 limit is ≈ 1.2% of it. At ≤ 1,500 it is ≈ 3.5%.
- **Statement guards.** Funds with an EEM-like duplicate-CUSIP group are protected by the `fits` gate: Changes returns only the `z` row, at ≈ 36 rows read per row in. The limit is about funds that pass the gate.

## 9. Summary JSON (verbatim)
```json
{
  "run_id": "d1m-20261218T071427Z-a439",
  "plan": "day2b",
  "plan_sha256": "182a8dfb7e1572add01298ec28226063da9d76d81e485a867f9f895b5e4edf8c",
  "ledger": "/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger",
  "test_hooks": [],
  "node_env": null,
  "wrangler_version": "4.96.0",
  "started": "2026-12-18T07:14:27.577Z",
  "status": "stopped",
  "stop_reason": "D2b-C3s-changes: ratio 58.1708 rose > 1.5× from C3-changes (35.8828)",
  "steps": [
    {
      "step": "D2b-comp-EEM-2025-11",
      "rows_read": 2489,
      "rows_written": 0,
      "projection": 2490,
      "ratio": 2.0008038585209005,
      "running_total": 2489,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2b-comp-c2-2026-06",
      "rows_read": 497,
      "rows_written": 0,
      "projection": 497,
      "ratio": 2.004032258064516,
      "running_total": 2986,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2b-comp-c2-2026-03",
      "rows_read": 495,
      "rows_written": 0,
      "projection": 495,
      "ratio": 2.0040485829959516,
      "running_total": 3481,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2b-comp-XLE-2026-06",
      "rows_read": 51,
      "rows_written": 0,
      "projection": 51,
      "ratio": 2.04,
      "running_total": 3532,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2b-comp-XLE-2026-03",
      "rows_read": 53,
      "rows_written": 0,
      "projection": 54,
      "ratio": 2.0384615384615383,
      "running_total": 3585,
      "outputs": null,
      "stop": null
    },
    {
      "step": "D2b-R-ONEQ",
      "rows_read": 5,
      "rows_written": 0,
      "projection": 100,
      "ratio": null,
      "running_total": 3590,
      "outputs": {
        "same": {
          "series_id": "S000006011",
          "months": [
            "2026-05",
            "2026-02"
          ],
          "holdings": [
            1025,
            1024
          ],
          "rows_in": 2049
        }
      },
      "stop": null
    },
    {
      "step": "D2b-C3s-changes",
      "rows_read": 119192,
      "rows_written": 0,
      "projection": 73524,
      "ratio": 58.17081503172279,
      "running_total": 122782,
      "outputs": null,
      "stop": "ratio 58.1708 rose > 1.5× from C3-changes (35.8828)"
    }
  ],
  "values": {
    "input": {},
    "same": {
      "series_id": "S000006011",
      "months": [
        "2026-05",
        "2026-02"
      ],
      "holdings": [
        1025,
        1024
      ],
      "rows_in": 2049
    }
  },
  "ledger_records": 30,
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
    "resolve-size": []
  },
  "ended": "2026-12-18T07:14:33.883Z"
}
```

## 10. Ledger lines written by this run (verbatim, lines 24–30 of ledger.jsonl)
```jsonl
{"run_id":"d1m-20261218T071427Z-a439","plan":"day2b","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2b-comp-EEM-2025-11","kind":"query","statement":"composition","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/composition.sql","statement_sha256":"541b797362d9b62537dae28f679bffbabfb8dafd9a8116dc34ae93d88302317b","params":["S000004266","2025-11"],"sha256":"5d66dc52bbff7acb1e53c6ff8231f48ec84466cfdd67ed45b0d9d0f44feaec71","t_start":"2026-12-18T07:14:28.367Z","t_end":"2026-12-18T07:14:29.322Z","budget":2538,"rows_in":1244,"projection":2490,"projection_basis":"D2-comp-EEM-2026-02 ratio 2.0008 × rows_in 1244","after_stop":null,"rows_read":2489,"rows_written":0,"duration_ms":7.141,"served_by":"WEUR","n_results":1,"d1_today_rows_read":45728,"error":null,"running_total":2489,"ratio":2.0008038585209005,"stop":null}
{"run_id":"d1m-20261218T071427Z-a439","plan":"day2b","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2b-comp-c2-2026-06","kind":"query","statement":"composition","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/composition.sql","statement_sha256":"541b797362d9b62537dae28f679bffbabfb8dafd9a8116dc34ae93d88302317b","params":["S000004308","2026-06"],"sha256":"cde184e499f70b6b6c4fdde1a37775484dceae42aa2c180123771357d7a7e8a7","t_start":"2026-12-18T07:14:29.472Z","t_end":"2026-12-18T07:14:30.120Z","budget":546,"rows_in":248,"projection":497,"projection_basis":"D2b-comp-EEM-2025-11 ratio 2.0008 × rows_in 248","after_stop":null,"rows_read":497,"rows_written":0,"duration_ms":3.2607,"served_by":"WEUR","n_results":1,"d1_today_rows_read":45728,"error":null,"running_total":2986,"ratio":2.004032258064516,"stop":null}
{"run_id":"d1m-20261218T071427Z-a439","plan":"day2b","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2b-comp-c2-2026-03","kind":"query","statement":"composition","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/composition.sql","statement_sha256":"541b797362d9b62537dae28f679bffbabfb8dafd9a8116dc34ae93d88302317b","params":["S000004308","2026-03"],"sha256":"4974fc58cab8dc40c3e8a46314a401e84413981ad84232d8ab5695336b68dbd5","t_start":"2026-12-18T07:14:30.226Z","t_end":"2026-12-18T07:14:30.895Z","budget":544,"rows_in":247,"projection":495,"projection_basis":"D2b-comp-c2-2026-06 ratio 2.0040 × rows_in 247","after_stop":null,"rows_read":495,"rows_written":0,"duration_ms":2.3876,"served_by":"WEUR","n_results":1,"d1_today_rows_read":45728,"error":null,"running_total":3481,"ratio":2.0040485829959516,"stop":null}
{"run_id":"d1m-20261218T071427Z-a439","plan":"day2b","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2b-comp-XLE-2026-06","kind":"query","statement":"composition","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/composition.sql","statement_sha256":"541b797362d9b62537dae28f679bffbabfb8dafd9a8116dc34ae93d88302317b","params":["S000006410","2026-06"],"sha256":"c63dcee1e28b3708656c42fbadd694fd69fcf49397a0b235b02e0c5d048d0821","t_start":"2026-12-18T07:14:31.024Z","t_end":"2026-12-18T07:14:31.657Z","budget":100,"rows_in":25,"projection":51,"projection_basis":"D2b-comp-c2-2026-03 ratio 2.0040 × rows_in 25","after_stop":null,"rows_read":51,"rows_written":0,"duration_ms":1.1882,"served_by":"WEUR","n_results":1,"d1_today_rows_read":45728,"error":null,"running_total":3532,"ratio":2.04,"stop":null}
{"run_id":"d1m-20261218T071427Z-a439","plan":"day2b","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2b-comp-XLE-2026-03","kind":"query","statement":"composition","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/composition.sql","statement_sha256":"541b797362d9b62537dae28f679bffbabfb8dafd9a8116dc34ae93d88302317b","params":["S000006410","2026-03"],"sha256":"e308a0301924571e38e60cae72486dae91e2687d421783d9a6448ff1337777d7","t_start":"2026-12-18T07:14:31.731Z","t_end":"2026-12-18T07:14:32.332Z","budget":102,"rows_in":26,"projection":54,"projection_basis":"D2b-comp-XLE-2026-06 ratio 2.0400 × rows_in 26","after_stop":null,"rows_read":53,"rows_written":0,"duration_ms":0.5895,"served_by":"WEUR","n_results":1,"d1_today_rows_read":45728,"error":null,"running_total":3585,"ratio":2.0384615384615383,"stop":null}
{"run_id":"d1m-20261218T071427Z-a439","plan":"day2b","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2b-R-ONEQ","kind":"query","statement":"resolve-size","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/resolve-size.sql","statement_sha256":"bbca6c6d54ed3dae331e38bf62805d5c760f7f8408ab37da3118546a5dcf2160","params":["S000006011",2],"sha256":"715366e52fc3c2bcdaff7c902edc29cd4a5eaadf1c3b34838745a4eb26afa6b6","t_start":"2026-12-18T07:14:32.428Z","t_end":"2026-12-18T07:14:33.011Z","budget":100,"rows_in":null,"projection":100,"projection_basis":"budget (no previous rung)","after_stop":null,"rows_read":5,"rows_written":0,"duration_ms":1.8962,"served_by":"WEUR","n_results":2,"d1_today_rows_read":45728,"error":null,"running_total":3590,"outputs":{"same":{"series_id":"S000006011","months":["2026-05","2026-02"],"holdings":[1025,1024],"rows_in":2049}},"stop":null}
{"run_id":"d1m-20261218T071427Z-a439","plan":"day2b","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2b-C3s-changes","kind":"query","statement":"changes","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes.sql","statement_sha256":"933ce915c0b89b32f32c566fc92b84dd75ce5096faeee85cbe4fcdcc53ea6ce8","params":["S000006011","2026-05","2026-02",20001,20000,40001,40000],"sha256":"3c86b78f57275cc2a46f9c6862ce06a21e7da6baf6d79ea6751da3dd25a6e8f4","t_start":"2026-12-18T07:14:33.160Z","t_end":"2026-12-18T07:14:33.882Z","budget":150000,"rows_in":2049,"projection":73524,"projection_basis":"C3-changes ratio 35.8828 (the stopped rung; after_stop) × rows_in 2049","after_stop":{"step":"C3-changes","reason":"DML-1217-4 / DAY2 Control item 3c: one same-size Changes rung (1,000–1,500 holdings per month, as EEM) to tell a data-driven from a size-driven ratio rise; projection from the stopped rung’s ratio 35.88"},"rows_read":119192,"rows_written":0,"duration_ms":64.7501,"served_by":"WEUR","n_results":121,"d1_today_rows_read":45728,"error":null,"running_total":122782,"ratio":58.17081503172279,"stop":"ratio 58.1708 rose > 1.5× from C3-changes (35.8828)"}
```

Attempts lines 24–30 (verbatim):
```jsonl
{"run_id":"d1m-20261218T071427Z-a439","step":"D2b-comp-EEM-2025-11","t":"2026-12-18T07:14:28.367Z","sha256":"5d66dc52bbff7acb1e53c6ff8231f48ec84466cfdd67ed45b0d9d0f44feaec71"}
{"run_id":"d1m-20261218T071427Z-a439","step":"D2b-comp-c2-2026-06","t":"2026-12-18T07:14:29.472Z","sha256":"cde184e499f70b6b6c4fdde1a37775484dceae42aa2c180123771357d7a7e8a7"}
{"run_id":"d1m-20261218T071427Z-a439","step":"D2b-comp-c2-2026-03","t":"2026-12-18T07:14:30.226Z","sha256":"4974fc58cab8dc40c3e8a46314a401e84413981ad84232d8ab5695336b68dbd5"}
{"run_id":"d1m-20261218T071427Z-a439","step":"D2b-comp-XLE-2026-06","t":"2026-12-18T07:14:31.024Z","sha256":"c63dcee1e28b3708656c42fbadd694fd69fcf49397a0b235b02e0c5d048d0821"}
{"run_id":"d1m-20261218T071427Z-a439","step":"D2b-comp-XLE-2026-03","t":"2026-12-18T07:14:31.731Z","sha256":"e308a0301924571e38e60cae72486dae91e2687d421783d9a6448ff1337777d7"}
{"run_id":"d1m-20261218T071427Z-a439","step":"D2b-R-ONEQ","t":"2026-12-18T07:14:32.428Z","sha256":"715366e52fc3c2bcdaff7c902edc29cd4a5eaadf1c3b34838745a4eb26afa6b6"}
{"run_id":"d1m-20261218T071427Z-a439","step":"D2b-C3s-changes","t":"2026-12-18T07:14:33.160Z","sha256":"3c86b78f57275cc2a46f9c6862ce06a21e7da6baf6d79ea6751da3dd25a6e8f4"}
```

Tool console output (verbatim):
```text
d1m d1m-20261218T071427Z-a439: plan day2b, ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger, wrangler 4.96.0
→ D2b-comp-EEM-2025-11  query composition  sha256 5d66dc52bbff7acb…  projection 2490 (D2-comp-EEM-2026-02 ratio 2.0008 × rows_in 1244)  budget 2538
  D2b-comp-EEM-2025-11: rows_read 2489 rows_written 0 duration 7.141 ms running total 2489 ratio 2.0008
→ D2b-comp-c2-2026-06  query composition  sha256 cde184e499f70b6b…  projection 497 (D2b-comp-EEM-2025-11 ratio 2.0008 × rows_in 248)  budget 546
  D2b-comp-c2-2026-06: rows_read 497 rows_written 0 duration 3.2607 ms running total 2986 ratio 2.0040
→ D2b-comp-c2-2026-03  query composition  sha256 4974fc58cab8dc40…  projection 495 (D2b-comp-c2-2026-06 ratio 2.0040 × rows_in 247)  budget 544
  D2b-comp-c2-2026-03: rows_read 495 rows_written 0 duration 2.3876 ms running total 3481 ratio 2.0040
→ D2b-comp-XLE-2026-06  query composition  sha256 c63dcee1e28b3708…  projection 51 (D2b-comp-c2-2026-03 ratio 2.0040 × rows_in 25)  budget 100
  D2b-comp-XLE-2026-06: rows_read 51 rows_written 0 duration 1.1882 ms running total 3532 ratio 2.0400
→ D2b-comp-XLE-2026-03  query composition  sha256 e308a0301924571e…  projection 54 (D2b-comp-XLE-2026-06 ratio 2.0400 × rows_in 26)  budget 102
  D2b-comp-XLE-2026-03: rows_read 53 rows_written 0 duration 0.5895 ms running total 3585 ratio 2.0385
→ D2b-R-ONEQ  query resolve-size  sha256 715366e52fc3c2bc…  projection 100 (budget (no previous rung))  budget 100
  D2b-R-ONEQ: rows_read 5 rows_written 0 duration 1.8962 ms running total 3590
→ D2b-C3s-changes  query changes  sha256 3c86b78f57275cc2…  projection 73524 (C3-changes ratio 35.8828 (the stopped rung; after_stop) × rows_in 2049)  budget 150000
  D2b-C3s-changes: rows_read 119192 rows_written 0 duration 64.7501 ms running total 122782 ratio 58.1708
STOP: D2b-C3s-changes: ratio 58.1708 rose > 1.5× from C3-changes (35.8828)
```

## 11. Rules kept
- One tool run, not repeated. Read-only D1, only through `tools/d1-measure`: 7 calls, 122,782 rows read, 0 written.
- No HTTP to D1-backed routes. No commit, push, code or plan edit, switch flip, deploy or `docs/` change.
- No secrets or `.env*` read. No Status/board/Tower/LANE_OPENER/Main Lane record touched. No subagents. No in-session question asked while holding the lease.
- Wrote only this report. The tool itself wrote its ledger, attempts, summary and `out/` files under `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`, outside the repo.
