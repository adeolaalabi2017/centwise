# Finance Calculators — Approved Plan

## Decisions
1. **Region:** US-only (IRS brackets, 401k, IRA, Roth IRA, FHA, VA, Social Security, estate tax).
2. **Stack:** Astro (static output) + TypeScript (strict) + Preact islands.
3. **Scope for v1:** All 71 calculators from `calculator.net/financial-calculator.html`.

## Stack
- Site generator: Astro (static output, `trailingSlash: 'never'`)
- Interactive islands: Preact (`client:load`, one per calculator page)
- Language: TypeScript (strict)
- Charts: uPlot (wrapped with ResizeObserver and destroy on unmount)
- Search: Fuse.js over the calculator registry
- Unit tests: Vitest
- E2E tests: Playwright
- Sitemap: `@astrojs/sitemap`
- PWA: Web manifest + static service worker caching built assets

## Directory Layout
- `src/lib/finance/` — pure TS calculation engines (`tvm.ts`, `amortize.ts`, `growth.ts`, `cashflow.ts`, `bond.ts`, `debt.ts`, `retirement.ts`, `misc.ts`, `tax/engine.ts`)
- `src/lib/format.ts` — Intl formatting and rounding helpers
- `src/lib/urlState.ts` — debounced input sync with URL query string
- `src/data/` — verified 2026 JSON tables (`tax-2026.json`, `payroll-2026.json`, `retirement-limits-2026.json`, `rmd-uniform-table.json`, `cpi-u.json`, `estate-2026.json`, `ss-bendpoints-2026.json`, `fx-snapshot.json`)
- `src/calculators/` — `registry.ts` + one `<slug>.tsx` per calculator
- `src/components/` — `CalculatorShell`, input fields, `ResultCard`, `Chart`, `ScheduleTable`, `Disclaimer`
- `src/pages/index.astro` — hub page with search and 6 categories
- `src/pages/[slug].astro` — static page per calculator with SEO metadata, JSON-LD, and related links
- `tests/unit/` — Vitest engine tests
- `tests/e2e/` — Playwright smoke tests covering all 71 pages

## Verification Criteria
- `npm run check` — 0 errors
- `npm test` — all unit tests pass (Excel/HP-12C reference values + edge cases)
- `npm run build` — 72 HTML pages (71 calculators + hub)
- `npm run e2e` — every calculator loads with no console errors, responds to input changes, and persists state in the URL
- Manual spot checks on key calculators against hand calculations
