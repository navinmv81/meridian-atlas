# MA-DEC-ROUTE.COST — Task v1

```text
CONTROL: claude/packets/MA-DEC-ROUTE.COST_Control_v1.md
```

## Steps
1. No `.git/*.lock`; branch `December-2026`; HEAD = origin = `a4a9087`; Mon 14 Dec after 07:10Z, not in a freeze window. Run after MA-DEC-ETF.CHANGES.REVIEW has ended.
2. Follow the Control's C-4 measuring rule exactly; estimate before every read; `d1-today` before and after each live read; stop on the first error; never retry.
3. Write the deliverables; then `node tools/factory/dispatch.mjs end MA-DEC-ROUTE.COST`. Reply ≤ 6 lines.
