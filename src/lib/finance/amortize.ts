import { addMonthsUTC, formatMonthYearUTC } from '../format';
import { pmt, rate } from './tvm';

export interface ExtraOnce {
  month: number; // 1-indexed payment number
  amount: number;
}

export interface AmortizationInput {
  principal: number;
  annualRate: number; // decimal e.g. 0.065
  months: number;
  extraMonthly?: number;
  extraYearly?: number;
  extraYearlyMonth?: number; // 1-12 month offset within each year, default 12
  extraOnce?: ExtraOnce[];
  startDate?: Date;
  biweekly?: boolean;
}

export interface AmortizationRow {
  month: number;
  dateLabel: string;
  beginningBalance: number;
  payment: number;
  principal: number;
  interest: number;
  extraPayment: number;
  endingBalance: number;
  totalInterest: number;
  totalPrincipal: number;
}

export interface AmortizationYearRow {
  year: number;
  dateLabel: string;
  beginningBalance: number;
  payment: number;
  principal: number;
  interest: number;
  extraPayment: number;
  endingBalance: number;
  totalInterest: number;
  totalPrincipal: number;
}

export interface AmortizationResult {
  monthlyPayment: number; // base scheduled P&I payment (no extras)
  actualMonths: number;
  totalPayment: number;
  totalInterest: number;
  totalExtra: number;
  payoffDateLabel: string;
  rows: AmortizationRow[];
  yearlyRows: AmortizationYearRow[];
}

export function schedule(input: AmortizationInput): AmortizationResult | null {
  const {
    principal,
    annualRate,
    months,
    extraMonthly = 0,
    extraYearly = 0,
    extraYearlyMonth = 12,
    extraOnce = [],
    startDate = new Date(Date.UTC(2026, 0, 1)),
    biweekly = false,
  } = input;

  if (
    !Number.isFinite(principal) ||
    principal <= 0 ||
    !Number.isFinite(annualRate) ||
    annualRate < 0 ||
    !Number.isFinite(months) ||
    months < 1
  ) {
    return null;
  }

  const term = Math.round(months);
  const monthlyRate = annualRate / 12;
  const rawPmt = pmt(monthlyRate, term, -principal);
  if (rawPmt === null || !Number.isFinite(rawPmt)) return null;

  const basePayment = rawPmt;
  const onceMap = new Map<number, number>();
  for (const item of extraOnce) {
    if (item.month >= 1 && Number.isFinite(item.amount) && item.amount > 0) {
      onceMap.set(item.month, (onceMap.get(item.month) ?? 0) + item.amount);
    }
  }

  // Biweekly equivalent: 26 half-payments per year = 13 monthly payments / year
  const biweeklyExtraPerMonth = biweekly ? basePayment / 12 : 0;

  let balance = principal;
  let totalInterest = 0;
  let totalPrincipal = 0;
  let totalPayment = 0;
  let totalExtra = 0;
  const rows: AmortizationRow[] = [];

  const maxIter = term + 120;
  for (let m = 1; m <= maxIter && balance > 0.0001; m++) {
    const beginningBalance = balance;
    const interest = monthlyRate === 0 ? 0 : balance * monthlyRate;
    let scheduledPrincipal = basePayment - interest;

    let extra = Math.max(0, extraMonthly) + biweeklyExtraPerMonth;
    if (extraYearly > 0 && ((m - 1) % 12) + 1 === extraYearlyMonth) {
      extra += extraYearly;
    }
    const once = onceMap.get(m) ?? 0;
    extra += once;

    let totalPrinThisMonth = scheduledPrincipal + extra;
    let actualExtra = extra;
    if (totalPrinThisMonth >= balance - 0.005 || m === term && extra === 0) {
      // Adjust final payment so balance ends at exactly 0
      totalPrinThisMonth = balance;
      if (scheduledPrincipal >= balance) {
        scheduledPrincipal = balance;
        actualExtra = 0;
      } else {
        actualExtra = balance - scheduledPrincipal;
      }
      balance = 0;
    } else {
      balance = balance - totalPrinThisMonth;
    }

    const payment = interest + totalPrinThisMonth;
    totalInterest += interest;
    totalPrincipal += totalPrinThisMonth;
    totalPayment += payment;
    totalExtra += actualExtra;

    const dt = addMonthsUTC(startDate, m);
    rows.push({
      month: m,
      dateLabel: formatMonthYearUTC(dt),
      beginningBalance,
      payment,
      principal: totalPrinThisMonth,
      interest,
      extraPayment: actualExtra,
      endingBalance: Math.max(0, balance),
      totalInterest,
      totalPrincipal,
    });
  }

  const yearlyRows: AmortizationYearRow[] = [];
  for (let i = 0; i < rows.length; i += 12) {
    const chunk = rows.slice(i, i + 12);
    const first = chunk[0];
    const last = chunk[chunk.length - 1];
    yearlyRows.push({
      year: Math.floor(i / 12) + 1,
      dateLabel: last.dateLabel,
      beginningBalance: first.beginningBalance,
      payment: chunk.reduce((s, r) => s + r.payment, 0),
      principal: chunk.reduce((s, r) => s + r.principal, 0),
      interest: chunk.reduce((s, r) => s + r.interest, 0),
      extraPayment: chunk.reduce((s, r) => s + r.extraPayment, 0),
      endingBalance: last.endingBalance,
      totalInterest: last.totalInterest,
      totalPrincipal: last.totalPrincipal,
    });
  }

  return {
    monthlyPayment: basePayment,
    actualMonths: rows.length,
    totalPayment,
    totalInterest,
    totalExtra,
    payoffDateLabel: rows.length > 0 ? rows[rows.length - 1].dateLabel : formatMonthYearUTC(startDate),
    rows,
    yearlyRows,
  };
}

export interface PayoffComparison {
  baseline: AmortizationResult;
  accelerated: AmortizationResult;
  monthsSaved: number;
  interestSaved: number;
}

export function payoffWithExtra(input: AmortizationInput): PayoffComparison | null {
  const baseline = schedule({
    principal: input.principal,
    annualRate: input.annualRate,
    months: input.months,
    startDate: input.startDate,
  });
  const accelerated = schedule(input);
  if (!baseline || !accelerated) return null;
  return {
    baseline,
    accelerated,
    monthsSaved: Math.max(0, baseline.actualMonths - accelerated.actualMonths),
    interestSaved: Math.max(0, baseline.totalInterest - accelerated.totalInterest),
  };
}

/**
 * Compute Annual Percentage Rate (APR) factoring in financed or upfront fees.
 * Finds monthly rate r such that PV of base monthly payments equals (loanAmount - fees).
 */
export function apr(
  loanAmount: number,
  fees: number,
  nominalAnnualRate: number,
  months: number
): number | null {
  if (
    !Number.isFinite(loanAmount) ||
    loanAmount <= 0 ||
    !Number.isFinite(fees) ||
    fees < 0 ||
    fees >= loanAmount ||
    !Number.isFinite(nominalAnnualRate) ||
    nominalAnnualRate < 0 ||
    !Number.isFinite(months) ||
    months < 1
  ) {
    return null;
  }
  const netProceeds = loanAmount - fees;
  const monthlyPayment = pmt(nominalAnnualRate / 12, Math.round(months), -loanAmount);
  if (monthlyPayment === null) return null;
  if (fees === 0) return nominalAnnualRate;
  const monthlyApr = rate(Math.round(months), -monthlyPayment, netProceeds, 0, 0, nominalAnnualRate / 12 || 0.005);
  if (monthlyApr === null) return null;
  return monthlyApr * 12;
}
