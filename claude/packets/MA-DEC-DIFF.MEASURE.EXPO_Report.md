STOPPED AT GATE: E-R-SPY pick stop (designed safe stop, last step) — SPY C0000884394 has only one served month (2026-09, 504 holdings), so E-changes-pairs-SPY did not run; all 15 other steps completed

# MA-DEC-DIFF.MEASURE.EXPO — Report (Control v1, Task v1)

```text
RUN:        dispatcher run r-20261218T125423Z-ac70 · tool run d1m-20261218T125440Z-b714
EXECUTED BY: Independent Ops/Tech-Ops measurer (interactive Claude Code, LANE_OPENER_v4)
WINDOW:     Fri 18 Dec 2026, 12:54:40Z → 12:54:53Z (inside the 17:30Z window)
BASE:       December-2026 HEAD = origin = 7f649e78867dc99b1e3260084c744bea2daaee26
PLAN:       tools/d1-measure/plans/expo.json sha256 27d7468ec97888fc8955e1f23f8b273a80df2537dfff7bcbafe0c56e0acae0b8 (matches Control C-1)
EXIT:       tool exit 3 (stopped) · run once, not re-run
WRITES:     this report only. No commit, no code/plan edit, no D1 writes (rows_written 0 on every step), no deploy, no HTTP to D1 routes.
```

## 1. Outcome in one line
Rows read this run: **28,765** (running total 206,333 → **235,098**; planned maximum 159,100). Every pairs count measured is **under the 1,400 cap**. SPY Changes could not be measured: SPY has only one served month. E0 by ticker `NVDA` found **0 rows**, so E1′ (term NVDA) had no hits and did **not** measure the tcn/cand/tr part.

## 2. Preconditions (Control "What" 1) and MV-5
| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| HEAD = origin | `7f649e7…` both (`git rev-parse HEAD`, `git ls-remote origin refs/heads/December-2026`) |
| Plan sha256 | `27d7468e…e0b8` — matches |
| Ledger before run | `ledger.jsonl` sha256 `f94a21fbceb65e2197733ee98b8f87934b1a4a91a3bbc447c014b0bccfaf40e0`, **39 lines** — matches MV-5 |
| `CLOUDFLARE_ACCOUNT_ID` | exported `ea36070477560935a68ad9110a2fd40b` |
| `NODE_ENV` / `D1M_TEST_*` | unset / none (0 vars) |
| `npx wrangler whoami` | logged in (wrangler 4.96.0; `d1 (write)` scope present, used read-only) |
| Summary `test_hooks` / `node_env` | `[]` / `null` — run is valid |
| Ledger after run | sha256 `e1fcf14c2ab171e960f687dd93e07cfeee24a85a826d301c9dae1647536f97a8`, **54 lines** (15 new, one per step) |

## 3. Pairs counts against the 1,400 cap (`DIFF_MAX_PAIRS`, SWITCHON.REVIEW F-1)
| Statement · fund(s) · months | pairs | vs 1,400 | rows_fit / pairs_fit | rows_read (budget) | zero_weight_pairs |
|---|---:|---|---|---:|---:|
| Changes · IVV S000004310 · 2026-03 / 2025-12 | **1,260** | **under** (headroom 140, 90.0 % of cap) | 1 / 1 | 7,559 (23,000) | 55 |
| Changes · VOO S000002839 · 2026-03 / 2025-12 | **738** | **under** (headroom 662) | 1 / 1 | 6,658 (23,000) | 208 |
| Changes · SPY C0000884394 | **not measured** | — | — | — (step not run) | — |
| Overlap · IVV vs VOO · 2026-03 | **692** | **under** (headroom 708) | 1 / 1 | 6,500 (22,000) | 0 |
| Compare-pair · IVV vs VOO · 2026-03 | **692** | **under** (headroom 708) | 1 / 1 | 6,500 (8,000) | 0 |

`name_pairs` and `blank_cusip_pairs` are 0 in all four counts.

**SPY:** `E-R-SPY` (resolve-size, `C0000884394`, limit 2) returned **one row only**: `2026-09`, `holdings_count` 504. The pick needs two served months in [400, 700], so the tool stopped before `E-changes-pairs-SPY`, as designed (it was the last step; nothing else was skipped). SPY therefore has no previous served month for Changes to diff against today; its Changes pairs count cannot exist until a second month is served.

For the Main Lane's F-1 decision: at 1,400, IVV and VOO Changes and IVV-vs-VOO Overlap/Compare all pass on these months. IVV Changes is the closest, at 90 % of the cap.

## 4. Exposure first rungs
**M0 (explains), all with `m_s1: []` — no M-S1 hit at any node, including `E-M0-E1` (MV-3: nothing to record).**
- `E-M0-E0-ticker`: `SEARCH fund_holdings_monthly USING INDEX idx_holdings_security (security_ticker=?)` — as expected.
- `E-M0-E0-name`: `SEARCH … USING INDEX idx_holdings_security_name (<expr>=?)` — the expression index, as expected.
- `E-M0-E1p`: `lm` is `SEARCH s USING INDEX idx_snapshot_series (series_id=?)`; `hit` seeks `idx_holdings_series_month`; tk/tn/tc/cand use covering indexes; `tr` seeks by rowid.
- `E-M0-E1` (the shipped EXPOSURE_STOCK_SQL, explain only): same tree except `lm` is `SCAN s USING INDEX idx_snapshot_series` (all series).
- The three pairs explains use `idx_holdings_series_month` for both sides, then automatic covering indexes; no `SCAN fund_holdings_monthly`.

**E0 sizes (lower bound of |tc|):**
| Step | rows (n) | distinct cusips | rows_read |
|---|---:|---:|---:|
| `E-E0-ticker-NVDA` (`security_ticker = 'NVDA'`, all months) | **0** | **0** | 0 |
| `E-E0-name-APPLE` (`UPPER(TRIM(security_name)) = 'APPLE INC'`) | **1,012** | **54** | 1,013 |

**E1′ (`E-E1p-NVDA-IVV`, lm = IVV only, term NVDA / `%NVDA%`):** rows_read **533**, result one `a` row with `fund_count` 0 — **no hit rows**, so no `r` or `t` rows. No ratio is defined (no `rows_in` on this step).

What this does and does not show:
- 533 reads for IVV's whole newest month (507 holdings in 2026-03; its newest served month may differ) means the `hit` scan cost about **1.05 reads per holding row** plus a small lm/etf_master overhead, with zero hits.
- Because `hit` was empty, `tk`/`tn`/`tc` were empty and **tcn / cand / tr read nothing**. E1′ therefore did **not** isolate the tcn/cand/tr cost it was meant to isolate. The cause is the term: no row carries `security_ticker = 'NVDA'`, and `%NVDA%` matches no security name in IVV (the name is presumably "NVIDIA CORP").

## 5. Proposed E1 budget for Mon 21 — *proposal*
*Proposal only; the Main Lane sets the plan.*

1. **Term.** Use a term that has hits. `APPLE INC` is measured: 1,012 rows and 54 cusips by name. Running E1 with `NVDA` would return 0 funds, and its cost would not represent a real query.
2. **Hit scan.** Σ holdings upper band is 362,593 (plan note, 245 series). Today's E1′ gives about 1.05 reads/row: 362,593 × 533/507 ≈ **381,200**. The plan's conservative figure of 2 reads/row gives 725,186. One point of 1.05 with zero hits is thin evidence. Hit rows add one `etf_master` seek each, and those are few.
3. **lm.** In E1 this is a full `idx_snapshot_series` scan plus one EXISTS probe per snapshot row. It was not measured today. Allowance: **5,000**.
4. **tcn / cand / tr.** Not measured today (see §4). The binds bound it:
   - tcn ≤ 13,001;
   - cusip candidates ≤ 13,000;
   - name candidates ≈ 1,012 for APPLE INC;
   - `tr` rowid seeks ≈ |cand|, so ≤ about 14,000.
   - Allowance: **≈ 41,000**.
5. **Proposed E1 budget:** 381,200 + 5,000 + 41,000 ≈ **430,000** rows, term `APPLE INC`.
   - **Pre-step (proposal):** add a cheap E1′ on one fund with a real hit (e.g. IVV, `APPLE INC`, budget 20,000) before E1, so the tcn/cand/tr part is measured first.
   - **Conservative alternative:** at the plan's 2 reads/row the bound is 725,186 + 5,000 + 41,000 ≈ **771,000**. That fits under 1,000,000 only if the rest of Mon 21's reads stay below about 229,000.

## 6. MV-1 … MV-5
- **MV-1 (VOO gate):** IVV Changes pairs read **7,559 ≤ 22,490**, so `E-changes-pairs-VOO` ran: projection 7,731, read 6,658, ratio 6.42 vs IVV 7.45. `max_ratio_rise` 2 was not reached.
- **MV-2:** Compare-pair count read **6,500** against budget 8,000. It did not exceed the budget, so there is nothing to record beyond this.
- **MV-3:** no M-S1 hit at any explain (all `m_s1: []`), including `E-M0-E1`.
- **MV-4 (sizes):**
  - IVV `a_rows`/`b_rows` **507 / 507** ✓.
  - VOO **519 / 518** ✓.
  - IVV vs VOO **507 / 519** ✓ in both Overlap and Compare-pair.
  - SPY: count rows **not available** (rung not run). Header `holdings_count` **504** for its only served month, 2026-09.
- **MV-5:** all held (see §2). The summary shows `"test_hooks": []` and `"node_env": null`.

## 7. Day budget
- **Ledger running total** before the run: 206,333. After: **235,098**. Rows written: 0.
- **`d1_today_rows_read`** (account-wide, read by the tool's `d1-today` check, same value on every record): 253,702. That is far below the 2,500,000 tool ceiling and the 5M D1 limit.
- **Planned worst case today:** 365,433. **Actual:** 235,098.

## 8. Summary JSON (`summary-d1m-20261218T125440Z-b714.json`, per-step part)
```json
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","plan_sha256":"27d7468ec97888fc8955e1f23f8b273a80df2537dfff7bcbafe0c56e0acae0b8","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","started":"2026-12-18T12:54:40.809Z","status":"stopped","stop_reason":"E-R-SPY: pick spy: no series in [400,700] with two months","ledger_records":54,"ended":"2026-12-18T12:54:53.378Z",
"steps":[
{"step":"E-M0-changes-pairs","rows_read":0,"projection":0,"running_total":206333},
{"step":"E-M0-overlap-pairs","rows_read":0,"projection":0,"running_total":206333},
{"step":"E-M0-compare-pair-pairs","rows_read":0,"projection":0,"running_total":206333},
{"step":"E-changes-pairs-IVV","rows_read":7559,"projection":23000,"ratio":7.454635108481263,"max_ratio_rise":1.5,"running_total":213892},
{"step":"E-changes-pairs-VOO","rows_read":6658,"projection":7731,"ratio":6.420443587270974,"max_ratio_rise":2,"running_total":220550},
{"step":"E-overlap-pairs-IVV-VOO","rows_read":6500,"projection":22000,"ratio":6.3352826510721245,"running_total":227050},
{"step":"E-compare-pair-pairs-IVV-VOO","rows_read":6500,"projection":8000,"ratio":6.3352826510721245,"running_total":233550},
{"step":"E-M0-E0-ticker","rows_read":0,"running_total":233550},
{"step":"E-M0-E0-name","rows_read":0,"running_total":233550},
{"step":"E-M0-E1p","rows_read":0,"running_total":233550},
{"step":"E-M0-E1","rows_read":0,"running_total":233550},
{"step":"E-E0-ticker-NVDA","rows_read":0,"projection":20000,"running_total":233550},
{"step":"E-E0-name-APPLE","rows_read":1013,"projection":20000,"running_total":234563},
{"step":"E-E1p-NVDA-IVV","rows_read":533,"projection":20000,"running_total":235096},
{"step":"E-R-SPY","rows_read":2,"projection":100,"running_total":235098,"stop":"pick spy: no series in [400,700] with two months"}]}
```
All steps had `rows_written` 0 and `outputs` null. The result rows quoted in §3–§4 come from `…/ledger/out/<step>.json`.

## 9. Ledger lines (the 15 new records, lines 40–54 of `ledger.jsonl`, verbatim)
```jsonl
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-M0-changes-pairs","kind":"explain","statement":"changes-pairs","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes-pairs.sql","statement_sha256":"6db0e91459d9dc5f0d5743f7ec6c70768e9b6399f356354eac53bb30fc281b4f","params":["S000004310","2026-03","2025-12",20001,700,40001,1400],"sha256":"60b01a858bcd456e235dd9eb79fd66c8b04e2a0a579820261c9d3b7b85ba5eba","t_start":"2026-12-18T12:54:41.307Z","t_end":"2026-12-18T12:54:42.187Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.5661,"served_by":"WEUR","n_results":23,"d1_today_rows_read":253702,"error":null,"running_total":206333,"tree_sha256":"25c0bc8ff9cb43b8d506daba14d433763f6b55a884a613c4cb7deb3ed3701575","m_s1":[],"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-M0-overlap-pairs","kind":"explain","statement":"overlap-pairs","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/overlap-pairs.sql","statement_sha256":"534d8e7d96e507210410b4591b49dc6b31c897ff63df39100e14a0eacbfc13f2","params":["S000004310","2026-03","S000002839","2026-03",20001,700,40001,1400],"sha256":"f557472e17f2ae085e2ab8c2e4f2784f7adb6e266aff53fac6fb71343a93b0ab","t_start":"2026-12-18T12:54:42.401Z","t_end":"2026-12-18T12:54:43.051Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.6389,"served_by":"WEUR","n_results":23,"d1_today_rows_read":253702,"error":null,"running_total":206333,"tree_sha256":"64a711ad820f6ad335dadf051513086818f979d7fc3ab9b983f0914d012b0528","m_s1":[],"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-M0-compare-pair-pairs","kind":"explain","statement":"compare-pair-pairs","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-pair-pairs.sql","statement_sha256":"c392f4036a4ee04f308c9fb28e4f10bf12a88efc23ae182c4378c8bfb3952237","params":["S000004310","2026-03","S000002839","2026-03",20001,700,40001,1400],"sha256":"80d4624e4287cbcd7c42c55f8d03ced58267e4c7da8a39ae54d9fb7a435b501e","t_start":"2026-12-18T12:54:43.166Z","t_end":"2026-12-18T12:54:43.833Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.6207,"served_by":"WEUR","n_results":23,"d1_today_rows_read":253702,"error":null,"running_total":206333,"tree_sha256":"7b72a6d72b9f76bfff313337b7932ad37e5b8518830b7700f01c2a0ca97a4b6c","m_s1":[],"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-changes-pairs-IVV","kind":"query","statement":"changes-pairs","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes-pairs.sql","statement_sha256":"6db0e91459d9dc5f0d5743f7ec6c70768e9b6399f356354eac53bb30fc281b4f","params":["S000004310","2026-03","2025-12",20001,700,40001,1400],"sha256":"8fb1ec90d4c7e778986d37d9f8f9b47db0e73e7e15b860301be1767073787a9d","t_start":"2026-12-18T12:54:43.932Z","t_end":"2026-12-18T12:54:44.566Z","budget":23000,"rows_in":1014,"projection":23000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":7559,"rows_written":0,"duration_ms":5.4553,"served_by":"WEUR","n_results":1,"d1_today_rows_read":253702,"error":null,"running_total":213892,"ratio":7.454635108481263,"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-changes-pairs-VOO","kind":"query","statement":"changes-pairs","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/changes-pairs.sql","statement_sha256":"6db0e91459d9dc5f0d5743f7ec6c70768e9b6399f356354eac53bb30fc281b4f","params":["S000002839","2026-03","2025-12",20001,700,40001,1400],"sha256":"c54af9d44b4c29ab214ec8b703a47cd1355ca2c82372db45b7c9e82f0240263f","t_start":"2026-12-18T12:54:44.668Z","t_end":"2026-12-18T12:54:45.277Z","budget":23000,"rows_in":1037,"projection":7731,"projection_basis":"E-changes-pairs-IVV ratio 7.4546 × rows_in 1037","after_stop":null,"max_ratio_rise":2,"rows_read":6658,"rows_written":0,"duration_ms":5.2079,"served_by":"WEUR","n_results":1,"d1_today_rows_read":253702,"error":null,"running_total":220550,"ratio":6.420443587270974,"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-overlap-pairs-IVV-VOO","kind":"query","statement":"overlap-pairs","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/overlap-pairs.sql","statement_sha256":"534d8e7d96e507210410b4591b49dc6b31c897ff63df39100e14a0eacbfc13f2","params":["S000004310","2026-03","S000002839","2026-03",20001,700,40001,1400],"sha256":"a1557525a8508f6aa9b7964ece458b0ff10d29e55f56e8f932c93c84b3f94624","t_start":"2026-12-18T12:54:45.355Z","t_end":"2026-12-18T12:54:45.984Z","budget":22000,"rows_in":1026,"projection":22000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":6500,"rows_written":0,"duration_ms":2.4685,"served_by":"WEUR","n_results":1,"d1_today_rows_read":253702,"error":null,"running_total":227050,"ratio":6.3352826510721245,"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-compare-pair-pairs-IVV-VOO","kind":"query","statement":"compare-pair-pairs","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/compare-pair-pairs.sql","statement_sha256":"c392f4036a4ee04f308c9fb28e4f10bf12a88efc23ae182c4378c8bfb3952237","params":["S000004310","2026-03","S000002839","2026-03",20001,700,40001,1400],"sha256":"7bad0322ceeda3e02d9bf6a3d11772a196aff4db79b4c99c839147f380cb57d6","t_start":"2026-12-18T12:54:46.094Z","t_end":"2026-12-18T12:54:46.724Z","budget":8000,"rows_in":1026,"projection":8000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":6500,"rows_written":0,"duration_ms":2.3712,"served_by":"WEUR","n_results":1,"d1_today_rows_read":253702,"error":null,"running_total":233550,"ratio":6.3352826510721245,"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-M0-E0-ticker","kind":"explain","statement":"exposure-e0-ticker","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-e0-ticker.sql","statement_sha256":"b291d7aad89fc35c62a0b29cf4052b031994a3317a9362ca0d25b45f570c729a","params":["NVDA"],"sha256":"57d141712365349a7f234078ccb58517c777ff4f560ba60003b946a2c7056a32","t_start":"2026-12-18T12:54:46.799Z","t_end":"2026-12-18T12:54:47.432Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.3734,"served_by":"WEUR","n_results":2,"d1_today_rows_read":253702,"error":null,"running_total":233550,"tree_sha256":"1cf8497ccad4dae957e8c8f953c76a3b33a97971fd251fbaee3d7f44c2868063","m_s1":[],"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-M0-E0-name","kind":"explain","statement":"exposure-e0-name","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-e0-name.sql","statement_sha256":"d7390d04fe6f512517bee9c8cc37c0bf72968f10dd34b6c69c74859a47a0a9bb","params":["APPLE INC"],"sha256":"c327f55ff25eb28f0787e12905089d34b412b58cba9d64d4a30844e978c49cf7","t_start":"2026-12-18T12:54:47.662Z","t_end":"2026-12-18T12:54:48.344Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.2751,"served_by":"WEUR","n_results":2,"d1_today_rows_read":253702,"error":null,"running_total":233550,"tree_sha256":"4fbc301347db56488c3c931168a836c6e6475951f36d35a6153ecfd4ac9e9bc6","m_s1":[],"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-M0-E1p","kind":"explain","statement":"exposure-one-series","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-one-series.sql","statement_sha256":"ce99a91a03a7162484ddc770fa0ff3a56127c8c129076d7927e10d0e99032e0c","params":["NVDA","%NVDA%",50,1000,13000,"S000004310"],"sha256":"dc05ba5f8cc6744669f9d4a84df5f1e757437254d732bd41314ea31eaee706fe","t_start":"2026-12-18T12:54:48.860Z","t_end":"2026-12-18T12:54:49.500Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":1.3159,"served_by":"WEUR","n_results":59,"d1_today_rows_read":253702,"error":null,"running_total":233550,"tree_sha256":"56486ac5e294ab13684a7b8a42469706e7b5bfa5dd9df903236bb06eaaa164dd","m_s1":[],"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-M0-E1","kind":"explain","statement":"exposure-stock","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-stock.sql","statement_sha256":"2ff39c2e404ea7cff752ad3ca52d77785ce9d0f7dffb8cf39b4ae006ba3d1f86","params":["NVDA","%NVDA%",50,1000,13000],"sha256":"191b8364e0b9b6dc28f607cf55a9b5c265cdc7e97074d085f11f16181e415415","t_start":"2026-12-18T12:54:49.622Z","t_end":"2026-12-18T12:54:50.381Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":1.2035,"served_by":"WEUR","n_results":59,"d1_today_rows_read":253702,"error":null,"running_total":233550,"tree_sha256":"c08d14c0f42eb4f282be092399be97b479c457498c2904c0b2625ea69a53a41d","m_s1":[],"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-E0-ticker-NVDA","kind":"query","statement":"exposure-e0-ticker","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-e0-ticker.sql","statement_sha256":"b291d7aad89fc35c62a0b29cf4052b031994a3317a9362ca0d25b45f570c729a","params":["NVDA"],"sha256":"254f02baad488ba65f29e8d1a4abb4c52078cd8b5ed89ac39f1d853426d81fae","t_start":"2026-12-18T12:54:50.485Z","t_end":"2026-12-18T12:54:51.091Z","budget":20000,"rows_in":null,"projection":20000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.6637,"served_by":"WEUR","n_results":1,"d1_today_rows_read":253702,"error":null,"running_total":233550,"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-E0-name-APPLE","kind":"query","statement":"exposure-e0-name","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-e0-name.sql","statement_sha256":"d7390d04fe6f512517bee9c8cc37c0bf72968f10dd34b6c69c74859a47a0a9bb","params":["APPLE INC"],"sha256":"31f21b663dd91a8d9516213a3b8dbde310f6d73e1be157ae649a989e187778c8","t_start":"2026-12-18T12:54:51.237Z","t_end":"2026-12-18T12:54:51.945Z","budget":20000,"rows_in":null,"projection":20000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":1013,"rows_written":0,"duration_ms":69.9563,"served_by":"WEUR","n_results":1,"d1_today_rows_read":253702,"error":null,"running_total":234563,"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-E1p-NVDA-IVV","kind":"query","statement":"exposure-one-series","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-one-series.sql","statement_sha256":"ce99a91a03a7162484ddc770fa0ff3a56127c8c129076d7927e10d0e99032e0c","params":["NVDA","%NVDA%",50,1000,13000,"S000004310"],"sha256":"008c75d57dc205b3aac6cc3289efd3eface0bb4bc8d665213597427cf7d0a9ee","t_start":"2026-12-18T12:54:52.071Z","t_end":"2026-12-18T12:54:52.701Z","budget":20000,"rows_in":null,"projection":20000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":533,"rows_written":0,"duration_ms":3.3703,"served_by":"WEUR","n_results":1,"d1_today_rows_read":253702,"error":null,"running_total":235096,"stop":null}
{"run_id":"d1m-20261218T125440Z-b714","plan":"expo","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E-R-SPY","kind":"query","statement":"resolve-size","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/resolve-size.sql","statement_sha256":"bbca6c6d54ed3dae331e38bf62805d5c760f7f8408ab37da3118546a5dcf2160","params":["C0000884394",2],"sha256":"58cf81d4338dd0c4f6970db16a6ca1a18b4e93c6369c44eb35ea29c4acf58df9","t_start":"2026-12-18T12:54:52.761Z","t_end":"2026-12-18T12:54:53.377Z","budget":100,"rows_in":null,"projection":100,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":2,"rows_written":0,"duration_ms":0.6079,"served_by":"WEUR","n_results":1,"d1_today_rows_read":253702,"error":null,"running_total":235098,"stop":"pick spy: no series in [400,700] with two months"}
```
