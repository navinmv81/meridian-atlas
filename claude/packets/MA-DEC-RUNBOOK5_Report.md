# MA-DEC-RUNBOOK5 — Report (Control v2, Task v2)

```text
PACKET:   MA-DEC-RUNBOOK5 · Control v2 (31c93c6c2e1c5d266ebaad346c119edb2929534c310715f13bb790508f04e71f, verified)
          · Task v2 (1a1d4f403681ebd3d2f870dbb21446401e7607d661b5915a083f4e22fdcce18d, verified)
RUN:      r-20261221T080220Z-e6e8 · LANE_OPENER_v4.md sha256 fc17f98b…b707 (verified) · Mon 21 Dec 2026
ROLE:     Engineering/Ops lead (drafting), interactive Claude Code
OUTPUT:   claude/packets/MA-DEC-GOLIVE_Runbook.md v5 (go-live Thu 24 Dec) — replaces v4 in place; v4 stays in git (1d58e8f)
SCOPE:    Desk only. 0 D1, 0 wrangler, 0 deploy, 0 HTTP except `git ls-remote origin`. No subagents. No code, docs/, secrets
          or .env* read or written. Local reads only (repo files, the d1-measure ledger outputs on disk, node:sqlite date maths).
```

## 0. Preconditions (Task step 1)
- No `.git/*.lock`. Branch `December-2026`. `git rev-parse HEAD` = `ls-remote origin refs/heads/December-2026` = `02ab5488400a09262023aa69a96957682726e68c`.
- Runbook v4 sha prefix `39daa64c580d7279` ✓. All 7 pins match the Task's table ✓ (shasum, 21 Dec).
- `dispatch.mjs check`: eligible = [MA-DEC-RUNBOOK5], running = []; `begin` printed `BEGIN MA-DEC-RUNBOOK5 run r-20261221T080220Z-e6e8`.
- C-1 sources re-hashed: stop2 `8c953cc2232e61d7`, ROUTE.COST `3c763804be065e2e`, SWITCHON.REVIEW `f827028596dabd7b`, EXP.SWITCHON.REVIEW `cc1ff38e038cc83e`, MEASURE.CTRY `2183b488cbdb5652`, MEASURE v8 `f5f824378ccc4e04`, EXPO `a387755221209033`, E1D `69ede8a4d87e90e8`, AUDIT.ML `2f2965cf58afbe83` — all equal the Control's prefixes.
- **Date check:** CLAUDE.md (uncommitted Main Lane edit) still says go-live Thu 31 (DML-1215-6). DML-1221-2 (Founder 07:59–08:00 today) moves it to **Thu 24**; the Control follows DML-1221-2. Runbook v5 uses Thu 24 and records the CLAUDE.md update as an S18 item.

## 1. What changed from v4, by step

| v4 step | v5 | Why (source) |
|---|---|---|
| Header, date, BASE | Thu 24 Dec; HEAD `02ab548` + release-packet commit; `CLOUDFLARE_ACCOUNT_ID` export in the setup block; scratch `~/MeridianAtlas-work/ma-dec-golive-24` | DML-1221-2; Control C-5 |
| M1 (D1R / D1Q / **D1F**) | **D1F removed**; every apply/rollback is D1Q (`--command`); M2 (tool coverage), M3 (lagged `d1-today` + own spend), M4 (C-4: measured figure + stop on first unexpected status, no retry) | Control C-4/C-17; DML-1216-2; stop2 §3 |
| §0 table | proxy row rewritten: switches on (Changes/Overlap/Compare/Exposure stock/**country**), caps 700/2,000, both meters, quoted `src/index.js` lines | b6bec0a; EXP.SWITCHON.REVIEW §1; DML-1221-2 |
| §0 order | Seven blocks on Thu 24 from 07:20Z; **S13 moved last** (new O10) so anonymous `d1-today` is readable before/after every D1 block; S14 not by default; S12 ≥ Mon 28; old-writer deadline Sun 27 04:00Z | Control "What" 1 (d1-today per block) |
| §1.2 (Fri 11 checks) → §1.1 | D-1 adds the proxy switches and R-P switch-off; D-3 diff from `02ab548`; **D-6 = C-10 rehearsal Tue 22** measures the B rows; D-9 no ETF-tab use before S5; D-11 product notes (CTRY §8 (c)) | C-10; CTRY §8 |
| §1.3 PREP commits → §1.2 | release-packet commit P1–P5: stamp `rel-20261224` ×9, `CONSOLE_RELEASE_STAMP`, `patch-rel`, `docs/` regenerated, country flip **with `kill-switch.test.mjs:48` `SHIPPED_ON`** (the test pins the shipped state, `:50`) | RF-1; Control C-5 "site files and stamp belong to the release packet" |
| §1.4 suites → §1.3 | adds `tools/d1-measure` tests; ETF proxy suites named; `SHIPPED_ON` note | — |
| S0.2 | Thu 24, windows 05:50–07:10 / 11:40–12:10 / 17:40–18:10 / 23:50–00:10Z | Control C-5 |
| S0.4 | targets as read 12 Dec (nothing deployed since: Ledger rows 1–4, stop2 §1); enrich `aa39edf6…`; **proxy `9253b611` marked "not a rollback target"** | Control C-5 rollback |
| S0.6 | gates re-derived (§4.3): W0 ≤ 90,000, R0 ≤ 320,000 | §3 below |
| S0.9 (R-EXP1 SPY/QQQ/AGG/BND/MBB) → S0.10 | **IYLD, MBB, EEM** (per-fund measured, W1R5); one call each, no retry | C-4 (no per-fund figure for SPY/QQQ/AGG/BND) |
| **S0.10 (old-proxy holdings-stored + etf-changes)** | **removed** | stop2 §3–§4; Control C-4 "no call on the old proxy that is not measured" |
| S0.11 (Cases tab) | removed (console Cases route unmeasured) | C-4 |
| S0.12 bonds before → S0.11 | kept (`/api/fi/coverage` 1,528 measured) | BND.CHECK §5 |
| new S0.9 | read `exposure_meter_2026-12-24` / `diff_meter_2026-12-24` (expected none: `7cdb345`'s proxy has no meter) | R-5 |
| S1 | stamp `rel-20261224`; mirror `cmp` before the switch; **no page that calls an `/api/` route** | RF-1; C-4 |
| S2 | Drift & Budget loaded **once** + one reload (171,000 + 2), by the Founder; only 0-D1 checks may be re-checked | C-4 |
| S3 | put file = the Founder's 8-entry file built from the 002b file's **`.map`** + `firds-local`; counts/names check; secret format quoted (`ops-api.js:565–571`) | DML-1212-2; AUDIT.ML E11; Control C-5 |
| S4 | unchanged logic; 1b costed as 1a's plan, delete as 1d's `st`; `TODAY` before/after; must end by 11:35 | — |
| **S5** | rewritten: source check of the five switches; **R-5 meter handling**; smallest-first ladder XLE → VOO → IVV (Changes), XLE+IVV → IVV+VOO (Overlap, Compare); cache repeat; **Exposure stock `APPLE INC` then country `US` only** (the measured inputs), each gated on the account; meter rows; holdings-stored, NVIDIA, `A`, L'OREAL removed; COST reader check by comparing months with `cost-1a.json` (0 D1) | R-1, R-2, R-4, R-5; E1D; CTRY; Control C-4 |
| S5 rollback | **R-P switch-off deploy**; never `9253b611` | Control C-5 |
| S6 | R-EXP1 on IYLD/MBB/EEM; BND-02 as v4 | W1R5 |
| S6b | unchanged; reads marked B | BND.BUILD §4 (*est.*) |
| S6c | exactly two page loads, both on measured routes | C-4 |
| S7 | unchanged; reads marked B | — |
| S8 | **D1Q** for all applies; FIRDS `observed_since` **2026-12-27T10:30:00Z** (computed with node:sqlite for 08:00, 13:05, 16:00, 23:59) | M1; Control C-5 |
| S9 | first expbf on new code **Sat 26**; Fri 25 skipped (Friday in `[0,1,3,5]`, `exp-backfill.js:39`) | — |
| S10 | unchanged; schedule quoted from `wrangler-holdings.toml:52` | — |
| S11 | before **Sun 27 10:30Z** | — |
| S12 | earliest **Mon 28**, D1Q, pre-check is a B row | — |
| S13 | **last production step**; `TODAY` immediately before | O10 |
| **S14** | **not run by default**: reads never measured on D1 (old-code end events `rows_read: null`, REHEARSAL.ONLINE §3.2); kept as a Founder option with the `cat` → `curl` → `unset` secret form and gates; first new-code run = **Fri 25 04:00Z cron (55k)** | Control "every live call … measured cost"; DML-1211-10; Control C-5 |
| S15 | S15-lite only on the day; full table moved to the Fri 25 run (watch list) | — |
| S16 | first new-code FIRDS **Sun 27 11:00Z** | DML-1221-2 |
| S18 | adds the S5 Δ figures, meter `c`, R-P deploys; CLAUDE.md date and "proxy rollback = switch-off" | C-15 |
| §3 | updated rows (S5 rollback R-P; D1Q everywhere) | — |
| **§4** | rewritten: **route-call table** (every live call: route/command, worker, measured cost, basis, source, stop rule, who); computed day totals; per-block totals; gates; open items O-1…O-5 | Control "What" 1 |
| §5 | dates moved (Fri 25, Sat 26, Sun 27, Mon 28, Wed 30); Sunday read watch (RF-3); country-bound re-check (CTRY §8 (b)) | — |
| §6.2 | #6 proxy = all switches off (+ `SHIPPED_ON`); every SQL step D1Q; #13 Pages note (old ETF tab gets 503s) | Control C-5 |
| §6.3 | old writer's next run Sun 27 04:00Z | — |
| §7 | C-10 rehearsal Tue 22: R5/R13 in D1Q form, new R14 (measure the B rows smallest first), new R15 | C-10, C-17 |
| §8 | v4's v3-change list replaced by "why v4 failed" and history | — |
| Kept from v4 unchanged in substance | S2 checks 3–5, S3 contract tests, S4 gates and renders, S6b files/vector/post-check, S6c decision (MF-1), S7 EXPECTs, S10 gates (G2, pipeline sha), S11 commands, §6.1, §6.4 options | Control "keep every step that still holds" |

## 2. C-5 list, checked off

| C-5 item | Where in v5 | ✓ |
|---|---|---|
| Date Thu 24 Dec | header, §0, S0.2, every dated line | ✓ |
| Live holdings cron `0 4 * * sun` until the deploy; after it Sun/Wed/Fri; first new-code cron **Fri 25 04:00Z (55k)** | §0 order, S9, S10, S14, §5 | ✓ |
| Freeze windows 05:50–07:10, 11:40–12:10, 17:40–18:10, 23:50–00:10Z | §0 hard limits, S0.2, S4/S9/S12 | ✓ |
| Exposure switch-on at a day boundary or the same day's `exposure_meter_<day>` handled (R-5) | S0.9 (read), S5 "meter handling" (delete only if present, Founder's yes; quoted reset lines `:267`, `:453`), C5-14 | ✓ |
| `docs/` regeneration and stamp `rel-20261224` belong to the release packet; the runbook verifies | §1.2 P1–P4, S0.1 (D-3), S1 Before/Check | ✓ |
| `export CLOUDFLARE_ACCOUNT_ID=ea36070477560935a68ad9110a2fd40b` | setup block | ✓ |
| FIRDS `OPS_INGEST_KEYS` from the `.map` wrapper + `firds-local`, Founder only | S3 | ✓ |
| S14 uses `cat` for the run secret, then `unset` | S14 (option) | ✓ |
| COST N read on the day by pre-check 1d | S0.8, S4.1 | ✓ |
| Already live: the 106 merges | §0 "Already live" | ✓ |
| Proxy rollback = flipping switches off, not `9253b611` | S0.4, S5 rollback, §6.2 #6 and R-P | ✓ |
| Pages rollback `November-2026` `/docs` (`7cdb345`) | S1, §6.2 #13 | ✓ |
| C-4/C-17: no D1/wrangler/HTTP in this packet except `git ls-remote` | §0 of this report | ✓ |
| In the runbook: no unmeasured call on the old proxy | S0.12, §4.1 "Removed" | ✓ |
| New proxy checks start at XLE, then IVV/VOO (R-1), stop rules from measured cost | S5 checks 2–5, §4.1 C5-2…C5-8 | ✓ |
| Uncached Exposure checks kept to the minimum, total stated | one stock + one country: 248,515 + 539,394 = **787,909** | ✓ |
| Every D1 command `--command`, never `--file` with `--remote` | M1; `grep -c -- '--file' runbook` gives only the prohibition text | ✓ |
| Prefer `tools/d1-measure` where it can express the check | M2: no go-live check is a kit statement; open item O-2 | ✓ (with O-2) |

## 3. Day totals and their arithmetic

Computed with `node` on 21 Dec (scratch script, inputs are the §4.1 budgets; N = 8 shown):

```
unmet  S0 = 20 + 9 + 791 + 750 + 4 + 786 + 6,503 + 742 + 1,528                           = 11,133
       S2 = 491 + 171,000 + 2                                                             = 171,493
       S4 = 750 + 750 + 9 + 791 + 791 + 750 + 8 + 9                                       = 3,858
       S5u = 5 × 7 = 35, + 2 meter rows                                                    = 37
       S6 = 786 + 6,503 + 742 + 1,528                                                     = 9,559
       S8 250 · S6b 1,000 · S6c 2 × 1,528 = 3,056 · S7 1,100 · S10 10 · S15 20
       total                                                                              = 201,516
diff   1,002 + 22,287 + 16,547 + ⌈532 × 22.88⌉ 12,173 + 21,060
       + (335 + 6,622 + ⌈532 × 8.10⌉ 4,310) 11,267 + (6,622 + 6,736 + 7,554) 20,912      = 105,248   (charged max(rows, 2,000): 106,246)
expo   248,515 + 539,394                                                                  = 787,909
GO-LIVE READS                                        201,516 + 105,248 + 787,909          = 1,094,673
GO-LIVE WRITES       4 + 3 × 8 + (2 × 7 + 2 × 2) + 171 + 8 + 100                         = 325
rest of day writes   600 + 501 + 501 + 200                                                = 1,802
metered ceiling      3,280,000 + 500,000 + 165,000 (RF-3)                                 = 3,945,000
worst reads excl R0  201,516 + 3,945,000 + 374,000                                        = 4,520,516
R-gate               5,000,000 − 150,000 − 4,520,516                                      = R0 ≤ 329,484  → use 320,000
W-gate               100,000 − 5,000 − 325 − 1,802                                        = W0 ≤ 92,873   → use 90,000
Block-4 gate         4,850,000 − 3,945,000 − 374,000 − 14,782                             = account ≤ 516,218
expected day         72,018 + 1,094,673 = 1,166,691 reads (23 %);  133 + 325 + 1,802 = 2,260 writes (2.3 %)
S14 option           W ≤ 95,000 − 17,500 − 1,802 = 75,698;  R0 ≤ 329,484 − 260,000 = 69,484
exposure meter       after S5 c = 787,909; left for the public on Thu 24: 2,500,000 − 787,909 = 1,712,091
```

Measured background used for "expected": Fri 11 Dec, 72,018 reads / 133 writes for the whole day to 18:30Z (REHEARSAL2 §3);
Thursday-morning R0 analogues ≈ 46k (Thu 17, DML-1217-3; Sat 12 08:42Z 46,382, stop2 §2). The 374,000 rest-of-day allowance is
the DAYS *estimate* kept from v4 (not a D1 measurement; it is background, not a call the runbook makes).

## 4. Findings for the Main Lane (no action taken)
1. **CLAUDE.md is stale on the date** (Thu 31) — DML-1221-2 says Thu 24. Runbook S18 item 2 carries the fix.
2. **The country flip breaks `kill-switch.test.mjs` unless `SHIPPED_ON` (`:48`) changes with it** (`:50` asserts each switch equals its shipped value). The release packet's commit and every R-P switch-off must edit both. D-3 and P5 now allow that file.
3. **Unmeasured D1 statements remain in the release** (B rows): registry pre/post and applies, S6b precondition/guard, UIT P1–Q4, G2, 3b, S12 pre-check. All touch small tables; none has a D1 figure. v5 makes the C-10 rehearsal measure the read-only ones smallest first (R14); otherwise the step waits.
4. **The country cost bound expires with the Fri 25 cron** (CTRY §8 (b): 5,585 of 8,968 delta used; a 55k-write run adds ≈ 6.1k rows). A served-set re-check needs a new d1-measure plan (step ids cannot repeat). Open item O-4.
5. **S14's read cost has never been measured** (the new holdings code has not run; old end events record `rows_read: null`). v5 defaults to the Fri 25 04:00Z cron as the first new-code run — on Christmas Day, unattended. Founder call O-3.
6. **The proxy has no safe version to roll back to**; R-P is a source edit + deploy on the day and needs to be named in the /change-request (O-5).
7. **`d1-today` lags 25–30 min**, so a per-block "after" read shows the block only later; v5 pairs it with the unlagged `meta.rows_read` and meter headers (M3).

## 5. Files and actions
- **Written:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` (v5, replaces v4) and this report.
- **Committed unedited:** this packet's Control v2 and Task v2, and the 7 pinned records of the Task's table.
- **Not written:** Status files, STATUS_BOARD, `claude/factory/`, LANE_OPENER, CLAUDE.md, Decisions Log, code, `docs/`.
- **Network:** `git ls-remote origin` and the `git push` only. No D1, wrangler, deploy, route call, secret or `.env*` read.
- **Local reads outside the repo:** `~/MeridianAtlas-work/d1-measure/ledger/out/D2-size.json`, `D2c-coverage.json` (size data, read-only); folder names under `~/MeridianAtlas-work/` (no key file opened).
