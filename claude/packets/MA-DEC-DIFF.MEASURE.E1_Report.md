STOPPED AT GATE: E1-p-APPLE-IVV require_rows — 0 rows of kind "r" and 0 of kind "t" (APPLE INC had no hit in IVV); tool stopped after step a, 533 rows read; E1-full-APPLE not run; no retry (RF-6/RF-7)

# MA-DEC-DIFF.MEASURE.E1 — Report (Control v1, Task v1)

```text
PACKET:     MA-DEC-DIFF.MEASURE.E1 · dispatcher run r-20261219T075026Z-39cd · tool run d1m-20261219T075044Z-718d
EXECUTED BY: Independent Ops/Tech-Ops measurer — interactive Claude Code via LANE_OPENER_v4.md (sha256 fc17f98b…b707 verified)
CONTROL:    MA-DEC-DIFF.MEASURE.E1_Control_v1.md  sha256 d7e35086ab1dcaf66baff92528fcf565ce96a8eeb5776964e7b9847f5af3201b (verified)
TASK:       MA-DEC-DIFF.MEASURE.E1_Task_v1.md     sha256 653051b1b25f6233945326258dc17112a2791f59c5bd15e0f1bcf8397023d978 (verified)
WINDOW:     Sat 19 Dec 2026, run 07:50:44Z–07:50:45Z (inside 07:10–11:30Z)
OUTCOME:    STOPPED by the tool's require_rows gate on step a. One run, not retried.
```

## 1. Preconditions (Control "What" 1): all passed

| Check | Expected | Observed |
|---|---|---|
| `.git/*.lock` | none | none |
| Branch | `December-2026` | `December-2026` |
| HEAD = origin | `ff3c3dd` | HEAD `ff3c3ddc9fa734ec9a2a132f1b06bb4c2e56f75e` = `ls-remote origin refs/heads/December-2026` |
| Plan `tools/d1-measure/plans/e1.json` sha256 | `26461e3c…0d6b7a` | `26461e3c62a089e2a4cf82f2e1d55ef6ae894c3e4f1459662ae561b20a0d6b7a` |
| `ledger.jsonl` before run | starts `e1fcf14c`, 54 lines | `e1fcf14c2ab171e960f687dd93e07cfeee24a85a826d301c9dae1647536f97a8`, 54 lines |
| `npx wrangler whoami` | logged in | logged in (OAuth), `d1 (write)` and `workers_scripts (write)` scopes present; the usual "missing account:read / secrets_store:write" warning shown, no effect on D1 |
| Env | no `NODE_ENV`, no `D1M_TEST_*`; `CLOUDFLARE_ACCOUNT_ID` exported | confirmed; summary shows `"test_hooks": []`, `"node_env": null` (run valid) |

## 2. The run (Control "What" 2)

Command, from the repo root, once:

```
node tools/d1-measure/d1m.mjs run tools/d1-measure/plans/e1.json --ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger
```

Exit code **3**. Console output:

```
d1m d1m-20261219T075044Z-718d: plan e1, ledger /Users/navinkumar/MeridianAtlas-work/d1-measure/ledger, wrangler 4.96.0
→ E1-p-APPLE-IVV  query exposure-one-series  sha256 f4404306bc77d38a…  projection 20000 (budget (no previous rung))  budget 20000
  E1-p-APPLE-IVV: rows_read 533 rows_written 0 duration 5.3734 ms running total 533 ratio 1.0513
STOP: E1-p-APPLE-IVV: require_rows: 0 row(s) of kind "r" < 1 | require_rows: 0 row(s) of kind "t" < 1
```

Not re-run (Control item 2, RF-6/RF-7).

## 3. Per step

| Step | Ran | rows_read | rows_written | hits (`r` rows) | trend (`t` rows) | Other rows | Projection | Budget | Ratio (rows_read / rows_in) |
|---|---|---|---|---|---|---|---|---|---|
| E1-p-APPLE-IVV (a, IVV S000004310) | yes | **533** | 0 | **0** | **0** | 1 × `a` (`c1 = 0`) | 20,000 (budget, first rung) | 20,000 | 533 / 507 = 1.0513 |
| E1-p-APPLE-VOO (b, VOO S000002839) | **no** (stopped before) | — | — | — | — | — | — | 20,000 | — |
| E1-full-APPLE (c, shipped EXPOSURE_STOCK_SQL) | **no** (stopped before) | — | — | — | — | — | not computed | 780,000 | — |

Account `d1-today` rows_read read by the tool at step a: **44,501** (before the run's own 533).

Run total D1 rows read: **533**. Rows written: **0**.

## 4. Full search — projection vs actual (RF-2/RF-3/RF-4)

**Not measured.** E1-full-APPLE never ran, so there is no `rows_read` for it. Its projection was not computed either, because it depends on a and b (`project_from`), and b never ran.

## 5. Observation (facts only, no diagnosis)

- Step a returned one `a` row with `c1 = 0` and no `r` or `t` rows. That means no IVV holding (series S000004310, newest served month) matched `APPLE INC` / `%APPLE INC%` with this statement.
- rows_read 533 on 507 rows_in is the **same figure** the earlier zero-hit case recorded: `E-E1p-NVDA-IVV` (NVDA on IVV), rows_read 533, ledger record on 18 Dec. The plan note itself calls that the "zero-hit hit-scan ratio". So with zero hits, the series-independent tcn / cand / tr part was not read here either. The plan's premise that APPLE INC hits in IVV (and so forces that part to read) did not hold for this statement and these binds.
- `E-E0-name-APPLE` (18 Dec) read 1,013 rows for the name lookup. This run does not explain why the one-series form finds no hit. Finding the reason (for example, the name form stored in the holdings rows vs. the search term) is a question for the Main Lane / tool owner, not this packet.

## 6. Proposed Exposure reserve — *proposal*: none possible from this run

The Control asks for a reserve proposal at 2 × the measured full-search rows_read. **There is no measured full-search rows_read** (§4), so this run supports **no new figure**.

Reference values, unchanged:
- current `EXPOSURE_CLAIM_RESERVE` = **750,000** (see `const EXPOSURE_CLAIM_RESERVE = 750000;` in the shipped `src/index.js`, as mirrored at `App/ETF Refresh/tests/fixtures/etf-changes/index-1d58e8f.js:115`);
- meter budget: 2,500,000 on Mon–Sat, 1,000,000 on Sundays.

The figure 750,000 stays unmeasured against E1. Setting the reserve and the on/off decision for 31 Dec need a new plan, with a search term or series that actually returns `r` and `t` rows (RF-6/RF-7: a retry needs a new plan).

## 7. Summary JSON (`summary-d1m-20261219T075044Z-718d.json`, step and header fields)

```json
{
  "run_id": "d1m-20261219T075044Z-718d",
  "plan": "e1",
  "plan_sha256": "26461e3c62a089e2a4cf82f2e1d55ef6ae894c3e4f1459662ae561b20a0d6b7a",
  "ledger": "/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger",
  "test_hooks": [],
  "node_env": null,
  "wrangler_version": "4.96.0",
  "started": "2026-12-19T07:50:44.457Z",
  "status": "stopped",
  "stop_reason": "E1-p-APPLE-IVV: require_rows: 0 row(s) of kind \"r\" < 1 | require_rows: 0 row(s) of kind \"t\" < 1",
  "steps": [
    {
      "step": "E1-p-APPLE-IVV",
      "rows_read": 533,
      "rows_written": 0,
      "projection": 20000,
      "ratio": 1.0512820512820513,
      "max_ratio_rise": 1.5,
      "running_total": 533,
      "outputs": null,
      "stop": "require_rows: 0 row(s) of kind \"r\" < 1 | require_rows: 0 row(s) of kind \"t\" < 1"
    }
  ],
  "values": { "input": {} },
  "ledger_records": 55,
  "ratios": { "exposure-one-series": [ { "step": "E1-p-APPLE-IVV", "rows_in": 507, "rows_read": 533, "ratio": 1.0512820512820513 } ] },
  "ended": "2026-12-19T07:50:45.836Z"
}
```

(The summary's `ratios` block also repeats every earlier family from the ledger, unchanged. Only `exposure-one-series` is new and is shown here.)

## 8. Ledger lines added

`ledger.jsonl`: 54 → **55** lines. New line 55:

```json
{"run_id":"d1m-20261219T075044Z-718d","plan":"e1","test_hooks":[],"node_env":null,"wrangler_version":"4.96.0","step":"E1-p-APPLE-IVV","kind":"query","statement":"exposure-one-series","file":"App/ETF Refresh/tests/fixtures/measure-d1/statements/exposure-one-series.sql","statement_sha256":"ce99a91a03a7162484ddc770fa0ff3a56127c8c129076d7927e10d0e99032e0c","params":["APPLE INC","%APPLE INC%",50,1000,13000,"S000004310"],"sha256":"f4404306bc77d38abba1ab037d9b25e362d14b5539b942e818f19f3eaefa697c","t_start":"2026-12-19T07:50:44.971Z","t_end":"2026-12-19T07:50:45.835Z","budget":20000,"rows_in":507,"projection":20000,"projection_basis":"budget (no previous rung)","after_stop":null,"max_ratio_rise":1.5,"rows_read":533,"rows_written":0,"duration_ms":5.3734,"served_by":"WEUR","n_results":1,"d1_today_rows_read":44501,"error":null,"running_total":533,"ratio":1.0512820512820513,"row_kinds":{"a":1},"stop":"require_rows: 0 row(s) of kind \"r\" < 1 | require_rows: 0 row(s) of kind \"t\" < 1"}
```

`attempts.jsonl`: 54 → 55. New line: `{"run_id":"d1m-20261219T075044Z-718d","step":"E1-p-APPLE-IVV","t":"2026-12-19T07:50:44.971Z","sha256":"f4404306bc77d38abba1ab037d9b25e362d14b5539b942e818f19f3eaefa697c"}`.

Step output: `out/E1-p-APPLE-IVV.json`. Result `[{k:"a", c1:0, c2…c10:null}]`, `success: true`, served_by_region WEUR / colo AMS, `changed_db: false`, `rows_read 533`, `rows_written 0`.

## 9. Rules kept

- **Files written:** only this report.
- **Not done:** no commit, no code or plan edit, no switch flip, no deploy, no `docs/`, no D1 writes (`changed_db: false`), no HTTP to D1-backed routes.
- **Records:** no secrets or `.env*` read. No Status, board, Tower, LANE_OPENER or Main Lane record touched.
- **Session:** no subagents, no in-session deviation.
