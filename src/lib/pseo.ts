import type { CategoryId } from '../calculators/registry';
import stateTaxes from '../data/state-taxes-2026.json';

export interface ScenarioLink {
  href: string;
  label: string;
}

export const CATEGORY_INTROS: Record<CategoryId, string> = {
  'mortgage-real-estate':
    'Compare monthly mortgage payments, FHA and VA loan costs, refinance break-even timelines, rental cash flow, and rent-vs-buy wealth projections.',
  auto:
    'Estimate monthly car loan payments, auto leases with money factor and residual value, and cash-back rebate vs promotional APR offers.',
  investment:
    'Model compound growth, time value of money (TVM), bond pricing and YTM, IRR, payback period, CAGR, and average portfolio returns.',
  retirement:
    'Plan 401(k), Traditional and Roth IRA balances, pension lump-sum offers, annuities, RMDs using IRS Table III, and 2027 Social Security benefits.',
  'tax-salary':
    'Calculate 2027 federal income taxes, FICA, net paychecks, hourly-to-annual salary conversions, marriage tax impact, and federal estate tax.',
  other:
    'Run fixed loans, credit card and multi-debt payoffs, budgets, college savings, live currency conversions, historical CPI-U inflation, sales tax, VAT, margins, and depreciation.',
};

export const MORTGAGE_AMOUNTS = [
  200000, 250000, 300000, 350000, 400000, 450000, 500000, 550000,
  600000, 650000, 700000, 750000, 800000, 850000, 900000, 950000, 1000000,
];

export const HOURLY_RATES = [15, 18, 20, 22, 25, 28, 30, 35, 40, 45, 50, 60, 75, 100];
export const ANNUAL_SALARIES = [40000, 50000, 60000, 70000, 75000, 80000, 90000, 100000, 120000, 150000, 200000, 250000];

export const TAX_INCOMES = [
  40000, 50000, 60000, 75000, 85000, 100000, 125000,
  150000, 175000, 200000, 250000, 300000, 400000, 500000,
];

export const AUTO_LOAN_AMOUNTS = [15000, 20000, 25000, 30000, 35000, 40000, 45000, 50000, 60000, 75000];

export const INFLATION_YEARS = [1950, 1960, 1970, 1975, 1980, 1985, 1990, 1995, 2000, 2005, 2010, 2015, 2020];

export function formatShortDollar(amount: number): string {
  if (amount >= 1_000_000 && amount % 1_000_000 === 0) return `$${amount / 1_000_000}M`;
  if (amount >= 1000 && amount % 1000 === 0) return `$${amount / 1000}k`;
  return `$${amount.toLocaleString('en-US')}`;
}

export function getMortgageScenarios(): ScenarioLink[] {
  return MORTGAGE_AMOUNTS.map((amount) => ({
    href: `/mortgage/${amount}-mortgage-payment/`,
    label: `${formatShortDollar(amount)} mortgage`,
  }));
}

export function getSalaryScenarios(): ScenarioLink[] {
  return [
    ...HOURLY_RATES.map((rate) => ({
      href: `/salary/${rate}-an-hour-is-how-much-a-year/`,
      label: `$${rate}/hr to annual`,
    })),
    ...ANNUAL_SALARIES.map((annual) => ({
      href: `/salary/${annual}-a-year-is-how-much-an-hour/`,
      label: `${formatShortDollar(annual)}/yr to hourly`,
    })),
  ];
}

export function getTaxScenarios(): ScenarioLink[] {
  return TAX_INCOMES.map((income) => ({
    href: `/income-tax/${income}-single-2027/`,
    label: `${formatShortDollar(income)} tax (2027)`,
  }));
}

export function getAutoLoanScenarios(): ScenarioLink[] {
  return AUTO_LOAN_AMOUNTS.map((amount) => ({
    href: `/auto-loan/${amount}-car-loan-payment/`,
    label: `${formatShortDollar(amount)} car loan`,
  }));
}

export function getInflationScenarios(): ScenarioLink[] {
  return INFLATION_YEARS.map((year) => ({
    href: `/inflation/100-dollars-in-${year}-to-2026/`,
    label: `$100 in ${year} → 2026`,
  }));
}

export function getStatePaycheckScenarios(): ScenarioLink[] {
  return stateTaxes.states.map((st) => ({
    href: `/take-home-paycheck/${st.slug}/`,
    label: st.name,
  }));
}

export function getScenariosForCalculator(slug: string): ScenarioLink[] {
  switch (slug) {
    case 'mortgage':
      return getMortgageScenarios();
    case 'salary':
      return getSalaryScenarios();
    case 'income-tax':
      return getTaxScenarios();
    case 'take-home-paycheck':
      return getStatePaycheckScenarios();
    case 'auto-loan':
      return getAutoLoanScenarios();
    case 'inflation':
      return getInflationScenarios();
    default:
      return [];
  }
}

export function getScenariosForCategory(category: CategoryId): ScenarioLink[] {
  switch (category) {
    case 'mortgage-real-estate':
      return getMortgageScenarios().slice(0, 10);
    case 'auto':
      return getAutoLoanScenarios();
    case 'tax-salary':
      return [
        ...getTaxScenarios().slice(0, 6),
        ...getSalaryScenarios().slice(0, 4),
        { href: '/take-home-paycheck/california/', label: 'California paycheck' },
        { href: '/take-home-paycheck/texas/', label: 'Texas paycheck' },
        { href: '/take-home-paycheck/florida/', label: 'Florida paycheck' },
        { href: '/take-home-paycheck/new-york', label: 'New York paycheck' },
      ];
    case 'other':
      return getInflationScenarios();
    default:
      return [];
  }
}

export function breadcrumbJsonLd(
  site: URL | undefined,
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  const base = site ?? new URL('https://centwise.cc');
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: new URL(item.path, base).href,
    })),
  };
}

export function faqJsonLd(faqs: Array<{ question: string; answer: string }>): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };
}
