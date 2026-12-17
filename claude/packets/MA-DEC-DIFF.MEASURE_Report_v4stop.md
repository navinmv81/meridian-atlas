STOPPED AT GATE: d1m stop — C3-changes: ratio 35.8828 rose > 1.5× from C2-changes (21.1879); 121,378 rows read, 0 written; C3 overlap/compare-fund/compare-pair not run
# MA-DEC-DIFF.MEASURE — Report (Control v4, day 1, Thu 17 Dec 2026)

```text
PACKET:     MA-DEC-DIFF.MEASURE · Control v4 (sha256 fb18c235…3f53) · Task v4 (sha256 68d4465d…fdf4a)
EXECUTED BY: Independent Ops/Tech-Ops measurer — interactive Claude Code, LANE_OPENER_v4 (sha256 fc17f98b…b707)
DISPATCH RUN: r-20261217T071731Z-90a9 (begin 07:17:31Z)
TOOL RUN:   d1m-20261217T071748Z-0caf · 07:17:48.998Z → 07:18:05.316Z · exit code 3 (tool stop)
OUTCOME:    Tool stopped on its own surprise rule at C3-changes. Not re-run (Control item 2).
```

## 1. Preconditions (Control "What" 1)
| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD / `ls-remote origin refs/heads/December-2026` | `1f5e51843d452adc94b14b9e4be0b0b7854065c2` / same — equal to `1f5e518` |
| `tools/d1-measure/plans/day1.json` sha256 | `e210d82f5c16974bf23f7dbc68ae655bdb1efcceddf8784d868eff2811037c56` — matches Control |
| `npx wrangler whoami` (no D1) | logged in (OAuth), `d1 (write)` and `workers_scripts (write)` scopes present. Wrangler warned that `account:read` and `secrets_store:write` scopes are missing; neither is used by this run. Not logged out → proceed. |
| Window | 07:17Z, inside 07:10–11:30Z |
| `NODE_ENV`, `D1M_TEST_*` in env | none set (checked with `env`, and `unset NODE_ENV` before the run) |

## 2. MV-1 and MV-2 facts
- **MV-1:** `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b` set in the run shell. The run's first line (`d1m d1m-20261217T071748Z-0caf: plan day1, ledger …, wrangler 11.11.0`) does **not** print `TEST HOOKS`. Summary: `"test_hooks": []`, `"node_env": null`; every ledger line carries the same. Readings are valid.
- **MV-2:** wrangler's version is **4.96.0** (`npm_config_offline=true npx --no -- wrangler --version`, run in `App/ETF Refresh`). The ledger/summary field `wrangler_version: "11.11.0"` is npm's version, not wrangler's — not cited as wrangler's.
- **MV-3:** `--ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`, exactly the plan's string. Directory did not exist before; the tool created it (outside the repo). Files: `ledger.jsonl` (21 records), `attempts.jsonl` (21), `summary-d1m-20261217T071748Z-0caf.json`, `out/` (29 files).

## 3. Rows spent
- **Tool running total: 121,378 rows read, 0 rows written** (planned maximum 739,750; day cap 1,000,000).
- `d1-today` account rows read, taken by the tool before the run: **45,727** (threshold 2.5M). Account total after the run ≈ 45,727 + 121,378 ≈ **167k** (estimate; not re-read — no further D1 access allowed).
- Largest single call: C3-changes, 88,810 rows (projection 52,440; step budget 150,000).

## 4. M0 (EXPLAIN QUERY PLAN, 0 rows)
All 8 shipped explains ran at 0 rows read. Every one: `m_s1: []`, `baseline_diffs: 0` (tree matches the plan's baseline). Tree sha256 per statement (C1 and C3 identical): changes `0ec4d08a…2b72529`, overlap `32f04031…fa5f`, compare-fund `178b23b4…6b3`, compare-pair `5fe90002…9492`. Served by WEUR.

## 5. R0 pick and resolved months
| Step | Rows read | Output |
|---|---:|---|
| R0 (r0-pick) | 744 | **C2 = `S000004308`, months 2026-06 / 2026-03, holdings 248 / 247, rows_in 495** |
| R-XLE | 4 | `S000006410` (XLE, C1): 2026-06 / 2026-03 |
| R-EEM | 4 | `S000004266` (EEM, C3): 2026-02 / 2025-11 |
| R-c2 | 4 | `S000004308` served months: 2026-06 / 2026-03 (agrees with R0) |

R0's raw rows (≈ day-2 candidate list) are in `out/R0.json` in the ledger directory (outside the repo).

## 6. Ratio per statement per rung (rows_read ÷ rows_in)
| Statement | C1 (XLE) rows_in → read → ratio | C2 (S000004308) | C3 (EEM) | C2/C1 | C3/C2 |
|---|---|---|---|---:|---:|
| changes | 51 → 1,002 → **19.65** | 495 → 10,488 → **21.19** | 2,475 → 88,810 → **35.88** | 1.08× | **1.69× (STOP)** |
| overlap | 51 → 1,042 → **20.43** | 495 → 11,328 → **22.88** | not run | 1.12× | — |
| compare-fund | 25 → 335 → **13.40** | 248 → 3,249 → **13.10** | not run | 0.98× | — |
| compare-pair | 51 → 357 → **7.00** | 495 → 4,011 → **8.10** | not run | 1.16× | — |

Projections before each C2 step (from C1 ratios) were within 4–16% of the measured figure. The C3-changes projection (52,440) was 41% under the measured 88,810.

Shape of the Changes jump (measurer's arithmetic, not a tool output): C1→C2 rows grow as rows_in^1.03; C2→C3 as rows_in^1.33. 88,810 is far below the plan's quadratic alarm ½(a+b)² ≈ 3.06M, so this is not a full cross-join. One point cannot say whether the rise is size-driven or EEM-specific (e.g. duplicate / NULL / '000000000' CUSIP keys raising |pairs|); the per-step `n_results` was 1 at C3-changes vs 31 at C2.

## 7. Verdict per statement
- **changes — stopped (super-linear signal at C3).** Linear C1→C2; ratio rose 1.69× at C3, above the tool's 1.5× rule.
- **overlap — stopped (C3 not reached).** Linear through C2 (×1.12).
- **compare-fund — stopped (C3 not reached).** Linear through C2 (×0.98).
- **compare-pair — stopped (C3 not reached).** Linear through C2 (×1.16).

## 8. Day-2 (Mon 21) and Exposure inputs
Measured inputs available for day 2:
- C2 = `S000004308` (rows_in 495 / 248 fund). C3 = EEM `S000004266` 2026-02 / 2025-11 (rows_in 2,475).
- Ratios: changes 19.65 / 21.19 / **35.88**; overlap 20.43 / 22.88; compare-fund 13.40 / 13.10; compare-pair 7.00 / 8.10.
- C3 for overlap, compare-fund and compare-pair is **unmeasured**. Day 2 cannot project C4 for those three from a C3 ratio; C3 must be run first (a Main Lane decision — this run cannot re-run it).

Projections for C4 / C5 Changes (measurer's arithmetic, unmeasured, for Main Lane only):
| Rung | rows_in (a+b) | at C3 ratio 35.88 (linear) | at rows_in^1.33 from C3 |
|---|---:|---:|---:|
| C4 (≈ 5k pick) | ≈ 5,000 | ≈ 179k | ≈ 226k |
| C5 (BND ≈ 17.5k/month) | ≈ 35,000 | ≈ 1.26M | ≈ 3.0M |

**C5-changes at either rate exceeds the 1.0M day cap and the 500k `DIFF_DAILY_ROWS_BUDGET`.** C3→C5 is also > 10×, so the tool's step rule would need intermediate rungs. Exposure (E): no input measured today (not in plan); no Exposure figure can be derived from this run.

## 9. Proposed placeholder values (MC-4) — *proposal, set by a later build*
Current (`App/ETF Refresh/src/index.js` at `1f5e518`): `DIFF_MAX_ROWS` 20,000; `DIFF_MAX_PAIRS` 40,000; `DIFF_DAILY_ROWS_BUDGET` 500,000; `DIFF_CLAIM_RESERVE` 100,000; `DIFF_DAILY_CALL_CAP` 250; `DIFF_MIN_CHARGE` 2,000.

MC-4 says: reserve = 2 × worst call, never above budget ÷ 2 (= 250,000); if that cannot hold, lower `DIFF_MAX_ROWS`. The measured worst call today is 88,810 (2 × = 177,620 ≤ 250,000), but the worst call **at the current `DIFF_MAX_ROWS` (a+b up to 40,000)** is projected at 1.4M–3.0M+ for Changes, so MC-4 cannot hold at 20,000.

- **`DIFF_MAX_ROWS` — proposal: 1,500** (a+b ≤ 3,000). Projected worst Changes ≈ 108k (linear) – 115k (^1.33). Note: this excludes most large funds (BND, and any fund over 1,500 holdings) from Changes/Overlap/Compare — a product decision for the Main Lane / Founder. Alternative: keep a higher cap only after a statement change removes the C3 rise.
- **`DIFF_CLAIM_RESERVE` — proposal: 240,000** (≈ 2 × 115k + Compare-pair too_large cost below; ≤ 250,000).
- **`DIFF_MAX_PAIRS` — proposal: 3,000** (= a+b cap). Compare-pair too_large cost ≈ a + b + DIFF_MAX_PAIRS + 1 ≈ 6,001, inside the reserve. At today's 40,000 that cost alone would be ≈ 43k + a + b.
- **`DIFF_MIN_CHARGE` — proposal: keep 2,000.** Smallest measured calls: 335 (C1-compare-fund) to 1,042 (C1-overlap); 2,000 stays a floor above every C1 call.
- **`DIFF_DAILY_CALL_CAP` — proposal: keep 250** (= 500,000 ÷ 2,000). Meter writes ≤ 2 × 250 + 1 = 501/day, far below the 100k write limit.

Confidence: low. These rest on one super-linear point for one statement and no C3 for the other three. They should be re-derived after overlap/compare C3 are measured.

## 10. Rules kept
Read-only D1 through the tool only; one tool run; no re-run. Repo writes: this report only. No commit, code/plan edit, switch flip, deploy, `docs/`, route HTTP, secrets, `.env*`, Status/board/Tower/LANE_OPENER/Main Lane records, or subagents. No question asked while holding the lease.

## Appendix A — tool summary JSON (copied verbatim)
```json
{
  "run_id": "d1m-20261217T071748Z-0caf",
  "plan": "day1",
  "plan_sha256": "e210d82f5c16974bf23f7dbc68ae655bdb1efcceddf8784d868eff2811037c56",
  "ledger": "/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger",
  "test_hooks": [],
  "node_env": null,
  "wrangler_version": "11.11.0",
  "started": "2026-12-17T07:17:48.998Z",
  "status": "stopped",
  "stop_reason": "C3-changes: ratio 35.8828 rose > 1.5× from C2-changes (21.1879)",
  "steps": [
    {
      "step": "M0-C1-changes",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "running_total": 0,
      "outputs": null,
      "stop": null
    },
    {
      "step": "M0-C1-overlap",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "running_total": 0,
      "outputs": null,
      "stop": null
    },
    {
      "step": "M0-C1-compare-fund",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "running_total": 0,
      "outputs": null,
      "stop": null
    },
    {
      "step": "M0-C1-compare-pair",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "running_total": 0,
      "outputs": null,
      "stop": null
    },
    {
      "step": "M0-C3-changes",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "running_total": 0,
      "outputs": null,
      "stop": null
    },
    {
      "step": "M0-C3-overlap",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "running_total": 0,
      "outputs": null,
      "stop": null
    },
    {
      "step": "M0-C3-compare-fund",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "running_total": 0,
      "outputs": null,
      "stop": null
    },
    {
      "step": "M0-C3-compare-pair",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "running_total": 0,
      "outputs": null,
      "stop": null
    },
    {
      "step": "R0",
      "rows_read": 744,
      "rows_written": 0,
      "projection": 1600,
      "ratio": null,
      "running_total": 744,
      "outputs": {
        "c2": {
          "series_id": "S000004308",
          "months": [
            "2026-06",
            "2026-03"
          ],
          "holdings": [
            248,
            247
          ],
          "rows_in": 495
        }
      },
      "stop": null
    },
    {
      "step": "R-XLE",
      "rows_read": 4,
      "rows_written": 0,
      "projection": 50,
      "ratio": null,
      "running_total": 748,
      "outputs": {
        "XLE": {
          "months": [
            "2026-06",
            "2026-03"
          ]
        }
      },
      "stop": null
    },
    {
      "step": "R-EEM",
      "rows_read": 4,
      "rows_written": 0,
      "projection": 50,
      "ratio": null,
      "running_total": 752,
      "outputs": {
        "EEM": {
          "months": [
            "2026-02",
            "2025-11"
          ]
        }
      },
      "stop": null
    },
    {
      "step": "R-c2",
      "rows_read": 4,
      "rows_written": 0,
      "projection": 50,
      "ratio": null,
      "running_total": 756,
      "outputs": {
        "c2served": {
          "months": [
            "2026-06",
            "2026-03"
          ]
        }
      },
      "stop": null
    },
    {
      "step": "C1-changes",
      "rows_read": 1002,
      "rows_written": 0,
      "projection": 3000,
      "ratio": 19.647058823529413,
      "running_total": 1758,
      "outputs": null,
      "stop": null
    },
    {
      "step": "C1-overlap",
      "rows_read": 1042,
      "rows_written": 0,
      "projection": 3000,
      "ratio": 20.431372549019606,
      "running_total": 2800,
      "outputs": null,
      "stop": null
    },
    {
      "step": "C1-compare-fund",
      "rows_read": 335,
      "rows_written": 0,
      "projection": 3000,
      "ratio": 13.4,
      "running_total": 3135,
      "outputs": null,
      "stop": null
    },
    {
      "step": "C1-compare-pair",
      "rows_read": 357,
      "rows_written": 0,
      "projection": 3000,
      "ratio": 7,
      "running_total": 3492,
      "outputs": null,
      "stop": null
    },
    {
      "step": "C2-changes",
      "rows_read": 10488,
      "rows_written": 0,
      "projection": 9726,
      "ratio": 21.187878787878788,
      "running_total": 13980,
      "outputs": null,
      "stop": null
    },
    {
      "step": "C2-overlap",
      "rows_read": 11328,
      "rows_written": 0,
      "projection": 10114,
      "ratio": 22.884848484848487,
      "running_total": 25308,
      "outputs": null,
      "stop": null
    },
    {
      "step": "C2-compare-fund",
      "rows_read": 3249,
      "rows_written": 0,
      "projection": 3324,
      "ratio": 13.100806451612904,
      "running_total": 28557,
      "outputs": null,
      "stop": null
    },
    {
      "step": "C2-compare-pair",
      "rows_read": 4011,
      "rows_written": 0,
      "projection": 3465,
      "ratio": 8.103030303030303,
      "running_total": 32568,
      "outputs": null,
      "stop": null
    },
    {
      "step": "C3-changes",
      "rows_read": 88810,
      "rows_written": 0,
      "projection": 52440,
      "ratio": 35.882828282828285,
      "running_total": 121378,
      "outputs": null,
      "stop": "ratio 35.8828 rose > 1.5× from C2-changes (21.1879)"
    }
  ],
  "values": {
    "input": {},
    "c2": {
      "series_id": "S000004308",
      "months": [
        "2026-06",
        "2026-03"
      ],
      "holdings": [
        248,
        247
      ],
      "rows_in": 495
    },
    "XLE": {
      "months": [
        "2026-06",
        "2026-03"
      ]
    },
    "EEM": {
      "months": [
        "2026-02",
        "2025-11"
      ]
    },
    "c2served": {
      "months": [
        "2026-06",
        "2026-03"
      ]
    }
  },
  "ledger_records": 21,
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
    ]
  },
  "ended": "2026-12-17T07:18:05.316Z"
}

```

## Appendix B — ledger lines (`ledger.jsonl`, 21 records, copied verbatim)
```jsonl
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"M0-C1-changes","kind":"explain","statement":"changes","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes.sql","statement_sha256":"933ce915c0b89b32f32c566fc92b84dd75ce5096faeee85cbe4fcdcc53ea6ce8","params":["S000006410","2026-06","2026-03",20001,20000,40001,40000],"sha256":"4182548806befe70515c955faefffea4827fad73591722d6a4b562c7e259ccb1","t_start":"2026-12-17T07:17:49.430Z","t_end":"2026-12-17T07:17:50.330Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","rows_read":0,"rows_written":0,"duration_ms":1.3218,"served_by":"WEUR","n_results":84,"d1_today_rows_read":45727,"error":null,"running_total":0,"tree_sha256":"0ec4d08af50c285c0047d33f33c73692d11c425adc254410ebe67ec565b72529","m_s1":[],"baseline_diffs":0,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"M0-C1-overlap","kind":"explain","statement":"overlap","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/overlap.sql","statement_sha256":"df01f12a0a39585c1fb6237e6f0e4a8d0df77f79ebe40e43664596c8cd24fd72","params":["S000006410","2026-06","S000006410","2026-03",20001,20000,40001,40000],"sha256":"cefb93b2c9514a6c1d6ce2f8883fda253b960ed32db29f5609f3e2198a1d8c6f","t_start":"2026-12-17T07:17:50.430Z","t_end":"2026-12-17T07:17:51.080Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","rows_read":0,"rows_written":0,"duration_ms":2.8533,"served_by":"WEUR","n_results":90,"d1_today_rows_read":45727,"error":null,"running_total":0,"tree_sha256":"32f0403164c3fc7ef07034bb854aeb3a6555a83e9e9770317696daa61ce8fa5f","m_s1":[],"baseline_diffs":0,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"M0-C1-compare-fund","kind":"explain","statement":"compare-fund","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-fund.sql","statement_sha256":"4f170d5e295aedc46cec516bde48a3fa730eaacf530f3c689eb31379f473e3f3","params":["S000006410","2026-06",20001,20000],"sha256":"b30b95f0df38e9fccc449b0a573375d34f403a1df929b879772bf7b152e45a90","t_start":"2026-12-17T07:17:51.192Z","t_end":"2026-12-17T07:17:51.795Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","rows_read":0,"rows_written":0,"duration_ms":1.1192,"served_by":"WEUR","n_results":36,"d1_today_rows_read":45727,"error":null,"running_total":0,"tree_sha256":"178b23b4fce8da9243813de77c45ce9382ee9b9798112045591ae4f7229ef6b3","m_s1":[],"baseline_diffs":0,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"M0-C1-compare-pair","kind":"explain","statement":"compare-pair","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-pair.sql","statement_sha256":"b731bc7947fa09baa36b7cb0888cfd417ad5003b9b34026c30d62cd8a7c898a9","params":["S000006410","2026-06","S000006410","2026-03",20001,20000,40001,40000],"sha256":"92a06715d8c68c4150eac4fa0294aa876e62c45366aaa9348728dcb61c553f74","t_start":"2026-12-17T07:17:51.882Z","t_end":"2026-12-17T07:17:52.507Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","rows_read":0,"rows_written":0,"duration_ms":0.8652,"served_by":"WEUR","n_results":33,"d1_today_rows_read":45727,"error":null,"running_total":0,"tree_sha256":"5fe900021acf33ed8067853123324c91d67658d6f2c3748cad451381eede9492","m_s1":[],"baseline_diffs":0,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"M0-C3-changes","kind":"explain","statement":"changes","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes.sql","statement_sha256":"933ce915c0b89b32f32c566fc92b84dd75ce5096faeee85cbe4fcdcc53ea6ce8","params":["S000004266","2026-02","2025-11",20001,20000,40001,40000],"sha256":"9de85a93968b35754485317c5c8f2f37322a00b4239a556a27a33eed1f580b3d","t_start":"2026-12-17T07:17:52.589Z","t_end":"2026-12-17T07:17:53.281Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","rows_read":0,"rows_written":0,"duration_ms":1.3648,"served_by":"WEUR","n_results":84,"d1_today_rows_read":45727,"error":null,"running_total":0,"tree_sha256":"0ec4d08af50c285c0047d33f33c73692d11c425adc254410ebe67ec565b72529","m_s1":[],"baseline_diffs":0,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"M0-C3-overlap","kind":"explain","statement":"overlap","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/overlap.sql","statement_sha256":"df01f12a0a39585c1fb6237e6f0e4a8d0df77f79ebe40e43664596c8cd24fd72","params":["S000004266","2026-02","S000004266","2025-11",20001,20000,40001,40000],"sha256":"5d0c08f557a0b842cbf702531d82f6c5d841c1e0eb579f30c943715643c1fe1a","t_start":"2026-12-17T07:17:53.407Z","t_end":"2026-12-17T07:17:54.047Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","rows_read":0,"rows_written":0,"duration_ms":4.0799,"served_by":"WEUR","n_results":90,"d1_today_rows_read":45727,"error":null,"running_total":0,"tree_sha256":"32f0403164c3fc7ef07034bb854aeb3a6555a83e9e9770317696daa61ce8fa5f","m_s1":[],"baseline_diffs":0,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"M0-C3-compare-fund","kind":"explain","statement":"compare-fund","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-fund.sql","statement_sha256":"4f170d5e295aedc46cec516bde48a3fa730eaacf530f3c689eb31379f473e3f3","params":["S000004266","2026-02",20001,20000],"sha256":"08155878adab1ab758999f121832178d0598f234143839ff359989b1f1b46870","t_start":"2026-12-17T07:17:54.173Z","t_end":"2026-12-17T07:17:55.043Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","rows_read":0,"rows_written":0,"duration_ms":0.7142,"served_by":"WEUR","n_results":36,"d1_today_rows_read":45727,"error":null,"running_total":0,"tree_sha256":"178b23b4fce8da9243813de77c45ce9382ee9b9798112045591ae4f7229ef6b3","m_s1":[],"baseline_diffs":0,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"M0-C3-compare-pair","kind":"explain","statement":"compare-pair","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-pair.sql","statement_sha256":"b731bc7947fa09baa36b7cb0888cfd417ad5003b9b34026c30d62cd8a7c898a9","params":["S000004266","2026-02","S000004266","2025-11",20001,20000,40001,40000],"sha256":"dfecc778e7355a999c141b8dfbe50485170e2fe5b1851c09c7db7c20463928d4","t_start":"2026-12-17T07:17:55.121Z","t_end":"2026-12-17T07:17:55.781Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","rows_read":0,"rows_written":0,"duration_ms":1.0316,"served_by":"WEUR","n_results":33,"d1_today_rows_read":45727,"error":null,"running_total":0,"tree_sha256":"5fe900021acf33ed8067853123324c91d67658d6f2c3748cad451381eede9492","m_s1":[],"baseline_diffs":0,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"R0","kind":"query","statement":"r0-pick","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/r0-pick.sql","statement_sha256":"a3adc61c1c98ced010100fa918c056e8d2831d40b1cec71098fef6bc01adb010","params":[],"sha256":"911c5d64957c59a995489961c3f66bee56448babb3fa6c09b621cdbe6627c8f0","t_start":"2026-12-17T07:17:55.900Z","t_end":"2026-12-17T07:17:56.522Z","budget":1600,"rows_in":null,"projection":1600,"projection_basis":"budget (no previous rung)","rows_read":744,"rows_written":0,"duration_ms":11.6974,"served_by":"WEUR","n_results":744,"d1_today_rows_read":45727,"error":null,"running_total":744,"outputs":{"c2":{"series_id":"S000004308","months":["2026-06","2026-03"],"holdings":[248,247],"rows_in":495}},"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"R-XLE","kind":"query","statement":"resolve-months","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/resolve-months.sql","statement_sha256":"5df3eb7ea10d33d85a05e3b40a1712a535528ce5c6effa66b8f19b1ffd7078d3","params":["S000006410",2],"sha256":"e2473a864685d93934b738fe595647cb6fe99f0014164a78b673246cecd5d7d3","t_start":"2026-12-17T07:17:56.613Z","t_end":"2026-12-17T07:17:57.222Z","budget":50,"rows_in":null,"projection":50,"projection_basis":"budget (no previous rung)","rows_read":4,"rows_written":0,"duration_ms":1.0491,"served_by":"WEUR","n_results":2,"d1_today_rows_read":45727,"error":null,"running_total":748,"outputs":{"XLE":{"months":["2026-06","2026-03"]}},"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"R-EEM","kind":"query","statement":"resolve-months","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/resolve-months.sql","statement_sha256":"5df3eb7ea10d33d85a05e3b40a1712a535528ce5c6effa66b8f19b1ffd7078d3","params":["S000004266",2],"sha256":"78cafc5ba251dd8a3bb6abdd9427da1de99d101c7ecee07559ee2a56bd1e81c0","t_start":"2026-12-17T07:17:57.330Z","t_end":"2026-12-17T07:17:57.931Z","budget":50,"rows_in":null,"projection":50,"projection_basis":"budget (no previous rung)","rows_read":4,"rows_written":0,"duration_ms":0.5389,"served_by":"WEUR","n_results":2,"d1_today_rows_read":45727,"error":null,"running_total":752,"outputs":{"EEM":{"months":["2026-02","2025-11"]}},"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"R-c2","kind":"query","statement":"resolve-months","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/resolve-months.sql","statement_sha256":"5df3eb7ea10d33d85a05e3b40a1712a535528ce5c6effa66b8f19b1ffd7078d3","params":["S000004308",2],"sha256":"710ab342f6e75ae8fef1b48513a4c6cfed6f0f6f0f4fe86f1fe75b1f7b9a2017","t_start":"2026-12-17T07:17:57.991Z","t_end":"2026-12-17T07:17:58.626Z","budget":50,"rows_in":null,"projection":50,"projection_basis":"budget (no previous rung)","rows_read":4,"rows_written":0,"duration_ms":0.5554,"served_by":"WEUR","n_results":2,"d1_today_rows_read":45727,"error":null,"running_total":756,"outputs":{"c2served":{"months":["2026-06","2026-03"]}},"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"C1-changes","kind":"query","statement":"changes","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes.sql","statement_sha256":"933ce915c0b89b32f32c566fc92b84dd75ce5096faeee85cbe4fcdcc53ea6ce8","params":["S000006410","2026-06","2026-03",20001,20000,40001,40000],"sha256":"bbc5474e180788e599ba8120be111094fa160dba5755cbf22c10fbe43e244ef6","t_start":"2026-12-17T07:17:58.718Z","t_end":"2026-12-17T07:17:59.343Z","budget":3000,"rows_in":51,"projection":3000,"projection_basis":"budget (no previous rung)","rows_read":1002,"rows_written":0,"duration_ms":4.1682,"served_by":"WEUR","n_results":22,"d1_today_rows_read":45727,"error":null,"running_total":1758,"ratio":19.647058823529413,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"C1-overlap","kind":"query","statement":"overlap","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/overlap.sql","statement_sha256":"df01f12a0a39585c1fb6237e6f0e4a8d0df77f79ebe40e43664596c8cd24fd72","params":["S000006410","2026-06","S000006410","2026-03",20001,20000,40001,40000],"sha256":"bd5111ff05c318e8f7e4a1d51d73a1ab952734e0d95ae4da81a6cfd6620dc65a","t_start":"2026-12-17T07:17:59.425Z","t_end":"2026-12-17T07:18:00.048Z","budget":3000,"rows_in":51,"projection":3000,"projection_basis":"budget (no previous rung)","rows_read":1042,"rows_written":0,"duration_ms":2.4025,"served_by":"WEUR","n_results":25,"d1_today_rows_read":45727,"error":null,"running_total":2800,"ratio":20.431372549019606,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"C1-compare-fund","kind":"query","statement":"compare-fund","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-fund.sql","statement_sha256":"4f170d5e295aedc46cec516bde48a3fa730eaacf530f3c689eb31379f473e3f3","params":["S000006410","2026-06",20001,20000],"sha256":"f6e87a7911749bc7a61d34de67bdb99969c53ab40f7db16f11f142446b77f5da","t_start":"2026-12-17T07:18:00.156Z","t_end":"2026-12-17T07:18:00.757Z","budget":3000,"rows_in":25,"projection":3000,"projection_basis":"budget (no previous rung)","rows_read":335,"rows_written":0,"duration_ms":0.9703,"served_by":"WEUR","n_results":14,"d1_today_rows_read":45727,"error":null,"running_total":3135,"ratio":13.4,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"C1-compare-pair","kind":"query","statement":"compare-pair","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-pair.sql","statement_sha256":"b731bc7947fa09baa36b7cb0888cfd417ad5003b9b34026c30d62cd8a7c898a9","params":["S000006410","2026-06","S000006410","2026-03",20001,20000,40001,40000],"sha256":"43cb2b32fa90cbc51f4931be80c68367dd66c1e9398d5e5c6aac1350967ede3c","t_start":"2026-12-17T07:18:00.884Z","t_end":"2026-12-17T07:18:01.503Z","budget":3000,"rows_in":51,"projection":3000,"projection_basis":"budget (no previous rung)","rows_read":357,"rows_written":0,"duration_ms":0.9202,"served_by":"WEUR","n_results":1,"d1_today_rows_read":45727,"error":null,"running_total":3492,"ratio":7,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"C2-changes","kind":"query","statement":"changes","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes.sql","statement_sha256":"933ce915c0b89b32f32c566fc92b84dd75ce5096faeee85cbe4fcdcc53ea6ce8","params":["S000004308","2026-06","2026-03",20001,20000,40001,40000],"sha256":"c6d97c2f0a9f5c266edd42e28bf101eaf931370048daea7ab3ec44bc65fe21a7","t_start":"2026-12-17T07:18:01.643Z","t_end":"2026-12-17T07:18:02.262Z","budget":30000,"rows_in":495,"projection":9726,"projection_basis":"C1-changes ratio 19.6471 × rows_in 495","rows_read":10488,"rows_written":0,"duration_ms":8.8959,"served_by":"WEUR","n_results":31,"d1_today_rows_read":45727,"error":null,"running_total":13980,"ratio":21.187878787878788,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"C2-overlap","kind":"query","statement":"overlap","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/overlap.sql","statement_sha256":"df01f12a0a39585c1fb6237e6f0e4a8d0df77f79ebe40e43664596c8cd24fd72","params":["S000004308","2026-06","S000004308","2026-03",20001,20000,40001,40000],"sha256":"5ff82322f65caa19af7323f03c4f2221aeccd6d0520a64c103c34b46be4563f1","t_start":"2026-12-17T07:18:02.406Z","t_end":"2026-12-17T07:18:03.067Z","budget":30000,"rows_in":495,"projection":10114,"projection_basis":"C1-overlap ratio 20.4314 × rows_in 495","rows_read":11328,"rows_written":0,"duration_ms":4.4604,"served_by":"WEUR","n_results":109,"d1_today_rows_read":45727,"error":null,"running_total":25308,"ratio":22.884848484848487,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"C2-compare-fund","kind":"query","statement":"compare-fund","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-fund.sql","statement_sha256":"4f170d5e295aedc46cec516bde48a3fa730eaacf530f3c689eb31379f473e3f3","params":["S000004308","2026-06",20001,20000],"sha256":"92e3c068fc8102c81db9117b24b9fa27fb601e6be7e6d4786e9b81cec8f04405","t_start":"2026-12-17T07:18:03.192Z","t_end":"2026-12-17T07:18:03.818Z","budget":30000,"rows_in":248,"projection":3324,"projection_basis":"C1-compare-fund ratio 13.4000 × rows_in 248","rows_read":3249,"rows_written":0,"duration_ms":1.238,"served_by":"WEUR","n_results":17,"d1_today_rows_read":45727,"error":null,"running_total":28557,"ratio":13.100806451612904,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"C2-compare-pair","kind":"query","statement":"compare-pair","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-pair.sql","statement_sha256":"b731bc7947fa09baa36b7cb0888cfd417ad5003b9b34026c30d62cd8a7c898a9","params":["S000004308","2026-06","S000004308","2026-03",20001,20000,40001,40000],"sha256":"be9f0164bb258b427c48f6a4cbcc26f4cda073611618db737ab8f81e3a3bafbf","t_start":"2026-12-17T07:18:03.888Z","t_end":"2026-12-17T07:18:04.534Z","budget":30000,"rows_in":495,"projection":3465,"projection_basis":"C1-compare-pair ratio 7.0000 × rows_in 495","rows_read":4011,"rows_written":0,"duration_ms":1.9321,"served_by":"WEUR","n_results":1,"d1_today_rows_read":45727,"error":null,"running_total":32568,"ratio":8.103030303030303,"stop":null}
{"run_id":"d1m-20261217T071748Z-0caf","plan":"day1","test_hooks":[],"node_env":null,"wrangler_version":"11.11.0","step":"C3-changes","kind":"query","statement":"changes","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes.sql","statement_sha256":"933ce915c0b89b32f32c566fc92b84dd75ce5096faeee85cbe4fcdcc53ea6ce8","params":["S000004266","2026-02","2025-11",20001,20000,40001,40000],"sha256":"418181a4488f92feccab9705e04f55c67d57518907b62531853187c4e3c4ada2","t_start":"2026-12-17T07:18:04.629Z","t_end":"2026-12-17T07:18:05.316Z","budget":150000,"rows_in":2475,"projection":52440,"projection_basis":"C2-changes ratio 21.1879 × rows_in 2475","rows_read":88810,"rows_written":0,"duration_ms":29.197,"served_by":"WEUR","n_results":1,"d1_today_rows_read":45727,"error":null,"running_total":121378,"ratio":35.882828282828285,"stop":"ratio 35.8828 rose > 1.5× from C2-changes (21.1879)"}
```

## Appendix C — console output of the run
```text
d1m d1m-20261217T071748Z-0caf: plan day1, ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger, wrangler 11.11.0
→ M0-C1-changes  explain changes  sha256 4182548806befe70…  projection 0 (budget (no previous rung))  budget 0
  M0-C1-changes: rows_read 0 rows_written 0 duration 1.3218 ms running total 0
→ M0-C1-overlap  explain overlap  sha256 cefb93b2c9514a6c…  projection 0 (budget (no previous rung))  budget 0
  M0-C1-overlap: rows_read 0 rows_written 0 duration 2.8533 ms running total 0
→ M0-C1-compare-fund  explain compare-fund  sha256 b30b95f0df38e9fc…  projection 0 (budget (no previous rung))  budget 0
  M0-C1-compare-fund: rows_read 0 rows_written 0 duration 1.1192 ms running total 0
→ M0-C1-compare-pair  explain compare-pair  sha256 92a06715d8c68c41…  projection 0 (budget (no previous rung))  budget 0
  M0-C1-compare-pair: rows_read 0 rows_written 0 duration 0.8652 ms running total 0
→ M0-C3-changes  explain changes  sha256 9de85a93968b3575…  projection 0 (budget (no previous rung))  budget 0
  M0-C3-changes: rows_read 0 rows_written 0 duration 1.3648 ms running total 0
→ M0-C3-overlap  explain overlap  sha256 5d0c08f557a0b842…  projection 0 (budget (no previous rung))  budget 0
  M0-C3-overlap: rows_read 0 rows_written 0 duration 4.0799 ms running total 0
→ M0-C3-compare-fund  explain compare-fund  sha256 08155878adab1ab7…  projection 0 (budget (no previous rung))  budget 0
  M0-C3-compare-fund: rows_read 0 rows_written 0 duration 0.7142 ms running total 0
→ M0-C3-compare-pair  explain compare-pair  sha256 dfecc778e7355a99…  projection 0 (budget (no previous rung))  budget 0
  M0-C3-compare-pair: rows_read 0 rows_written 0 duration 1.0316 ms running total 0
→ R0  query r0-pick  sha256 911c5d64957c59a9…  projection 1600 (budget (no previous rung))  budget 1600
  R0: rows_read 744 rows_written 0 duration 11.6974 ms running total 744
→ R-XLE  query resolve-months  sha256 e2473a864685d939…  projection 50 (budget (no previous rung))  budget 50
  R-XLE: rows_read 4 rows_written 0 duration 1.0491 ms running total 748
→ R-EEM  query resolve-months  sha256 78cafc5ba251dd8a…  projection 50 (budget (no previous rung))  budget 50
  R-EEM: rows_read 4 rows_written 0 duration 0.5389 ms running total 752
→ R-c2  query resolve-months  sha256 710ab342f6e75ae8…  projection 50 (budget (no previous rung))  budget 50
  R-c2: rows_read 4 rows_written 0 duration 0.5554 ms running total 756
→ C1-changes  query changes  sha256 bbc5474e180788e5…  projection 3000 (budget (no previous rung))  budget 3000
  C1-changes: rows_read 1002 rows_written 0 duration 4.1682 ms running total 1758 ratio 19.6471
→ C1-overlap  query overlap  sha256 bd5111ff05c318e8…  projection 3000 (budget (no previous rung))  budget 3000
  C1-overlap: rows_read 1042 rows_written 0 duration 2.4025 ms running total 2800 ratio 20.4314
→ C1-compare-fund  query compare-fund  sha256 f6e87a7911749bc7…  projection 3000 (budget (no previous rung))  budget 3000
  C1-compare-fund: rows_read 335 rows_written 0 duration 0.9703 ms running total 3135 ratio 13.4000
→ C1-compare-pair  query compare-pair  sha256 43cb2b32fa90cbc5…  projection 3000 (budget (no previous rung))  budget 3000
  C1-compare-pair: rows_read 357 rows_written 0 duration 0.9202 ms running total 3492 ratio 7.0000
→ C2-changes  query changes  sha256 c6d97c2f0a9f5c26…  projection 9726 (C1-changes ratio 19.6471 × rows_in 495)  budget 30000
  C2-changes: rows_read 10488 rows_written 0 duration 8.8959 ms running total 13980 ratio 21.1879
→ C2-overlap  query overlap  sha256 5ff82322f65caa19…  projection 10114 (C1-overlap ratio 20.4314 × rows_in 495)  budget 30000
  C2-overlap: rows_read 11328 rows_written 0 duration 4.4604 ms running total 25308 ratio 22.8848
→ C2-compare-fund  query compare-fund  sha256 92e3c068fc8102c8…  projection 3324 (C1-compare-fund ratio 13.4000 × rows_in 248)  budget 30000
  C2-compare-fund: rows_read 3249 rows_written 0 duration 1.238 ms running total 28557 ratio 13.1008
→ C2-compare-pair  query compare-pair  sha256 be9f0164bb258b42…  projection 3465 (C1-compare-pair ratio 7.0000 × rows_in 495)  budget 30000
  C2-compare-pair: rows_read 4011 rows_written 0 duration 1.9321 ms running total 32568 ratio 8.1030
→ C3-changes  query changes  sha256 418181a4488f92fe…  projection 52440 (C2-changes ratio 21.1879 × rows_in 2475)  budget 150000
  C3-changes: rows_read 88810 rows_written 0 duration 29.197 ms running total 121378 ratio 35.8828
STOP: C3-changes: ratio 35.8828 rose > 1.5× from C2-changes (21.1879)
exit=3
```
