import taxData from '../../../data/tax-2026.json';
import payrollData from '../../../data/payroll-2026.json';
import estateData from '../../../data/estate-2026.json';

export type FilingStatus = 'single' | 'mfj' | 'mfs' | 'hoh';

interface Bracket {
  max: number | null;
  rate: number;
}

export interface BracketLine {
  rate: number;
  lower: number;
  upper: number | null;
  taxableInBracket: number;
  tax: number;
}

export function progressiveTax(taxableIncome: number, brackets: Bracket[]): {
  total: number;
  marginalRate: number;
  lines: BracketLine[];
} {
  if (!Number.isFinite(taxableIncome) || taxableIncome <= 0) {
    return { total: 0, marginalRate: brackets[0]?.rate ?? 0, lines: [] };
  }
  let prevMax = 0;
  let total = 0;
  let marginalRate = brackets[0]?.rate ?? 0;
  const lines: BracketLine[] = [];

  for (const b of brackets) {
    if (taxableIncome <= prevMax) break;
    const upper = b.max ?? Infinity;
    const slice = Math.min(taxableIncome, upper) - prevMax;
    if (slice > 0) {
      const tax = slice * b.rate;
      total += tax;
      marginalRate = b.rate;
      lines.push({
        rate: b.rate,
        lower: prevMax,
        upper: b.max,
        taxableInBracket: slice,
        tax,
      });
    }
    if (b.max === null) break;
    prevMax = b.max;
  }

  return { total, marginalRate, lines };
}

export interface FederalTaxInput {
  grossIncome: number;
  filingStatus: FilingStatus;
  preTaxDeductions?: number; // 401k, HSA, traditional IRA, etc.
  itemizedDeduction?: number; // if > standard deduction, used instead
  children?: number;
  stateTaxRate?: number; // flat % decimal e.g. 0.05
}

export interface FederalTaxResult {
  grossIncome: number;
  preTaxDeductions: number;
  agi: number;
  deductionUsed: number;
  usedStandard: boolean;
  taxableIncome: number;
  federalBeforeCredits: number;
  childTaxCredit: number;
  federalTax: number;
  socialSecurityTax: number;
  medicareTax: number;
  additionalMedicareTax: number;
  ficaTax: number;
  stateTax: number;
  totalTax: number;
  netIncome: number;
  effectiveFederalRate: number;
  effectiveTotalRate: number;
  marginalRate: number;
  lines: BracketLine[];
}

export function calculateTax2026(input: FederalTaxInput): FederalTaxResult | null {
  const {
    grossIncome,
    filingStatus,
    preTaxDeductions = 0,
    itemizedDeduction = 0,
    children = 0,
    stateTaxRate = 0,
  } = input;

  if (!Number.isFinite(grossIncome) || grossIncome < 0) return null;
  const preTax = Math.max(0, Number.isFinite(preTaxDeductions) ? preTaxDeductions : 0);
  const agi = Math.max(0, grossIncome - preTax);
  const stdDed = taxData.standardDeduction[filingStatus];
  const usedStandard = itemizedDeduction <= stdDed;
  const deductionUsed = usedStandard ? stdDed : itemizedDeduction;
  const taxableIncome = Math.max(0, agi - deductionUsed);

  const brackets = taxData.brackets[filingStatus] as Bracket[];
  const { total: federalBeforeCredits, marginalRate, lines } = progressiveTax(taxableIncome, brackets);

  const childCreditMax = Math.max(0, Math.floor(children)) * taxData.childTaxCredit;
  const childTaxCredit = Math.min(federalBeforeCredits, childCreditMax);
  const federalTax = Math.max(0, federalBeforeCredits - childTaxCredit);

  // FICA applies to gross wages (simplified: not reduced by 401k)
  const ssWages = Math.min(grossIncome, payrollData.socialSecurityWageBase);
  const socialSecurityTax = ssWages * payrollData.socialSecurityRate;
  const medicareTax = grossIncome * payrollData.medicareRate;
  const addMedThreshold = payrollData.additionalMedicareThreshold[filingStatus];
  const additionalMedicareTax = Math.max(0, grossIncome - addMedThreshold) * payrollData.additionalMedicareRate;
  const ficaTax = socialSecurityTax + medicareTax + additionalMedicareTax;

  const stateRate = Math.max(0, Math.min(0.25, Number.isFinite(stateTaxRate) ? stateTaxRate : 0));
  const stateTax = taxableIncome * stateRate;

  const totalTax = federalTax + ficaTax + stateTax;
  const netIncome = Math.max(0, grossIncome - preTax - totalTax);

  return {
    grossIncome,
    preTaxDeductions: preTax,
    agi,
    deductionUsed,
    usedStandard,
    taxableIncome,
    federalBeforeCredits,
    childTaxCredit,
    federalTax,
    socialSecurityTax,
    medicareTax,
    additionalMedicareTax,
    ficaTax,
    stateTax,
    totalTax,
    netIncome,
    effectiveFederalRate: grossIncome > 0 ? federalTax / grossIncome : 0,
    effectiveTotalRate: grossIncome > 0 ? totalTax / grossIncome : 0,
    marginalRate,
    lines,
  };
}

export function calculateMarriageTax2026(income1: number, income2: number): {
  single1: FederalTaxResult;
  single2: FederalTaxResult;
  combinedSingleFedTax: number;
  marriedJoint: FederalTaxResult;
  difference: number; // positive = penalty, negative = bonus
} | null {
  if (!Number.isFinite(income1) || income1 < 0 || !Number.isFinite(income2) || income2 < 0) return null;
  const single1 = calculateTax2026({ grossIncome: income1, filingStatus: 'single' });
  const single2 = calculateTax2026({ grossIncome: income2, filingStatus: 'single' });
  const marriedJoint = calculateTax2026({ grossIncome: income1 + income2, filingStatus: 'mfj' });
  if (!single1 || !single2 || !marriedJoint) return null;
  const combinedSingleFedTax = single1.federalTax + single2.federalTax;
  return {
    single1,
    single2,
    combinedSingleFedTax,
    marriedJoint,
    difference: marriedJoint.federalTax - combinedSingleFedTax,
  };
}

export function calculateEstateTax2026(input: {
  grossEstate: number;
  debtsAndExpenses?: number;
  charitableDeduction?: number;
  maritalDeduction?: number;
  priorTaxableGifts?: number;
  exemption?: number;
}): {
  netEstate: number;
  taxableEstate: number;
  exemptionUsed: number;
  tentativeTax: number;
  unifiedCredit: number;
  estateTax: number;
  effectiveRate: number;
  netToHeirs: number;
} | null {
  const {
    grossEstate,
    debtsAndExpenses = 0,
    charitableDeduction = 0,
    maritalDeduction = 0,
    priorTaxableGifts = 0,
    exemption = estateData.basicExclusionAmount,
  } = input;

  if (!Number.isFinite(grossEstate) || grossEstate < 0) return null;
  const netEstate = Math.max(0, grossEstate - debtsAndExpenses);
  const taxableEstate = Math.max(0, netEstate - charitableDeduction - maritalDeduction);
  const totalTransfers = taxableEstate + Math.max(0, priorTaxableGifts);

  const schedule = estateData.unifiedRateSchedule as Bracket[];
  const tentativeTax = progressiveTax(totalTransfers, schedule).total;
  const unifiedCredit = progressiveTax(exemption, schedule).total;
  const estateTax = Math.max(0, tentativeTax - unifiedCredit);

  return {
    netEstate,
    taxableEstate,
    exemptionUsed: exemption,
    tentativeTax,
    unifiedCredit,
    estateTax,
    effectiveRate: grossEstate > 0 ? estateTax / grossEstate : 0,
    netToHeirs: Math.max(0, netEstate - estateTax),
  };
}
