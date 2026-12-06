# MA-DEC-GOLIVE.PLAN.REVIEW — Report (independent review of the go-live runbook at `bc4ab7b`, re-targeted to Thu 10 Dec)

```text
PACKET:     MA-DEC-GOLIVE.PLAN.REVIEW · Control v1 b1f5b24b…33e3 · Task v1 c03cca79…0206 (both match _Status.json)
RUN:        r-20261206T134220Z-9f0b · interactive · LANE_OPENER_v4 (fc17f98b…b707 verified) · Sun 6 Dec 2026
EXECUTED:   Independent Architect reviewer, with Ops/Tech-Ops, ETF PL and Entities PL view (did not write the runbook)
PRECHECKS:  no .git/*.lock · branch December-2026 · HEAD bc4ab7b = origin/December-2026 · PLAN report sha 825b620b7d459abd… (prefix matches) ·
            pins: December_Decisions_Log.md fc304fa0…7b3b (match), MA-DEC-GOLIVE.PLAN_Status.json bc708bf5…8c86 (match)
INPUTS:     claude/packets/MA-DEC-GOLIVE_Runbook.md, MA-DEC-GOLIVE.PLAN_Report.md, the PLAN Control's sources, DML-1206-6
ACTIONS:    read only. No D1, no deploy, no Cloudflare/GitHub call, no secret, no .env*, no subagent. Experiments in the session scratchpad only
            (in-memory node:sqlite run of Appendix A; reading wrangler 4.96.0's own source for --dry-run and d1 --file behaviour).
VERDICT:    PASS_WITH_NOTES — the order, coverage, budget arithmetic and rollback design are sound. Three must-fix items (M1–M3) are
            runbook text corrections that the release packet must carry before the rehearsal; none needs code. Thu 10 is feasible only
            with the Founder-window re-order in §5.3 and the gate in DML-1206-6.
```

## 0. Summary

| Q | Topic | Result |
|---|---|---|
| 1 | Coverage | **PASS** — 18 IDs sampled, all covered; 2 wording/gate notes (N1, N2) |
| 2 | Order | **PASS** — O1–O7 correct; one missing gate (S9 → S10, N2) |
| 3 | Commands | **FAIL → must-fix M1, M2** — `D1F` (remote `--file`) cannot show pre/post-check rows or `meta.changes`; manual `/run` emits no Ops heartbeat |
| 4 | Budget sheet and gates | **PASS** — sums re-added and correct; S0 gates safe; FIRDS skip agreed (on Thu 10 S16 is unnecessary) |
| 5 | Re-target to Thu 10 | **PASS_WITH_NOTES** — 31 date-bound lines (§5.1); Thu 10 not unsafe, but S14 likely gated out and the Founder's ≈ 3 h needs a re-order (§5.3) |
| 6 | Release-prep packet | Scope defined (§6), ready to issue |
| 7 | Rehearsal | **PASS_WITH_NOTES** — executable offline except R3/R6/R9; dry-run never prints crons (M3) |

**Must-fix before the rehearsal (runbook v2, carried by the release packet):**

- **M1 — `D1F` cannot evaluate any pre-check, post-check or `changes` gate.**
  - `wrangler d1 execute --remote --file` goes through D1's import API. Source: wrangler 4.96.0, `wrangler-dist/cli.js`, `executeRemotely`, lines 185684–185786.
  - It returns one file-level row only: `Total queries executed`, `Rows read`, `Rows written`. It returns no SELECT result rows and no per-statement `meta.changes`. It also warns that the DB "will be unavailable to serve queries" while it runs.
  - Project precedent agrees: MA-NOV-BOND.APPLY report line 204 says "`--file` returns only a file-level total".
  - **Steps affected:** S4.2 (expects `changes` = 6; the file's own header, `ma-dec-hld-cost-2-delete.sql:8`, says to use `--command`), S7.1, S7.3, S7.4, S8.1, S8.5, the DAYS F2 post-check, S12.1, S12.4, and the §6.2 verifications.
  - **As written, every one of those stop rules is blind.** The lane cannot see an `EXPECT` line, so it either stops at S7 or proceeds unchecked.
  - **Fix (text only):**
    - Every pre-check and post-check runs as `--command` (one statement each, or the whole read-only file via `--command "$(cat <file>)"`, which the query API returns per statement).
    - Single-statement applies whose `changes` is gated also use `--command` (the S4.2 delete, the S7.3 link apply).
    - Multi-statement applies (registry, cases) may use `--file --yes`. Their gate is then the `--command` post-check, never the file total.
    - Add `--yes` to the `D1F` macro.
- **M2 — the manual `/run` (S14) writes no `ops_job_run` row, so S15's heartbeat checks have nothing to read.**
  - `holdings-pipeline.js:95–113`: the `/run` branch calls `runHoldingsPipeline(env)` with no `heartbeat()` wrapper. Only `scheduled()` (`:85–91`) emits the end event.
  - **S15 checks with no data on Thursday:** the `ops_job_run` query, `write_limit`, `detail.tier`, `detail.cursor_fallback`, `detail.held`, the `per_etf` c-ratio, and the Ops `job_frozen` live check.
  - **Fix (text only; no code, so `PREFLIGHT2_PIPELINE_SHA` stays pinned):**
    - S15 reads the S14 tail (`$GL/holdings-run-tail.txt`). The run logs `tier N due …, cursor from O of T, P planned, limit L` (`:277`), `Holdings cursor: series unset` (`:169`) and `Batch done … Held: … No filings: …` (`:342`).
    - S15 also reads the `holdings_pipeline_state` keys it already queries.
    - The heartbeat-based checks, the FROZEN note-5 live check and CURSOR §7.5 "an end event exists" move to the **first cron run**, Fri 11 04:00Z.
    - Say plainly that an empty `ops_job_run` result after S14 is expected, not a failure.
- **M3 — `wrangler deploy --dry-run` never prints cron triggers or observability.**
  - In `cli.js:315178` the dry run returns before `triggersDeploy`.
  - R2's expectations "cron `0 4 * * sun,wed,fri`, observability on" (holdings) and "crons unchanged" (enrich) cannot be met from its output.
  - **Fix:** R2 checks those from the toml text (`grep -A1 '^\[triggers\]'`, `grep -A1 '^\[observability\]'`). The deploy output at S9 and S10 stays the live check (F5).

## 1. Q1 — Coverage (sample of 18 condition IDs, checked against the source text)

| # | Condition (source) | Source says | Runbook step | Result |
|---|---|---|---|---|
| 1 | CURSOR.R §7.2 | read `etf_offset` (163 + 6 Dec), `last_run_status`, no `etf_cursor_series`, `hold_all_jobs` false, six `offset_*` before deploy | S0.8 (same list) | PASS |
| 2 | CURSOR.R §7.5–§7.6 | Sunday end event, `cursor_fallback 'unset'` first run only; second run starts at `etf_cursor_series` | S15, §5.1 | PASS, but see **M2**: the manual run has no end event, so §7.5 is satisfied at Fri 11 04:00Z, not at S15 |
| 3 | FROZEN.R N7 / release note 4 | `d9c3c386…` sufficient; re-record if a secret rotates | S2 before, O4, S3 | PASS |
| 4 | CR.R M4 | no readers-only rollback after the writer | S5/S6 "only before S10", S10, §6.2 #3 → #6/#7 | PASS |
| 5 | CR.R M6 | data-driven delete; stop if the set differs | S4.1 | PASS |
| 6 | COST.R N5 | hold `hold_all_jobs` **or** confirm no `/run` caller (boost included) from step 1 to 5 | S0.5 (no-caller method + boost paused) | PASS |
| 7 | COST §3a.4 / COST.R R3 | 3a = 0, 3b = 0 before any reader or writer | S4.3 HARD GATE | PASS (gate only works once M1 is fixed) |
| 8 | COST §3 step 2 | delete via `--command`, read `meta.changes` = 6 | S4.2 uses `D1F` | **FAIL → M1** |
| 9 | EXP.R N6 | no X1-only rollback after the writer; verify X1 at 4a | S5 "all before S10" | PASS |
| 10 | EXP.R N7 | `9253b611` is pre-daae367, "≈ 2–4M per search" | S5 rollback says "≈ 1.9M" (DML-1204-4 figure) | NOTE **N1**: use "≈ 1.9–4M" so the warning is not understated |
| 11 | EXP3.R N2 | if `stock=A` Δn > reserve, raise `EXPOSURE_CLAIM_RESERVE` | S5.3 | PASS, plus budget note **N4** |
| 12 | UIT.R G2 | `etf_master` CIK PK read before the writer | S10 before 2 | PASS |
| 13 | UIT.R G3 | no shared `entity_id`, after P1–P5, before apply | S7.2 | PASS |
| 14 | JOBS.R G2 / F1 | #5 and the switch in one session, before the first Sunday 10:30Z after apply | S8 + S11 | PASS (date → Sun 13, §5.1) |
| 15 | SECURE.R C2 | stamp + meridian-ops after Pages in the release path | O1, S1 → S2, S18 | PASS |
| 16 | SECURE.R C4 | re-read ops/proxy/enrich targets before each deploy, after the JOBS put; proxy rollback reopens `/api/ops-health` | §2 preamble, S2/S3/S5/S9 "Before", S5 rollback | PASS |
| 17 | DAYS.R F6 + §4 rollback 2 | `triggers deploy` from an old tree first (`crons = ["0 4 * * sun"]`) | §6.2 #2 (tree `b3a9be8`; verified `crons = ["0 4 * * sun"]` and the source of `b12dc029`, Ledger row 2) | PASS |
| 18 | DAYS.R §4 step 3 / Q6 | enrich (`[0,1,3,5]`) before the first Wed/Fri cron; never roll enrich back alone while Wed/Fri | S9 before S10; S9 rollback; §6.2 #10 | PASS, but **N2**: S10's list of gates does not include "S9 deployed and `env.OPS` shown". If S9 stops or is rolled back and S10 still deploys, Fri 04:00 meets an old enrich and reopens the ≈ 114k Wed/Fri path |
| + | PF.R C1 / C2 | EXPLAIN at step 0; enrich outside 05:50–07:10, `env.OPS` in output | S0.7, S9 | PASS |

**Not in the coverage table (all arose after the runbook, or are new):**
- **DML-1206-6's gate items** — Founder ≈ 3 h after 07:10Z, rehearsal passed, D1 work (dupes, bond counts, EXPLAINs, restore drill) done Mon–Wed — need a D-row in §1.2 (→ §5.1 row 4).
- **N3 — S10 check 2.** It expects `GET /status → 200 text`. GO2 removed the `/status` route (Ledger row 2), and today any unknown path falls through to `200 Holdings Pipeline Worker` (`:116`). The check passes, but proves nothing. Reword it to "`/status` → 200 with body `Holdings Pipeline Worker` (no aggregates)".

## 2. Q2 — Order

- **O1–O7 are resolved correctly.** I re-derived every pairwise constraint:

| Constraint | Source | Holds? |
|---|---|---|
| Pages before meridian-ops | SECURE §2, C2 | S1 → S2 |
| meridian-ops before holdings | FROZEN Q5, DAYS §4, PF Q7 | S2 → S10 |
| meridian-ops before proxy (closes `/api/ops-health`) | SECURE §2 | S2 → S5 |
| migration → readers → writer | COST §3 | S4 → S5 → S6 → S10 |
| link migration between readers and writer | UIT G1 | S5/S6 → S7 → S10 |
| key → registry → switches → cases | JOBS G1 | S3 → S8 → S11 → S12 |
| registry F2 → enrich → holdings | DAYS §4 | S8 → S9 → S10 |
| enrich binding before Access | DAYS F3, SECURE C5 | S9 → S13 |
| Access only after meridian-ops | SECURE C5 | S2 → S13 |
| case I1/I2 after registry #1 | JOBS | S8 → S12 |

- **No step depends on a later one.**
- **Trigger-first rollback** (§6.2 #2 → #3) and **readers never alone after the writer** (§6.2 #3 before #6/#7) are correct.
- **Ops before Pages on rollback** (#12 → #13) is also correct: the new console needs the new Ops.
- **Gap N2** (above): add to S10's gates "S9 enrich-v1 live with `env.OPS`; not rolled back". The order is right; only the gate is missing.
- **O6:** starting at 07:15Z is correct. On Thu 10 the old enrich (skip set `[0,1]`) still fires at 06:00 and 06:50, so nothing changes.

## 3. Q3 — Commands

- **Paths.** All 41 paths I checked exist at `bc4ab7b`:
  - the 5 tomls, 4 COST and 4 UIT SQL files, 5 registry and 3 cases SQL files;
  - `case-cleanup.mjs`, `ingest-contract.mjs` (suites `auth` / `validation` / `idempotency`, `:21`, `:114–116`), `patch-rel.test.mjs`, `console-page.js`;
  - the FIRDS and boost scripts, both root runner copies, `generate-docs.mjs` (`--dry-run` → `os.tmpdir()`, `:64–65`), the pinned wrangler (4.96.0), and the boost pause flag.
- **Worker / config pairs are correct:**
  - `wrangler.toml` = meridian-proxy, with only a DB binding;
  - `wrangler-holdings.toml` = meridian-holdings, `crons = ["0 4 * * sun,wed,fri"]`, no `[observability]` yet (P5);
  - `wrangler-entities-enrich.toml` = crons `0 6`, `50 6`, `[[services]] OPS → meridian-ops`;
  - `wrangler-ops.toml` = no routes, no crons;
  - `wrangler-entities-api.toml`.
- **Rollback commands and targets match the sources.** COST runbook §2: `b12dc029…`, `9253b611…`, `e35d7c55…`. FROZEN: `d9c3c386…`.
- **LaunchAgent rollbacks** (`SEED_SCRIPT_REL=firds-local-seed.mjs`, `RUN_SCRIPT_REL=entities-enrich-boost-run.mjs`) match the installers' own rollback lines: `firds-seed-install.sh:34,46`, `entities-enrich-boost-install.sh:56,76`.
- **No secret appears.** S14 uses a variable placeholder. The header name `X-Holdings-Run-Secret` is correct (`:104`). S3 keeps the key in the Founder's Terminal.
- **Targets are re-read before each deploy:** yes for S2, S3, S5, S6, S9, S10 and §6.2 (the §2 preamble plus each step's "Before").
- **Defects:**
  - **M1** (`--file`) and **M2** (no heartbeat on `/run`) — see §0.
  - **N5 — S12.3.** `case-cleanup.mjs` defaults I3/I4 to their 1 Dec expected counts when `--I3`/`--I4` are not given (`:183–185`). If the live counts differ, those groups write nothing. This fails closed, but silently. Pass `--I3 <n> --I4 <n>` from the pre-check, as for G1–G3.
  - **N6 — S0.4.** `deployments list` is fine. Add `--json` where available, or record the full id from `versions list`, so the full UUID is recorded and not a truncated column.

## 4. Q4 — Budget sheet and gates

**Re-added.**
- **Cumulative writes:** 4 → 22 → 32 → 40 → 140 → 1,640 → 19,140 → 20,140. Correct.
- **Cumulative non-exposure reads:** 15k → 187k → 194k → 199k → 209k → 212k → 472k → 492k → 892k. Correct.
- **W-gate:** 100k − 19.1k − 3.3k − 5k = 72.6k, so `W0` ≤ 72,000 is correctly rounded down. The no-S14/S16 tier allows `W0` ≤ 88,000 (100k − 1.64k − 3.3k − 5k ≈ 90k), also rounded down. Correct.
- **R-gate:** 4.85M − 3.45M − 0.374M = 1.026M, and 1.026M − 0.477M ≈ 0.55M → `N` ≤ 0.54M. Correct.
- **Assessment:** the gates are safe — they use the exposure meter's ceiling (2.5M + 0.75M reserve + 0.2M refusals), not an estimate.

**Notes:**
- **N4 — the R-gate assumes no single miss exceeds the 750k reserve.** If S5.3 measures Δn > 750k, the meter's ceiling is no longer a hard bound for the rest of the day.
  - Add to S5.3: "If Δn > 750k, skip S5.7 (the L'OREAL miss). Recompute the R-gate with ceiling = 2.5M + Δn + 0.2M before S14/S16."
  - Still no code change at go-live.
- **Thu 10 `W0` expectation.** expbf's own guard holds the account at ≤ 60k + 25 % of its last batch, i.e. ≤ 75k (DAYS report row 61, footnote 70).
  - The back-fill is projected to end ≈ 10–11 Dec (DAYS.R Q6). So Thu 10 06:00/06:50 may still be a back-fill morning, with `W0` up to ≈ 75k, not "≈ 20–30k" as §4.2 states.
  - The gate already handles this: 72k < `W0` ≤ 88k → GO without S14/S16.
  - §4.2/§4.3 should say **"expected `W0` 20–75k on Thu 10; S14 likely gated out if the back-fill ran"**.
- **FIRDS (item 1). Agree: skip.**
  - On Thu 10 the reason for S16 disappears. DML-1205-6 F1 proposed it only because the first new-code FIRDS run fell inside the freeze (Sun 20).
  - With a Thu 10 go-live, the first scheduled new-code FIRDS run is **Sun 13 11:00Z**, outside the freeze (freeze is Fri 18, DML-1128-2, unless the Main Lane moves it). Monday–Wednesday then remain for remediation.
  - **Recommendation:** drop S16 from the Thu 10 plan, and keep it only for the Thu 17 fallback.
  - **Measured gate, if the 17 fallback needs it:** at S16, read the account `rowsRead` `R` and the meter `c`. Run only if `R + (3.45M − c) + 0.15M (Ops + site rest of day) + 0.40M ≤ 4.85M`.
  - This is the runbook's formula with measured inputs. It passes only on a day when public exposure use stays well below its ceiling. Record it as a decision, as §4.4 says.

## 5. Q5 — Re-target to Thu 10 Dec

### 5.1 Every date-bound line that changes

Dates below are UTC unless marked London.

| # | Runbook location | Was (17 Dec plan) | Becomes (10 Dec) |
|---|---|---|---|
| 1 | Header "FOR", "DECISION", §0 "Order used here", §2 title, §4 title | Thu 17 Dec; release packet issued Wed 16 | **Thu 10 Dec**; packet issued **Wed 9**; DECISION cites DML-1206-6 (fallback Thu 17) |
| 2 | §0 table and §1.3 P1–P3, S1 "Before"/checks, S2 check 5, S18.2 | `?v=rel-20261217`, `CONSOLE_RELEASE_STAMP 'rel-20261217'` | **`rel-20261210`** (re-bump only if any `App/` file changes before a 17 Dec fallback) |
| 3 | §1.1 Rehearsal window | Thu 10 – Tue 15 | **Mon 7 – Wed 9** (no D1 on Sunday, DML-1206-5) |
| 4 | §1.2 title "The day before (Wed 16 Dec)" | Wed 16 | **Wed 9**. Add **D-10:** the DML-1206-6 gate — Founder available ≈ 3 h from 07:10Z; rehearsal passed; D1 work (dupes, bond counts, EXPLAINs, restore drill) done Mon–Wed. Otherwise → Thu 17 |
| 5 | §1.2 D-6 | "13 Dec and 16 Dec facts … Sun 13 holdings end event (old code, c ≈ 11); expbf after back-fill ended ≈ 10–11 Dec" | **Sun 6 Dec** holdings end event (old code) and the **Tue 8 / Wed 9** expbf figures; back-fill **may still be running** on Thu 10 |
| 6 | §1.2 D-7 usage | fresh 5-hour window, ≈ 10 h across two windows | Weekly usage resets Wed 08:00 (DML-1206-6). The **reset credit expires Thu 10 22:00 GMT** (DML-1128-2): finish S18 well before 22:00; any rollback after 22:00 runs on normal weekly usage |
| 7 | §1.2 D-9 | no exposure searches until S5 on 17 Dec | until S5 on **Thu 10** |
| 8 | §1.3 title "built and reviewed before Wed 16" | Wed 16 | **build Mon 7, review Tue 8** (§6) |
| 9 | S0.2 | "Thu 17 Dec" | **Thu 10 Dec** |
| 10 | S0.5 and §6.3 | "cannot resume before Sun 20 04:00Z" | **Sun 13 04:00Z** |
| 11 | S0.6 / §4.2 expected `W0` | ≈ 20–30k | **20–75k** (back-fill may still run Thu 10; §4) |
| 12 | S0.8 | `etf_offset` = 163 + 6 and 13 Dec | **163 + 6 Dec** (CURSOR.R §7.2 wording) |
| 13 | S5.6 meter key | `exposure_meter_2026-12-17` | **`exposure_meter_2026-12-10`** |
| 14 | S8.1 FIRDS `observed_since` | 2026-12-20T10:30:00Z, "any apply before Sun 20 10:59Z" | **2026-12-13T10:30:00Z**, valid for any apply before Sun 13 10:59Z. Verified: `date('2026-12-10 08:00','-11 hours','+1 day','weekday 0')` = 2026-12-13 |
| 15 | S8 rollback note | "Fri 18 04:00 … false `job_missed`" | **Fri 11 04:00** |
| 16 | S9 checks | next 06:00Z Fri 18 | **Fri 11** |
| 17 | S11 | "before Sun 20 10:30Z" | **before Sun 13 10:30Z** |
| 18 | S15 SQL | `started_at >= '2026-12-17T07:00Z'`; `writes_today_2026-12-17` | **`2026-12-10T07:00Z`**; **`writes_today_2026-12-10`** (and M2: the run row will be absent) |
| 19 | S16 | first observation Sun 20 11:00Z | **drop for Thu 10**; first scheduled new-code FIRDS run **Sun 13 11:00Z** (§4) |
| 20 | O5 | first cron Fri 18 / Sun 20; FIRDS Sun 20; COST §5 after = S15, Fri 18, Mon 21 | **Fri 11 04:00 / Sun 13 04:00; FIRDS Sun 13 11:00Z; after = S15, Fri 11, Mon 14**. O5 then matches CURSOR.R §7's original "Thu 10 – Fri 11; first observed Sunday 13" |
| 21 | §4.3 / §4.5 | "Sunday 20 Dec (first Sunday on new code)" | **Sunday 13 Dec**; the Cloudflare 80 % writes alert is expected Sun 13 (DML-1206-4) |
| 22 | §5.1 row "Thu 17 22:00 London" | Thu 17 | **Thu 10** |
| 23 | §5.1 "Fri 18 04:00" (first Wed/Fri cron, 55k) | Fri 18 | **Fri 11 04:00** — now also where the heartbeat checks of M2 run |
| 24 | §5.1 "Fri 18 06:00" expbf skipped | Fri 18 | **Fri 11 06:00**: the new enrich skips Friday even if the back-fill is unfinished |
| 25 | §5.1 "Fri 18 (day after)" exposure meter | Fri 18 | **Fri 11** |
| 26 | §5.1 "Sat 19 06:00" first back-fill day after the link migration (UIT.R G5) | Sat 19 | **Sat 12 06:00** |
| 27 | §5.1 "Sun 20 04:00" (80k, alert) and "Sun 20 11:00" FIRDS, owner Founder ≈ 11:30Z | Sun 20 | **Sun 13** (same owners) |
| 28 | §5.1 "Mon 21" entities-seed (65k headroom) and R-EXP1 / P1 compare | Mon 21 | **Mon 14** |
| 29 | §5 heading "freeze from Fri 18" | Fri 18 | **Main Lane decision needed:** DML-1206-6 moved the date only. Recommend the freeze stays from **Fri 18**, so Fri 11 – Wed 16 serve as observation and remediation days. Deferred S12/S14 can run there (§5.3) |
| 30 | §6.1 soft point 2 | Sat 19 06:00Z | **Sat 12 06:00Z** |
| 31 | §7 R10 | Sun 13 Dec old-code run as baseline | **Sun 6 Dec** old-code run (already happened; read it Mon 7) |

**Expbf end date and back-fill pace.** From Fri 11, the new skip set `[0,1,3,5]` leaves the back-fill only Tue/Thu/Sat. If it is unfinished on Thu 10, the remainder takes ≈ +⅔ elapsed time (DAYS.R Q6). Record this as expected, not a fault.

### 5.2 Is Thu 10 unsafe in a way 17 is not?

**No safety blocker. Four differences, each handled:**

1. **expbf may still be at its back-fill bound Thu 10 morning** (≤ 75k). The S0 W-gate measures it. At worst, S14 is gated out, and the first new-code observation is the Fri 11 04:00Z cron — outside the freeze, with Mon–Wed to react. For a 17 Dec go-live it would be Fri 18, inside the freeze. So the observation is degraded, not unsafe.
2. **Old enrich on Thu 10 morning.** Its skip set is `[0,1]`, and it runs Thu as today. The session starts at 07:15Z after both firings (O6). The new enrich (S9) is live before Fri 11 06:00, so Friday is skipped after the 04:00 55k cron. This is safe **provided N2's S10 gate is added**.
3. **The preparation window is compressed.** Release-prep build and review, rehearsal, the DML-1206-6 D1 work, the release packet and its `/change-request` all fall Mon 7 – Wed 9. CLAUDE.md plans one Founder checkpoint a day, so Wed 9 carries two (rehearsal sign-off and release approval). This is a schedule risk, which DML-1206-6's fallback already covers. It is not a safety issue.
4. **Founder availability ≈ 3 h (DML-1206-6) against a plan that keeps the Founder present 07:15–16:45.** This is the real gap → re-order in §5.3.

### 5.3 Recommended Thu 10 order (same constraints; Founder block first)

Every pairwise order in the §2 table still holds. Only S8, S9, S11 and S13 move earlier, because none depends on the COST chain.

- **Founder block, ≈ 07:15–10:35Z:** S0 → S1 Pages → S2 meridian-ops → S3 key → S8 registry (JOBS #1–#5, #7 and DAYS F2) → S9 enrich → S11 agents → S13 Access.
  - Confirm the #7 list on Wed 9, so S8.2 is a nod on the day.
- **Lane block, ≈ 10:40–13:30Z (Founder reachable for a rollback decision, not at the keyboard):** S4 COST migration → S5 proxy (checks that run into 11:40 pause for the freeze, resume 12:10) → S6 → S7 → S10 → S15-lite (tail and state, per M2).
- **Deferred to a pre-freeze weekday** (Mon 14 / Tue 15, not Sun/Wed/Fri):
  - S12 case clean-up — needs same-day counts and the Founder's confirmation; bookkeeping only.
  - S14 manual `/run` — optional on Thu 10 anyway; the Fri 11 cron is the observation.
- **Unchanged:**
  - The hold runs S4 → S10.
  - If S10 does not happen on Thu 10, roll DAYS F2 back the same day (S8 rollback note).
  - S16 is dropped.
  - S18 records follow S10/S15 on Thu 10, before 22:00.

## 6. Q6 — Release-prep packet (issue as **MA-DEC-GOLIVE.PREP**, build Mon 7, review Tue 8)

**Base:** `December-2026` at `bc4ab7b` (or the latest Main Lane head). **Write owner:** Engineering Lead. **No D1, no deploy.** One commit, pushed.

| # | File(s) | Change | Test / proof |
|---|---|---|---|
| P1 | `App/index.html` | 9 local `<script src>` stamps `rel-20261127` → `rel-20261210` | `ops-secure` [S] equality; `patch-rel` |
| P2 | `App/Ops/src/console-page.js:25` | `CONSOLE_RELEASE_STAMP = 'rel-20261210'` | `ops-secure.test.mjs:207–208` |
| P3 | `App/Ops/tests/patch-rel.test.mjs:34` | the pinned stamp → `rel-20261210` | the test itself |
| P4 | `docs/` (11 files) | `node generate-docs.mjs`; `docs/.nojekyll` kept | `ops-a.test.mjs` 41/41 |
| P5 | `App/ETF Refresh/wrangler-holdings.toml` | add `[observability]` `enabled = true` (DML-1203-3, CURSOR.R Q7(d)) | `git diff` shows only this block; pipeline sha unchanged (`uit-build` 13/13) |
| P6 | `App/Corporate Atlas/tests/firds-ops-seed.test.mjs:206–214` | replace `[safe for Sun 6 Dec]`: assert the installer default is `scripts/firds-local-seed.mjs`, and if the plist exists, accept **either** the old (`firds-local-seed.mjs`) or the new (`scripts/firds-local-seed.mjs`) path and print which — green before **and** after S11 | the test; JOBS.R F2/G4 |
| P7a | `App/Ops/migrations/registry-2026-12-holdings-days-apply.sql` | Appendix A apply, unchanged (verified below) | P7d |
| P7b | `…-holdings-days-postcheck.sql` | Appendix A post-check, **one statement, for `--command`** | P7d |
| P7c | `…-holdings-days-rollback.sql` | **Two fixes to Appendix A** (below): (1) guard on the whole value, (2) rollback audit event first | P7d |
| P7d | `App/Ops/tests/registry-days-f2.test.mjs` (`jobs-registry-cases` style: 002/003/004 + the Oct/Nov loads in node:sqlite) | apply → `exprs ["0 4 * * sun,wed,fri"]`, 1 event, other fields byte-identical; re-apply → no change, no event; rollback → exact pre-image text and 1 rollback event; rollback after an unrelated field changed → **no change**; `registry-sync.mjs` output agrees with the applied row; the apply runs after `registry-2026-12-jobs-apply.sql` without interference | new test |
| P8 | `claude/packets/MA-DEC-GOLIVE_Runbook.md` → v2 (documents, same packet to save a checkpoint) | M1, M2, M3; N1–N6; the §5.1 date lines; the §5.3 order; D-10 | review by diff |

**Appendix A verified here** (in-memory SQLite, the real 002/003/004 schema and the 10-12/10-13/11-20 registry loads; scratchpad only):
- Apply sets `["0 4 * * sun,wed,fri"]` and keeps the other fields.
- The post-check returns events 1.
- A re-apply is a no-op.
- The rollback restores the exact pre-image text.

**Two defects for P7c:**
1. **The rollback guard checks only `exprs`.** When I changed `grace_s` after the apply, the rollback **overwrote that later change** with the pre-image. That contradicts Appendix A's own claim that it "touches nothing if the value was changed since". **Fix:** guard on `intended_schedule = json_extract(<event>.to_value, '$.intended_schedule')`, i.e. the whole value equals what this packet wrote.
2. **No rollback audit event.** `registry-2026-12-jobs-rollback.sql:5,13–22` writes one first (`registry-rollback:` key). Match that style with key `registry-rollback:MA-DEC-GOLIVE:DAYS-F2:cf.meridian-holdings`.

**Suites:** §1.4 in full, plus P7d. Expected: all green; `ops-a` 41/41; `uit-build` 13/13.

**Packet rollback:** `git revert` of the one commit. Nothing in production changes until the go-live.

**Prohibited in PREP:** any change to `holdings-pipeline.js` (the pinned sha) or to Worker source.

## 7. Q7 — Rehearsal

| Item | Offline? | Note |
|---|---|---|
| R1 suites | yes | — |
| R2 `deploy --dry-run --outdir` ×5 | yes (no auth needed for a dry run) | **M3:** crons and observability are not printed; check them from the toml. Set `WRANGLER_SEND_METRICS=false` so the rehearsal makes no Cloudflare call at all |
| R3 `deployments list` ×6 | **no** — a Cloudflare API read (no D1) | allowed by the rehearsal (read-only), but not offline; do it Mon–Wed |
| R4 `generate-docs --dry-run` + `diff -r` | yes | needs P4 done |
| R5 SQL guards | yes via the node:sqlite tests (`hld-cost-migration`, `hld-uit-link`, `jobs-registry-cases`, new P7d) | the `wrangler d1 execute --local` variant needs `-c <a toml with meridian-etf>` (it fails without a config; `cli.js:185622–185628`) and `--persist-to "$GL/d1local"`, so no `.wrangler/state` lands in the repo. Prefer the node tests |
| R6 EXPLAIN E1–E3 | **no** — remote D1, 0 rows | Mon–Wed per DML-1206-6, not Sunday |
| R7 LaunchAgents | yes | — |
| R8 walk-through | yes | walk the §5.3 order and time the Founder block |
| R9 budget inputs | **no** | `d1-today` gives today only. Use the Cloudflare D1 metrics page (Founder) for the last 7 days by weekday, plus the expbf heartbeats for Tue 8 / Wed 9 |
| R10 baseline | read-only D1 | Sun 6 Dec run (§5.1 row 31) |
| R11, R12 | yes | R12 = this review + runbook v2 |
| **Add R13** | yes | M1 dry check: run each pre/post-check as `--command` against a local node:sqlite copy and confirm every `EXPECT` row is visible in the output format the lane will read |

**Only checkable on the day:**
- live rollback targets (S0.4);
- `W0` / `N` (S0.6);
- holdings state (S0.8) and the 1a set (S4.1);
- the real deploy outputs, including printed crons (S9, S10);
- the Pages build (S1);
- Access 302s (S13);
- real exposure `rows_read`, temp-table billing and the meter row (S5);
- G2 / G3 values (re-read on the day even if read in advance);
- case counts (S12);
- CPU (G-CPU);
- the LaunchAgent plists after install (S11).

## 8. Notes (not blocking)

- **N1:** S5 rollback / §6.2 #6 should read "≈ 1.9–4M per uncached search" (EXP.R N7 says ≈ 2–4M; DML-1204-4 says ≈ 1.9M).
- **N2:** add "S9 live with `env.OPS`" to S10's gates.
- **N3:** S10 `/status` check wording.
- **N4:** S5.3 Δn > 750k → skip S5.7 and recompute the R-gate.
- **N5:** S12 pass `--I3`/`--I4` from the pre-check.
- **N6:** record full version UUIDs at S0.4.
- **N7 — S0.6 `d1-today`.** Analytics lag a few minutes. Take `W0` after 07:10Z, i.e. after the 06:50 enrich has reported.

## 9. Non-actions

- No D1, no wrangler command, no deploy, no Cloudflare/GitHub/API call, no live HTTP.
- No secret or `.env*` read. `13F Seed/gleif-seed.js` and `_to_delete/` were not opened.
- No code, test, toml, SQL, runbook, Status, board, Tower, LANE_OPENER or Main Lane edit. No commit, no push. No subagents.
- Experiments ran in the session scratchpad: an in-memory SQLite run of Appendix A, and a read of wrangler's bundled source.
- The only file written in the repo is this report.
