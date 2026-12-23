import rmdData from '../../data/rmd-uniform-table.json';
import ssData from '../../data/ss-bendpoints-2026.json';
import { pv } from './tvm';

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
    const empLimit = age >= 60 && age <= 63 ? 35750 : age >= 50 ? 32500 : 24500;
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
