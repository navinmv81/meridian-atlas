# MA-DEC-FAC — Report (Control v1 d5ddf261…9236 · Task v1 96dc81ad…196c)

Run r-20261210T205251Z-6ff3 · interactive (LANE_OPENER_v4) · Analyst with Tech-Ops view · 2026-12-10

## Gates
- No `.git/*.lock`; branch `December-2026`; HEAD = origin = `b92fdce`. PASS.
- `dispatch check`: eligible = [MA-DEC-FAC] only, running = []. `begin` printed BEGIN. Control/Task hashes match Status.

## Output
- `claude/MA-DEC-Factory_Friction_Report.md` — sha256 `cfb782630cf813b417f2e16b94b1b3467b497f268df961e0c10a582f0c008262`.

## Findings (one line each)
- FAC-01: Founder touches per packet median 3 in both months (Nov 173 / 60 packets; Dec 184 / 59). Paste + "done" = 112 (65%) and 122 (66%).
- FAC-01: Same-sitting approval → start median 2.2 / 1.9 min. Run end → Main Lane pick-up (proxy for "done") median 4.1 / 10.3 min. All runs: 12.6 / 13.4 min, with 20 / 13 runs over 60 min.
- FAC-01: 8 logged manual Founder steps (3 Nov, 5 Dec). Main Lane hand moves 2 → 12 (4 with `main_lane_correction`).
- FAC-02: Relays ≈ 1.5 min hands-on each (estimate), ≈ 1.5 h/month, 6–20 context switches per run-day. Failure modes: titles (1, fixed), lease expiry in pauses (2), classifier on EXPLAIN (1), credential expiry (4), headless not signed in (1).
- FAC-02: Headless sign-in is possible (dispatcher path exists, parked). It needs a non-interactive Claude credential, a LaunchAgent with kill switch, and complete run_profiles. It is not safe as the default (unattended D1 writes against hard daily limits; three standing credentials used unattended). Not proposed.
- FAC-03 (one proposal, January decision): the Main Lane opens each lane session itself in the desktop app after "approve <ID>" and receives the lane's end note. It removes both relays. Approval, sign-in, concurrency, scope and autonomy are unchanged. Undo by saying "back to paste". Untested from the Main Lane; trial on a report-only packet first.

## Compliance
- Records only: no D1, no Cloudflare calls, no code/config edits, nothing scheduled, no subagents, no secrets or `.env*` read.
- Written: the two allowed files only. Scratch scripts were kept outside the repo (session scratchpad). No commit (Main Lane commits).
