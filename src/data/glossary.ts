export interface GlossaryTerm {
  slug: string;
  term: string;
  category: 'Loans & Mortgages' | 'Investing' | 'Retirement' | 'Taxes' | 'Budgeting & Debt';
  shortDef: string;
  explanation: string;
  formula?: string;
  example: string;
  relatedSlugs: string[];
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    slug: 'apr',
    term: 'APR (Annual Percentage Rate)',
    category: 'Loans & Mortgages',
    shortDef: 'The yearly borrowing cost including interest and lender fees.',
    explanation:
      'APR reflects the true annual cost of a loan by combining the stated interest rate with upfront fees such as origination charges, discount points, or closing costs. It makes it easier to compare competing loan offers side by side.',
    formula: 'PV(monthly payments, APR / 12) = Loan Amount − Fees',
    example: 'A $300,000 mortgage at 6.25% with $5,500 in closing fees has an effective APR near 6.41%.',
    relatedSlugs: ['apr', 'mortgage', 'personal-loan'],
  },
  {
    slug: 'apy',
    term: 'APY (Annual Percentage Yield)',
    category: 'Investing',
    shortDef: 'The actual annual return earned after compounding.',
    explanation:
      'APY accounts for how often interest compounds within a year (daily, monthly, quarterly). Because interest earns interest, APY is higher than the nominal annual rate whenever compounding happens more than once per year.',
    formula: 'APY = (1 + r / n)^n − 1',
    example: 'A 5.00% nominal rate compounded monthly yields an APY of 5.12%.',
    relatedSlugs: ['compound-interest', 'cd', 'savings'],
  },
  {
    slug: 'amortization',
    term: 'Amortization',
    category: 'Loans & Mortgages',
    shortDef: 'Paying off a loan through fixed scheduled payments over time.',
    explanation:
      'In an amortizing loan, each fixed payment covers accrued interest first, and the remainder reduces principal. Early payments are mostly interest; later payments go overwhelmingly toward principal until the balance hits zero.',
    example: 'On a 30-year $300,000 mortgage at 6.5%, month 1 pays $1,625 in interest and $271.20 in principal.',
    relatedSlugs: ['amortization', 'mortgage', 'loan'],
  },
  {
    slug: 'pmi',
    term: 'PMI (Private Mortgage Insurance)',
    category: 'Loans & Mortgages',
    shortDef: 'Extra insurance required on conventional loans with under 20% down.',
    explanation:
      'PMI protects the lender—not the borrower—against default when a conventional mortgage has a loan-to-value (LTV) ratio above 80%. Borrowers can typically cancel PMI once their loan balance reaches 80% of the home value.',
    example: 'At 0.5% annually on a $360,000 loan, PMI adds $150 per month until equity reaches 20%.',
    relatedSlugs: ['mortgage', 'down-payment', 'fha-loan'],
  },
  {
    slug: 'piti',
    term: 'PITI',
    category: 'Loans & Mortgages',
    shortDef: 'Principal, Interest, Taxes, and Insurance—the full mortgage payment.',
    explanation:
      'PITI stands for the four core components of a monthly housing payment: loan principal, interest, property taxes, and homeowners insurance. Lenders often include HOA fees and PMI when calculating affordability.',
    example: '$1,896 P&I + $300 tax + $125 insurance = $2,321 total PITI per month.',
    relatedSlugs: ['mortgage', 'house-affordability'],
  },
  {
    slug: 'ltv',
    term: 'LTV (Loan-to-Value)',
    category: 'Loans & Mortgages',
    shortDef: 'Loan amount divided by the property appraised value.',
    explanation:
      'LTV measures how much of a home is financed versus owned outright. Lower LTV ratios reduce lender risk, eliminate PMI (at 80% or below on conventional loans), and often unlock lower mortgage rates.',
    formula: 'LTV = Loan Amount ÷ Property Value',
    example: 'Borrowing $300,000 on a $375,000 home gives an LTV of 80%.',
    relatedSlugs: ['down-payment', 'mortgage', 'fha-loan'],
  },
  {
    slug: 'cltv',
    term: 'CLTV (Combined Loan-to-Value)',
    category: 'Loans & Mortgages',
    shortDef: 'All loans secured by a home divided by its market value.',
    explanation:
      'CLTV adds your primary mortgage balance to any second mortgage, home equity loan, or HELOC balance before dividing by home value. Many lenders cap CLTV at 80%–85%.',
    formula: 'CLTV = (First Mortgage + Second Lien) ÷ Home Value',
    example: 'A $250,000 mortgage plus a $60,000 home equity loan on a $450,000 home equals 68.9% CLTV.',
    relatedSlugs: ['home-equity-loan', 'heloc'],
  },
  {
    slug: 'dti',
    term: 'DTI (Debt-to-Income Ratio)',
    category: 'Loans & Mortgages',
    shortDef: 'Percentage of gross monthly income spent on debt payments.',
    explanation:
      'Front-end DTI measures housing costs alone against gross monthly income, while back-end DTI includes all recurring minimum debt obligations (auto, student loans, credit cards). Conventional lenders generally favor 28%/36% or lower.',
    formula: 'DTI = Monthly Debt Payments ÷ Gross Monthly Income',
    example: '$2,800 in monthly debt on $8,000 gross income equals a 35% back-end DTI.',
    relatedSlugs: ['debt-to-income', 'house-affordability', 'rent'],
  },
  {
    slug: 'cap-rate',
    term: 'Cap Rate (Capitalization Rate)',
    category: 'Loans & Mortgages',
    shortDef: 'Annual property net operating income divided by purchase price.',
    explanation:
      'Cap rate estimates the unlevered annual yield of a rental property before mortgage financing, making it useful for comparing properties regardless of how they are financed.',
    formula: 'Cap Rate = Net Operating Income ÷ Purchase Price',
    example: '$19,560 annual NOI on a $300,000 rental equals a 6.52% cap rate.',
    relatedSlugs: ['rental-property', 'real-estate'],
  },
  {
    slug: 'cash-on-cash',
    term: 'Cash-on-Cash Return',
    category: 'Loans & Mortgages',
    shortDef: 'Annual pre-tax rental cash flow divided by actual cash invested.',
    explanation:
      'Unlike cap rate, cash-on-cash return accounts for your mortgage payments and measures only the return on out-of-pocket cash (down payment, closing costs, and rehab).',
    formula: 'Cash-on-Cash = Annual Cash Flow ÷ Total Cash Invested',
    example: '$4,800 annual cash flow on $81,000 invested gives a 5.93% cash-on-cash return.',
    relatedSlugs: ['rental-property', 'roi'],
  },
  {
    slug: 'noi',
    term: 'NOI (Net Operating Income)',
    category: 'Loans & Mortgages',
    shortDef: 'Rental revenue minus vacancy and operating expenses (before debt).',
    explanation:
      'NOI strips out mortgage principal and interest to isolate how much income a property generates from operations after taxes, insurance, maintenance, management, and expected vacancy.',
    example: '$28,800 gross rent − $1,440 vacancy − $7,800 expenses = $19,560 NOI.',
    relatedSlugs: ['rental-property'],
  },
  {
    slug: 'money-factor',
    term: 'Money Factor',
    category: 'Loans & Mortgages',
    shortDef: 'The financing rate on an auto lease, expressed as a small decimal.',
    explanation:
      'Auto dealers quote lease financing charges using a money factor rather than APR. Multiply the money factor by 2,400 to convert it directly into an approximate APR.',
    formula: 'Approximate APR = Money Factor × 2,400',
    example: 'A money factor of 0.0025 equals roughly 6.00% APR.',
    relatedSlugs: ['auto-lease', 'lease'],
  },
  {
    slug: 'residual-value',
    term: 'Residual Value',
    category: 'Loans & Mortgages',
    shortDef: 'Projected value of a leased vehicle or asset at lease end.',
    explanation:
      'Residual value determines how much depreciation you pay during a lease. Higher residual values mean lower monthly lease payments, because you only finance the difference between cap cost and residual.',
    example: 'A $38,000 car with a 58% residual value is projected to be worth $22,040 after 36 months.',
    relatedSlugs: ['auto-lease', 'lease', 'depreciation'],
  },
  {
    slug: 'compound-interest',
    term: 'Compound Interest',
    category: 'Investing',
    shortDef: 'Interest calculated on both initial principal and accumulated interest.',
    explanation:
      'Compounding creates exponential growth over long horizons because each period earns returns on top of prior earnings. Time and rate matter far more than small changes in timing.',
    formula: 'FV = P × (1 + r / n)^(n × t)',
    example: '$10,000 at 5% compounded monthly grows to $16,470.09 in 10 years—earning $6,470.09.',
    relatedSlugs: ['compound-interest', 'interest', 'savings'],
  },
  {
    slug: 'cagr',
    term: 'CAGR (Compound Annual Growth Rate)',
    category: 'Investing',
    shortDef: 'The smoothed yearly growth rate between two values.',
    explanation:
      'CAGR converts uneven multi-year returns into a single constant annual percentage that would take your starting value to the ending value over the same time period.',
    formula: 'CAGR = (Ending Value ÷ Beginning Value)^(1 ÷ Years) − 1',
    example: 'Doubling from $100 to $200 over 10 years equals a 7.18% CAGR.',
    relatedSlugs: ['average-return', 'roi', 'investment'],
  },
  {
    slug: 'irr',
    term: 'IRR (Internal Rate of Return)',
    category: 'Investing',
    shortDef: 'The discount rate that sets the NPV of cash flows to zero.',
    explanation:
      'IRR generalizes CAGR for uneven, irregular cash flows—making it the standard return metric for real estate deals, business projects, and staged investments.',
    example: 'Cash flows of [-$100, $39, $59, $55, $20] produce an IRR of 28.09%.',
    relatedSlugs: ['irr', 'rental-property', 'real-estate'],
  },
  {
    slug: 'npv',
    term: 'NPV (Net Present Value)',
    category: 'Investing',
    shortDef: 'Total present value of all future inflows minus initial cost.',
    explanation:
      'NPV discounts future cash flows back to today using a required return rate. A positive NPV means an investment adds more value than your target hurdle rate.',
    formula: 'NPV = Σ CF_t ÷ (1 + r)^t',
    example: 'At a 10% discount rate, [-$100, $60, $60] has a positive NPV of +$4.13.',
    relatedSlugs: ['irr', 'present-value', 'payback-period'],
  },
  {
    slug: 'ytm',
    term: 'YTM (Yield to Maturity)',
    category: 'Investing',
    shortDef: 'Total annualized return earned by holding a bond to maturity.',
    explanation:
      'YTM accounts for all coupon payments plus any capital gain or loss from buying a bond at a discount or premium relative to its face value.',
    example: 'A 5% coupon bond bought below par ($925.61 for $1,000 face) yields 6.00% YTM over 10 years.',
    relatedSlugs: ['bond'],
  },
  {
    slug: 'expense-ratio',
    term: 'Expense Ratio',
    category: 'Investing',
    shortDef: 'Annual percentage fee charged by a mutual fund or ETF.',
    explanation:
      'Deducted automatically from fund assets, the expense ratio directly lowers your net return every year. Over 20–30 years, even a 0.50%–1.00% fee difference compounds into tens of thousands of dollars.',
    example: 'A 0.05% index fund costs $5 per year per $10,000 invested, versus $65/year at 0.65%.',
    relatedSlugs: ['mutual-fund', '401k', 'investment'],
  },
  {
    slug: 'front-end-load',
    term: 'Front-End Load',
    category: 'Investing',
    shortDef: 'Upfront sales commission deducted when buying a mutual fund.',
    explanation:
      'Unlike an ongoing expense ratio, a front-end load reduces every deposit immediately before it enters the market—meaning less principal starts compounding on day one.',
    example: 'A 5% front-end load on a $10,000 deposit invests only $9,500.',
    relatedSlugs: ['mutual-fund'],
  },
  {
    slug: '401k',
    term: '401(k)',
    category: 'Retirement',
    shortDef: 'Employer-sponsored retirement plan with tax advantages and matching.',
    explanation:
      'Traditional 401(k) contributions reduce taxable income today and grow tax-deferred until withdrawal. For 2026, employees can contribute up to $24,500 ($32,500 age 50+; $35,750 ages 60–63), plus employer matches.',
    example: 'Contributing 6% to capture a 50% employer match instantly adds 3% free pay.',
    relatedSlugs: ['401k', 'retirement', 'take-home-paycheck'],
  },
  {
    slug: 'roth-ira',
    term: 'Roth IRA',
    category: 'Retirement',
    shortDef: 'Individual retirement account funded with after-tax dollars for tax-free growth.',
    explanation:
      'You pay income tax upfront on Roth IRA contributions, but qualified withdrawals in retirement are completely federal-tax-free and not subject to RMDs. The 2026 limit is $7,500 ($8,600 if age 50+).',
    example: 'If your tax rate will be higher in retirement than today, Roth typically beats Traditional.',
    relatedSlugs: ['roth-ira', 'ira', 'retirement'],
  },
  {
    slug: 'traditional-ira',
    term: 'Traditional IRA',
    category: 'Retirement',
    shortDef: 'Tax-deferred individual retirement account taxed on withdrawal.',
    explanation:
      'Eligible Traditional IRA contributions may be tax-deductible today, lowering your current tax bill. Earnings grow tax-deferred, and withdrawals in retirement are taxed as ordinary income.',
    example: 'The 2026 combined IRA contribution limit (Traditional + Roth) is $7,500 ($8,600 at age 50+).',
    relatedSlugs: ['ira', 'roth-ira', 'rmd'],
  },
  {
    slug: 'rmd',
    term: 'RMD (Required Minimum Distribution)',
    category: 'Retirement',
    shortDef: 'Mandatory annual withdrawals from tax-deferred retirement accounts.',
    explanation:
      'Once you reach the IRS RMD starting age, you must withdraw a minimum amount each year from Traditional IRAs and 401(k)s based on your prior year-end balance divided by your IRS Uniform Lifetime Table factor.',
    formula: 'RMD = Prior Year-End Balance ÷ IRS Uniform Lifetime Divisor',
    example: 'At age 73 (divisor 26.5), a $500,000 balance requires an $18,867.92 distribution.',
    relatedSlugs: ['rmd', 'ira', '401k'],
  },
  {
    slug: 'aime',
    term: 'AIME (Average Indexed Monthly Earnings)',
    category: 'Retirement',
    shortDef: 'Inflation-indexed average monthly earnings from your top 35 working years.',
    explanation:
      'Social Security calculates your AIME by indexing past annual earnings up to the taxable wage cap, taking the highest 35 years, and dividing by 420 months.',
    example: '$2,100,000 in total top-35 indexed earnings ÷ 420 = $5,000 AIME.',
    relatedSlugs: ['social-security'],
  },
  {
    slug: 'pia',
    term: 'PIA (Primary Insurance Amount)',
    category: 'Retirement',
    shortDef: 'Your monthly Social Security benefit if claimed at Full Retirement Age.',
    explanation:
      'The SSA derives PIA from AIME using annual bend points. For 2026, it pays 90% of the first $1,286 of AIME, 32% from $1,286 to $7,749, and 15% above $7,749.',
    example: 'An AIME of $5,000 yields a 2026 PIA of $2,345.88 per month at age 67.',
    relatedSlugs: ['social-security'],
  },
  {
    slug: 'fra',
    term: 'Full Retirement Age (FRA)',
    category: 'Retirement',
    shortDef: 'Age at which you receive 100% of your Social Security PIA.',
    explanation:
      'For anyone born in 1960 or later, FRA is age 67. Claiming as early as 62 permanently reduces benefits (down to 70%), while delaying to 70 increases benefits by 8% per year (up to 124%).',
    example: 'A $2,000 FRA benefit drops to $1,400 at 62 or grows to $2,480 at 70.',
    relatedSlugs: ['social-security', 'retirement'],
  },
  {
    slug: 'standard-deduction',
    term: 'Standard Deduction',
    category: 'Taxes',
    shortDef: 'Fixed dollar amount subtracted from AGI before federal tax applies.',
    explanation:
      'Most taxpayers take the standard deduction instead of itemizing because it is simpler and often larger. For 2026, the IRS amounts are $16,100 (Single/MFS), $32,200 (Married Filing Jointly), and $24,150 (Head of Household).',
    example: 'A single filer earning $100,000 gross pays federal tax on $83,900 after the $16,100 deduction.',
    relatedSlugs: ['income-tax', 'marriage-tax', 'take-home-paycheck'],
  },
  {
    slug: 'marginal-tax-rate',
    term: 'Marginal Tax Rate',
    category: 'Taxes',
    shortDef: 'The tax rate paid on your very next dollar of taxable income.',
    explanation:
      'U.S. federal brackets are progressive—moving into a higher bracket does not raise the tax rate on dollars earned in lower brackets. Only the slice inside the new bracket is taxed at the higher rate.',
    example: 'In 2026, a single filer with $83,900 taxable income is in the 22% marginal bracket.',
    relatedSlugs: ['income-tax', 'marriage-tax'],
  },
  {
    slug: 'effective-tax-rate',
    term: 'Effective Tax Rate',
    category: 'Taxes',
    shortDef: 'Total tax paid divided by total gross income.',
    explanation:
      'Your effective tax rate represents the true blended percentage of your income going to taxes. Because lower dollars are taxed at 0% (deduction), 10%, and 12%, effective rate is always lower than marginal rate.',
    formula: 'Effective Rate = Total Tax ÷ Gross Income',
    example: '$13,170 federal tax on $100,000 gross equals a 13.17% effective federal rate.',
    relatedSlugs: ['income-tax', 'take-home-paycheck'],
  },
  {
    slug: 'fica',
    term: 'FICA Taxes',
    category: 'Taxes',
    shortDef: 'Federal payroll taxes funding Social Security and Medicare.',
    explanation:
      'Employees pay 6.2% for Social Security on wages up to the annual cap ($184,500 in 2026) and 1.45% for Medicare on all wages, plus an extra 0.9% Additional Medicare tax above $200k (single) / $250k (MFJ).',
    example: 'On $100,000 gross wages, FICA totals $7,650 ($6,200 SS + $1,450 Medicare).',
    relatedSlugs: ['take-home-paycheck', 'income-tax'],
  },
  {
    slug: 'unified-credit',
    term: 'Estate Tax Exemption (Unified Credit)',
    category: 'Taxes',
    shortDef: 'Dollar value shielded from federal gift and estate tax.',
    explanation:
      'For 2026, the IRS basic exclusion amount is $15,000,000 per individual ($30M for married couples using portability). Taxable estates above the exemption are taxed at a top 40% rate.',
    example: 'A $20,000,000 taxable estate faces federal tax on the $5,000,000 excess ($2,000,000 tax).',
    relatedSlugs: ['estate-tax'],
  },
  {
    slug: 'debt-avalanche',
    term: 'Debt Avalanche',
    category: 'Budgeting & Debt',
    shortDef: 'Paying off the highest-APR debt first to minimize total interest.',
    explanation:
      'You pay minimums on every debt and direct all extra cash to the balance with the highest interest rate. Mathematically, this is always the cheapest and usually the fastest payoff order.',
    example: 'Targeting a 23.99% card before a 6.5% auto loan saves the most interest.',
    relatedSlugs: ['debt-payoff', 'credit-card-payoff'],
  },
  {
    slug: 'debt-snowball',
    term: 'Debt Snowball',
    category: 'Budgeting & Debt',
    shortDef: 'Paying off the smallest balance first to build momentum.',
    explanation:
      'You pay minimums on everything and throw extra cash at the smallest debt regardless of APR. Clearing small accounts early creates quick wins and frees up minimum payments for larger balances.',
    example: 'Paying off a $1,200 card first frees its minimum payment to attack a $5,000 card.',
    relatedSlugs: ['debt-payoff', 'credit-card-payoff'],
  },
  {
    slug: 'cpi-u',
    term: 'Inflation & CPI-U',
    category: 'Budgeting & Debt',
    shortDef: 'Measure of how average consumer prices rise over time.',
    explanation:
      'The Consumer Price Index for All Urban Consumers (CPI-U) tracks the price of a basket of everyday U.S. goods and services starting in 1913, allowing direct purchasing-power comparisons across decades.',
    formula: 'Adjusted $ = Amount × (Target Year CPI ÷ Base Year CPI)',
    example: '$100 in 2020 has the buying power of roughly $124.39 in 2025.',
    relatedSlugs: ['inflation', 'retirement'],
  },
  {
    slug: '50-30-20-rule',
    term: '50/30/20 Budget Rule',
    category: 'Budgeting & Debt',
    shortDef: 'Simple guideline splitting take-home pay into needs, wants, and savings.',
    explanation:
      'Allocates 50% of after-tax income to essentials (housing, utilities, groceries, minimum debt), 30% to discretionary wants, and 20% to savings, investing, or extra debt payoff.',
    example: 'On $6,000 monthly take-home pay: $3,000 needs, $1,800 wants, $1,200 savings.',
    relatedSlugs: ['budget', 'take-home-paycheck'],
  },
];

export const GLOSSARY_CATEGORIES = [
  'All',
  'Loans & Mortgages',
  'Investing',
  'Retirement',
  'Taxes',
  'Budgeting & Debt',
] as const;
