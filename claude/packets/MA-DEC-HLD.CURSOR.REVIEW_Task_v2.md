# MA-DEC-HLD.CURSOR.REVIEW — Task v2 (supersedes v1: Control v2, Q7 added)

```text
ISSUED BY:    Program Orchestrator (December Main Lane), 2026-12-03
EXECUTED BY:  Architect (REVIEW-A) + ETF PL sign-off — fresh session, fixed line LANE_OPENER_v4.md
CONTROL:      claude/packets/MA-DEC-HLD.CURSOR.REVIEW_Control_v2.md
```

1. Confirm branch `December-2026`, HEAD = origin and contains `4ef2203`, no lock; this session id ≠ `2bd31205…` (`MA-DEC-HLD.CURSOR_Status.json` `run.session_id`).
2. Read the CURSOR Control/Task/Report, `git diff b3fb4ad 4ef2203 -- "App/ETF Refresh/"`, DATA2 §4–5.
3. `git archive 4ef2203 App` into a temp dir; run the ETF Refresh, UIT and Ops suites; the mutation check (new tests vs the `b3fb4ad` pipeline); the guard negative experiment; your own order-change and stall experiments.
4. Q2 evidence search across `claude/packets/*Report.md` and `claude/*.md` (grep for subrequest, `Too many subrequests`, batches per run, `rows_written` per Sunday).
5. Q7: every `wrangler*.toml` `[observability]` block; `console.` calls per Worker source; schedules from the tomls and `ops_job_registry` facts quoted in ASSESS.OPS; Cloudflare's Observability pricing page (WebFetch).
6. Write the report; `node tools/factory/dispatch.mjs end MA-DEC-HLD.CURSOR.REVIEW`; reply ≤ 5 lines.
