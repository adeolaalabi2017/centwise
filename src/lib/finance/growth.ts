export type Compounding = 'annual' | 'semi' | 'quarterly' | 'monthly' | 'daily' | 'continuous';
export type ContributionFreq = 'monthly' | 'annual' | 'biweekly' | 'quarterly';
export type ContribTiming = 'end' | 'beginning';

export interface GrowthInput {
  initial: number;
  contribution: number;
  freq?: ContributionFreq;
  contribTiming?: ContribTiming;
  annualRate: number; // decimal e.g. 0.07
  compounding?: Compounding;
  years: number;
  inflation?: number; // decimal
  taxRate?: number; // decimal tax on annual gains
  contribGrowth?: number; // decimal annual increase in contributions
}

export interface GrowthYearRow {
  year: number;
  startBalance: number;
  contributions: number;
  interest: number;
  taxes: number;
  endBalance: number;
  totalContributions: number;
  totalInterest: number;
  realEndBalance: number;
}

export interface GrowthResult {
  endBalance: number;
  realEndBalance: number;
  totalPrincipal: number; // initial + contributions
  totalContributions: number;
  totalInterest: number;
  totalTaxes: number;
  effectiveAnnualRate: number;
  rows: GrowthYearRow[];
}

export function compoundingPeriods(c: Compounding): number {
  switch (c) {
    case 'annual':
      return 1;
    case 'semi':
      return 2;
    case 'quarterly':
      return 4;
    case 'monthly':
      return 12;
    case 'daily':
      return 365;
    case 'continuous':
      return Infinity;
  }
}

export function contribPerYear(f: ContributionFreq): number {
  switch (f) {
    case 'annual':
      return 1;
    case 'quarterly':
      return 4;
    case 'monthly':
      return 12;
    case 'biweekly':
      return 26;
  }
}

export function effectiveRateForCompounding(annualRate: number, c: Compounding): number {
  if (c === 'continuous') return Math.exp(annualRate) - 1;
  const n = compoundingPeriods(c);
  return Math.pow(1 + annualRate / n, n) - 1;
}

export function project(input: GrowthInput): GrowthResult | null {
  const {
    initial,
    contribution,
    freq = 'monthly',
    contribTiming = 'end',
    annualRate,
    compounding = 'monthly',
    years,
    inflation = 0,
    taxRate = 0,
    contribGrowth = 0,
  } = input;

  if (
    !Number.isFinite(initial) ||
    initial < 0 ||
    !Number.isFinite(contribution) ||
    !Number.isFinite(annualRate) ||
    !Number.isFinite(years) ||
    years < 1 ||
    !Number.isFinite(inflation) ||
    !Number.isFinite(taxRate) ||
    taxRate < 0 ||
    taxRate >= 1 ||
    !Number.isFinite(contribGrowth)
  ) {
    return null;
  }

  const totalYears = Math.round(years);
  const steps = Math.max(1, contribPerYear(freq));
  const effAnnual = effectiveRateForCompounding(annualRate, compounding);
  const stepRate = Math.pow(1 + effAnnual, 1 / steps) - 1;

  let balance = initial;
  let totalContrib = 0;
  let totalInterest = 0;
  let totalTaxes = 0;
  const rows: GrowthYearRow[] = [];

  for (let y = 1; y <= totalYears; y++) {
    const startBalance = balance;
    const stepContrib = contribution * Math.pow(1 + contribGrowth, y - 1);
    let yearContrib = 0;
    let yearInterest = 0;

    for (let s = 0; s < steps; s++) {
      if (contribTiming === 'beginning') {
        balance += stepContrib;
        yearContrib += stepContrib;
      }
      const interest = balance * stepRate;
      balance += interest;
      yearInterest += interest;
      if (contribTiming === 'end') {
        balance += stepContrib;
        yearContrib += stepContrib;
      }
    }

    const yearTax = taxRate > 0 && yearInterest > 0 ? yearInterest * taxRate : 0;
    balance -= yearTax;
    const netInterest = yearInterest - yearTax;

    totalContrib += yearContrib;
    totalInterest += netInterest;
    totalTaxes += yearTax;

    const inflFactor = Math.pow(1 + inflation, y);
    const realEndBalance = inflFactor > 0 ? balance / inflFactor : balance;

    rows.push({
      year: y,
      startBalance,
      contributions: yearContrib,
      interest: netInterest,
      taxes: yearTax,
      endBalance: balance,
      totalContributions: totalContrib,
      totalInterest,
      realEndBalance,
    });
  }

  const inflFinal = Math.pow(1 + inflation, totalYears);
  return {
    endBalance: balance,
    realEndBalance: inflFinal > 0 ? balance / inflFinal : balance,
    totalPrincipal: initial + totalContrib,
    totalContributions: totalContrib,
    totalInterest,
    totalTaxes,
    effectiveAnnualRate: effAnnual,
    rows,
  };
}
