STOPPED AT GATE: D2-comp-EEM-2025-11: projection 2490 (D2-comp-EEM-2026-02 ratio 2.0008 × rows_in 1244) > budget 2488

# MA-DEC-DIFF.MEASURE — Report (Control v6, Task v6) — day 2

```text
RUN:       dispatcher r-20261217T212205Z-ad99 · tool run d1m-20261217T213000Z-a08d · interactive Claude Code via LANE_OPENER_v4 (sha256 fc17f98b…b707)
ROLE:      Independent Ops/Tech-Ops measurer (did not build the tool or the shipped SQL)
WHEN:      Thu 17 Dec 2026; tool started 21:30:00.950Z, ended 21:30:05.316Z (inside the 21:30–23:30Z window)
BASE:      afa1cd17b3a83170303e8773a7cfa62053068bc3 (= HEAD = git ls-remote origin refs/heads/December-2026)
OUTCOME:   Safe early stop (MV-3 / review R-3, composition chain). 2 of 12 steps ran. 4,203 rows read, 0 written.
           Run once, not re-run. No commit, no code or plan edit, no switch, no deploy, no HTTP to D1-backed routes.
```

## 1. Preconditions (Control "What" 1)
- `ls .git/*.lock`: none. Branch `December-2026`. HEAD = origin = `afa1cd1` (full sha above).
- Control v6 `377931fe…41d6` ✓ and Task v6 `8d78cee8…88b7` ✓ (= Status file). `dispatch.mjs check`: eligible = [MA-DEC-DIFF.MEASURE], running = []. `begin` → `BEGIN MA-DEC-DIFF.MEASURE run r-20261217T212205Z-ad99`.
- Plan `tools/d1-measure/plans/day2.json` sha256 `052d6fb5ace3f0cd5a6c5122a10f7041ccb399c942960d358332071c67313a29` ✓. `git status --porcelain tools/d1-measure` empty (unedited).
- `npx wrangler whoami`: logged in (OAuth). It warns that two scopes are missing (`account:read`, `secrets_store:write`); neither is used by D1 queries. No D1 call made by whoami.
- `NODE_ENV` unset; no `D1M_TEST_*` variables; `CLOUDFLARE_ACCOUNT_ID` exported as MV-1 says.
- The session waited until 21:30:00Z before starting the tool. Window opens at 21:30Z.

## 2. The single run (Control "What" 2)
Command, from the repo root:
`node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/day2.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger`

Console output, verbatim:
```
d1m d1m-20261217T213000Z-a08d: plan day2, ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger, wrangler 4.96.0
→ D2-size  query size-distribution  sha256 b5306fbc04fca33b…  projection 1600 (budget (no previous rung))  budget 1600
  D2-size: rows_read 1740 rows_written 0 duration 82.0233 ms running total 123118
→ D2-comp-EEM-2026-02  query composition  sha256 e6165e39e4ae770f…  projection 2462 (budget (no previous rung))  budget 2462
  D2-comp-EEM-2026-02: rows_read 2463 rows_written 0 duration 4.1691 ms running total 125581 ratio 2.0008
STOP: D2-comp-EEM-2025-11: projection 2490 (D2-comp-EEM-2026-02 ratio 2.0008 × rows_in 1244) > budget 2488
EXIT=3
```
No `TEST HOOKS` line printed. The run was not repeated.

### 2.1 Summary JSON (`summary-d1m-20261217T213000Z-a08d.json`, trimmed of the day-1 ratio history, which is repeated in §5)
```json
{
  "run_id": "d1m-20261217T213000Z-a08d",
  "plan": "day2",
  "plan_sha256": "052d6fb5ace3f0cd5a6c5122a10f7041ccb399c942960d358332071c67313a29",
  "ledger": "/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger",
  "test_hooks": [],
  "node_env": null,
  "wrangler_version": "4.96.0",
  "started": "2026-12-17T21:30:00.950Z",
  "status": "stopped",
  "stop_reason": "D2-comp-EEM-2025-11: projection 2490 (D2-comp-EEM-2026-02 ratio 2.0008 × rows_in 1244) > budget 2488",
  "steps": [
    {"step": "D2-size", "rows_read": 1740, "rows_written": 0, "projection": 1600, "ratio": null, "running_total": 123118, "outputs": null, "stop": null},
    {"step": "D2-comp-EEM-2026-02", "rows_read": 2463, "rows_written": 0, "projection": 2462, "ratio": 2.000812347684809, "running_total": 125581, "outputs": null, "stop": null}
  ],
  "ledger_records": 23,
  "ratios": {"composition": [{"step": "D2-comp-EEM-2026-02", "rows_in": 1231, "rows_read": 2463, "ratio": 2.000812347684809}]},
  "ended": "2026-12-17T21:30:05.316Z"
}
```

### 2.2 Ledger lines added by this run (`ledger.jsonl`, verbatim)
```
{"run_id":"d1m-20261217T213000Z-a08d","plan":"day2","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2-size","kind":"query","statement":"size-distribution","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/size-distribution.sql","statement_sha256":"d790ffcf6a55c0ec4faaa9fdddb740fcdf065a2ed23885f94baa46721e578b67","params":[],"sha256":"b5306fbc04fca33be32bd8dec72e005ce5bbee346f73cf0aa22aa494f27521f5","t_start":"2026-12-17T21:30:02.504Z","t_end":"2026-12-17T21:30:03.871Z","budget":1600,"rows_in":null,"projection":1600,"projection_basis":"budget (no previous rung)","after_stop":null,"rows_read":1740,"rows_written":0,"duration_ms":82.0233,"served_by":"WEUR","n_results":7,"d1_today_rows_read":169546,"error":null,"running_total":123118,"stop":null}
{"run_id":"d1m-20261217T213000Z-a08d","plan":"day2","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"D2-comp-EEM-2026-02","kind":"query","statement":"composition","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/composition.sql","statement_sha256":"541b797362d9b62537dae28f679bffbabfb8dafd9a8116dc34ae93d88302317b","params":["S000004266","2026-02"],"sha256":"e6165e39e4ae770fea144283ab0a63335ca56db4ad717edb08a1df7cdd831c44","t_start":"2026-12-17T21:30:04.439Z","t_end":"2026-12-17T21:30:05.142Z","budget":2462,"rows_in":1231,"projection":2462,"projection_basis":"budget (no previous rung)","after_stop":null,"rows_read":2463,"rows_written":0,"duration_ms":4.1691,"served_by":"WEUR","n_results":1,"d1_today_rows_read":169546,"error":null,"running_total":125581,"ratio":2.000812347684809,"stop":null}
```
`attempts.jsonl` gained the matching two lines (D2-size, D2-comp-EEM-2026-02). The ledger now holds 23 records.

### 2.3 Rows
- This run: **4,203 rows read** (1,740 + 2,463), **0 written**.
- Tool's day total in the shared ledger: **125,581** (day 1 121,378 + 4,203), against the 1,000,000 day cap.
- Account `d1-today` before the calls: 169,546 rows read, against the 2.5M threshold.

## 3. Why it stopped, and why it is a safe stop
- The plan budgets each composition step at exactly 2 × holdings. The first rung read 2,463 rows for 1,231 holdings: 2 reads per row **plus 1**, ratio 2.0008.
- The tool projects the next rung as ratio × rows_in = 2.0008 × 1,244 = 2,490. That is 2 rows over its budget of 2,488, so it refused the call. That is the projection gate working as designed.
- This is the first composition-chain stop the review names (`MA-DEC-D1TOOL.DAY2.REVIEW_Report.md` §5 R-3: "if the first composition ratio is above about 1.98 … step 2 STOPs before its call"; Control MV-3). **Safe stop. Not finished in session.** Finishing 3b–3d needs a new reviewed plan (MV-3).
- **Observation for the next plan (not a change made here):** the 2-row margin is the whole cause. A budget of 2 × holdings + a small fixed allowance (≥ 2 rows) per composition step would have passed this rung.

## 4. Results

### 4.1 Size distribution (3a) — measured
One row per served series (245 series), by holdings in the served month.

| Holdings | Series in band | Series at or below | % at or below | Min–max in band |
|---|---:|---:|---:|---|
| ≤ 500 | 165 | **165** | 67.3% | 8–499 |
| 501–1,000 | 22 | **187** | 76.3% | 504–844 |
| 1,001–1,500 | 14 | **201** | 82.0% | 1,011–1,478 |
| 1,501–2,500 | 16 | **217** | 88.6% | 1,542–2,452 |
| 2,501–5,000 | 18 | **235** | 95.9% | 2,503–4,862 |
| 5,001–10,000 | 7 | **242** | 98.8% | 5,154–8,878 |
| > 10,000 | 3 | **245** | 100% | 11,146–17,368 |

3,500–6,000 candidates (as returned):
- S000002848 2026-03 3,524
- S000004386 2026-03 3,945
- S000013697 2026-05 4,608
- S000025074 2026-04 4,862
- S000026651 2026-05 3,837
- S000066454 2026-02 3,943
- S000069433 2026-04 3,842
- S000022923 2026-03 5,154

D2-size read 1,740 rows against a budget of 1,600. The tool gates on the projection before the call (1,600 ≤ budget), not on the actual result, so it ran and recorded 1,740. The plan's ≈ 744-header estimate was low by about 140 rows. No gate fired; it is recorded here for the next plan.

### 4.2 Composition counts (3b) — partial
| Series / month | Measured? | Result |
|---|---|---|
| **EEM S000004266 2026-02** | yes | 1,231 rows; 315 distinct CUSIPs; **917 rows share one CUSIP key** (dup_cusip_keys 1, largest_cusip_group 917, dup_cusip_rows 917); 0 null / blank / zero / no-CUSIP rows |
| EEM 2025-11 | **no** (the stop) | — |
| C2 fund S000004308 2026-06 / 2026-03 | **no** | — |
| XLE S000006410 2026-06 / 2026-03 | **no** | — |

The EEM figures say that about three quarters of the month's rows carry one and the same non-null CUSIP. **This is an observation, not a verdict.** It is consistent with a data-driven cause of day 1's Changes ratio rise, if Changes matches rows by CUSIP. Confirming it needs the other composition counts and the ONEQ rung.

### 4.3 C3s (ONEQ) Changes ratio (3c) — not measured
R-ONEQ and C3s-changes were not reached. **Data-driven or size-driven: undecided.** Day-1 ratios stand: C1 19.65 (rows_in 51), C2 21.19 (495), C3 35.88 (2,475, stopped).

### 4.4 C3 ratios for overlap, compare-fund, compare-pair (3d) — not measured
Not reached. Latest measured rungs (day 1): overlap C2 22.88 (rows_in 495); compare-fund C2 13.10 (248); compare-pair C2 8.10 (495).

## 5. Proposed size limit — *proposal*, from the measured distribution and day-1 ratios only
**Proposal: 1,000 holdings per served month.**
- **Coverage:** 187 of 245 served series (76.3%).
- **Why 1,000 and not more:** it keeps every allowed Changes call (rows_in ≤ 2 × 1,000 = 2,000) inside the range day 1 actually measured (up to rows_in 2,475). A 1,500 limit (201 series, 82.0%) would allow rows_in up to 3,000, which no rung has measured.
- **Worst-case rows per call at 1,000 (proposal; ratios are measured, the products are extrapolations):**

| Route | rows_in at the limit | Ratio used | Worst case per call |
|---|---:|---|---:|
| Changes | 2,000 | 35.88 (C3, stopped — highest seen) | **≈ 71,800** |
| Overlap | 2,000 | 22.88 (C2; C3 not measured) | ≈ 45,800 |
| Compare-fund | 1,000 | 13.40 (C1, highest seen) | ≈ 13,400 |
| Compare-pair | 2,000 | 8.10 (C2) | ≈ 16,200 |

- **Alternatives for the Founder's decision (DML-1217-4):**
  - 500 → 165 series (67.3%), Changes worst case ≈ 35,900.
  - 1,500 → 201 series (82.0%), Changes worst case ≈ 107,600, unmeasured above rows_in 2,475.
- **Caveat:** if the ONEQ rung later shows the C3 rise is data-driven (for example, the EEM duplicate-CUSIP block), the 35.88 ratio overstates the cost for ordinary funds, and a higher limit may be supportable.

## 6. Run facts
- **MV-1:** commit `afa1cd1`, plan `052d6fb5…3a29` unedited, no added step. The ledger string is exact. `CLOUDFLARE_ACCOUNT_ID` exported; no `NODE_ENV`, no `D1M_TEST_*`. No `TEST HOOKS` line. Summary and both ledger lines show `"test_hooks": []` and `"node_env": null`. **Run valid.**
- **MV-2:** both ledger lines show `wrangler_version` **4.96.0** ✓ (local `npx --no -- wrangler --version` also printed 4.96.0).
- **MV-3:** safe stop, composition chain (§3). Ended, not finished in session.
- **MV-4:** R-ONEQ was not reached, so there are no ONEQ months or holdings to record.

## 7. Files
- Written: this report only.
- Tool-written outside the repo (by design): `ledger.jsonl`, `attempts.jsonl`, `summary-d1m-20261217T213000Z-a08d.json`, `out/D2-size.json`, `out/D2-comp-EEM-2026-02.json` under `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger/`.
- Nothing committed.
