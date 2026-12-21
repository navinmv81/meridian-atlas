# MA-DEC-RUNBOOK5.FIX.REVIEW — Report (Control v1, Task v1)

```text
PACKET:   MA-DEC-RUNBOOK5.FIX.REVIEW · Control v1 (2a8be9d74484f2dadfa84d3c64c3f5b9137610fc9509c481b484288c7b75284d, verified)
          · Task v1 (2ec5c71935646b7c145319a204b250cb79d5a34b387fd85705e0e66f1bbb4093, verified)
RUN:      r-20261221T092252Z-ae66 · LANE_OPENER_v4.md sha256 fc17f98b…b707 (verified) · Mon 21 Dec 2026
ROLE:     Independent reviewer (did not write runbook v4, v5 or v5.1), interactive Claude Code
SUBJECT:  git diff 74b64eb 79bf174 -- claude/packets/MA-DEC-GOLIVE_Runbook.md (v5 → v5.1), plus the unchanged lines that
          changed numbers depend on
VERDICT:  PASS WITH CONDITIONS. Every RUNBOOK5.REVIEW item (E-1…E-4, C-1…C-5, N-1…N-6, M-1…M-6) is fixed as asked.
          Every changed number reproduces exactly. The diff adds no live call. No condition needs the runbook edited.
          The conditions (§6) go to the release packet and the rehearsal.
SCOPE:    Desk only. 0 D1, 0 wrangler, 0 deploy, 0 HTTP except one `git ls-remote origin`. No subagents, no commit.
```

## 0. Preconditions (Task step 1)
- No `.git/*.lock`. Branch `December-2026`. `git rev-parse HEAD` = `ls-remote origin refs/heads/December-2026` = `79bf174c7ede24c01dcd47b3cb9aa2f69f786f24`.
- sha256 prefixes match the Control:
  - runbook `6dacb30986d11e3c` ✓
  - fix report `3d3ae0a4330d7338` ✓
  - review report `e26c482f1fdb975e` ✓
- `dispatch.mjs check`: eligible = [MA-DEC-RUNBOOK5.FIX.REVIEW], running = []. `begin` printed `BEGIN MA-DEC-RUNBOOK5.FIX.REVIEW run r-20261221T092252Z-ae66`.
- The uncommitted Main Lane records in the working tree were left untouched.

## 1. Item 1 — each review item → its v5.1 line

### 1.1 Required edits (review §7)
| Item | v5.1 line(s) | Result |
|---|---|---|
| **E-1** kill-switch test rewrite | D-3; §1.2 P5; §1.3 | ✓ The three tests are named with their correct lines. They must be rewritten so every expectation follows from `SHIPPED_ON` and `REQUIRES`, and D-3 allows that scope. |
| **E-2** switch-off variants prepared and tested | D-12 (new); S5 rollback; §6.2 step 6 and R-P; O-5; §7 R2 | ✓ Six patches. "Exposure off" = `:34` **and** `:35` false. O-5 now says "must". Each patch must pass the full proxy suite and get a dry-run bundle at R2, with its sha256 checked on the day. |
| **E-3** bond page URL | S6c; C6c-2 | ✓ Loads `#/bond/0000092122-24-000083/0` directly and names C6c-2 as F2. Code check in §1.3. |
| **E-4** second openfigi recount | S0.6; S2 check 2; C2-2; S13; S14; S17; §4.2; §4.3; §5; O-3 | ✓ Both of the review's options are taken. (a) No Drift & Budget after S2 on Thu 24; the dashboard is used instead. (b) +171,000 in the worst day and an R0 gate of 150,000. The v5 S13 signed-in Drift check is removed. S14 is forced off, since its gate is now negative. |

### 1.2 Conditions and nits (review §8)
| Item | v5.1 line(s) | Result |
|---|---|---|
| C-1 | §7.1 (M-1…M-6 table, identical to review §4); D-6; O-1 | ✓ |
| C-2 N-1 | C5-8 basis: "old-form pair … before `f8471a7` added the `po` CTE" | ✓ |
| C-2 N-2 | S4 sum 3,866 (v5: 3,858). Propagated to the block table, go-live total, expected day and margins (§2) | ✓ |
| C-2 N-3 | C6-4: "BND-02's ≈ 305 already included" | ✓ |
| C-2 N-4 | New basis **D** (derived) defined; C2-2 relabelled D, with `rows_read` recorded at S2 | ✓ |
| C-2 N-5 | §4.2 note on index-entry writes | ✓ |
| C-2 N-6 | §4.2: the worst day is not a bound for 08:45Z–≈12:10Z (old proxy) | ✓ |
| C-3 | Stop rule "> 2 × EXPLAIN-proven seek count" plus the step total. Added to C8-1, C6b-1 and C7-1, and as S4 R3's stop | ✓ |
| C-4 | §5.1 Fri 25 section (see §4) | ✓, with conditions RC-1/RC-2 |
| C-5 | D-3 names the E-1 rewrite; R2 runs the full suites on each variant | ✓ |
| M-1…M-6 | §7.1, the same limits and order as review §4 | ✓ |

The review placed the nits and C-3 in the release packet. v5.1 put them in the runbook as well. That is harmless and makes the runbook the source the release packet copies (R15).

### 1.3 Code the runbook relies on (quoted at HEAD `79bf174`)
**`App/Ops/src/ops-api.js:125–134`** (E-4). Both quotes are verbatim:
- `:128–129`: "The snapshot is reused while it is younger than OPENFIGI_SNAPSHOT_MAX_AGE_MIN (720 min = 12 h)".
- `:132–133`: "at most 2 full recounts a day (≈342k reads) however often the tab is loaded".
- `:131`: "miss = ≈171k reads + one INSERT OR IGNORE (≈4 row-writes)". This supports the +4 writes in the worst day.

`openFigiStatus` (`:162–190`) reuses the newest snapshot when its age is under 720 min. Otherwise it recounts and inserts with the key `floor(now / 12 h)`. A recount at about 09:20Z (S2) is therefore reused until about 21:20Z. After that, one more recount is possible that UTC day, so "S2 + 12 h" is correct. The only caller is the GET route (`:1307`). Its only client is the Drift tab, `App/ma-ops.js:647` (`ops_loadDriftTab`). No cron or sweep calls it, so "keep Drift & Budget closed" covers every path. The code comment itself notes that "two loads racing on a miss may both recount". That is moot while the tab stays closed.

**`App/ETF Refresh/tests/kill-switch.test.mjs`** (E-1, E-2). Line numbers confirmed:
- `:46` `REQUIRES = { EXPOSURE_COUNTRY_ENABLED: ['EXPOSURE_ENABLED'] }`
- `:48` `SHIPPED_ON = [CHANGES, OVERLAP, COMPARE, EXPOSURE]`
- `:50` the regex pin against the source

These three tests hard-code "country off", as §1.3 says:
- `:84` "shipped as is": `loadProxy(SRC, { on: [] })`, `flipped` = `[]`, then `assertOff` on the country route.
- `:127` "EXP.SWITCHON shipped": `on: []`, then a country 503.
- `:143` "Exposure off refuses…": `flipped` = `['EXPOSURE_COUNTRY_ENABLED', 'EXPOSURE_ENABLED']`. This list assumes country starts off.

`src/index.js:31–35` holds the five switches, and today `:35` = `false`.

**`App/ma-entities.js`** (E-3). Every line number is exact:
- `:2102`: `_fiBondId(b)` = `` `${accession_number}/${Number(tranche_seq)}` ``.
- `:2411`: `_fiFactRow(o, 'proceeds_total', 'Proceeds, whole deal', …)`.
- `:2609`: `data_entitiesGet(`/api/fi/bonds/${acc}/${seq}`)` inside `_navRenderBond` (`:2603`). This is the only `data_entitiesGet` call in that renderer, so a direct load is exactly one F2 call.
- `:2748`: `/api/fi/ciks/${cik}/bonds${q}` with `&documents=1` on the first page (F1b).
- The router maps `bond` → `_navRenderBond` (`:1734`), and `#/bond/${id}` comes from `:1684`.

**The bond's `<seq>` = 0.** All four checks agree:
- `ptotal-rows.tsv` row 2 is `0000092122-24-000083	Southern Co	disclosed	USD · before expenses	744015000 …`. The tsv has no seq column. The runbook's `grep -c` returns `1` (re-run here).
- `ptotal-apply.sql` (`awk` as cited): `0`. All 171 tuples are seq 0 (`171 0`).
- Every statement's guard is `WHERE EXISTS (… o.tranche_seq = 0 AND o.parser_version = 'bonds-offering-1.2.0')`. The S6b vector `[40,40,40,40,11]` (171) therefore implies that a tranche-0 offering row exists for each accession, this one included.
- `bonds/apply/offer-diff.tsv` independently lists `fact 0000092122-24-000083 0 document_date / issue_date / priced_on …`, so tranche 0 exists for this filing.

## 2. Item 2 — every changed number, recomputed with `node`
Scratch script `fixnums.mjs` in the session scratchpad, outside the repo. Inputs: the §4.1 budgets, N = 8.

| Figure | v5.1 | Recomputed |
|---|---|---|
| S4 (1a 750 + 1c 9 + 1d 791 + 1b 750 + delete 799 + 3a 750 + 3b 8 + 3c 9) | 3,866 | 3,866 |
| Unmetered go-live | 201,524 | 201,524 |
| Go-live reads / writes | 1,094,681 / 325 | 1,094,681 / 325 |
| Block table (3,866 · 893,194 · 14,715 …), total | 1,094,681 | 1,094,681 |
| Expected day | 1,166,699 | 72,018 + 1,094,681 = 1,166,699 |
| Worst base (201,524 + 3,945,000 + 374,000) | 4,520,524 (was 4,520,516: **+8, N-2 confirmed**) | 4,520,524 |
| Worst reads incl. recount | R0 + 4,691,524 | 4,691,524 |
| Worst writes | W0 + 2,131 | 325 + 1,802 + 4 = 2,131 |
| R0 margin / gate | 158,476 / 150,000 | 4,850,000 − 4,691,524 = 158,476; 150,000 + 4,520,524 + 171,000 = **4,841,524** (Control spot-check ✓) |
| W0 margin / gate | 92,869 / 90,000 | 95,000 − 2,131 = 92,869 |
| Block-4 gate | 345,218 (use 345,000) | 4,850,000 − 3,945,000 − 14,782 − 374,000 − 171,000 = 345,218 |
| Blocks 0–3 / at R0 gate | 186,742 / 336,742 | 186,742 / 336,742 |
| S14 gates | W ≤ 75,698; R0 ≤ −101,524 | 75,698; 4,850,000 − 4,520,524 − 171,000 − 260,000 = −101,524 |
| **Fri 25** background | 404,000 | 74,000 + 300,000 + 30,000 = 404,000 |
| Fri 25 metered | 3,945,000 | 2,500,000 + 780,000 + 500,000 + 165,000 = 3,945,000 |
| Fri 25 worst day | 4,609,000 (92.2 %) | 4,609,000 (92.18 %) |
| Fri 25 with two recounts | 4,951,000 | 4,609,000 + 342,000 = **4,951,000** (Control spot-check ✓) |
| v5 review E-4 figure, for reference | — | 320,000 + 4,520,516 + 171,000 = 5,011,516 (v5 at its gate was over 5M; v5.1 is not) |

**Sources of the changed inputs, checked:**
- `src/index.js:271` = 500,000, `:276` = 165,000, `:458` = 2,500,000 (Mon–Sat), `:464` = 780,000.
- [DAYS] §3.2 Wed/Fri column: Ops 0.074M, site 0.30M, enrich 0.03M, holdings bound 0.26M, expbf 0. [DAYS] §3.1 Wed/Fri writes total ≈ 63,800 (holdings 55,000 + 2,000 + 500) = "≈ 64k".
- `exp-backfill.js` skips Friday, per review §2.

**No stale v5 figures remain.** A grep for 320,000 / 329,484 / 516,218 / 4,520,516 / 1,094,673 / 69,484 / 3,858 / 92,873 / 1,166,691 / 2,127 / 186,734 / 201,516 finds only the header change list and the two "v5: …, withdrawn" notes.

## 3. Item 3 — no new live call
- **C6c-2:** the same budget (≤ 1,528) and the same route class as v5, whose text already said "calls the F2 bond route". It is now one direct F2 call, proven in §1.3. The page count stays at exactly two loads. v5's issuer-page variant would have needed a third call; v5.1 removes it.
- **S13:** v5's signed-in Drift & Budget load is removed. That is one fewer call, and no console load replaces it.
- **Fri 25 action:** the R-P Exposure off deploy is a Cloudflare API call with 0 D1, plus a local test. It is not a route call.
- **§7.1 rehearsal statements:** all of them are the v5 **B** rows that v5 D-6 already required to be measured on Tue 22. M-6 is EXPLAIN only (0 rows). The S12 pre-check moves off Tue 22, which reduces the rehearsal's reads.
- **No Drift & Budget load after S2 on Thu 24 or on Fri 25.** The only Drift & Budget load is S2 check 2 (once plus one reload). S0.6, S2, S13, S14, the §5 Thu 24 rows and §5.1 all forbid it on Thu 24 and Fri 25.
- **Nit (no edit):** the unchanged §5 rows "Fri 25 / Sat 26 … account reads" (Main Lane) and "Sun 27 … watch Sunday's `d1-today`" do not name their source. §5.1 already sets the dashboard for Fri 25. Sat 26 and Sun 27 are outside E-4, and a recount there fits: Sunday's metered ceiling is 2,445,000.

## 4. Item 4 — Fri 25 (§5.1)
- **Is the alert path real?**
  - Partly. DML-1206-4 does record "Founder received a Cloudflare 80% **writes** alert today (Sun)". The writes notification exists and reaches the Founder.
  - Whether it also covers D1 **reads** is not established. §5.1 states this openly.
  - §5.1 makes adding a reads threshold an explicit **Founder** action with a deadline ("before Fri 25"), conditional on the release packet's check. That meets the Control's test: a dashboard setting the Founder must add is an explicit Founder action with a deadline.
  - It has three gaps, none of which needs a runbook edit:
    - The deadline should be pinned to a checkable moment on Thu 24.
    - There is no fallback if Cloudflare offers no reads threshold on this plan.
    - The actor who applies the patch at about 04:00Z on Christmas Day is not named.
  - All three go to the release packet → **RC-1**.
- **Is the action a pre-tested patch?** Yes. It is R-P Exposure off with the D-12 patch (`:34` + `:35` false, both out of `SHIPPED_ON`), tested on the full suite and bundled at R2. It also says "never `rollback 9253b611`". Exposure is the right lever: 3,280,000 of the 3,945,000 metered ceiling.
- **The numbers hold** (§2). The section correctly says Drift & Budget stays closed on Fri 25: two recounts leave 49,000 of margin.
- **Observation → RC-2.** [DAYS] §3.2 also lists "refusals add ≤ 0.2M (EXPOSURE3 D6)". Neither §4.2 (Thu, which passed the full review) nor §5.1 counts it. §5.1 still holds with it (4,609,000 + 200,000 = 4,809,000 < 5M), but not with it plus two recounts (5,151,000). Closing Drift & Budget on Fri 25 therefore matters, and v5.1 does close it.

## 5. Verdict
**PASS WITH CONDITIONS.**
- Every review item is fixed as asked (§1).
- Every changed number reproduces (§2).
- No new live call, and no Drift & Budget after S2 on Thu 24 or on Fri 25 (§3).
- §5.1 has a real Founder alert path and a pre-tested action (§4).

No condition needs a runbook edit.

## 6. Conditions (release packet / rehearsal; no runbook edit)
- **RC-1 (release packet, Founder): the Fri 25 alert.**
  - (a) Record whether Cloudflare's usage notification covers D1 **reads**. Base this on the dashboard, not memory.
  - (b) If it does not, the Founder adds the reads threshold **by S17 on Thu 24**, and the release record notes it.
  - (c) If no reads threshold can be set, name the fallback in the release packet. Examples: the Founder checks the dashboard D1 metrics at a fixed Fri 25 time after the 04:00Z cron, or decides at S17 whether Exposure stays on over Fri 25.
  - (d) Name who applies the D-12 Exposure-off patch on Fri 25 and where. That is the Founder, from a local lane with `"$W"` and the patch and bundle at hand.
- **RC-2 (release packet): state the refusals line.** Either show that the new meter's refusals (`busy`/`exhausted`) cost only meter-row PK reads, so the [DAYS] "≤ 0.2M" no longer applies, or add it to the Fri 25 and Thu 24 worst days. Both still stand under 5M without a recount.
- **RC-3 (release packet / watch list): the signed-in console after S13.**
  - v5.1 removed the only signed-in proof that the console still reaches the four newly protected paths. The anonymous 302s prove only that the paths are protected.
  - Schedule the first signed-in Drift & Budget load for a day with room (Sat 26 or later), and record its `rows_read` (one recount, ≈ 171k).
  - Name the source of "account reads" for the Fri 25/Sat 26 and Sun 27 watch rows: the Cloudflare dashboard, or the recount budgeted.
- **RC-4 (rehearsal / day, note only): Block-4 headroom.** "Expected at that point ≈ R0 + 186,742" leaves out the background between S0.6 and S5, about 5 h of Ops and site load. At R0 near the 150,000 gate, the 345,000 Block-4 gate can fail and the Exposure checks get skipped. That is the documented fallback, so it is safe. At the measured Thursday R0 of about 46k it passes.

## 7. Files and actions
- **Written:** this report only.
- **Not written:** the runbook, code, `docs/`, Status, board, Tower, LANE_OPENER, CLAUDE.md, the Decisions Log. No commit, no push.
- **Network:** one `git ls-remote origin refs/heads/December-2026`. No D1, no wrangler, no deploy, no route call, no secret or `.env*` read.
- **Local:**
  - repo reads and greps;
  - `git show 79bf174:claude/December_Decisions_Log.md` copied to the scratchpad and read there;
  - one node arithmetic script (`fixnums.mjs`) in the session scratchpad.

  No test suite was run: the E-1 test failures come from review §3, and v5.1 changes no code.
