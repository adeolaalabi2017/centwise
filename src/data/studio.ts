import { GLOSSARY_TERMS, type GlossaryTerm } from './glossary';

export interface SectionQuestion {
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface StudioLessonSection {
  id: string;
  title: string;
  paragraphs: string[];
  takeaway: string;
  calculatorSlug?: string;
  calculatorLabel?: string;
  question: SectionQuestion;
}

export interface StudioLesson {
  id: string;
  title: string;
  topic: string;
  summary: string;
  minutes: number;
  sections: StudioLessonSection[];
}

export interface StudioFlashcard {
  id: string;
  topic: string;
  front: string;
  back: string;
  calculatorSlug?: string;
}

export interface StudioQA {
  id: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  calculatorSlug?: string;
}

export const STUDIO_LESSONS: StudioLesson[] = [
  {
    id: 'cash-flow-emergency',
    title: 'Cash Flow & Emergency Funds',
    topic: 'Budgeting',
    summary: 'Build a repeatable monthly spending plan and size a liquid safety net before investing.',
    minutes: 5,
    sections: [
      {
        id: 'budget-frameworks',
        title: 'Picking a Budget Framework',
        paragraphs: [
          'A workable budget starts with net (take-home) income after federal, state, and FICA taxes plus payroll deductions. The 50/30/20 rule is a fast baseline: 50% for needs (housing, utilities, groceries, minimum debt payments), 30% for wants, and 20% for saving and extra debt payoff.',
          'If your cash flow is tight or variable, zero-based budgeting assigns every dollar a job before the month begins so income minus planned allocations equals zero.',
        ],
        takeaway: 'Budget from net take-home pay, not gross salary.',
        calculatorSlug: 'budget',
        calculatorLabel: 'Budget Calculator',
        question: {
          prompt: 'Under the 50/30/20 rule, which slice covers housing, utilities, and minimum debt payments?',
          options: ['30% wants', '50% needs', '20% savings', '10% emergency fund'],
          correctIndex: 1,
          explanation: 'Essential fixed and recurring obligations—including minimum debt payments—belong in the 50% needs bucket.',
        },
      },
      {
        id: 'emergency-fund',
        title: 'Sizing Your Emergency Fund',
        paragraphs: [
          'An emergency fund prevents unexpected job loss, car repairs, or medical bills from turning into high-interest credit card debt. A common target is 3 months of core expenses for dual-income households with stable pay, and 6 months for single-income or variable-income earners.',
          'Keep emergency cash in an FDIC-insured high-yield savings account (HYSA) or money market fund—liquid and low-risk, rather than stocks.',
        ],
        takeaway: 'Base your emergency fund on essential monthly expenses, not total spending.',
        calculatorSlug: 'savings',
        calculatorLabel: 'Savings Calculator',
        question: {
          prompt: 'Where is the best place to hold a 3-to-6 month emergency fund?',
          options: [
            'Individual growth stocks',
            'A 30-year corporate bond',
            'An FDIC-insured high-yield savings account',
            'A traditional IRA with early withdrawal penalties',
          ],
          correctIndex: 2,
          explanation: 'Emergency cash needs safety of principal and immediate liquidity, which a HYSA provides.',
        },
      },
    ],
  },
  {
    id: 'debt-strategy',
    title: 'Debt Strategy & Credit Cost',
    topic: 'Debt',
    summary: 'Understand the real cost of borrowing and compare avalanche vs. snowball payoff methods.',
    minutes: 5,
    sections: [
      {
        id: 'apr-vs-rate',
        title: 'APR vs. Interest Rate',
        paragraphs: [
          'The stated interest rate measures only the cost of borrowing principal. APR (Annual Percentage Rate) captures both the interest rate and upfront lender fees—like origination charges or discount points—making it a better apples-to-apples comparison tool.',
          'For revolving credit cards with high APRs (often 20%+), paying only the minimum extends payoff for years because most of each early payment covers interest.',
        ],
        takeaway: 'Always compare competing loan offers by APR, not headline interest rate alone.',
        calculatorSlug: 'apr',
        calculatorLabel: 'APR Calculator',
        question: {
          prompt: 'What does APR include that a stated interest rate does not?',
          options: [
            'Future inflation adjustments',
            'Upfront lender fees and origination charges',
            'Property taxes and homeowners insurance',
            'Your credit score history',
          ],
          correctIndex: 1,
          explanation: 'APR rolls mandatory upfront fees into an annualized percentage so offers can be compared fairly.',
        },
      },
      {
        id: 'avalanche-vs-snowball',
        title: 'Avalanche vs. Snowball Payoff',
        paragraphs: [
          'With both methods, you pay minimums on every debt and direct all extra cash toward one target balance. The avalanche method targets the highest APR first, which mathematically minimizes total interest paid.',
          'The snowball method targets the smallest balance first to score quick psychological wins and free up minimum payments sooner. The best method is the one you will stick with.',
        ],
        takeaway: 'Avalanche saves the most interest; snowball builds early momentum.',
        calculatorSlug: 'debt-payoff',
        calculatorLabel: 'Debt Payoff Calculator',
        question: {
          prompt: 'Which debt payoff strategy always pays the least total interest (assuming identical monthly budgets)?',
          options: [
            'Debt snowball (smallest balance first)',
            'Debt avalanche (highest APR first)',
            'Splitting extra cash evenly across all debts',
            'Paying only minimums on the highest-APR card',
          ],
          correctIndex: 1,
          explanation: 'Eliminating the most expensive interest rate first reduces interest accrual faster than any other order.',
        },
      },
    ],
  },
  {
    id: 'investing-fundamentals',
    title: 'Investing Fundamentals',
    topic: 'Investing',
    summary: 'Put compounding, diversification, and low fees to work over long time horizons.',
    minutes: 6,
    sections: [
      {
        id: 'compounding',
        title: 'Time & Compounding',
        paragraphs: [
          'Compounding happens when your investment earnings generate their own earnings. Over decades, time in the market matters far more than trying to time short-term dips.',
          'For example, investing $500 a month at a 7% annualized return grows to roughly $61,000 in 8 years—and over $600,000 in 30 years.',
        ],
        takeaway: 'Starting earlier lets compounding do the heavy lifting.',
        calculatorSlug: 'compound-interest',
        calculatorLabel: 'Compound Interest Calculator',
        question: {
          prompt: 'What is the primary driver of compound growth over a 30-year investing horizon?',
          options: [
            'Frequently switching funds every quarter',
            'Earnings generating additional earnings over time',
            'Keeping balances in a non-interest checking account',
            'Paying higher management fees for active trading',
          ],
          correctIndex: 1,
          explanation: 'Reinvested returns earn returns on themselves, creating exponential growth over long periods.',
        },
      },
      {
        id: 'index-funds-fees',
        title: 'Index Funds & Expense Ratios',
        paragraphs: [
          'Broad-market index funds and ETFs hold hundreds or thousands of stocks or bonds in a single ticker, giving you instant diversification without picking individual winners.',
          'Watch the expense ratio (annual fee percentage). A 0.03% index fund costs $3 per year on $10,000 invested, whereas a 1.00% active fund costs $100 per year—and that drag compounds over decades.',
        ],
        takeaway: 'Keep portfolio fees low and diversify broadly.',
        calculatorSlug: 'mutual-fund',
        calculatorLabel: 'Mutual Fund Fee Calculator',
        question: {
          prompt: 'On a $100,000 portfolio, how much do you pay annually in a fund with a 0.05% expense ratio?',
          options: ['$5', '$50', '$500', '$5,000'],
          correctIndex: 1,
          explanation: '0.05% = 0.0005. $100,000 × 0.0005 = $50 per year.',
        },
      },
    ],
  },
  {
    id: 'retirement-accounts',
    title: 'Tax-Advantaged Retirement Accounts',
    topic: 'Retirement',
    summary: 'Capture employer matches and decide between Traditional pre-tax and Roth after-tax savings.',
    minutes: 5,
    sections: [
      {
        id: 'employer-match',
        title: 'The Employer 401(k) Match',
        paragraphs: [
          'If your employer matches part of your 401(k) contribution—such as 50% of the first 6% of pay—contributing enough to get the full match is an immediate, risk-free return on your money.',
          'Always check your plan vesting schedule to know when employer-matched dollars become permanently yours.',
        ],
        takeaway: 'Capture the full employer match before investing in taxable brokerage accounts.',
        calculatorSlug: '401k',
        calculatorLabel: '401(k) Calculator',
        question: {
          prompt: 'Your employer matches 100% of your 401(k) contributions up to 4% of your salary. What is the minimum you should contribute to capture the full match?',
          options: ['1%', '2%', '4%', '10%'],
          correctIndex: 2,
          explanation: 'Contributing 4% unlocks the entire 4% match from your employer.',
        },
      },
      {
        id: 'roth-vs-traditional',
        title: 'Traditional vs. Roth',
        paragraphs: [
          'Traditional 401(k) and IRA contributions are generally tax-deductible today, lowering current taxable income, and withdrawals in retirement are taxed as ordinary income.',
          'Roth contributions are made with after-tax dollars, grow tax-free, and qualified withdrawals in retirement are completely tax-free. Roth tends to shine when your current tax bracket is lower than your expected retirement bracket.',
        ],
        takeaway: 'Traditional gives a tax break now; Roth gives tax-free withdrawals later.',
        calculatorSlug: 'roth-ira',
        calculatorLabel: 'Roth IRA Calculator',
        question: {
          prompt: 'When is a Roth contribution generally favored over a Traditional pre-tax contribution?',
          options: [
            'When you are in a lower tax bracket now than you expect to be in retirement',
            'When you need to withdraw the gains next year',
            'When your current tax bracket is much higher than your expected retirement bracket',
            'Never—Traditional is always better',
          ],
          correctIndex: 0,
          explanation: 'Paying taxes today at a lower rate locks in tax-free growth and tax-free withdrawals later.',
        },
      },
    ],
  },
  {
    id: 'taxes-mortgages',
    title: 'Taxes, Mortgages & Big Decisions',
    topic: 'Taxes & Housing',
    summary: 'Separate marginal from effective tax rates and understand total monthly housing costs.',
    minutes: 5,
    sections: [
      {
        id: 'marginal-vs-effective',
        title: 'Marginal vs. Effective Tax Rates',
        paragraphs: [
          'U.S. federal income tax uses progressive brackets. Your marginal rate is the rate applied only to your next (top) dollar of taxable income—not your entire paycheck.',
          'Your effective tax rate is total federal tax divided by gross (or taxable) income, which is always lower than your marginal bracket for earners above the first bracket.',
        ],
        takeaway: 'Moving into a higher tax bracket never reduces your take-home pay from a raise.',
        calculatorSlug: 'income-tax',
        calculatorLabel: 'Income Tax Calculator',
        question: {
          prompt: 'If a raise pushes $2,000 of your income from the 12% bracket into the 22% bracket, what gets taxed at 22%?',
          options: [
            'Your entire annual income',
            'Only the $2,000 above the bracket threshold',
            'Half of your annual income',
            'Your Social Security benefits only',
          ],
          correctIndex: 1,
          explanation: 'Only the dollars that fall inside the higher bracket are taxed at that bracket’s rate.',
        },
      },
      {
        id: 'piti-pmi',
        title: 'PITI & Down Payments',
        paragraphs: [
          'A mortgage payment is more than principal and interest. Full monthly housing cost is captured by PITI: Principal, Interest, Property Taxes, and Homeowners Insurance—plus HOA fees or PMI if applicable.',
          'On conventional loans, putting less than 20% down usually triggers Private Mortgage Insurance (PMI) until your loan-to-value drops to 80%.',
        ],
        takeaway: 'Always budget using full PITI, not just Principal & Interest.',
        calculatorSlug: 'mortgage',
        calculatorLabel: 'Mortgage Calculator',
        question: {
          prompt: 'What does the "I" and "T" stand for in PITI?',
          options: [
            'Income and Transfers',
            'Interest and Property Taxes',
            'Inflation and Term',
            'Insurance and Term',
          ],
          correctIndex: 1,
          explanation: 'PITI stands for Principal, Interest, Taxes, and Insurance.',
        },
      },
    ],
  },
];

export const STUDIO_FLASHCARDS: StudioFlashcard[] = [
  { id: 'fc-apr', topic: 'Debt', front: 'APR', back: 'Annual Percentage Rate: yearly borrowing cost including both interest rate and mandatory upfront lender fees.', calculatorSlug: 'apr' },
  { id: 'fc-apy', topic: 'Investing', front: 'APY', back: 'Annual Percentage Yield: actual yearly return earned after accounting for compounding frequency.', calculatorSlug: 'compound-interest' },
  { id: 'fc-503020', topic: 'Budgeting', front: '50/30/20 Rule', back: 'A baseline budget splitting net income into 50% needs, 30% wants, and 20% savings/debt payoff.', calculatorSlug: 'budget' },
  { id: 'fc-efund', topic: 'Budgeting', front: 'Emergency Fund Target', back: '3 to 6 months of essential living expenses held in a liquid, FDIC-insured HYSA.', calculatorSlug: 'savings' },
  { id: 'fc-avalanche', topic: 'Debt', front: 'Debt Avalanche', back: 'Paying minimums on all debts and putting extra cash toward the highest APR first to minimize total interest.', calculatorSlug: 'debt-payoff' },
  { id: 'fc-snowball', topic: 'Debt', front: 'Debt Snowball', back: 'Paying minimums on all debts and putting extra cash toward the smallest balance first for quick wins.', calculatorSlug: 'debt-payoff' },
  { id: 'fc-dti', topic: 'Taxes & Housing', front: 'DTI (Debt-to-Income)', back: 'Total monthly debt payments divided by gross monthly income. Lenders use it to evaluate mortgage eligibility.', calculatorSlug: 'debt-to-income' },
  { id: 'fc-piti', topic: 'Taxes & Housing', front: 'PITI', back: 'Principal, Interest, Taxes, and Insurance — the four core components of a monthly mortgage payment.', calculatorSlug: 'mortgage' },
  { id: 'fc-pmi', topic: 'Taxes & Housing', front: 'PMI', back: 'Private Mortgage Insurance required on conventional loans with under 20% down until LTV reaches ~80%.', calculatorSlug: 'mortgage' },
  { id: 'fc-ltv', topic: 'Taxes & Housing', front: 'LTV (Loan-to-Value)', back: 'Loan amount divided by the home’s appraised value or purchase price.', calculatorSlug: 'down-payment' },
  { id: 'fc-expense-ratio', topic: 'Investing', front: 'Expense Ratio', back: 'Annual fee charged by a mutual fund or ETF expressed as a percentage of your invested assets.', calculatorSlug: 'mutual-fund' },
  { id: 'fc-index-fund', topic: 'Investing', front: 'Index Fund', back: 'A passively managed fund that tracks a broad market benchmark (like the S&P 500) at very low cost.', calculatorSlug: 'investment' },
  { id: 'fc-rule72', topic: 'Investing', front: 'Rule of 72', back: 'Quick mental estimate for doubling time: divide 72 by your annual rate of return (e.g., 72 / 8 ≈ 9 years).', calculatorSlug: 'compound-interest' },
  { id: 'fc-cagr', topic: 'Investing', front: 'CAGR', back: 'Compound Annual Growth Rate: the smoothed annualized rate of return over a multi-year period.', calculatorSlug: 'average-return' },
  { id: 'fc-diversification', topic: 'Investing', front: 'Diversification', back: 'Spreading investments across asset classes, sectors, and geographies to reduce single-company risk.', calculatorSlug: 'investment' },
  { id: 'fc-traditional-ira', topic: 'Retirement', front: 'Traditional 401(k) / IRA', back: 'Pre-tax contributions reduce taxable income today; qualified withdrawals in retirement are taxed as ordinary income.', calculatorSlug: '401k' },
  { id: 'fc-roth-ira', topic: 'Retirement', front: 'Roth 401(k) / IRA', back: 'After-tax contributions grow tax-free, and qualified withdrawals in retirement are 100% tax-free.', calculatorSlug: 'roth-ira' },
  { id: 'fc-rmd', topic: 'Retirement', front: 'RMD', back: 'Required Minimum Distribution: mandatory annual withdrawal from pre-tax retirement accounts starting at age 73.', calculatorSlug: 'rmd' },
  { id: 'fc-vesting', topic: 'Retirement', front: 'Vesting Schedule', back: 'The timeline that determines when employer-matched 401(k) contributions become permanently yours.', calculatorSlug: '401k' },
  { id: 'fc-marginal', topic: 'Taxes & Housing', front: 'Marginal Tax Rate', back: 'The federal tax rate applied to your next (highest) dollar of taxable income.', calculatorSlug: 'income-tax' },
  { id: 'fc-effective', topic: 'Taxes & Housing', front: 'Effective Tax Rate', back: 'Total tax paid divided by total income — your actual average tax percentage.', calculatorSlug: 'income-tax' },
  { id: 'fc-fica', topic: 'Taxes & Housing', front: 'FICA Taxes', back: 'Social Security (6.2% up to wage base) and Medicare (1.45%, plus 0.9% over threshold) payroll taxes.', calculatorSlug: 'take-home-paycheck' },
  { id: 'fc-inflation', topic: 'Investing', front: 'Real Return', back: 'Your investment return after subtracting inflation — measures true gain in purchasing power.', calculatorSlug: 'inflation' },
  { id: 'fc-net-worth', topic: 'Budgeting', front: 'Net Worth', back: 'Total assets (cash, investments, home equity) minus total liabilities (mortgages, loans, credit cards).', calculatorSlug: 'budget' },
];

export const STUDIO_QA: StudioQA[] = [
  {
    id: 'qa-1',
    topic: 'Investing',
    question: 'Using the Rule of 72, about how long does it take an investment to double at a 9% annual return?',
    options: ['6 years', '8 years', '10 years', '12 years'],
    correctIndex: 1,
    explanation: '72 ÷ 9 = 8 years.',
    calculatorSlug: 'compound-interest',
  },
  {
    id: 'qa-2',
    topic: 'Budgeting',
    question: 'Your monthly core expenses (rent, food, utilities, insurance, minimum debt) total $3,200. What is a 6-month emergency fund target?',
    options: ['$9,600', '$12,800', '$19,200', '$38,400'],
    correctIndex: 2,
    explanation: '$3,200 × 6 months = $19,200.',
    calculatorSlug: 'savings',
  },
  {
    id: 'qa-3',
    topic: 'Debt',
    question: 'You have two credit cards: Card A ($2,000 at 18% APR) and Card B ($5,000 at 24% APR). Which does the Debt Avalanche target first?',
    options: ['Card A (smaller balance)', 'Card B (higher APR)', 'Split evenly', 'Neither — pay only minimums'],
    correctIndex: 1,
    explanation: 'Avalanche always targets the highest APR first (Card B at 24%) to minimize interest.',
    calculatorSlug: 'debt-payoff',
  },
  {
    id: 'qa-4',
    topic: 'Retirement',
    question: 'At what age do Required Minimum Distributions (RMDs) generally begin for most current retirees with pre-tax accounts?',
    options: ['59½', '65', '70', '73'],
    correctIndex: 3,
    explanation: 'Under current federal rules (SECURE 2.0), RMDs begin at age 73.',
    calculatorSlug: 'rmd',
  },
  {
    id: 'qa-5',
    topic: 'Taxes & Housing',
    question: 'A single filer earns $100,000 gross. Does getting a $5,000 raise into a higher marginal bracket reduce their take-home pay?',
    options: [
      'Yes, the whole paycheck is taxed higher',
      'No, only the dollars inside the new bracket pay the higher rate',
      'Yes, if they contribute to a 401(k)',
      'Only if they live in a flat-tax state',
    ],
    correctIndex: 1,
    explanation: 'Progressive brackets only apply higher rates to income above each threshold, so a raise always increases gross pay.',
    calculatorSlug: 'income-tax',
  },
  {
    id: 'qa-6',
    topic: 'Investing',
    question: 'Which statement about expense ratios is true?',
    options: [
      'A 1.0% fee costs 20× more per year than a 0.05% fee',
      'Expense ratios are only charged when you sell',
      'Higher expense ratios guarantee higher returns',
      'Index funds cannot charge under 0.25%',
    ],
    correctIndex: 0,
    explanation: '1.0% ÷ 0.05% = 20. Fees are deducted continuously from fund assets regardless of performance.',
    calculatorSlug: 'mutual-fund',
  },
  {
    id: 'qa-7',
    topic: 'Taxes & Housing',
    question: 'On a $400,000 home purchase, how much is a 20% down payment to avoid PMI on a conventional mortgage?',
    options: ['$40,000', '$60,000', '$80,000', '$100,000'],
    correctIndex: 2,
    explanation: '20% of $400,000 is $80,000.',
    calculatorSlug: 'down-payment',
  },
  {
    id: 'qa-8',
    topic: 'Investing',
    question: 'If your portfolio returns 7% nominal and inflation is 3%, what is your approximate real return?',
    options: ['10%', '4%', '2.3%', '21%'],
    correctIndex: 1,
    explanation: 'Approximate real return ≈ nominal return − inflation = 7% − 3% = 4%.',
    calculatorSlug: 'inflation',
  },
  {
    id: 'qa-9',
    topic: 'Debt',
    question: 'A lender advertises 6.25% interest rate with $5,000 in origination fees. Which metric reflects the true annualized cost?',
    options: ['APY', 'APR', 'DTI', 'LTV'],
    correctIndex: 1,
    explanation: 'APR incorporates both the stated interest rate and upfront lender fees.',
    calculatorSlug: 'apr',
  },
  {
    id: 'qa-10',
    topic: 'Retirement',
    question: 'What is the primary tax advantage of a Roth IRA compared to a taxable brokerage account?',
    options: [
      'Contributions are always tax-deductible',
      'No contribution limits',
      'Tax-free growth and tax-free qualified withdrawals in retirement',
      'Employer matching is mandatory',
    ],
    correctIndex: 2,
    explanation: 'Roth IRA investments grow without annual dividend/capital-gains tax drag and withdraw tax-free in retirement.',
    calculatorSlug: 'roth-ira',
  },
  {
    id: 'qa-11',
    topic: 'Taxes & Housing',
    question: 'Your monthly gross income is $6,000 and total monthly debt payments are $1,800. What is your DTI ratio?',
    options: ['20%', '25%', '30%', '35%'],
    correctIndex: 2,
    explanation: 'DTI = $1,800 ÷ $6,000 = 0.30 = 30%.',
    calculatorSlug: 'debt-to-income',
  },
  {
    id: 'qa-12',
    topic: 'Budgeting',
    question: 'Net worth is best defined as:',
    options: [
      'Annual gross salary minus taxes',
      'Total assets minus total liabilities',
      'Monthly savings multiplied by 12',
      'Checking account balance only',
    ],
    correctIndex: 1,
    explanation: 'Net worth is everything you own (assets) minus everything you owe (liabilities).',
    calculatorSlug: 'budget',
  },
  {
    id: 'qa-13',
    topic: 'Investing',
    question: 'Why does a 5.00% nominal rate compounded monthly have a slightly higher APY than 5.00%?',
    options: [
      'Because taxes are deferred',
      'Because interest earned each month earns interest in subsequent months',
      'Because fees are waived',
      'Because inflation is added automatically',
    ],
    correctIndex: 1,
    explanation: 'Intra-year compounding generates interest on previously credited interest, lifting APY to 5.12%.',
    calculatorSlug: 'compound-interest',
  },
  {
    id: 'qa-14',
    topic: 'Taxes & Housing',
    question: 'Employee FICA taxes consist of:',
    options: [
      'Federal income tax and state income tax',
      'Social Security (6.2%) and Medicare (1.45%)',
      'Property tax and sales tax',
      'Capital gains and dividend tax',
    ],
    correctIndex: 1,
    explanation: 'Standard employee FICA is 6.2% Social Security (up to the annual wage base) plus 1.45% Medicare.',
    calculatorSlug: 'take-home-paycheck',
  },
  {
    id: 'qa-15',
    topic: 'Debt',
    question: 'Which approach typically maximizes total monthly cash-flow flexibility fastest when paying down multiple small debts?',
    options: [
      'Debt snowball (smallest balance first)',
      'Making minimum payments only',
      'Consolidating into a higher-APR card',
      'Closing your checking account',
    ],
    correctIndex: 0,
    explanation: 'Eliminating the smallest balance first knocks out a minimum monthly payment sooner.',
    calculatorSlug: 'debt-payoff',
  },
];

// ---- Auto-generated Lessons, Flashcards & Q&A from Centwise Glossary (36 terms) ----
function buildGlossaryDistractors(term: GlossaryTerm, pool: GlossaryTerm[], seed: number): [string, string, string, string] {
  const others = pool.filter((t) => t.slug !== term.slug);
  const rotated = [...others.slice(seed % others.length), ...others.slice(0, seed % others.length)];
  const distractors = rotated.slice(0, 3).map((t) => t.shortDef);
  const correctIndex = seed % 4;
  const options = [...distractors];
  options.splice(correctIndex, 0, term.shortDef);
  return options as [string, string, string, string];
}

const glossaryCategories = Array.from(new Set(GLOSSARY_TERMS.map((t) => t.category)));

const GLOSSARY_LESSONS: StudioLesson[] = glossaryCategories.map((category) => {
  const terms = GLOSSARY_TERMS.filter((t) => t.category === category);
  return {
    id: `glossary-${category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title: category,
    topic: category,
    summary: `Master all ${terms.length} key ${category.toLowerCase()} terms with definitions, formulas, and worked examples.`,
    minutes: Math.max(4, Math.ceil(terms.length * 0.75)),
    sections: terms.map((term, idx) => {
      const correctIndex = (idx % 4) as 0 | 1 | 2 | 3;
      const options = buildGlossaryDistractors(term, GLOSSARY_TERMS, idx);
      const takeaway = term.formula
        ? `Formula: ${term.formula} — Example: ${term.example}`
        : `Example: ${term.example}`;
      return {
        id: term.slug,
        title: term.term,
        paragraphs: [term.shortDef, term.explanation],
        takeaway,
        calculatorSlug: term.relatedSlugs[0],
        calculatorLabel: term.relatedSlugs[0] ? `${term.relatedSlugs[0].replace(/-/g, ' ')} calculator` : undefined,
        question: {
          prompt: `Which definition best describes ${term.term}?`,
          options,
          correctIndex,
          explanation: `${term.term}: ${term.shortDef}`,
        },
      };
    }),
  };
});

const existingFlashcardFronts = new Set(STUDIO_FLASHCARDS.map((c) => c.front.toLowerCase()));
const GLOSSARY_FLASHCARDS: StudioFlashcard[] = GLOSSARY_TERMS
  .filter((t) => !existingFlashcardFronts.has(t.term.toLowerCase()))
  .map((term) => ({
    id: `fc-gl-${term.slug}`,
    topic: term.category,
    front: term.term,
    back: term.formula
      ? `${term.shortDef} Formula: ${term.formula}`
      : term.shortDef,
    calculatorSlug: term.relatedSlugs[0],
  }));

const GLOSSARY_QA: StudioQA[] = GLOSSARY_TERMS.map((term, idx) => {
  const correctIndex = ((idx + 1) % 4) as 0 | 1 | 2 | 3;
  const options = buildGlossaryDistractors(term, GLOSSARY_TERMS, idx + 1);
  return {
    id: `qa-gl-${term.slug}`,
    topic: term.category,
    question: `What does "${term.term}" mean?`,
    options,
    correctIndex,
    explanation: `${term.explanation} Example: ${term.example}`,
    calculatorSlug: term.relatedSlugs[0],
  };
});

STUDIO_LESSONS.push(...GLOSSARY_LESSONS);
STUDIO_FLASHCARDS.push(...GLOSSARY_FLASHCARDS);
STUDIO_QA.push(...GLOSSARY_QA);
