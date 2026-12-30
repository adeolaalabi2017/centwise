import taxData from './tax-2027.json';
import retirementLimits from './retirement-limits-2027.json';
import stateTaxes from './state-taxes-2026.json';
import { schedule } from '../lib/finance/amortize';
import { multiDebtPayoff } from '../lib/finance/debt';
import { formatCurrency, formatMonths, formatPercent } from '../lib/format';

export interface GuideTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  table?: GuideTable;
}

export interface GuideItem {
  slug: string;
  title: string;
  category: string;
  description: string;
  updated: string;
  takeawayLabel: string;
  takeawayValue: string;
  takeawaySub: string;
  sections: GuideSection[];
  ctas: Array<{ label: string; href: string }>;
  faqs: Array<{ question: string; answer: string }>;
}

const m300_30 = schedule({ principal: 300000, annualRate: 0.065, months: 360 })!;
const m300_15 = schedule({ principal: 300000, annualRate: 0.06, months: 180 })!;
const m500_30 = schedule({ principal: 500000, annualRate: 0.065, months: 360 })!;
const m500_15 = schedule({ principal: 500000, annualRate: 0.06, months: 180 })!;

const sampleDebts = [
  { name: 'Card A', balance: 6000, annualRate: 0.2399, minPayment: 150 },
  { name: 'Card B', balance: 3500, annualRate: 0.1899, minPayment: 90 },
  { name: 'Auto/Loan', balance: 5500, annualRate: 0.085, minPayment: 140 },
];
const avRes = multiDebtPayoff(sampleDebts, 250, 'avalanche')!;
const sbRes = multiDebtPayoff(sampleDebts, 250, 'snowball')!;

const carRebate = schedule({ principal: 29500, annualRate: 0.069, months: 60 })!;
const carZero = schedule({ principal: 32000, annualRate: 0.0, months: 60 })!;

const noTaxStates = stateTaxes.states.filter((s) => s.type === 'none');
const flatStates = stateTaxes.states.filter((s) => s.type === 'flat').sort((a, b) => a.topRate - b.topRate);

function formatBracketRows(status: 'single' | 'mfj' | 'hoh'): string[][] {
  const brackets = taxData.brackets[status];
  let prev = 0;
  return brackets.map((b) => {
    const row = [
      formatPercent(b.rate, 0),
      b.max === null
        ? `Over ${formatCurrency(prev, true)}`
        : `${formatCurrency(prev, true)} – ${formatCurrency(b.max, true)}`,
    ];
    prev = b.max ?? prev;
    return row;
  });
}

export const GUIDES: GuideItem[] = [
  {
    slug: '2027-federal-tax-brackets',
    title: '2027 Federal Income Tax Brackets & Standard Deductions',
    category: 'Taxes',
    description: 'Official 2027 IRS Rev. Proc. 2026-35 federal tax brackets, rates, and standard deductions for Single, MFJ, and Head of Household filers.',
    updated: '2027',
    takeawayLabel: '2027 standard deduction (Single / MFJ)',
    takeawayValue: '$16,600 / $33,200',
    takeawaySub: 'Seven federal rates: 10%, 12%, 22%, 24%, 32%, 35%, and 37%',
    sections: [
      {
        heading: '2027 Standard Deduction Amounts',
        paragraphs: [
          'The standard deduction reduces your adjusted gross income (AGI) before federal tax brackets apply. Most filers claim it instead of itemizing.',
        ],
        table: {
          title: '2027 Standard Deductions',
          headers: ['Filing Status', 'Standard Deduction'],
          rows: [
            ['Single', formatCurrency(taxData.standardDeduction.single, true)],
            ['Married Filing Jointly', formatCurrency(taxData.standardDeduction.mfj, true)],
            ['Married Filing Separately', formatCurrency(taxData.standardDeduction.mfs, true)],
            ['Head of Household', formatCurrency(taxData.standardDeduction.hoh, true)],
          ],
        },
      },
      {
        heading: 'How Progressive Brackets Work',
        paragraphs: [
          'Federal income tax is marginal, not flat. Only the slice of taxable income inside each bracket is taxed at that rate—earning $1 above a threshold never increases the tax on your earlier dollars.',
        ],
        table: {
          title: '2027 Single Filer Brackets',
          headers: ['Rate', 'Taxable Income Range'],
          rows: formatBracketRows('single'),
        },
      },
      {
        heading: 'Married Filing Jointly & Head of Household',
        paragraphs: [
          'Joint brackets are exactly double Single brackets through the 32% tier, which creates a marriage bonus for single-earner or unequal-income couples.',
        ],
        table: {
          title: '2027 Married Filing Jointly Brackets',
          headers: ['Rate', 'Taxable Income Range'],
          rows: formatBracketRows('mfj'),
        },
      },
    ],
    ctas: [
      { label: '2027 Income Tax Calculator', href: '/income-tax' },
      { label: 'Marriage Tax Calculator', href: '/marriage-tax' },
    ],
    faqs: [
      {
        question: 'What is the top federal tax bracket in 2027?',
        answer: 'The top rate is 37%, applying to taxable income over $661,375 for Single filers and $793,650 for Married Filing Jointly.',
      },
      {
        question: 'Are these brackets applied to gross income?',
        answer: 'No. They apply to taxable income after subtracting pre-tax deductions (like traditional 401(k)/HSA) and either the standard or itemized deduction.',
      },
    ],
  },
  {
    slug: '2027-401k-ira-contribution-limits',
    title: '2027 401(k) & IRA Contribution Limits',
    category: 'Retirement',
    description: 'Complete 2027 IRS retirement plan contribution limits including standard caps, age 50+ catch-ups, and SECURE 2.0 ages 60–63 super catch-up.',
    updated: '2027',
    takeawayLabel: '2027 401(k) / IRA base limits',
    takeawayValue: '$25,500 / $7,500',
    takeawaySub: 'Ages 60–63 get an $11,750 super catch-up in 401(k) plans ($37,250 total)',
    sections: [
      {
        heading: '2027 Contribution Caps at a Glance',
        paragraphs: [
          'The IRS adjusts retirement account limits annually for inflation. Employer matching contributions do not count toward your personal employee deferral limit.',
        ],
        table: {
          title: '2027 IRS Retirement Contribution Limits',
          headers: ['Account / Age Group', 'Base Limit', 'Catch-Up', 'Total Max'],
          rows: [
            ['401(k) / 403(b) — Under 50', formatCurrency(retirementLimits.k401.electiveDeferral, true), '$0', formatCurrency(retirementLimits.k401.electiveDeferral, true)],
            ['401(k) / 403(b) — Ages 50–59, 64+', formatCurrency(retirementLimits.k401.electiveDeferral, true), formatCurrency(retirementLimits.k401.catchUp50Plus, true), formatCurrency(retirementLimits.k401.electiveDeferral + retirementLimits.k401.catchUp50Plus, true)],
            ['401(k) / 403(b) — Ages 60–63', formatCurrency(retirementLimits.k401.electiveDeferral, true), formatCurrency(retirementLimits.k401.superCatchUp60To63, true), formatCurrency(retirementLimits.k401.electiveDeferral + retirementLimits.k401.superCatchUp60To63, true)],
            ['IRA (Traditional + Roth) — Under 50', formatCurrency(retirementLimits.ira.contribution, true), '$0', formatCurrency(retirementLimits.ira.contribution, true)],
            ['IRA (Traditional + Roth) — Age 50+', formatCurrency(retirementLimits.ira.contribution, true), formatCurrency(retirementLimits.ira.catchUp50Plus, true), formatCurrency(retirementLimits.ira.contribution + retirementLimits.ira.catchUp50Plus, true)],
          ],
        },
      },
      {
        heading: 'Prioritizing Contributions',
        paragraphs: [
          'A common order of operations is contributing enough to your 401(k) to capture 100% of any employer match first, then funding an HSA (if eligible) or Roth/Traditional IRA, and then returning to max out the remaining 401(k) space.',
        ],
      },
    ],
    ctas: [
      { label: '401(k) Calculator', href: '/401k' },
      { label: 'Roth IRA Calculator', href: '/roth-ira' },
    ],
    faqs: [
      {
        question: 'Can I put $7,500 in both a Traditional IRA and a Roth IRA?',
        answer: 'No. The $7,500 limit ($8,600 if 50+) is a combined cap across all Traditional and Roth IRAs you own. The 2027 401(k) deferral limit is $25,500 ($34,000 with the age-50+ catch-up).',
      },
    ],
  },
  {
    slug: 'states-with-no-income-tax-2026',
    title: 'States With No Income Tax in 2026 (Plus Flat-Tax States)',
    category: 'Taxes',
    description: 'Full list of the 9 states with no wage income tax in 2026 alongside all 15 flat-tax states ranked from lowest to highest rate.',
    updated: '2026',
    takeawayLabel: 'States with 0% wage income tax',
    takeawayValue: `${noTaxStates.length} states`,
    takeawaySub: `${flatStates.length} more states charge a single flat rate (2.50% to 5.30%)`,
    sections: [
      {
        heading: '9 States With No Wage Income Tax',
        paragraphs: [
          'These states do not charge broad-based state income tax on salaries or wages. Always compare property taxes, sales taxes, and housing costs alongside income tax savings.',
        ],
        table: {
          title: 'No-Income-Tax States (2026)',
          headers: ['State', 'Code', 'Key Note'],
          rows: noTaxStates.map((s) => [s.name, s.code, s.note]),
        },
      },
      {
        heading: '15 Flat-Tax States Ranked Lowest to Highest',
        paragraphs: [
          'Flat-tax states apply one uniform percentage rate to taxable income (some exempt a standard threshold first).',
        ],
        table: {
          title: '2026 Flat Income Tax States',
          headers: ['State', '2026 Flat Rate'],
          rows: flatStates.map((s) => [s.name, formatPercent(s.topRate, 2)]),
        },
      },
    ],
    ctas: [
      { label: 'Texas Paycheck (0%)', href: '/take-home-paycheck/texas' },
      { label: 'Florida Paycheck (0%)', href: '/take-home-paycheck/florida' },
      { label: 'California Paycheck', href: '/take-home-paycheck/california' },
    ],
    faqs: [
      {
        question: 'Did New Hampshire repeal its income tax?',
        answer: 'Yes. New Hampshire had no wage tax and fully repealed its interest and dividends tax effective January 1, 2025.',
      },
    ],
  },
  {
    slug: '15-year-vs-30-year-mortgage',
    title: '15-Year vs. 30-Year Mortgage: Real Cost Comparison',
    category: 'Mortgage & Real Estate',
    description: 'Side-by-side payment and lifetime interest comparison between 15-year (6.0%) and 30-year (6.5%) fixed mortgages.',
    updated: '2026',
    takeawayLabel: '30-yr vs 15-yr interest saved ($300k)',
    takeawayValue: formatCurrency(m300_30.totalInterest - m300_15.totalInterest, true),
    takeawaySub: `At the cost of +${formatCurrency(m300_15.monthlyPayment - m300_30.monthlyPayment)}/month in required payment`,
    sections: [
      {
        heading: 'Monthly Payment vs. Total Interest',
        paragraphs: [
          'A 15-year mortgage typically carries a lower interest rate (often ~0.5% less) and amortizes twice as fast, cutting total interest by more than half. The tradeoff is a noticeably higher required monthly payment.',
        ],
        table: {
          title: '15-Yr (6.0%) vs 30-Yr (6.5%) Comparison',
          headers: ['Loan Amount', 'Term & Rate', 'Monthly P&I', 'Total Interest'],
          rows: [
            ['$300,000', '30 yr @ 6.5%', formatCurrency(m300_30.monthlyPayment), formatCurrency(m300_30.totalInterest)],
            ['$300,000', '15 yr @ 6.0%', formatCurrency(m300_15.monthlyPayment), formatCurrency(m300_15.totalInterest)],
            ['$500,000', '30 yr @ 6.5%', formatCurrency(m500_30.monthlyPayment), formatCurrency(m500_30.totalInterest)],
            ['$500,000', '15 yr @ 6.0%', formatCurrency(m500_15.monthlyPayment), formatCurrency(m500_15.totalInterest)],
          ],
        },
      },
      {
        heading: 'The Flexible Middle Ground',
        paragraphs: [
          'If you want lower mandatory payments for job-loss safety, taking a 30-year loan and making extra principal payments each month captures most of the interest savings while preserving flexibility.',
        ],
      },
    ],
    ctas: [
      { label: 'Mortgage Calculator', href: '/mortgage' },
      { label: 'Mortgage Payoff Calculator', href: '/mortgage-payoff' },
    ],
    faqs: [
      {
        question: 'Does a 30-year mortgage with extra payments match a 15-year loan?',
        answer: 'It gets close, though the 15-year loan usually keeps a small edge if its interest rate is 0.5%–0.75% lower.',
      },
    ],
  },
  {
    slug: 'roth-ira-vs-traditional-ira',
    title: 'Roth IRA vs. Traditional IRA: Which Saves More in 2026?',
    category: 'Retirement',
    description: 'Understand the tax-rate math that decides whether after-tax Roth or pre-tax Traditional IRA contributions leave you with more money.',
    updated: '2026',
    takeawayLabel: 'Simple decision rule',
    takeawayValue: 'Compare tax rates',
    takeawaySub: 'Same rate today & in retirement = identical after-tax balance',
    sections: [
      {
        heading: 'Why the Tax Rate Now vs. Later Decides Everything',
        paragraphs: [
          'By multiplication commutativity, paying 22% tax upfront (Roth) and growing tax-free produces the exact same spendable balance as growing pre-tax (Traditional) and paying 22% tax on withdrawal. The winner is simply whichever side faces the lower tax rate.',
        ],
        table: {
          title: 'Key Differences in 2027',
          headers: ['Feature', 'Traditional IRA', 'Roth IRA'],
          rows: [
            ['2027 contribution limit', '$7,500 ($8,600 age 50+)', '$7,500 ($8,600 age 50+)'],
            ['Tax treatment today', 'Deductible (if eligible)', 'After-tax dollars'],
            ['Withdrawals in retirement', 'Taxed as ordinary income', 'Tax-free if qualified'],
            ['Required Minimum Distributions', 'Yes (starting at IRS age)', 'No RMDs during owner lifetime'],
          ],
        },
      },
    ],
    ctas: [
      { label: 'Roth IRA Calculator', href: '/roth-ira' },
      { label: 'Traditional IRA Calculator', href: '/ira' },
    ],
    faqs: [
      {
        question: 'When does a Roth IRA clearly win?',
        answer: 'Early-career earners in the 10% or 12% bracket, savers expecting higher future tax rates, and anyone wanting tax-free diversification without RMDs.',
      },
    ],
  },
  {
    slug: 'debt-avalanche-vs-snowball',
    title: 'Debt Avalanche vs. Debt Snowball: Dollar Comparison',
    category: 'Budgeting & Debt',
    description: 'Real-world comparison of avalanche (highest APR first) vs snowball (smallest balance first) on $15,000 of mixed debt.',
    updated: '2026',
    takeawayLabel: 'Interest saved with Avalanche',
    takeawayValue: formatCurrency(sbRes.totalInterest - avRes.totalInterest),
    takeawaySub: `Both pay off $15,000 in ~${formatMonths(avRes.months)} with $250/mo extra`,
    sections: [
      {
        heading: 'Comparing Both Strategies on $15,000',
        paragraphs: [
          'Take three balances totaling $15,000: $6,000 at 23.99% APR ($150 min), $3,500 at 18.99% ($90 min), and $5,500 at 8.50% ($140 min), plus $250 extra per month.',
        ],
        table: {
          title: 'Avalanche vs Snowball Results ($250 Extra / Mo)',
          headers: ['Strategy', 'Payoff Time', 'Total Interest', 'Payoff Order'],
          rows: [
            ['Debt Avalanche', formatMonths(avRes.months), formatCurrency(avRes.totalInterest), avRes.order.join(' → ')],
            ['Debt Snowball', formatMonths(sbRes.months), formatCurrency(sbRes.totalInterest), sbRes.order.join(' → ')],
          ],
        },
      },
    ],
    ctas: [
      { label: 'Debt Payoff Calculator', href: '/debt-payoff' },
      { label: 'Debt Consolidation Calculator', href: '/debt-consolidation' },
    ],
    faqs: [
      {
        question: 'Which method is better psychologically?',
        answer: 'Snowball eliminates your smallest balance first, giving faster early wins. Avalanche is mathematically optimal when interest rates differ widely.',
      },
    ],
  },
  {
    slug: '0-apr-vs-cash-back-rebate',
    title: '0% APR vs. Cash Back Rebate on a New Car',
    category: 'Auto',
    description: 'See how a $2,500 cash rebate at 6.9% APR compares against 0% promotional financing on a $32,000 vehicle.',
    updated: '2026',
    takeawayLabel: 'Winner on $32,000 / 60 mo',
    takeawayValue: carZero.totalPayment < carRebate.totalPayment ? '0% APR wins' : 'Cash rebate wins',
    takeawaySub: `Saves ${formatCurrency(Math.abs(carRebate.totalPayment - carZero.totalPayment))} total over 5 years`,
    sections: [
      {
        heading: 'Running the Numbers on $32,000',
        paragraphs: [
          'Dealers often force buyers to choose between an instant cash-back rebate or low promotional financing. Because 6.9% interest over 5 years adds thousands in interest, a 0% APR offer often beats a moderate rebate.',
        ],
        table: {
          title: '$2,500 Rebate @ 6.9% vs 0% APR (60 Months)',
          headers: ['Offer', 'Amount Financed', 'Monthly Payment', 'Total Paid'],
          rows: [
            ['$2,500 Rebate + 6.9% APR', '$29,500', formatCurrency(carRebate.monthlyPayment), formatCurrency(carRebate.totalPayment)],
            ['No Rebate + 0.0% APR', '$32,000', formatCurrency(carZero.monthlyPayment), formatCurrency(carZero.totalPayment)],
          ],
        },
      },
    ],
    ctas: [
      { label: 'Cash Back or Low Interest Calculator', href: '/cash-back-or-low-interest' },
      { label: 'Auto Loan Calculator', href: '/auto-loan' },
    ],
    faqs: [
      {
        question: 'When does the cash rebate win instead?',
        answer: 'If you plan to pay off the loan early, pay mostly cash, or qualify to refinance at a low rate shortly after purchase.',
      },
    ],
  },
  {
    slug: 'rent-vs-buy-guide',
    title: 'Rent vs. Buy: Hidden Costs & Break-Even Horizon',
    category: 'Mortgage & Real Estate',
    description: 'How to compare renting and investing the difference against total homeownership costs including taxes, maintenance, and selling fees.',
    updated: '2026',
    takeawayLabel: 'Typical break-even horizon',
    takeawayValue: '5–7+ years',
    takeawaySub: 'Transaction costs (buying + selling) total roughly 8%–10% of home value',
    sections: [
      {
        heading: 'Look Beyond Rent vs. Mortgage Payment',
        paragraphs: [
          'Comparing monthly rent only to principal and interest ignores unrecoverable ownership costs: property taxes (~1%+), homeowners insurance, maintenance (~1%/year), HOA dues, closing costs (~3% to buy, ~6% to sell), and the opportunity cost of your down payment.',
        ],
        table: {
          title: 'Key Cost Categories to Compare',
          headers: ['Factor', 'Renting', 'Buying'],
          rows: [
            ['Upfront cash', 'Security deposit + 1st month', 'Down payment + ~3% closing'],
            ['Ongoing unrecoverable costs', 'Rent + renters insurance', 'Interest + tax + ins + maintenance'],
            ['Wealth builder', 'Invested down payment & savings', 'Principal paydown + appreciation'],
            ['Exit cost', 'Low / lease end', '~6% agent & selling costs'],
          ],
        },
      },
    ],
    ctas: [
      { label: 'Rent vs Buy Calculator', href: '/rent-vs-buy' },
      { label: 'House Affordability Calculator', href: '/house-affordability' },
    ],
    faqs: [
      {
        question: 'When is renting clearly smarter?',
        answer: 'If you expect to move within 3–4 years, when rent is much cheaper than total monthly ownership costs, or if buying depletes your emergency fund.',
      },
    ],
  },
  {
    slug: '2026-federal-tax-brackets',
    title: '2026 Federal Income Tax Brackets & Standard Deductions (Prior Year)',
    category: 'Taxes',
    description: 'Official 2026 IRS Rev. Proc. 2025-32 federal tax brackets, rates, and standard deductions, kept for reference and prior-year comparisons.',
    updated: '2026',
    takeawayLabel: '2026 standard deduction (Single / MFJ)',
    takeawayValue: '$16,100 / $32,200',
    takeawaySub: 'Seven federal rates: 10%, 12%, 22%, 24%, 32%, 35%, and 37%',
    sections: [
      {
        heading: '2026 Standard Deduction Amounts',
        paragraphs: [
          'The standard deduction reduces your adjusted gross income (AGI) before federal tax brackets apply. Most filers claim it instead of itemizing. For 2027 brackets, see the 2027 edition of this guide.',
        ],
        table: {
          title: '2026 Standard Deductions',
          headers: ['Filing Status', 'Standard Deduction'],
          rows: [
            ['Single', '$16,100'],
            ['Married Filing Jointly', '$32,200'],
            ['Married Filing Separately', '$16,100'],
            ['Head of Household', '$24,150'],
          ],
        },
      },
      {
        heading: '2026 Bracket Thresholds',
        paragraphs: [
          'Federal income tax is marginal: only the slice of taxable income inside each bracket is taxed at that rate.',
        ],
        table: {
          title: '2026 Bracket Thresholds by Filing Status',
          headers: ['Rate', 'Single', 'Married Filing Jointly', 'Head of Household'],
          rows: [
            ['10%', 'Up to $12,400', 'Up to $24,800', 'Up to $17,700'],
            ['12%', '$12,401–$50,400', '$24,801–$100,800', '$17,701–$66,450'],
            ['22%', '$50,401–$105,700', '$100,801–$211,400', '$66,451–$105,675'],
            ['24%', '$105,701–$201,775', '$211,401–$403,550', '$105,676–$201,775'],
            ['32%', '$201,776–$256,225', '$403,551–$512,450', '$201,776–$256,225'],
            ['35%', '$256,226–$640,600', '$512,451–$768,700', '$256,226–$640,600'],
            ['37%', 'Over $640,600', 'Over $768,700', 'Over $640,600'],
          ],
        },
      },
    ],
    ctas: [
      { label: '2027 Federal Tax Brackets Guide', href: '/guides/2027-federal-tax-brackets' },
      { label: 'Income Tax Calculator', href: '/income-tax' },
    ],
    faqs: [
      {
        question: 'Do the 2026 brackets still apply?',
        answer: 'They apply to 2026 income, which you file in early 2027. Income earned in 2027 is taxed under the 2027 brackets.',
      },
    ],
  },
  {
    slug: '2026-401k-ira-contribution-limits',
    title: '2026 401(k) & IRA Contribution Limits (Prior Year)',
    category: 'Retirement',
    description: 'Complete 2026 IRS retirement plan contribution limits including standard caps, age 50+ catch-ups, and SECURE 2.0 ages 60–63 super catch-up, kept for reference.',
    updated: '2026',
    takeawayLabel: '2026 401(k) / IRA base limits',
    takeawayValue: '$24,500 / $7,500',
    takeawaySub: 'Ages 60–63 get an $11,250 super catch-up in 401(k) plans ($35,750 total)',
    sections: [
      {
        heading: '2026 Contribution Caps at a Glance',
        paragraphs: [
          'The IRS adjusts retirement account limits annually for inflation. Employer matching contributions do not count toward your personal employee deferral limit. For 2027 limits, see the 2027 edition of this guide.',
        ],
        table: {
          title: '2026 IRS Retirement Contribution Limits',
          headers: ['Account / Age Group', 'Base Limit', 'Catch-Up', 'Total Max'],
          rows: [
            ['401(k) / 403(b) — Under 50', '$24,500', '$0', '$24,500'],
            ['401(k) / 403(b) — Ages 50–59, 64+', '$24,500', '$8,000', '$32,500'],
            ['401(k) / 403(b) — Ages 60–63', '$24,500', '$11,250', '$35,750'],
            ['IRA (Traditional + Roth) — Under 50', '$7,500', '$0', '$7,500'],
            ['IRA (Traditional + Roth) — Age 50+', '$7,500', '$1,100', '$8,600'],
          ],
        },
      },
    ],
    ctas: [
      { label: '2027 401(k) & IRA Limits Guide', href: '/guides/2027-401k-ira-contribution-limits' },
      { label: '401(k) Calculator', href: '/401k' },
    ],
    faqs: [
      {
        question: 'Can I still make 2026 contributions?',
        answer: 'Yes. You can make 2026 IRA (and HSA) contributions until the April 2027 tax deadline, even after the calendar year has ended.',
      },
    ],
  },
];
