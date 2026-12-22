# MA-DEC-DIFF.MEASURE.REH — Report

```text
PACKET:      MA-DEC-DIFF.MEASURE.REH · Control v1 (sha256 7b5880c0…f80d) · Task v1 (sha256 cd4e7bde…3d98), both match _Status.json
EXECUTED BY: Independent Ops/Tech-Ops measurer — interactive Claude Code, LANE_OPENER_v4 (sha256 fc17f98b…b707, verified)
DISPATCH:    run r-20261222T081343Z-8e28
TOOL RUN:    d1m-20261222T081412Z-446e · plan reh · 08:14:12.642Z → 08:15:59.035Z, Tue 22 Dec 2026 · exit 0 · complete · stop_reason null
WRITES:      this report only. No commit, code or plan edit, deploy, D1 write or route call.
```

## 1. Result
- **All 127 steps ran once and nothing stopped.** The run read **26,576 rows** and wrote 0. Every M-1…M-5 figure is inside its §7.1 limit.
- **M-4:** 1.2.0 = **171**, 1.2.1 = **0**, post-check n = **0**, all as expected.
- **M-6: pass.** All 88 trees were read. The only scans are the two expected kinds. No ptotal tree scans `bond_offering_fact`.
- **One limit needs a decision before Thu 24: the S7 (UIT) step total of 1,100.** The M-5 checks alone read 1,012 rows and the apply must scan another 264, so S7 would pass 1,100 *after* a correct apply (§7, item 1).

## 2. Preconditions: all passed before the run
| Check | Result |
|---|---|
| F-1 date | Tue 22 Dec 2026, 08:13Z at the check. First call 08:14:12Z, last ended 08:15:59Z; window 07:15–11:37Z |
| Git | no `.git/*.lock`; branch `December-2026`; HEAD = ls-remote origin = `f6b4ff721d94c81e49a5fe51f6417c3acc3eff96` |
| F-2 plan | `8171706556ff57995ee6737152dcbbe54d3b0189289d8b1ecd2997319f25b252`, matches |
| F-2 tool | `d1m.mjs` `20a8ef34…`, `render.mjs` `e348ff58…`, `tree.mjs` `282310d0…`, match; `tools/d1-measure` clean |
| F-3 ledger | `ledger.jsonl` 66 lines, sha256 `c2688df4380b61b6…1a7c`; `attempts.jsonl` 66 lines |
| F-4 sign-in | wrangler logged in with `d1 (write)` scope; it also warned that some other OAuth scopes are missing |
| F-4 environment | `CLOUDFLARE_ACCOUNT_ID` exported for the run; `NODE_ENV`, `D1M_TEST_*`, `CLOUDFLARE_API_TOKEN` unset. Summary: `"test_hooks": []`, `"node_env": null`, so the run is valid |

## 3. Account reading and ledger (F-5)
| | Before | After |
|---|---:|---:|
| `d1-today` rows read (the tool's own reads) | 74,967 (first step, 08:14:12Z) | 74,967 (last step, 08:15:58Z) |
| `ledger.jsonl` lines | 66 | 193 |
| `attempts.jsonl` lines | 66 | 193 |

- **The "after" reading does not yet include this run.** `d1-today` returned the same value at all 127 steps, so it lags. Computed account total after the run: 74,967 + 26,576 = **101,543**, if nothing else read in between.
- The Control allows no HTTP beyond the tool's own `d1-today` read, so I took no separate later reading.
- Ledger after: sha256 `67965579d127e0d96a19792b918b8c1ceb7dfdeb39624f241f477d29b97b3020`. Its first 66 lines still hash to `c2688df4…`.

## 4. M-1…M-5: measured against §7.1 (F-8)
`rows_written` is 0 on every line.

| # | Step | rows_read | Limit | Result |
|---|---|---:|---:|---|
| M-1 | `REH-M1-g2` | 6 | 20 | 3 rows: DIA `C0001041130`, MDY `C0000936958`, SPY `C0000884394` |
| M-2 | `REH-M2-jobs-pre-2` | 0 | 10 | `firds_observed_since_if_applied_now` = 2026-12-27T10:30:00Z |
| M-2 | `REH-M2-days-post` | 1 | 40 | exprs `["0 4 * * sun"]`, done 0, events 0, rollback_events 0 (pre-apply) |
| M-2 | `REH-M2-jobs-pre-1` | 36 | 100 | 18 jobs; needs_change 1 on all 18; applied_events 0 on all 18 |
| M-2 | `REH-M2-jobs-post` | 36 | 100 | 18 jobs; events 0 on all; done 0 on 17 and NULL on `cf.meridian-entities-enrich.expbf` (it has no `observed_since` yet) |
| M-3 | `REH-M3-pair` | 1 | 10 | AVEM S000066454, 2026-05 present |
| M-4 | `REH-M4-pre-120` | 2,332 | 4,000 | **n = 171** |
| M-4 | `REH-M4-pre-121` | 11,576 | 15,000 | **n = 0** |
| M-4 | `REH-M4-post` | 11,576 | 15,000 | **n = 0**, before_exp NULL |
| M-5 | `REH-M5-p1` | 8 | 10 | n 4, nulls 4 |
| M-5 | `REH-M5-p2` | 8 | 10 | DIA (entity 38), MDY (140), QQQ (156), SPY (200); series_id NULL on all; source auto |
| M-5 | `REH-M5-p3` | 4 | 10 | n 4 |
| M-5 | `REH-M5-q1` | 4 | 10 | n 0 (pre-apply) |
| M-5 | `REH-M5-q2` | 8 | 10 | same 4 rows as P2, series_id NULL |
| M-5 | `REH-M5-q4` | 8 | 20 | no rows (pre-apply) |
| M-5 | `REH-M5-p5` | 167 | 175 | `sqlite_autoindex_fund_entity_link_1` only |
| M-5 | `REH-M5-p4` | 264 | 285 | n 0 |
| M-5 | `REH-M5-q3` | 265 | 285 | no rows (pre-apply) |
| M-5 | `REH-M5-g3` | 276 | 285 | entities 38, 140, 156, 200, one fund each |

| Set | rows_read | §7.1 set limit | Within? |
|---|---:|---:|---|
| M-1 | 6 | 20 | yes |
| M-2 | 73 | 250 (each ≤ 100) | yes |
| M-3 | 1 | 12 (2 × 1 + 10) | yes |
| M-4 | 25,484 | 34,000 | yes |
| M-5 | 1,012 | 1,100 | yes |
| M-6 | 0 | 0 | yes (explain only) |
| **Total** | **26,576** | | |

**M-3: 3b has a plan only, not a measured figure.** The 1 row above is the pair read that feeds it. The 3b tree is a primary-key probe on `fund_snapshot_monthly` (series_id, report_month) with `SCAN CONSTANT ROW` for the one-pair list.

### Trees behind these reads
| Step | tree sha256 | Tree |
|---|---|---|
| `REH-M1-g2-plan` | `ace9dc5865f0505293f1cb5dc0917a4aac57fa22cd8a483d24f064a34623edbd` | SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1 (ticker=?) |
| `REH-M2-jobs-pre-2-plan` | `e6371160f84062000b1a23a53ca7926ca9f1ea72e5c54e42297151a374f3071c` | SCAN CONSTANT ROW |
| `REH-M2-days-post-plan` | `efdf4e7794d049c9f80f155f372595b844cb10363f6d38f261f6b5be90c73f4b` | SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?) / SCALAR SUBQUERY N / SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?) / SCALAR SUBQUERY N / SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?) |
| `REH-M2-jobs-pre-1-plan` | `2ef6adccd30285a9a4a3ad09bf186210de87f5c9406d8a6dd2fa2d3c0b6a982a` | SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?) / CORRELATED SCALAR SUBQUERY N / SEARCH e USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?) |
| `REH-M2-jobs-post-plan` | `2ef6adccd30285a9a4a3ad09bf186210de87f5c9406d8a6dd2fa2d3c0b6a982a` | SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?) / CORRELATED SCALAR SUBQUERY N / SEARCH e USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?) |
| `REH-M3-pair-plan` | `e46cf15d73c7c1e55217649fb2635625895e5175672f928ce24b499ea5a865b5` | SEARCH fund_snapshot_monthly USING COVERING INDEX sqlite_autoindex_fund_snapshot_monthly_1 (series_id=? AND report_month=?) |
| `REH-M3-3b-plan` | `447fe2caabe533a43d34df1a77137439f1cda749c20e7e20f7f45b23deb206bb` | SEARCH fund_snapshot_monthly USING COVERING INDEX sqlite_autoindex_fund_snapshot_monthly_1 (series_id=? AND report_month=?) / LIST SUBQUERY N / SCAN CONSTANT ROW |
| `REH-M4-pre-120-plan` | `5cba053f694de5dbb40f34a3f16dbf1928608d334b22890d920268b25964187d` | SEARCH bond_offering_fact USING PRIMARY KEY (accession_number=? AND tranche_seq=?) |
| `REH-M4-pre-121-plan` | `fadddfb9d0ddc05062d936b492f9b5830bd04aef7678e0a58abc00de43a2b8ac` | SCAN bond_offering_fact |
| `REH-M4-post-plan` | `fadddfb9d0ddc05062d936b492f9b5830bd04aef7678e0a58abc00de43a2b8ac` | SCAN bond_offering_fact |
| `REH-M5-p1-plan` | `b5789cb5c72e05439d4ad091b797043667c40bc7545abd95478c170982788106` | SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?) |
| `REH-M5-p2-plan` | `b5789cb5c72e05439d4ad091b797043667c40bc7545abd95478c170982788106` | SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?) |
| `REH-M5-p3-plan` | `a52644c221563f53ad0cbb09cbf26eb60f5d652d00492b895c1030e5ef9aa3da` | MULTI-INDEX OR / INDEX 1 / SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1 (ticker=?) / INDEX 2 / SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1 (ticker=?) / INDEX 3 / SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1 (ticker=?) / INDEX 4 / SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1 (ticker=?) |
| `REH-M5-q1-plan` | `053d274f2850bd67dde07e4bdc54d682d262d35dd79aece7c8fe5edf8ab610c3` | MULTI-INDEX OR / INDEX 1 / SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?) / INDEX 2 / SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?) / INDEX 3 / SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?) / INDEX 4 / SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?) |
| `REH-M5-q2-plan` | `b5789cb5c72e05439d4ad091b797043667c40bc7545abd95478c170982788106` | SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?) |
| `REH-M5-q4-plan` | `6ee5a383dcae75a8102d7e52c44616f1156d969fd46026b0066b4630e8d7f0bc` | SEARCH fel USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?) / SEARCH s USING INDEX idx_snapshot_series (series_id=? AND report_month>?) / SEARCH f EXISTS USING COVERING INDEX idx_holdings_status_series_month (snapshot_status=? AND series_id=? AND report_month=?) / SEARCH c USING COVERING INDEX sqlite_autoindex_fund_exposure_coverage_1 (report_month=? AND holder_entity_id=?) LEFT-JOIN |
| `REH-M5-p5-plan` | `bd7d2d25d80103bcb86218330358bf1c614ce5af4e078ff4dec6fd1886be34e0` | SCAN sqlite_master |
| `REH-M5-p4-plan` | `775f013c3aaf614316d4246eb71b313e1bfc4306b214cacbed2169770b272e6c` | SCAN fund_entity_link |
| `REH-M5-q3-plan` | `b35f1625f2f627b9e66ecd908e34cf3193033c825cd0b98d63b9e2559a57b103` | SCAN fund_entity_link / USE TEMP B-TREE FOR GROUP BY |
| `REH-M5-g3-plan` | `ec982b3955b214c273c198a2940d564aec713db6fd99082de14b26aa9313db5a` | SCAN fund_entity_link / LIST SUBQUERY N / SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?) / CREATE BLOOM FILTER / USE TEMP B-TREE FOR GROUP BY |

## 5. M-6: scan check (F-7): pass
Every `SCAN` line in the 88 trees:

| Scan | Trees | Expected? |
|---|---:|---|
| `SCAN 40-ROW VALUES CLAUSE` | 4 | yes (ptotal apply) |
| `SCAN 11-ROW VALUES CLAUSE` | 1 | yes (ptotal apply) |
| `SCAN fund_entity_link` | 1 | yes (UIT apply; 264 rows measured by P4) |

- `SCAN bond_offering_fact` in the ten ptotal trees: **none**. The five applies and five rollbacks all seek by primary key.
- The two day-rendered statements (COST delete E4, rollback R3) are not in this plan and stay on the day.

### The 13 distinct trees

**T1** · 19 statement(s) · sha256 `4409abd2b07c0b19fe5d517f3f8bb6f2d98d27566ab812231db87b721b164e5e`
```text
SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?)
```

**T2** · 19 statement(s) · sha256 `44fd61d3fa8d5abeeaef83812d9df40861ac80c6d8106a882ffba761a5130ce4`
```text
SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
```

**T3** · 18 statement(s) · sha256 `c18306da1ee6be1b2f58b5ba44fbb51c34c3766696c4b628a2974fec10d3afc4`
```text
SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?)
SEARCH ops_case_event EXISTS USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
```

**T4** · 2 statement(s) · sha256 `5bf2dbdfbeac97ca9d2402af63675d9b0ffc92a025216d4dca92ada385d4f3db`
```text
SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
```

**T5** · 2 statement(s) · sha256 `b69c1f69659b64495439729f72b0c7c7d20a5e520d3f5da22edc929a90f78150`
```text
SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
```

**T6** · 14 statement(s) · sha256 `09377d308f9130e8c8502a006d9bc950fe220f53b37630934d287d7e4ccca5b1`
```text
SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
```

**T7** · 1 statement(s) · sha256 `90ae981935f7dd0fca1b4c70b540c8d463b05e1ee50e1554878e24fb6b8f1ebf`
```text
SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
```

**T8** · 1 statement(s) · sha256 `f18e7d2c60780e3a4ec12e599b30c868dd391eff051197b1b005518210915e77`
```text
SEARCH ops_job_registry USING INDEX sqlite_autoindex_ops_job_registry_1 (job_id=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING COVERING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
SCALAR SUBQUERY N
  SEARCH ops_case_event USING INDEX sqlite_autoindex_ops_case_event_1 (idempotency_key=?)
```

**T9** · 4 statement(s) · sha256 `bfc8e571e20800ceed91db04c8c9d51a983b6bc916e9e0be1a8f7b1c9ef58f6f`
```text
SCAN 40-ROW VALUES CLAUSE
SEARCH o EXISTS USING PRIMARY KEY (accession_number=? AND tranche_seq=?)
```

**T10** · 1 statement(s) · sha256 `a0663316c19456b3d95247ae782509bee79aff8ea5744b6e18e62fd29a2c52e8`
```text
SCAN 11-ROW VALUES CLAUSE
SEARCH o EXISTS USING PRIMARY KEY (accession_number=? AND tranche_seq=?)
```

**T11** · 5 statement(s) · sha256 `9e3fd776236e0440443ce498ebb2eb55c0cc1a99f8f81b8bafa6d3c330b432d6`
```text
SEARCH bond_offering_fact USING PRIMARY KEY (accession_number=?)
```

**T12** · 1 statement(s) · sha256 `259c3abad0a69d96d33ecf47fb452d391a03a24a8a007edf2d3be316200ee0ca`
```text
SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?)
SCALAR SUBQUERY N
  SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?)
SCALAR SUBQUERY N
  MULTI-INDEX OR
    INDEX 1
      SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1 (ticker=?)
    INDEX 2
      SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1 (ticker=?)
    INDEX 3
      SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1 (ticker=?)
    INDEX 4
      SEARCH etf_master USING INDEX sqlite_autoindex_etf_master_1 (ticker=?)
SCALAR SUBQUERY N
  SCAN fund_entity_link
```

**T13** · 1 statement(s) · sha256 `053d274f2850bd67dde07e4bdc54d682d262d35dd79aece7c8fe5edf8ab610c3`
```text
MULTI-INDEX OR
  INDEX 1
    SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?)
  INDEX 2
    SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?)
  INDEX 3
    SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?)
  INDEX 4
    SEARCH fund_entity_link USING INDEX sqlite_autoindex_fund_entity_link_1 (etf_symbol=?)
```

## 6. C-A table: seeks and rows per seek, all 88 statements
**Seeks** = each `SEARCH` in the tree, times the length of its `IN` list or `VALUES` rows. **Rows per seek** comes from the key: `job_id`, `idempotency_key`, `etf_symbol` and `ticker` are unique, so a seek finds at most 1 row. These are read from the plans and keys, **not measured**. Reads D1 may add for the write itself (uniqueness checks, index upkeep) do not show in a tree.

| Statement | Tree | Seeks | Rows each seek can find | Small scan |
|---|---|---:|---|---|
| `m6-jobs-apply-01` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-apply-02` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-apply-03` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-apply-04` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-apply-05` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-apply-06` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-apply-07` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-apply-08` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-apply-09` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-apply-10` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-01` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-02` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-03` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-04` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-05` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-06` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-07` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-08` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-09` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-10` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-11` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-12` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-13` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-14` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-15` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-16` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-17` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-18` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-19` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-20` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-21` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-22` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-23` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-24` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-25` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-jobs-manual-26` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-01` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-02` | T4 | 6 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-03` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-04` | T4 | 6 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-05` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-06` | T5 | 4 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-07` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-08` | T5 | 4 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-09` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-10` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-11` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-12` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-13` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-14` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-15` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-16` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-17` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-18` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-19` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-20` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-21` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-22` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-23` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-24` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-25` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-26` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-27` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-28` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-29` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-30` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-31` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-32` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-33` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-34` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-35` | T3 | 3 | ≤ 1 (unique key) | none |
| `m6-jobs-rollback-36` | T6 | 5 | ≤ 1 (unique key) | none |
| `m6-days-apply-1` | T1 | 1 | ≤ 1 (unique key) | none |
| `m6-days-apply-2` | T2 | 2 | ≤ 1 (unique key) | none |
| `m6-days-rollback-1` | T7 | 3 | ≤ 1 (unique key) | none |
| `m6-days-rollback-2` | T8 | 4 | ≤ 1 (unique key) | none |
| `m6-ptotal-apply-1` | T9 | 40 | tranche-0 facts of one accession, stops at the first 1.2.0 row (average 11.6, local) | 40-row VALUES list |
| `m6-ptotal-apply-2` | T9 | 40 | tranche-0 facts of one accession, stops at the first 1.2.0 row (average 11.6, local) | 40-row VALUES list |
| `m6-ptotal-apply-3` | T9 | 40 | tranche-0 facts of one accession, stops at the first 1.2.0 row (average 11.6, local) | 40-row VALUES list |
| `m6-ptotal-apply-4` | T9 | 40 | tranche-0 facts of one accession, stops at the first 1.2.0 row (average 11.6, local) | 40-row VALUES list |
| `m6-ptotal-apply-5` | T10 | 11 | tranche-0 facts of one accession, stops at the first 1.2.0 row (average 11.6, local) | 11-row VALUES list |
| `m6-ptotal-rollback-1` | T11 | 40 | all facts of one accession, every tranche | none |
| `m6-ptotal-rollback-2` | T11 | 40 | all facts of one accession, every tranche | none |
| `m6-ptotal-rollback-3` | T11 | 40 | all facts of one accession, every tranche | none |
| `m6-ptotal-rollback-4` | T11 | 40 | all facts of one accession, every tranche | none |
| `m6-ptotal-rollback-5` | T11 | 11 | all facts of one accession, every tranche | none |
| `m6-uit-apply-1` | T12 | 12 | ≤ 1 (unique key) | `fund_entity_link`, 264 rows |
| `m6-uit-rollback-1` | T13 | 4 | ≤ 1 (unique key) | none |

### How D1 counted seeks in the reads that ran
These are inferences from this run, for sizing the stops.
- **`IN` list on a unique index: 2 rows per seek.** G2 read 6 for 3 tickers, P1 and P2 read 8 for 4, the registry checks read 36 for 18.
- **`=` or OR-ed `=`: 1 row per seek.** P3 and Q1 read 4 for 4.
- **A seek that finds nothing: 0.** The missing-event look-ups added nothing.
- **`IN` list on the bond key prefix: facts + 2 per seek.** 1.2.0 read 2,332, and 1,990 (the review's local tranche-0 count) + 2 × 171 = 2,332 exactly.

### Estimated rows for the statements where seeks ≠ rows (*est.*)
| Statement | Seeks | 2 × seeks | Estimated rows read | Basis |
|---|---:|---:|---:|---|
| ptotal apply, all 5 | 171 | 342 | ≤ 2,332 plus up to 171 list rows | each guard seek reads no more of an accession than 1.2.0 did |
| ptotal rollback 1 | 40 | 80 | ≈ 1,437 | local 1,357 + 2 × 40 |
| ptotal rollback 2 | 40 | 80 | ≈ 1,700 | local 1,620 + 2 × 40 |
| ptotal rollback 3 | 40 | 80 | ≈ 2,078 | local 1,998 + 2 × 40 |
| ptotal rollback 4 | 40 | 80 | ≈ 2,001 | local 1,921 + 2 × 40 |
| ptotal rollback 5 | 11 | 22 | ≈ 550 | local 528 + 2 × 11 |
| UIT apply | 12 | 24 | ≈ 284 | 264 scan + 16 (two 4-item `IN` lists) + 4 |

The local rollback counts are the review's. I did not check whether they include the 171 new facts, so allow up to 40 more per statement (11 for the last).

## 7. For the release packet (no action taken)
1. **S7 step total (C7-1, 1,100) is too low.**
   - The M-5 set, which is every S7 read-only check run once, is **1,012** (measured).
   - The UIT apply must scan all 264 `fund_entity_link` rows, because its `NOT EXISTS` finds no match. That alone gives 1,276; with the seeks it is **≈ 1,296** (*est.*).
   - In the order P1–P5, G3, apply, Q1–Q4 the total passes 1,100 during the Q checks, after a correct apply, and C7-1 then says STOP / rollback.
   - The limit needs a new figure before Thu 24.
2. **"2 × seeks" would stop correct statements,** as the review's C-A warned. The UIT apply (24 against ≈ 284) and all five ptotal rollbacks are certain or near-certain cases. The ptotal applies are at risk.
3. **"2 × rehearsal figure" may be too tight for checks that read more after the apply.** Today's figures are pre-apply.
   - **Q4:** 8 today, so a stop above 16. After the apply its join finds the four funds' monthly headers and probes holdings and coverage for each. It will read more than today and could pass 16. Not measurable before the apply.
   - **Registry post-check:** 36 today, stop above 72. With 18 events present it should read 54–72 (*est.*), at the edge of the stop.
   - **DAYS post-check:** 1 today, stop above 2. After the apply it should read 2 (*est.*), and 3 after a rollback.
   - **Registry pre-check statement 2:** 0 today, so its stop is "above 0". It reads no table, so that holds.
4. **Bond checks are exact full scans.** 1.2.1 and the post-check each read 11,576, equal to the recorded fact count. After the apply the post-check should read 11,747.

## 8. Not verified
- Rows read by any apply or rollback; only their plans were taken.
- 3b's real cost, and COST E4 and R3.
- The account total after the run, beyond the computed figure in §3.

## 9. Artifacts
- Summary: `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger/summary-d1m-20261222T081412Z-446e.json`, sha256 `92e93e3e25107cc7ab9b651023b0cda71c4bb0d51b7c63cbeafd9402cfd1d317`.
- Per-step output and `.tree.txt` files: `/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger/out/REH-*`.

### Summary JSON (verbatim)
```json
{
  "run_id": "d1m-20261222T081412Z-446e",
  "plan": "reh",
  "plan_sha256": "8171706556ff57995ee6737152dcbbe54d3b0189289d8b1ecd2997319f25b252",
  "ledger": "/Users/navinkumar/MeridianAtlas-work/d1-measure/ledger",
  "test_hooks": [],
  "node_env": null,
  "wrangler_version": "4.96.0",
  "started": "2026-12-22T08:14:12.642Z",
  "status": "complete",
  "stop_reason": null,
  "steps": [
    {
      "step": "REH-M1-g2-plan",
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
      "step": "REH-M1-g2",
      "rows_read": 6,
      "rows_written": 0,
      "projection": 20,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 6,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M2-jobs-pre-2-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 6,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M2-jobs-pre-2",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 10,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 6,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M2-days-post-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 6,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M2-days-post",
      "rows_read": 1,
      "rows_written": 0,
      "projection": 40,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 7,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M2-jobs-pre-1-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 7,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M2-jobs-pre-1",
      "rows_read": 36,
      "rows_written": 0,
      "projection": 100,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 43,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M2-jobs-post-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 43,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M2-jobs-post",
      "rows_read": 36,
      "rows_written": 0,
      "projection": 100,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 79,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M3-pair-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 79,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M3-pair",
      "rows_read": 1,
      "rows_written": 0,
      "projection": 10,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 80,
      "outputs": {
        "m3pair": {
          "months": [
            "2026-05"
          ]
        }
      },
      "stop": null
    },
    {
      "step": "REH-M3-3b-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 80,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M4-pre-120-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 80,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M4-pre-120",
      "rows_read": 2332,
      "rows_written": 0,
      "projection": 4000,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 2412,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M4-pre-121-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 2412,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M4-pre-121",
      "rows_read": 11576,
      "rows_written": 0,
      "projection": 15000,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 13988,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M4-post-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 13988,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M4-post",
      "rows_read": 11576,
      "rows_written": 0,
      "projection": 15000,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25564,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p1-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25564,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p1",
      "rows_read": 8,
      "rows_written": 0,
      "projection": 10,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25572,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p2-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25572,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p2",
      "rows_read": 8,
      "rows_written": 0,
      "projection": 10,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25580,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p3-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25580,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p3",
      "rows_read": 4,
      "rows_written": 0,
      "projection": 10,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25584,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-q1-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25584,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-q1",
      "rows_read": 4,
      "rows_written": 0,
      "projection": 10,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25588,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-q2-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25588,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-q2",
      "rows_read": 8,
      "rows_written": 0,
      "projection": 10,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25596,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-q4-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25596,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-q4",
      "rows_read": 8,
      "rows_written": 0,
      "projection": 20,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25604,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p5-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25604,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p5",
      "rows_read": 167,
      "rows_written": 0,
      "projection": 175,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25771,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p4-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 25771,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-p4",
      "rows_read": 264,
      "rows_written": 0,
      "projection": 285,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26035,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-q3-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26035,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-q3",
      "rows_read": 265,
      "rows_written": 0,
      "projection": 285,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26300,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-g3-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26300,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M5-g3",
      "rows_read": 276,
      "rows_written": 0,
      "projection": 285,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-01-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-02-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-03-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-04-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-05-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-06-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-07-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-08-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-09-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-apply-10-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-01-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-02-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-03-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-04-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-05-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-06-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-07-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-08-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-09-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-10-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-11-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-12-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-13-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-14-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-15-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-16-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-17-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-18-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-19-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-20-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-21-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-22-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-23-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-24-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-25-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-manual-26-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-01-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-02-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-03-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-04-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-05-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-06-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-07-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-08-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-09-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-10-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-11-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-12-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-13-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-14-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-15-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-16-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-17-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-18-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-19-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-20-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-21-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-22-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-23-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-24-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-25-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-26-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-27-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-28-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-29-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-30-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-31-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-32-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-33-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-34-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-35-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-jobs-rollback-36-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-days-apply-1-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-days-apply-2-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-days-rollback-1-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-days-rollback-2-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-apply-1-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-apply-2-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-apply-3-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-apply-4-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-apply-5-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-rollback-1-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-rollback-2-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-rollback-3-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-rollback-4-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-ptotal-rollback-5-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-uit-apply-1-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    },
    {
      "step": "REH-M6-uit-rollback-1-plan",
      "rows_read": 0,
      "rows_written": 0,
      "projection": 0,
      "ratio": null,
      "max_ratio_rise": 1.5,
      "running_total": 26576,
      "outputs": null,
      "stop": null
    }
  ],
  "values": {
    "input": {},
    "m3pair": {
      "months": [
        "2026-05"
      ]
    }
  },
  "ledger_records": 193,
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
    ],
    "m1-g2": [],
    "m2-jobs-precheck-2": [],
    "m2-days-postcheck": [],
    "m2-jobs-precheck-1": [],
    "m2-jobs-postcheck": [],
    "m3-pair-read": [],
    "m4-ptotal-pre-120": [],
    "m4-ptotal-pre-121": [],
    "m4-ptotal-post": [],
    "m5-uit-p1": [],
    "m5-uit-p2": [],
    "m5-uit-p3": [],
    "m5-uit-q1": [],
    "m5-uit-q2": [],
    "m5-uit-q4": [],
    "m5-uit-p5": [],
    "m5-uit-p4": [],
    "m5-uit-q3": [],
    "m5-uit-g3": []
  },
  "ended": "2026-12-22T08:15:59.035Z"
}
```
