# MA-DEC-BND.BUILD.REVIEW — Task v1

```text
CONTROL: claude/packets/MA-DEC-BND.BUILD.REVIEW_Control_v1.md
```

## Steps
1. No `.git/*.lock`; branch `December-2026`; HEAD = origin = `6d8cc54`; report sha prefix matches; not Sunday.
2. Questions 3 and 4 first (they decide whether `proceeds_total` ships), then 1, 2, 5, 6, 7.
3. Verdict PASS / PASS_WITH_NOTES / FAIL; `proceeds_total`: SHIP (with the UI row spec) or KEEP WITHHELD (with reasons).
4. Write the report and re-check sheet; then `node tools/factory/dispatch.mjs end MA-DEC-BND.BUILD.REVIEW`. Reply ≤ 5 lines.
