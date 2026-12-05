# MA-DEC-HLD.UIT.REVIEW — Report

```text
PACKET:      MA-DEC-HLD.UIT.REVIEW · Control v1 (sha256 ac3e66de…3f4d ✔) · Task v1 (sha256 f206b5e6…8193 ✔)
RUN:         r-20261205T120956Z-5bef · interactive · session a77f41a4… (≠ build session 587468f3…)
ROLE:        Architect (REVIEW-A), with ETF PL and Entities PL sign-off sections
SCOPE:       git diff e7a120e e719501, read against MA-DEC-HLD.UIT_Control_v1.md items 1–6 and MA-DEC-HLD.UIT_Report.md (sha256 4d1e5736…9aa6 ✔)
BRANCH:      December-2026 · HEAD e7195015ed2b… = origin/December-2026 · contains e719501 · no .git lock
D1:          none (no EXPLAIN needed: the build's 12 EXPLAINs cover every new statement; this review proposes two extra read-only go-live reads, §6)
LIVE CALLS:  none (no SEC, no Worker). All suites and experiments ran in temp copies under the session scratchpad, every fetch stubbed
```

## 1. Verdict: **PASS_WITH_NOTES**

The CIK path is correct and narrow. It gives SPY, DIA and MDY a real discovery source, adds no write statement, and leaves QQQ, the cursor, hold and stall rules, and the header-gated writer as they were. The link migration is one guarded, all-or-nothing UPDATE of `series_id` on 4 rows, with a matching rollback. Nothing found needs a code change before go-live.

There are two **go-live conditions**. Both are read-only checks to add to the release runbook (§6 G2, G3): `etf_master.cik` on the 3 surrogate rows, and the 4 holders' `entity_id` not being shared. There is also one **go-live observation**: `data.sec.gov` must be reachable from Workers (§6 G7).

The notes (§3) are hardening ideas for a later packet, plus the facts the Entities PL must accept about visible output changes and rollback reach.

A PASS is not deploy or migration permission.

## 2. Answers to the Control questions

### Q1 — CIK path correctness ✔

| Point | Finding | Evidence |
|---|---|---|
| Surrogate marker read, not invented | ✔ The marker is the stored key itself. `uit-nport-load.mjs keyFor()` writes `'C' + fund.cik` (10 digits, checked `^\d{10}$`) only when the genInfo `seriesId` is not `^S\d{9}$`. The pipeline's `surrogateCik()` matches exactly `^C(\d{10})$`, so it is the same shape. The MA-NOV-UIT.APPLY report shows `etf_master` = `cik\|series_id` `0001041130\|C0001041130` (DIA) and `0000936958\|C0000936958` (MDY), with SPY the same per the build report | `uit-nport-load.mjs:67–70`; `holdings-pipeline.js` `SURROGATE_KEY_RE`; APPLY report rows 61–62 |
| Only surrogate keys take the feed | ✔ `surrogateCik` returns null for `S000101292`, `C884394`, lower-case `c…`, 11-digit and null keys. Every other key keeps the untouched EFTS branch | adversarial run (`surrogateCik` cases); cursor UIT (1) `efts = [S000101292, SREF000000]` |
| QQQ stays on EFTS | ✔ Its key `S000101292` fails the regex, and its real XML carries the S id (genInfo and `seriesClassInfo`), so `xml.includes(series_id)` still applies | code path + UIT (1) |
| Newest NPORT-P from `filings.recent` | ✔ The code keeps only `form === 'NPORT-P'` (strict). Then the existing `sort by file_date desc` → `slice(0, REPORT_MONTH_LOOKBACK = 1)`. `filings.files` is never paged. The report month comes from `reportDate`. The loader asserted `repPdDate === period` from the same submissions JSON (`uit-nport-load.mjs:209`), so the month derivation matches what was stored (DIA: `reportDate`/`repPdDate` 2026-07-31, not `repPdEnd` 2026-10-31) | adversarial feed fixture; real DIA XML |
| `surrogateXmlMatches` cannot accept another fund's filing | ✔ for every realistic case. Real cached XMLs crossed 4 × 4: only the diagonal SPY/SPY, DIA/DIA, MDY/MDY is `true`. QQQ's XML is `false` even for QQQ's own CIK, because it has a real series. Synthetic cases: a multi-series sibling (right regCik, real S id) → false; wrong regCik → false; 11-digit regCik → false; two genInfo blocks with a foreign first → false; regCik only outside genInfo → false; `<genInfo attr>` → false (fails closed). Unpadded regCik → true (same CIK). Namespaced → true (same CIK) | §4 E5 |
| Amended `NPORT-P/A` | ✔ Never selected (strict form match). Note N3 | E5 feed fixture: `NPORT-P/A` filed later is skipped |
| A CIK filing for several funds | ✔ for SPY, DIA, MDY. Each is a single-fund 1940-Act UIT with its own CIK, and none of the three real XMLs has `seriesClassInfo` or any S id in `headerData`. A registrant filing several **series-less** funds under one CIK could not be told apart by regCik alone. None exists among the surrogates. Note N1 covers a related header gap | E5 header scan |
| Latest-filing-only, cursor/hold/stall unchanged | ✔ The diff touches only discovery (the `if (keyCik) … else { EFTS }` block) and the one XML-identity line. The **old** cursor suite run against the **new** pipeline gives 15 pass and only the old (e) failing, which is the replaced behaviour. The new suite against the old pipeline fails exactly (e) + UIT (1)–(5) | §4 E2, E3 |
| Fail closed | ✔ If `etf_master.cik` ≠ the key CIK (by integer), the code throws before any fetch, so the fund is counted errored and the cursor moves on. Blank or null `cik` is treated as unset. A non-200 from the feed throws the same way | E5 `etfCik` cases; UIT (4) |

### Q2 — Write path ✔

- The `storeHoldings()` slice sha256 is `6e74ab15…9ee8d`, length 13,368, at **both** `e7a120e` and `e719501`, so it is byte-identical.
- File sha `757ccc49…da1` = `UITCIK_PIPELINE_SHA`.
- No write SQL was added anywhere in the diff. The only new code is two pure helpers plus one fetch helper.
- UIT (1) shows the surrogate fund issues the same set of write statements as a series fund.
- The header-gated invariant holds: header last (UIT (1), (3)), and M3 resume runs before any XML fetch.
- The budget guard (`DAILY_WRITE_LIMIT`, the per-ETF guard) is untouched.

### Q3 — Subrequests and egress ✔ (one go-live observation)

- **Per fund**, discovery costs 1 fetch (feed instead of EFTS) and the XML costs ≤ 1 fetch (lookback 1). That is ≤ 2 fetches, the same as a series fund. UIT (5) shows equal totals (35 vs 35; 11 vs 11 with no NPORT-P).
- **Already-stored month:** the completeness check runs before the XML fetch, so it costs **1 fetch + 2 D1 reads, 0 writes**.
- There are 3 surrogate funds, so the CIK path adds at most 3 feed fetches per pass, never more than the EFTS fetches they replace.
- **SEC fair use:** the same `SEC_UA` (`MeridianAtlas contact@…`, which `data.sec.gov` requires) and `SLEEP_MS = 200` between EDGAR fetches (≤ 5 req/s, under SEC's 10 req/s).
- **Assumption, not verified:** that `data.sec.gov` answers 200 to Worker egress. It is the same SEC edge that already serves `efts.sec.gov` and `www.sec.gov` to this Worker, and `global_fetch_strictly_public` restricts only to public IPs. A second assumption: parsing the submissions JSON fits the Worker CPU budget (these trusts have small filing lists). The go-live check that settles both is §6 G7. A failure is safe: the fund errors, the cursor moves on, and no data is touched.
- `wrangler-holdings.toml` is byte-identical between the two commits: same bindings, vars and cron.

### Q4 — Migration (Entities PL) ✔ (two read-only conditions)

- **Pre-check P1–P5:** exactly 4 rows with all NULL; etf_master carries the 4 keys; no link already carries a key; index list. ✔
- **Apply:** one UPDATE. Only `series_id` is in the SET. It runs under three uncorrelated guards: 4 NULL rows, etf_master = 4, and NOT EXISTS any key. Anything else changes 0 rows, and a re-run changes 0. ✔
- **Post-check Q1–Q4:** ✔
- **Rollback:** back to NULL only where symbol AND key both match. ✔
- **Constraints:** the build's `sqlite_master` read shows the only index is the `etf_symbol` PK autoindex, so nothing on `series_id` can be violated.

**Every reader of `fund_entity_link`** (`git grep` at `e719501`, docs excluded):

| Reader | Joins on | Effect of the 4 keys |
|---|---|---|
| `exp-backfill.js` `SQL.candidates` / `BATCH_CTE` (daily 06:00, enrich phase 1) | `series_id IS NOT NULL` | **New by design (EXP-D3).** One-off candidates: SPY 2026-09, QQQ 2026-06 (+ 2026-09 once loaded), DIA 2026-07, MDY 2026-09. Rows read ≈ the 1,039 stored holdings (indexed EXISTS + series/month scan). Writes ≤ ≈ 1,040 exposure rows + 4 coverage rows once, under the back-fill's own budget and candidate cap (300) |
| `entities-api.js:333` (entity exposure holders, `LIMIT 50`) and `:916` (overlap top 10 + `etf_count`) | `entity_id` | Not affected by the link change itself. **After the back-fill**, the 4 UITs appear as holders on entity pages and in the overlap. Because SPY and MDY weights are large, they can push other funds out of a top-10. This changes existing outputs (N5) |
| `entities-seed.js:283` (Mon 04:00) | upsert by `etf_symbol` | `ON CONFLICT … DO UPDATE SET entity_id` only, so the key is **never reset** by the seed ✔ |
| R-EXP1 (`entities-api.js:1018`), proxy routes | `etf_master` | Do not read the link ✔ (cursor/route tests) |
| `gate3v2/*.sql.tmpl`, `gate3-exposure.js` (manual, legacy) | `series_id` | Would include the 4 funds if someone re-ran them. No scheduled caller |
| `merge-013` scripts | `entity_id` | Unaffected |

There is one hidden dependency, which becomes condition G3. The back-fill's `fel` is `DISTINCT series_id, entity_id`, and `h` crosses every `fel` row of a holder. If one of the 4 `entity_id`s were already linked to another symbol with a different `series_id`, both funds' holdings would be summed under one holder for the month. The entity-API joins would also duplicate rows. Fund entities come from `normalizeName(etf.name)`, so this is unlikely for these 4 names, but no check proves it. Add a read (§6 G3).

### Q5 — Tests ✔

- **(e) rewrite:** the old (e) asserted `SPY C0000884394 → EFTS → no_filings`, which is the replaced behaviour. The new (e) keeps the EFTS no-hit case (a series fund `NOH`, still `no_filings`, still done, heartbeat `success`, same cursor end) and adds the surrogate feed case. Coverage is **kept and extended, not weakened**.
- **Mutation, both directions:** E2 and E3. The 15 cursor/COST tests are identical in both directions.
- **Guard negative experiments:** E4. Both mutants fail the UIT guard, and removing the XML identity check also fails cursor UIT (4).

### Q6 — Sign-offs: §5. Go-live steps: §6.

## 3. Findings

| # | Sev | Finding | Blocks? |
|---|---|---|---|
| N1 | note | `surrogateXmlMatches` reads `seriesId` from **genInfo only**. A filing whose genInfo has no S id but whose `headerData/seriesClassInfo` does would pass. None of the 3 real filings has `seriesClassInfo`, and regCik identity still holds. Optional hardening for a later packet: also reject any `S\d{9}` inside `<seriesClassInfo>` | No |
| N2 | note (pre-existing) | **Same-day filings.** Selection is `sort by file_date` then `slice(0,1)`. When two NPORT-P share a filing date, feed order decides. The fixture shows the 2026-08 report picked over 2026-09. Lookback 1 would then never load the newer month until a later filing. This logic is unchanged from the EFTS path, and the public cadence is one NPORT-P per quarter today, so the risk is low. Later fix: tie-break on `period_ending` desc | No |
| N3 | note | `NPORT-P/A` is never selected, so an amendment correcting the newest month is not picked up. This is consistent with the EFTS `forms=NPORT-P` filter (assumed, not verified). Accept | No |
| N4 | observation | `data.sec.gov` reachability and the JSON-parse CPU are not proven from Workers (Q3) | Go-live G7 |
| N5 | note (by design) | After the back-fill, the 4 UITs appear on entity pages and in overlap top-10s, which is the intended EXP-D3 effect. They already show on R-EXP1 and the proxy since 27 Nov, and edge-cached bodies (24 h) show the change late. **The link rollback does not undo this:** the exposure and coverage rows stay, and `entities-api` joins by `entity_id`, which is unchanged. A full revert needs a separate reviewed DELETE, as the rollback file says | No (Entities PL accepts, §5) |
| N6 | condition | The pipeline fails closed when `etf_master.cik` ≠ the key CIK, but pre-check P3 checks only `series_id`. The APPLY report shows the right values on 27 Nov. Re-read them at go-live (G2), or SPY, DIA and MDY would error every pass | Go-live G2 |
| N7 | condition | `entity_id` sharing (Q4): add read G3 | Go-live G3 |
| N8 | info | In an App-only temp copy, 6 suites fail for environment reasons (they need `docs/`, `claude/` or git history). In a full-tree temp copy everything is green except `ops-a` (1 fail, docs mirror `ma-etf.js`, the known EXPOSURE3 item). `fi-009-worker` needs git: with read-only `GIT_DIR` it passes 1/1, and without git it fails identically at `e7a120e` | No |

## 4. Evidence (temp copies, all fetches stubbed)

- **E1. Suites at `e719501`** (full-tree `git archive`, 44 test files):
  - packet suites: cursor 21/21, holdings-uit-routes 2/2, uit-build 13/13, hld-uit-link 6/6, hld-uit-route 1/1
  - every other App suite green
  - factory 7 + 4 + 4 + 63 green
  - `ops-a`: 40 pass, 1 fail (`[REL.GO M-2] docs/ mirror → ["ma-etf.js"]`), expected until go-live
- **E2. Mutation**, `e7a120e` pipeline under the new cursor suite: **6 fail** ((e), UIT (1)–(5)), 15 pass.
- **E3. Reverse mutation**, old cursor suite on the new pipeline: **1 fail** (old (e), the replaced behaviour), 15 pass.
- **E4. Guard negatives** (`PIPELINE_SRC`):
  - (a) XML identity check removed (`if (!keyCik && …)`): uit-build 4 fail ("unexpected holdings-pipeline.js sha a5727ae3…"), cursor UIT (4) fails.
  - (b) a one-line comment inside `storeHoldings`: uit-build 4 fail (sha `4591280e…`).
- **E5. Adversarial** (`surrogateXmlMatches`, `nportHitsFromSubmissions`, `surrogateCik` imported from the temp copy):
  - the real cached XMLs crossed 4 × 4 (only the 3 surrogate diagonals true)
  - 10 synthetic XMLs (results in Q1)
  - a columnar feed with `NPORT-P/A`, N-CEN, NPORT-EX, a null accession and a same-day pair: hits = the 2 clean `NPORT-P` rows only
  - `etfCik` cases: `0000884394`/`884394`/blank/null pass; `0001041014` and `abc` throw
  - header scan: SPY, DIA and MDY have no `seriesClassInfo` and no S id; QQQ has `seriesClassInfo` with `S000101292`
- **E6. Identity:** storeHoldings slice `6e74ab15…` = at both commits; `wrangler-holdings.toml` identical; `src/` diff is `holdings-pipeline.js` only.

## 5. Sign-offs

**ETF PL (holdings path): SIGNED WITH CONDITIONS.**
- Correct discovery, write path unchanged, cursor rules unchanged, subrequest cost unchanged.
- Conditions: G2 before the writer deploy, and G7 as the first-observation check.
- N1 and N2 go to the backlog, not this release.

**Entities PL (links, back-fill inclusion): SIGNED WITH CONDITIONS.**
- The migration is minimal, guarded and reversible for the link column. The seed never resets it. Back-fill inclusion needs no code.
- Conditions: G3 must return no shared `entity_id` before the apply.
- The apply must run outside 06:00–07:10Z (enrich/back-fill) and outside the freeze windows.
- The Entities PL accepts N5: a visible change to entity pages, and the link rollback does not remove exposure rows.

## 6. Go-live steps for this packet (inside the 17 Dec single release, COST runbook order)

1. **G1. Placement.** COST migration → readers (proxy, entities-api) → **link migration (this packet)** → writer (`meridian-holdings`, which carries the CIK path) → the go-live manual `/run`.
   - The link migration is independent of the holdings tables, so it can sit anywhere after the COST migration. Putting it before the writer means one release window covers both.
   - Run it **not between 06:00 and 07:10Z** (the back-fill and the apply must not overlap; the apply is one atomic statement, so this is about clean observation, not safety), not in a freeze window, and not on Sunday.
   - Holdings stays paused, as the COST runbook requires for the migration → writer span. The link apply does not need the pause, but must not move it.
2. **G2 (ETF PL condition).** Run this PK read before the writer deploy:
   `SELECT ticker, cik, series_id FROM etf_master WHERE ticker IN ('SPY','DIA','MDY') ORDER BY ticker;`
   Expect DIA `0001041130|C0001041130`, MDY `0000936958|C0000936958`, SPY `0000884394|C0000884394`. Any mismatch → do not rely on the CIK path. Deploy anyway only if the Main Lane accepts that those funds error each pass (fail closed, no data harm).
3. **G3 (Entities PL condition).** Run this read after P1–P5, before the apply:
   `SELECT entity_id, COUNT(*) n, GROUP_CONCAT(etf_symbol) s FROM fund_entity_link WHERE entity_id IN (SELECT entity_id FROM fund_entity_link WHERE etf_symbol IN ('SPY','QQQ','DIA','MDY')) GROUP BY entity_id;`
   Expect 4 rows, each `n 1`. Otherwise stop: the apply would merge holders.
4. **G4.** Pre-check P1–P5 exactly as in the file, then the apply (expect `changes 4`), then post-check Q1–Q4 (Q2 must equal P2 row for row).
5. **G5. First back-fill day** (06:00 the next day): the expbf heartbeat lists the 4 holder-months, and coverage rows appear for the 4 `entity_id`s. Expect writes ≤ ≈ 1,050.
6. **G6. First holdings runs that reach the surrogates** (cursor positions about 99/138/177, so possibly not on the go-live `/run`; name the expected run from `etf_cursor_series` in the release record). Expectations:
   - **SPY and MDY:** the newest NPORT-P is still 2026-09 (filed 2026-11-25), already stored. Each costs 1 feed fetch + 2 D1 reads, **0 writes, no XML fetch**. Not in `errors` and **no longer in `no_filings`**: the heartbeat signal that the path works.
   - **DIA:** the same, unless its 2026-10-31 NPORT-P has been filed (due about 30 Dec). Then 1 XML fetch and about 30 rows (≈ 0.3k writes), header last.
   - **QQQ:** unchanged EFTS path. Its 2026-09 month (105 rows, ≈ 0.95k writes) loads when reached.
7. **G7. Egress and CPU observation (N4)** on that run: `wrangler tail meridian-holdings` (or the run's logs) shows no `EDGAR submissions fetch failed: 403/…` and no `exceededCpu` outcome. Afterwards the surrogates are absent from heartbeat `errors`.
   - **If the feed is refused:** the surrogates error and the cursor moves on, with no data harm. Record it, leave the Worker in place (other funds are unaffected), and open a follow-up. Rollback is not required.
8. **G8. Rollback.**
   - Worker: `wrangler rollback` to the pre-release version (COST M4 rules apply: writer-only rollback allowed).
   - Links: `ma-dec-hld-uit-link-rollback.sql` (expect `changes 4`). Exposure rows stay (N5).

## 7. Non-actions

- **Not done:** D1 calls of any kind, SEC or Worker calls, deploys, migrations, commits, pushes, `.env*`/secret reads, installs, subagents, and edits to any file other than this report.
- **Temp copies:** under the session scratchpad only.
