import rmdData from '../../data/rmd-uniform-table.json';
import ssData from '../../data/ss-bendpoints-2027.json';
import limits2027 from '../../data/retirement-limits-2027.json';
import { pv } from './tvm';

/** Combined elective deferral limit (base + applicable catch-up) for a given age, tax year 2027. */
export function electiveDeferralLimit2027(age: number): number {
  const base = limits2027.k401.electiveDeferral;
  if (age >= 60 && age <= 63) return base + limits2027.k401.superCatchUp60To63;
  if (age >= 50) return base + limits2027.k401.catchUp50Plus;
  return base;
}

export interface Calc401kInput {
  currentAge: number;
  retireAge: number;
  currentBalance: number;
  salary: number;
  contributionPct: number; // decimal e.g. 0.10
  employerMatchPct: number; // decimal e.g. 0.50 (50% match)
  employerMatchCapPct: number; // decimal e.g. 0.06 (up to 6% of salary)
  salaryGrowth: number; // decimal
  annualReturn: number; // decimal
  inflation: number; // decimal
}

export interface Calc401kRow {
  age: number;
  year: number;
  employeeContrib: number;
  employerContrib: number;
  investmentGrowth: number;
  endBalance: number;
  realEndBalance: number;
}

export function calc401k(input: Calc401kInput): {
  endBalance: number;
  realEndBalance: number;
  totalEmployee: number;
  totalEmployer: number;
  totalGrowth: number;
  rows: Calc401kRow[];
} | null {
  const {
    currentAge,
    retireAge,
    currentBalance,
    salary,
    contributionPct,
    employerMatchPct,
    employerMatchCapPct,
    salaryGrowth,
    annualReturn,
    inflation,
  } = input;

  if (
    !Number.isFinite(currentAge) ||
    !Number.isFinite(retireAge) ||
    retireAge <= currentAge ||
    currentBalance < 0 ||
    salary <= 0 ||
    contributionPct < 0 ||
    employerMatchPct < 0 ||
    employerMatchCapPct < 0
  ) {
    return null;
  }

  let balance = currentBalance;
  let curSalary = salary;
  let totalEmployee = 0;
  let totalEmployer = 0;
  let totalGrowth = 0;
  const rows: Calc401kRow[] = [];
  const years = Math.round(retireAge - currentAge);

  for (let y = 1; y <= years; y++) {
    const age = currentAge + y;
    const empLimit = electiveDeferralLimit2027(age);
    const rawEmp = curSalary * contributionPct;
    const employeeContrib = Math.min(rawEmp, empLimit);
    const matchablePct = Math.min(contributionPct, employerMatchCapPct);
    const employerContrib = curSalary * matchablePct * employerMatchPct;

    const totalContrib = employeeContrib + employerContrib;
    const investmentGrowth = (balance + totalContrib / 2) * annualReturn;
    balance = balance + totalContrib + investmentGrowth;

    totalEmployee += employeeContrib;
    totalEmployer += employerContrib;
    totalGrowth += investmentGrowth;

    rows.push({
      age,
      year: y,
      employeeContrib,
      employerContrib,
      investmentGrowth,
      endBalance: balance,
      realEndBalance: balance / Math.pow(1 + inflation, y),
    });

    curSalary *= 1 + salaryGrowth;
  }

  return {
    endBalance: balance,
    realEndBalance: balance / Math.pow(1 + inflation, years),
    totalEmployee,
    totalEmployer,
    totalGrowth,
    rows,
  };
}

export function calcRmd(balance: number, age: number): { divisor: number; rmd: number } | null {
  if (!Number.isFinite(balance) || balance < 0 || !Number.isFinite(age)) return null;
  const a = Math.min(120, Math.max(72, Math.floor(age)));
  const table = rmdData.table as Record<string, number>;
  const divisor = table[String(a)];
  if (!divisor) return null;
  return { divisor, rmd: balance / divisor };
}

export function calcSocialSecurity(input: {
  aime: number;
  claimAge: number; // e.g. 62 to 70
  fullRetirementAge?: number;
}): {
  pia: number;
  adjustmentFactor: number;
  monthlyBenefit: number;
  annualBenefit: number;
  monthsFromFra: number;
} | null {
  const { aime, claimAge, fullRetirementAge = ssData.fullRetirementAgeDefault } = input;
  if (!Number.isFinite(aime) || aime < 0 || !Number.isFinite(claimAge) || claimAge < 62 || claimAge > 70) {
    return null;
  }

  const [b1, b2] = ssData.piaBendPoints;
  const [r1, r2, r3] = ssData.piaRates;

  let pia = 0;
  if (aime <= b1) {
    pia = aime * r1;
  } else if (aime <= b2) {
    pia = b1 * r1 + (aime - b1) * r2;
  } else {
    pia = b1 * r1 + (b2 - b1) * r2 + (aime - b2) * r3;
  }

  const monthsFromFra = Math.round((claimAge - fullRetirementAge) * 12);
  let adjustmentFactor = 1;
  if (monthsFromFra < 0) {
    const earlyMonths = Math.abs(monthsFromFra);
    const first36 = Math.min(earlyMonths, 36);
    const beyond36 = Math.max(0, earlyMonths - 36);
    const reduction =
      first36 * ssData.earlyReductionFirst36PerMonth +
      beyond36 * ssData.earlyReductionBeyond36PerMonth;
    adjustmentFactor = 1 - reduction;
  } else if (monthsFromFra > 0) {
    adjustmentFactor = 1 + monthsFromFra * ssData.delayedCreditPerMonth;
  }

  const monthlyBenefit = pia * adjustmentFactor;
  return {
    pia,
    adjustmentFactor,
    monthlyBenefit,
    annualBenefit: monthlyBenefit * 12,
    monthsFromFra,
  };
}

export function comparePensionLumpSum(
  lumpSum: number,
  monthlyAnnuity: number,
  yearsInRetirement: number,
  discountRate: number,
  cola = 0
): { annuityPv: number; winner: 'lump-sum' | 'annuity' | 'tie'; difference: number } | null {
  if (
    !Number.isFinite(lumpSum) ||
    lumpSum < 0 ||
    !Number.isFinite(monthlyAnnuity) ||
    monthlyAnnuity < 0 ||
    !Number.isFinite(yearsInRetirement) ||
    yearsInRetirement <= 0 ||
    !Number.isFinite(discountRate)
  ) {
    return null;
  }
  let annuityPv = 0;
  if (cola === 0) {
    const p = pv(discountRate / 12, yearsInRetirement * 12, -monthlyAnnuity);
    if (p === null) return null;
    annuityPv = p;
  } else {
    const mr = discountRate / 12;
    const mc = Math.pow(1 + cola, 1 / 12) - 1;
    const n = Math.round(yearsInRetirement * 12);
    for (let m = 1; m <= n; m++) {
      const cf = monthlyAnnuity * Math.pow(1 + mc, m - 1);
      annuityPv += cf / Math.pow(1 + mr, m);
    }
  }
  const diff = lumpSum - annuityPv;
  const winner = Math.abs(diff) < 1 ? 'tie' : diff > 0 ? 'lump-sum' : 'annuity';
  return { annuityPv, winner, difference: Math.abs(diff) };
}

export type MatchFormula =
  | { type: 'simple'; rate: number; capPct: number } // rate% of your contributions, up to capPct% of salary
  | { type: 'tiered'; tier1Rate: number; tier1CapPct: number; tier2Rate: number; tier2CapPct: number }
  | { type: 'flat'; pct: number }; // non-elective: pct% of salary regardless of your contribution

export interface MatchRow {
  age: number;
  year: number;
  salary: number;
  employeeDeferral: number;
  employerMatch: number;
  combined: number;
  matchPctOfSalary: number;
}

export interface EmployerMatchResult {
  annualMatch: number;
  annualDeferral: number;
  matchPctOfSalary: number;
  combinedPct: number;
  fullCapMatch: number;
  leftOnTable: number;
  totalMatch: number;
  totalDeferral: number;
  projectedMatchValue: number;
  projectedTotalValue: number;
  rows: MatchRow[];
}

function matchPctForFormula(formula: MatchFormula, contribPct: number): number {
  switch (formula.type) {
    case 'simple':
      return Math.min(contribPct, formula.capPct) * formula.rate;
    case 'tiered': {
      const t1 = Math.min(contribPct, formula.tier1CapPct) * formula.tier1Rate;
      const t2 = Math.min(Math.max(contribPct - formula.tier1CapPct, 0), formula.tier2CapPct) * formula.tier2Rate;
      return t1 + t2;
    }
    case 'flat':
      return formula.pct;
  }
}

function matchCapPctForFormula(formula: MatchFormula): number | null {
  switch (formula.type) {
    case 'simple':
      return formula.capPct;
    case 'tiered':
      return formula.tier1CapPct + formula.tier2CapPct;
    case 'flat':
      return null; // no deferral is required to earn a flat (non-elective) contribution
  }
}

/**
 * Employer 401(k) match per plan formula, projected to retirement with salary growth.
 * Match dollars are computed on salary capped at the 2027 section 401(a)(17) limit and
 * capped so combined annual additions stay within the 2027 section 415(c) limit.
 * Employee deferrals are capped at the 2027 elective deferral limits (incl. catch-up by age).
 */
export function calcEmployerMatch(input: {
  currentAge: number;
  retireAge: number;
  salary: number;
  contribPct: number; // decimal, e.g. 0.06
  formula: MatchFormula;
  salaryGrowth: number; // decimal
  annualReturn: number; // decimal
}): EmployerMatchResult | null {
  const { currentAge, retireAge, salary, contribPct, formula, salaryGrowth, annualReturn } = input;

  if (
    !Number.isFinite(currentAge) ||
    !Number.isFinite(retireAge) ||
    retireAge <= currentAge ||
    salary <= 0 ||
    contribPct < 0 ||
    !Number.isFinite(salaryGrowth) ||
    !Number.isFinite(annualReturn) ||
    annualReturn < 0
  ) {
    return null;
  }
  if (formula.type === 'simple' && (formula.rate < 0 || formula.capPct < 0)) return null;
  if (
    formula.type === 'tiered' &&
    (formula.tier1Rate < 0 || formula.tier1CapPct < 0 || formula.tier2Rate < 0 || formula.tier2CapPct < 0)
  ) {
    return null;
  }
  if (formula.type === 'flat' && formula.pct < 0) return null;

  const years = Math.round(retireAge - currentAge);
  const rows: MatchRow[] = [];
  let curSalary = salary;
  let balTotal = 0;
  let balMatch = 0;
  let totalMatch = 0;
  let totalDeferral = 0;

  const firstDeferral = Math.min(salary * contribPct, electiveDeferralLimit2027(currentAge + 1));
  const firstMatchPct = matchPctForFormula(formula, contribPct);
  const capPct = matchCapPctForFormula(formula);
  const fullCapMatch =
    capPct === null
      ? null
      : Math.min(salary, limits2027.k401.compensationLimit401a17) * matchPctForFormula(formula, capPct);

  for (let y = 1; y <= years; y++) {
    const age = currentAge + y;
    const matchableSalary = Math.min(curSalary, limits2027.k401.compensationLimit401a17);
    const employeeDeferral = Math.min(curSalary * contribPct, electiveDeferralLimit2027(age));
    let employerMatch = matchableSalary * matchPctForFormula(formula, contribPct);
    // Section 415(c): deferrals + employer contributions must stay within the annual additions limit
    employerMatch = Math.max(0, Math.min(employerMatch, limits2027.k401.totalAnnualAdditions415c - employeeDeferral));
    const combined = employeeDeferral + employerMatch;

    const growthTotal = (balTotal + combined / 2) * annualReturn;
    const growthMatch = (balMatch + employerMatch / 2) * annualReturn;
    balTotal += combined + growthTotal;
    balMatch += employerMatch + growthMatch;

    totalMatch += employerMatch;
    totalDeferral += employeeDeferral;

    rows.push({
      age,
      year: y,
      salary: curSalary,
      employeeDeferral,
      employerMatch,
      combined,
      matchPctOfSalary: curSalary > 0 ? employerMatch / curSalary : 0,
    });

    curSalary *= 1 + salaryGrowth;
  }

  return {
    annualMatch: rows[0].employerMatch,
    annualDeferral: firstDeferral,
    matchPctOfSalary: rows[0].matchPctOfSalary,
    combinedPct: rows[0].combined / rows[0].salary,
    fullCapMatch: fullCapMatch === null ? rows[0].employerMatch : fullCapMatch,
    leftOnTable: fullCapMatch === null ? 0 : Math.max(0, fullCapMatch - rows[0].employerMatch),
    totalMatch,
    totalDeferral,
    projectedMatchValue: balMatch,
    projectedTotalValue: balTotal,
    rows,
  };
}

export interface RothVsTradRow {
  age: number;
  year: number;
  rothEnd: number;
  tradEnd: number;
  tradAfterTax: number;
}

export interface RothVsTradResult {
  rothEnd: number;
  tradEnd: number;
  tradAfterTax: number;
  winner: 'Roth 401(k)' | 'Traditional 401(k)' | 'tie';
  difference: number;
  totalRothContrib: number;
  totalTradContrib: number;
  totalMatch: number;
  rows: RothVsTradRow[];
}

/**
 * Compares contributing the same take-home pay: deferring P as Roth (after-tax) equals
 * deferring P / (1 - current tax rate) as Traditional (pre-tax). Employer match is always
 * pre-tax and applied identically to both. Uses 2027 elective deferral limits by age.
 */
export function calc401kRothVsTraditional(input: {
  currentAge: number;
  retireAge: number;
  currentTradBalance: number;
  currentRothBalance: number;
  salary: number;
  rothPct: number; // decimal share of salary designated as Roth deferral
  curTaxRate: number; // decimal
  retireTaxRate: number; // decimal
  matchRate: number; // decimal, e.g. 0.5 for 50% match
  matchCapPct: number; // decimal of salary
  salaryGrowth: number; // decimal
  annualReturn: number; // decimal
}): RothVsTradResult | null {
  const {
    currentAge,
    retireAge,
    currentTradBalance,
    currentRothBalance,
    salary,
    rothPct,
    curTaxRate,
    retireTaxRate,
    matchRate,
    matchCapPct,
    salaryGrowth,
    annualReturn,
  } = input;

  if (
    !Number.isFinite(currentAge) ||
    !Number.isFinite(retireAge) ||
    retireAge <= currentAge ||
    salary <= 0 ||
    rothPct < 0 ||
    currentTradBalance < 0 ||
    currentRothBalance < 0 ||
    curTaxRate < 0 ||
    curTaxRate >= 1 ||
    retireTaxRate < 0 ||
    retireTaxRate >= 1 ||
    matchRate < 0 ||
    matchCapPct < 0 ||
    !Number.isFinite(salaryGrowth) ||
    !Number.isFinite(annualReturn)
  ) {
    return null;
  }

  const years = Math.round(retireAge - currentAge);
  const rows: RothVsTradRow[] = [];
  let curSalary = salary;
  let rothBal = currentRothBalance;
  let tradBal = currentTradBalance;
  let totalRothContrib = 0;
  let totalTradContrib = 0;
  let totalMatch = 0;

  for (let y = 1; y <= years; y++) {
    const age = currentAge + y;
    const limit = electiveDeferralLimit2027(age);
    const matchableSalary = Math.min(curSalary, limits2027.k401.compensationLimit401a17);

    // Equal take-home pay: a Roth deferral of P costs the same out-of-pocket as a
    // pre-tax Traditional deferral of P / (1 - curTax).
    const rothDeferral = Math.min(curSalary * rothPct, limit);
    const tradDeferral = Math.min((curSalary * rothPct) / (1 - curTaxRate), limit);

    // Employer match is always pre-tax and earned identically under both designs.
    const matchablePct = Math.min(rothPct, matchCapPct);
    const match = matchableSalary * matchablePct * matchRate;

    const rothGrowth = (rothBal + rothDeferral / 2) * annualReturn;
    const tradGrowth = (tradBal + (tradDeferral + match) / 2) * annualReturn;
    rothBal += rothDeferral + rothGrowth;
    tradBal += tradDeferral + match + tradGrowth;

    totalRothContrib += rothDeferral;
    totalTradContrib += tradDeferral;
    totalMatch += match;

    const tradAfterTax = tradBal * (1 - retireTaxRate);
    rows.push({ age, year: y, rothEnd: rothBal, tradEnd: tradBal, tradAfterTax });
    curSalary *= 1 + salaryGrowth;
  }

  const last = rows[rows.length - 1];
  const diff = last.rothEnd - last.tradAfterTax;
  const winner: RothVsTradResult['winner'] =
    Math.abs(diff) < 1 ? 'tie' : diff > 0 ? 'Roth 401(k)' : 'Traditional 401(k)';

  return {
    rothEnd: last.rothEnd,
    tradEnd: last.tradEnd,
    tradAfterTax: last.tradAfterTax,
    winner,
    difference: Math.abs(diff),
    totalRothContrib,
    totalTradContrib,
    totalMatch,
    rows,
  };
}
