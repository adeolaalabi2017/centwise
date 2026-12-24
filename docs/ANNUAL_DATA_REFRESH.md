# Annual Data Refresh Checklist (2027+)

Every year in late Q4 (typically November–December after IRS & SSA publish next-year inflation adjustments), update the static JSON datasets in `src/data/` and re-verify the suite.

## Files to Update

| File | Primary Official Source | What Changes |
| --- | --- | --- |
| `src/data/tax-2026.json` | IRS Revenue Procedure (annual inflation adjustments) | Standard deductions, federal tax bracket thresholds (`single`, `mfj`, `mfs`, `hoh`), child tax credit |
| `src/data/payroll-2026.json` | SSA Fact Sheet | Social Security wage base limit, Medicare/Additional Medicare thresholds |
| `src/data/retirement-limits-2026.json` | IRS Notice (COLA increases for retirement plans) | 401(k)/403(b) deferral limit, IRA limit, catch-up limits (50+ and 60–63), HSA limits |
| `src/data/estate-2026.json` | IRS Revenue Procedure | Federal estate & gift tax exemption amount |
| `src/data/ss-bendpoints-2026.json` | SSA Bend Points table | PIA bend points for the new cohort year |
| `src/data/state-taxes-2026.json` | Tax Foundation / state DOR notices | Flat and top marginal state income tax rates |
| `src/data/cpi-u.json` | BLS CPI-U Annual Average | Append new annual average CPI-U value |
| `src/data/rmd-uniform-table.json` | IRS Publication 590-B | Verify Uniform Lifetime Table (rarely changes) |
| `src/data/fx-snapshot.json` | Frankfurter / ECB reference rate | Refresh static offline fallback exchange rates |

## Refresh Workflow

1. Update the JSON values from the official sources above.
2. Update `dateModified` in `src/pages/guides/[slug].astro` and the year label in `src/config/site.ts` / `src/pages/index.astro` if rolling over to a new tax year.
3. Run the verification suite and update hand-calculated assertions in `tests/unit/engines.test.ts` and `tests/e2e/smoke.spec.ts` where tax brackets changed:
   ```bash
   npm run check && npm test && npm run build && npm run e2e
   ```
4. Commit and deploy.
