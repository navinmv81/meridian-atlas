# MA-DEC-RUNBOOK5.FIX — Report (Control v1, Task v1)

```text
PACKET:   MA-DEC-RUNBOOK5.FIX · Control v1 (7710d63f8d94eb381b6bbe2863f518e0c5f0e57200964b772b4ad8592e6d414d, verified)
          · Task v1 (92084df8de12bed54dcff969022bf41e8278ea7ea07b910d98ce445d3783de2a, verified)
RUN:      r-20261221T083827Z-c123 · LANE_OPENER_v4.md sha256 fc17f98b…b707 (verified) · Mon 21 Dec 2026
ROLE:     Builder lane, interactive Claude Code
RESULT:   Runbook v5 → v5.1. E-1…E-4, N-1…N-6, C-3, C-4 and the rehearsal table applied. Go-live stays Thu 24; step order
          unchanged; no live call added (one v5 console check removed, see E-4).
RUNBOOK:  claude/packets/MA-DEC-GOLIVE_Runbook.md — v5 c2f48d8bc2faa84d… → v5.1 sha256 in §6 below
NEW GATE: R0 ≤ 150,000 at S0.6 (v5: 320,000). W0 gate 90,000 unchanged. Before-S5 gate: account ≤ 345,000 (v5: 516,000).
SCOPE:    Desk only. 0 D1, 0 wrangler, 0 deploy, 0 route call, 0 HTTP except git (ls-remote, push). No code edits.
```

## 0. Preconditions (Task step 1)
- No `.git/*.lock`. Branch `December-2026`. `git rev-parse HEAD` = `git ls-remote origin refs/heads/December-2026` =
  `74b64eb4e1fa5a90b54e2b00861c707a05c0c769`.
- Pinned records match: REVIEW Control `9baffce2…bedd8` ✓, REVIEW Task `7f0c8aa2…5888` ✓, REVIEW Report `e26c482f…188d` ✓.
  Runbook v5 `c2f48d8bc2faa84d…` ✓.
- `dispatch.mjs check`: eligible = [MA-DEC-RUNBOOK5.FIX], running = []. `begin` printed
  `BEGIN MA-DEC-RUNBOOK5.FIX run r-20261221T083827Z-c123`.
- The uncommitted Main Lane records (CLAUDE.md, Decisions Log, board, Tower, transitions, Status files) were left unstaged.

## 1. Code lines re-read (Control C-1), quoted where relied on
- `App/Ops/src/ops-api.js:125–134`: "The snapshot is reused while it is younger than OPENFIGI_SNAPSHOT_MAX_AGE_MIN (720 min = 12 h)";
  ":131 miss = ≈171k reads + one INSERT OR IGNORE (≈4 row-writes)"; "at most 2 full recounts a day (≈342k reads)".
  `openFigiStatus` (`:162–`) recounts whenever the newest snapshot is ≥ 720 min old.
- `App/ETF Refresh/tests/kill-switch.test.mjs`: `:46` `REQUIRES = { EXPOSURE_COUNTRY_ENABLED: ['EXPOSURE_ENABLED'] }`; `:48` `SHIPPED_ON`
  (four names, no country); `:50` checks the source against it; `:84` "shipped as is: Exposure country is off…"; `:127`
  "EXP.SWITCHON shipped: … a country request is 503…"; `:143` "Exposure off refuses the whole route…" with
  `flipped.sort()` = `['EXPOSURE_COUNTRY_ENABLED', 'EXPOSURE_ENABLED']` (assumes country starts off). Matches review §3.
- `App/ma-entities.js:2411` `_fiFactRow(o, 'proceeds_total', 'Proceeds, whole deal', …)`; `:2609`
  `` data_entitiesGet(`/api/fi/bonds/${…acc}/${…seq}`) `` in `_navRenderBond`; `:2748`
  `` data_entitiesGet(`/api/fi/ciks/${…cik}/bonds${q}`) ``; `:2102` `_fiBondId(b)` = `accession_number/tranche_seq`.
- `App/ETF Refresh/src/index.js:31–35`: the five switches (country `false` at HEAD, as expected before the release commit).
- Runbook v5 `:169` (S0.6), `:454–457` (worst day, margins), `:516` (end-of-day check) — all edited (§3).

## 2. E-3 stop check — F2 is already in §4.1 (no stop)
v5 §4.1 line 426, unchanged except its route text:
`| C6c-2 | S6c | one bond page (F2 route) | entities-api | ≤ 1,528 | M · inventory row 40 (`/api/fi/{issuers,ciks,bonds}/…` ≈ 1.5k measured) | as S6c | F |`
and `claude/MA-DEC-Route_Cost_Inventory.md:40`: "`/api/fi/coverage`, `/api/fi/{issuers,ciks,bonds}/…` | bond tables (943 + 34 rows) | **≈ 1.5k measured** (BND.CHECK §5)".
So F2 is a listed call with a measured cost; loading `#/bond/…/0` directly replaces the F1b call of v5's URL and adds none.

`<seq>` source and commands (run 21 Dec, local files only):
```bash
grep -c $'^0000092122-24-000083\t' "App/Corporate Atlas/bonds/apply/ptotal-rows.tsv"        # → 1 (row 2)
grep -o "('0000092122-24-000083', [0-9]*, 'proceeds_total'" "App/Corporate Atlas/bonds/apply/ptotal-apply.sql" | awk -F', ' '{print $2}'   # → 0
```
The tsv has no seq column; every row is tranche 0 (`ptotal-apply.sql` writes `tranche_seq` 0, guard `o.tranche_seq = 0`).

## 3. Item → runbook v5.1 line
| Item | Fix | v5.1 line(s) |
|---|---|---|
| Control 8 header | VERSION v5.1, packet named, change list | 1, 4–14 |
| **E-1** | D-3 names the rewrite of the three tests | 132 |
| E-1 | P5: flip + `SHIPPED_ON` + rewrite of `:84–96`, `:127–141`, `:143–147`, derived from `SHIPPED_ON`/`REQUIRES`; code belongs to the release packet | 150 |
| E-1 | §1.3: why `SHIPPED_ON` alone fails (review §3: 5 pass / 3 fail) and the derivation rule | 166–172 |
| **E-2** | D-12: six pre-tested patches (5 single-route + all off), Exposure off = `:34` + `:35`, full proxy suite green, bundle each | 141 |
| E-2 | S5 rollback applies the pre-tested patch | 291 |
| E-2 | §6.2 step 6 = the all-off patch | 616 |
| E-2 | R-P text: pre-tested patch, never a new edit; Exposure off = `:34` and `:35` | 628–634 |
| E-2 | O-5 "may" → "must" | 538–541 |
| E-2 / C-5 | R2: each variant's suite + dry-run bundle | 655–659 |
| E-2 | D-6 includes the D-12 patches | 135 |
| **E-3** | S6c loads `#/bond/0000092122-24-000083/0`, F2 named, why not `#/fi/cik/92122`, seq source + commands | 311–316 |
| E-3 | C6c-2 route names F2 | 446 |
| **E-4 (a)** | S0.6: no Drift & Budget before S2 nor after S2; gate R0 ≤ 150,000 | 183 |
| E-4 (a) | S2 check 2: after the one reload nobody opens Drift & Budget on Thu 24; why, quoting `ops-api.js:125–134` | 217 |
| E-4 (a) | S13: v5's signed-in Drift & Budget check removed; account figures from the Cloudflare dashboard only | 344–345 |
| E-4 (a) | §5 end-of-day check (v5 `:516`) and 22:00 check: dashboard only | 549–550 |
| E-4 (b) | Worst day + 171,000 (+4 writes) | 477 |
| E-4 | Margins: R0 ≤ 158,476, gate 150,000; check 4,841,524; v5 figures withdrawn; Thu R0 ≈ 46k line kept | 484–487 |
| E-4 | §4.3 S0.6 gate 150,000; before-S5 gate 345,218 (345,000); S14 gate −101,524 | 503–514 |
| E-4 | C2-2 basis D + second recount note | 420 |
| E-4 | S14 off on Thu 24 (gate cannot pass), §0 summary, S17, O-3 | 111, 350–351, 359, 533 |
| **N-1** | C5-8 basis: funds M + old-form pair; `po` unmeasured (R-2) | 434 |
| **N-2** | S4 sum 3,866 (791 + N), totals recomputed | 460–465, 496–500 |
| **N-3** | C6-4: the ≈ 305 is inside 1,528 | 443 |
| **N-4** | Basis legend **D** (derived); C2-2 labelled D | 399–400, 420 |
| **N-5** | `rows_written` counts index entries; S6b/S7/S8 run low | 468–469 |
| **N-6** | Beside the worst-day line: not a bound for 08:45Z–≈ 12:10Z | 479–482 |
| **C-3** | Apply stop "> 2 × EXPLAIN-proven seek count" + step total: C8-1, C6b-1, C7-1, S4 R3; §7.1 note | 422, 444, 447, 269, 684 |
| **C-4** | §5.1 Fri 25: worst day 4,609,000 with sources, alert (Founder, Cloudflare usage alert), action (R-P Exposure off, E-2 patch), O-4 note | 569–597 |
| **Rehearsal (review §4, C-1)** | §7.1 table M-1…M-6, order, limits; applies rule; S14 off; S12 pre-check on its own day | 670–687 |
| Rehearsal | O-1 points to §7.1; S12 pre-check on its own day | 527–530, 354 |
| History | §8.2 v5.1 / v5 | 702–703 |

## 4. Every changed number, with the command
```bash
cat > "$SCRATCH/v51.mjs" <<'EOF'
const N = 8;
const S4 = 750 + 9 + 791 + 750 + (791 + N) + 750 + N + 9;                // N-2
const unmet = { S0: 11133, S2: 171493, S8: 250, S4, S5u: 37, S6: 9559, S6b: 1000, S6c: 3056, S7: 1100, S10: 10, S15: 20 };
const U = Object.values(unmet).reduce((a, b) => a + b, 0);
const diff = 1002 + 22287 + 16547 + 12173 + 21060 + 11267 + 20912;
const exp = 248515 + 539394;
const golive = U + diff + exp;
const metered = 3945000, rest = 374000, recount = 171000, cap = 4850000;
const worstExR0 = U + metered + rest;
const r0Max = cap - worstExR0 - recount;
const blocks03 = unmet.S0 + unmet.S2 + unmet.S8 + S4;
const toCome = unmet.S5u + 14715 + 30;
const s5Gate = cap - metered - toCome - rest - recount;
const s14R0 = cap - worstExR0 - recount - 260000;
const blocks = [11133, 171493, 250, S4, diff + exp + 37, 14715, 30];
const W0max = 95000 - 2127 - 4;
const fri = { background: 74000 + 300000 + 30000, metered, holdings: 260000 };
const friTot = Object.values(fri).reduce((a, b) => a + b, 0);
console.log({ S4, U, diff, exp, golive, blockSum: blocks.reduce((a, b) => a + b, 0), worstExR0,
  worstWithRecount: worstExR0 + recount, r0Max, check150: 150000 + worstExR0 + recount,
  controlCheck: 150000 + 4520516 + 171000, blocks03, toCome, s5Gate, r0GateHeadroomAtS5: 150000 + blocks03, s14R0,
  expectedDay: 72018 + golive, W0max, friTot, friWith2Recounts: friTot + 2 * recount });
EOF
node "$SCRATCH/v51.mjs"
```
Output (21 Dec): `S4 3866 · U 201524 · diff 105248 · exp 787909 · golive 1094681 · blockSum 1094681 · worstExR0 4520524 ·
worstWithRecount 4691524 · r0Max 158476 · check150 4841524 · controlCheck 4841516 · blocks03 186742 · toCome 14782 ·
s5Gate 345218 · r0GateHeadroomAtS5 336742 · s14R0 −101524 · expectedDay 1166699 · W0max 92869 · friTot 4609000 ·
friWith2Recounts 4951000`.

| Figure | v5 | v5.1 | Why |
|---|---|---|---|
| S4 reads | 3,858 | **3,866** | N-2 (delete is 791 + N) |
| Unmetered go-live | 201,516 | **201,524** | N-2 |
| Go-live reads | 1,094,673 | **1,094,681** | N-2 (per-block sum agrees) |
| Expected day | 1,166,691 | **1,166,699** | N-2 |
| Worst reads excl. R0 | 4,520,516 | 4,520,524 | N-2 |
| Worst day | R0 + 4,520,516 | **R0 + 4,691,524** | E-4 (b) + N-2 |
| Worst writes | W0 + 2,127 | W0 + 2,131 | second snapshot row ≈ 4 writes (`ops-api.js:131`) |
| R0 bound / gate | 329,484 / 320,000 | **158,476 / 150,000** | E-4 |
| W0 bound / gate | 92,873 / 90,000 | 92,869 / 90,000 | +4 writes; gate unchanged |
| Before-S5 gate | 516,218 (516,000) | **345,218 (345,000)** | E-4 |
| Blocks 0–3 | 186,734 | 186,742 | N-2 |
| S14 R0 gate (S17 gates, v5 `:332`) | 69,484 | **−101,524** → S14 off | E-4 |
| S14 W gate | 75,698 | 75,698 | writes unchanged |
| Fri 25 worst day | — | **4,609,000** (4,951,000 with 2 recounts) | C-4 |

**Note on the Control's check.** The Control states 150,000 + 4,520,516 + 171,000 = 4,841,516. With N-2 applied (which the
same Control requires) the base is 4,520,524, so the check is 150,000 + 4,520,524 + 171,000 = **4,841,524**; it still leaves
the 150k margin (≤ 4,850,000), and the gate stays 150,000 as the Control sets. Both are printed by the script above.

## 5. Self-check (Control item 9)
- `grep -n -- '--file' MA-DEC-GOLIVE_Runbook.md` → lines 52–53 only: M1's explanation that `--file` is removed. ✓
- `grep -n -E '329,484|320,000|69,484|516,218|516,000|1,094,673|201,516|4,520,516|3,858|1,166,691|186,734|92,873'` →
  lines 9 (header change list "320,000 → 150,000"), 460 ("v5: 3,858"), 486 ("v5's R0 figures (329,484 / gate 320,000) are
  withdrawn"), 513 ("v5: 69,484"). All are history notes; no live gate uses an old figure. ✓
- Read again against review §7–§8:
  - E-1 ✓ (P5, §1.3, D-3). E-2 ✓ (D-12, R-P, step 6, O-5, R2). E-3 ✓ (S6c, C6c-2; §4.1 already listed F2).
  - E-4 ✓, both guards (a) and (b). N-1…N-6 ✓.
  - C-1 ✓ (§7.1). C-2 = N-1…N-6 ✓. C-3 ✓. C-4 ✓ (§5.1). C-5 ✓ (D-3 names the E-1 rewrite; R2 runs the full suites on each variant).
- One v5 line was removed, not added: S13's signed-in Drift & Budget check (an unbudgeted console load, 1–2 rows while
  cached). It conflicts with E-4 (a), and the anonymous 302s already prove the four Access paths. No live call was added.
- The S2 check-2 reload (cached, 1–2 rows) is kept: it is part of S2 and is the last Drift & Budget load of Thu 24.
- §5.1 adds one release-packet duty that follows from C-4's "who is alerted": confirm that the Cloudflare usage notification
  covers D1 reads (or the Founder adds a reads threshold before Fri 25). That is a dashboard check, not a live D1 call.

## 6. Files, commit, network
- **Written:** `claude/packets/MA-DEC-GOLIVE_Runbook.md` (v5.1; sha256 `6dacb30986d11e3c934d0f8f27f8ff0bed08a19f89c4a36b0329b430b423d7ff`),
  this report.
- **Committed unchanged:** this packet's Control and Task, and the three pinned REVIEW records.
- **Not written:** code, `docs/`, CLAUDE.md, Status, board, Tower, LANE_OPENER, Decisions Log.
- **Network:** `git ls-remote origin` and `git push origin December-2026` only. No D1, wrangler, deploy, route call or `.env*` read.
- **Local:** one `node` arithmetic script under the session scratchpad (outside the repo); greps over repo files.
