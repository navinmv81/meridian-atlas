# MA-DEC-DIFF.MEASURE.E1D — Report (Control v1)

```text
PACKET:     MA-DEC-DIFF.MEASURE.E1D · Control v1 (sha256 1fe19acd…29ea) · Task v1 (sha256 fa699fa5…024d)
RUN:        dispatcher r-20261219T084946Z-43df · tool run d1m-20261219T085001Z-9b31
EXECUTED:   Sat 19 Dec 2026, 08:50:01Z–08:50:08Z (inside the 11:30Z window)
ROLE:       Independent measurer (did not build the tool or the shipped SQL)
OUTCOME:    Complete — tool exit 0, status "complete", stop_reason null. Run once, not re-run.
```

## 1. Preconditions (Control "What" 1)

| Check | Result |
|---|---|
| `.git/*.lock` | none |
| Branch | `December-2026` |
| R-4: HEAD = `git ls-remote origin refs/heads/December-2026` | both `9bc023d27c3cd43db744f41776809069be7b1e26` |
| Plan `tools/d1-measure/plans/e1d.json` sha256 | `6f57d312093ead760c12bb9cde13a942f63e03ebc1b38a2aa0be176a7b5aa815` — matches C-1 |
| `ledger.jsonl` line count before run | 55 — matches |
| `npx wrangler whoami` | logged in (OAuth, `d1` scope present); no D1 call made |
| Session env | `CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b`; no `NODE_ENV`, no `D1M_TEST_*` |

## 2. The run (Control "What" 2)

Command, from the repo root:
`node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/e1d.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger` → exit 0.

### Summary JSON (`summary-d1m-20261219T085001Z-9b31.json`, `ratios` history block trimmed to this plan's statements)

```json
{
  "run_id": "d1m-20261219T085001Z-9b31",
  "plan": "e1d",
  "plan_sha256": "6f57d312093ead760c12bb9cde13a942f63e03ebc1b38a2aa0be176a7b5aa815",
  "ledger": "/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger",
  "test_hooks": [],
  "node_env": null,
  "wrangler_version": "4.96.0",
  "started": "2026-12-19T08:50:01.806Z",
  "status": "complete",
  "stop_reason": null,
  "steps": [
    {"step":"E1D-M0-diag-tickers","rows_read":0,"rows_written":0,"projection":0,"ratio":null,"max_ratio_rise":1.5,"running_total":533,"outputs":null,"stop":null},
    {"step":"E1D-M0-diag-name","rows_read":0,"rows_written":0,"projection":0,"ratio":null,"max_ratio_rise":1.5,"running_total":533,"outputs":null,"stop":null},
    {"step":"E1D-diag-tickers-IVV","rows_read":1029,"rows_written":0,"projection":2000,"ratio":2.029585798816568,"max_ratio_rise":1.5,"running_total":1562,"outputs":null,"stop":null},
    {"step":"E1D-diag-name-IVV","rows_read":517,"rows_written":0,"projection":2000,"ratio":1.0197238658777121,"max_ratio_rise":1.5,"running_total":2079,"outputs":null,"stop":null},
    {"step":"E1D-full-APPLE","rows_read":248515,"rows_written":0,"projection":780000,"ratio":0.6853827845545832,"max_ratio_rise":1.5,"running_total":250594,"outputs":null,"stop":null}
  ],
  "values": {"input": {}},
  "ledger_records": 60,
  "ratios": {
    "exposure-one-series": [{"step":"E1-p-APPLE-IVV","rows_in":507,"rows_read":533,"ratio":1.0512820512820513}],
    "exposure-diag-tickers": [{"step":"E1D-diag-tickers-IVV","rows_in":507,"rows_read":1029,"ratio":2.029585798816568}],
    "exposure-diag-name": [{"step":"E1D-diag-name-IVV","rows_in":507,"rows_read":517,"ratio":1.0197238658777121}],
    "exposure-stock": [{"step":"E1D-full-APPLE","rows_in":362593,"rows_read":248515,"ratio":0.6853827845545832}]
  },
  "ended": "2026-12-19T08:50:08.131Z"
}
```

`test_hooks: []` and `node_env: null` — the run is valid.

### Ledger lines added (56–60; ledger now 60 lines)

```json
{"run_id":"d1m-20261219T085001Z-9b31","plan":"e1d","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E1D-M0-diag-tickers","kind":"explain","statement":"exposure-diag-tickers","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-diag-tickers.sql","statement_sha256":"ce15cd3c781b973f44bded3532fa22d4d851e906ba98265923b28d984a7f9d93","params":["S000004310",20,"IVV"],"sha256":"ccedada7a78bab967473f96a202dcf533ed74ae28e50952a55e5570ad7b0dae5","t_start":"2026-12-19T08:50:02.520Z","t_end":"2026-12-19T08:50:03.343Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.4889,"served_by":"WEUR","n_results":20,"d1_today_rows_read":45903,"error":null,"running_total":533,"tree_sha256":"e4ede5ac402ffad1ce539ac2e7424e7d1be1ed242102430f391e2f31b4e482e1","m_s1":[],"stop":null}
{"run_id":"d1m-20261219T085001Z-9b31","plan":"e1d","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E1D-M0-diag-name","kind":"explain","statement":"exposure-diag-name","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-diag-name.sql","statement_sha256":"9555a128b7c13ca793bfe724be3bc5e6e1ed8ec684b6afd14a5d3b409a85ca29","params":["S000004310","%APPLE%","APPLE INC","%APPLE INC%","037833100",20],"sha256":"b1009ff837013acd2616b7eb90c3ac23262cdb02ca82e22adb4dc98402cf47b6","t_start":"2026-12-19T08:50:04.206Z","t_end":"2026-12-19T08:50:04.835Z","budget":0,"rows_in":null,"projection":0,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":0,"rows_written":0,"duration_ms":0.4013,"served_by":"WEUR","n_results":7,"d1_today_rows_read":45903,"error":null,"running_total":533,"tree_sha256":"1a16a49e3b7e94e9c6702489e3f3fc47f29807895aa48d518cb3c8d21e017e42","m_s1":[],"stop":null}
{"run_id":"d1m-20261219T085001Z-9b31","plan":"e1d","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E1D-diag-tickers-IVV","kind":"query","statement":"exposure-diag-tickers","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-diag-tickers.sql","statement_sha256":"ce15cd3c781b973f44bded3532fa22d4d851e906ba98265923b28d984a7f9d93","params":["S000004310",20,"IVV"],"sha256":"4009566c4681207838774a39dafab24361e8b4ed5e3885cbcc1b8fd319eedbfc","t_start":"2026-12-19T08:50:05.060Z","t_end":"2026-12-19T08:50:05.759Z","budget":2000,"rows_in":507,"projection":2000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":1029,"rows_written":0,"duration_ms":5.3805,"served_by":"WEUR","n_results":3,"d1_today_rows_read":45903,"error":null,"running_total":1562,"ratio":2.029585798816568,"row_kinds":{"z":1,"g":1,"m":1},"stop":null}
{"run_id":"d1m-20261219T085001Z-9b31","plan":"e1d","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E1D-diag-name-IVV","kind":"query","statement":"exposure-diag-name","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-diag-name.sql","statement_sha256":"9555a128b7c13ca793bfe724be3bc5e6e1ed8ec684b6afd14a5d3b409a85ca29","params":["S000004310","%APPLE%","APPLE INC","%APPLE INC%","037833100",20],"sha256":"fc54ed95c7be71db4eee3d78303380273570c4060915541f21a43556640547e8","t_start":"2026-12-19T08:50:05.985Z","t_end":"2026-12-19T08:50:06.633Z","budget":2000,"rows_in":507,"projection":2000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":517,"rows_written":0,"duration_ms":0.5293,"served_by":"WEUR","n_results":1,"d1_today_rows_read":45903,"error":null,"running_total":2079,"ratio":1.0197238658777121,"row_kinds":{"n":1},"stop":null}
{"run_id":"d1m-20261219T085001Z-9b31","plan":"e1d","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E1D-full-APPLE","kind":"query","statement":"exposure-stock","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-stock.sql","statement_sha256":"2ff39c2e404ea7cff752ad3ca52d77785ce9d0f7dffb8cf39b4ae006ba3d1f86","params":["APPLE INC","%APPLE INC%",50,1000,13000],"sha256":"c0e4cf9876358129897cc2c1afbf59a17abe9243b4a35b591a99c103f2bd9c33","t_start":"2026-12-19T08:50:06.848Z","t_end":"2026-12-19T08:50:08.130Z","budget":780000,"rows_in":362593,"projection":780000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":248515,"rows_written":0,"duration_ms":618.2712,"served_by":"WEUR","n_results":54,"d1_today_rows_read":45903,"error":null,"running_total":250594,"ratio":0.6853827845545832,"row_kinds":{"r":50,"a":1,"t":3},"stop":null}
```

Both explains passed M-S1 (`m_s1: []`): the month is reached through `idx_snapshot_series`, `idx_holdings_status_series_month` (covering, EXISTS) and `idx_holdings_series_month`, plus `etf_master` primary-key seeks. No `SCAN fund_holdings_monthly`.

**D1 reads today:** the account's `d1-today` was 45,903 when the run began (the tool's gate figure, well under 2,000,000). This run read 250,061 rows (1,029 + 517 + 248,515). The tool's day total is now 250,594 against its 1,000,000 cap. The account is about 296,000, far below 5M. No rows were written.

## 3. IVV diagnosis — why the one-series step found no Apple hit

**In plain words: IVV does hold Apple, but its filing spells the name `Apple, Inc.` (with a comma) and leaves the security ticker blank. The shipped hit test looks only at the ticker (`= 'APPLE INC'`) and the name (`LIKE '%APPLE INC%'`). The comma breaks the name match, and there is no ticker to match, so the row is not counted. The ticker-to-`etf_master` join is not the cause.**

Evidence:

- **Ticker diagnostic (`E1D-diag-tickers-IVV`, 1,029 rows read):**
  - `z`: IVV's newest served month is **2026-03**, with **507** rows. **0** rows carry a fund ticker missing from `etf_master`, and there is **1** ticker group.
  - `g`: fund ticker **`IVV`** — 507 rows, 506 with weight > 0, present in `etf_master` (1), `etf_master` series `S000004310`, ticker length 3. There is no stray whitespace and no other ticker.
  - `m`: `etf_master` row `IVV` → `S000004310`, "iShares Core S&P 500 ETF".
  - So the hit CTE's `JOIN etf_master m ON m.ticker = h.ticker` keeps all 507 IVV rows. The join is fine.
- **Name diagnostic (`E1D-diag-name-IVV`, 517 rows read):** exactly one row matches `LIKE '%APPLE%'` or CUSIP `037833100`:

  | fund | security_name | weight_pct | security_ticker | CUSIP | month | meets shipped hit test | fund in etf_master |
  |---|---|---|---|---|---|---|---|
  | IVV | `Apple, Inc.` | 6.650494 | NULL | 037833100 | 2026-03 | **0** | 1 |

  - `UPPER('Apple, Inc.')` = `APPLE, INC.`, which does not match `LIKE '%APPLE INC%'` because a comma sits between the two words.
  - `security_ticker` is NULL, so `UPPER(security_ticker) = 'APPLE INC'` cannot be true. That branch would not match a real ticker such as `AAPL` either, because the route binds the search term itself as `?1`.
  - The CUSIP is Apple's common stock, `037833100`. The shipped hit test does not look at CUSIP. CUSIP is used only later, to widen `cand` for the trend rows (`tr`), and `tr` filters again on the same ticker/name test.
- **Confirmed by the full search:** IVV is absent from the 50 `r` rows. At 6.65% it would rank between VOO (6.662%) and DFAU (6.449%), well inside the top 50. The same spelling problem therefore hides IVV from a full Exposure search too, not only from the one-series step.

*Observation only, nothing changed:* the name match also catches Apple **bonds**, because their names are also "APPLE INC". Ranks 34–50 are mostly corporate-bond CUSIPs (`037833BZ2`, `…EY2`, `…DK3`, …) in SPSB, SPIB, IGLB, VCSH, VCIT and LQD, plus one `037833DK3` row in RYH. Whether Exposure should mix equity and debt hits, and whether the hit test should normalise punctuation or use CUSIP, is a product and code question for the Main Lane. This packet makes no change.

## 4. Full Exposure search — `E1D-full-APPLE` (shipped `EXPOSURE_STOCK_SQL`, term APPLE INC, binds 50 / 1,000 / 13,000)

| Measure | Value |
|---|---|
| rows_read | **248,515** |
| rows_written | 0 |
| SQL duration | 618.27 ms (WEUR) |
| Result rows | 54 = 50 `r` + 1 `a` + 3 `t` |
| Hits (`a`) | **fund_count 51** (distinct ETFs with a hit row), total net assets 7,781,310,424,516.76, latest filing date 2026-11-25 |
| Trend (`t`) | 2026-09: 4 funds, avg weight 0.1436 · 2026-08: 5 funds, 0.4919 · 2026-07: 8 funds, 1.1381 |
| `require_rows` r ≥ 1 | met (50) — no stop |
| After-call stop (rows_read > 1,560,000) | not triggered |
| **rows_read vs bound 771,186** | **248,515 = 32.2% of the bound** (0.319 of budget 780,000). **Below the bound**, so there is no plan-change flag (R-1). |
| Ratio to rows_in (Σ 362,593) | 0.6854 |

The largest hits are FTEC 16.21%, IYW 13.63%, XLK 12.85%, MGK 12.60% and VUG 12.32%. SPY (7.37%), QQQ (6.67%) and VOO (6.66%) are present. IVV is not (see §3).

### R-2 — measured fixed part

fixed part = rows_read − 1.0513 × 362,593 = 248,515 − 381,194 = **−132,679**.

- The fixed part is **negative**. The full statement read fewer rows than the per-row model's hit scan alone predicts.
- So the "1.0513 rows per holdings row over Σ 362,593" model does not describe this statement at full scale. The whole statement read **0.6854** per row of Σ.
- *Measurer's reading, not verified by this run:* the hit scan probably does not touch every row of every series' newest month. Two possible reasons:
  - Σ 362,593 may include months or series the planner skips. For example, the `JOIN etf_master` may let it avoid series with no `etf_master` ticker.
  - Part of the month data may be reached through a covering index.
- This plan had no `explain` of `exposure-stock`. The earlier `E-M0-E1` tree is the reference if the Main Lane wants this split.
- **For reserve setting, use the measured whole-statement figure (248,515), not a model of fixed plus per-row parts.**

## 5. Proposed Exposure reserve — *proposal*

*Proposal:* Exposure reserve = 2 × measured full-search rows_read = 2 × 248,515 = **497,030 rows**.

| Against | Value | Proposal as share |
|---|---|---|
| Current reserve | 750,000 | 66.3% (−252,970) |
| Meter budget Mon–Sat | 2,500,000 | 19.9% |
| Meter budget Sun | 1,000,000 | 49.7% |

Caveats for the Main Lane:

1. This is **one** measurement for **one** term. APPLE INC had 51 hit funds and Apple CUSIP widening, with `tcn` under 13,001.
2. A term with more name or CUSIP candidates can read more. The statement's binds cap that, and the plan's computed bound 771,186 covers it.
3. On Sunday, 497,030 uses about half the 1.0M meter.
4. Keeping 750,000 (≈ 3.0× the measurement) remains inside the computed bound's margin. The 2× rule is the figure the Control asked for.

## 6. Scope statement

- **Files written:** only this report.
- **Not done:** no commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes, no HTTP to D1-backed routes, no subagents, no in-session deviations.
- **Plan run:** once, not re-run.
- **Tool outputs:** stored in the ledger folder at `out/E1D-*.json` and `out/E1D-M0-*.tree.txt`.
