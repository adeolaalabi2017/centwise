export interface DebtItem {
  name: string;
  balance: number;
  annualRate: number; // decimal e.g. 0.1999
  minPayment: number;
}

export type PayoffStrategy = 'avalanche' | 'snowball';

export interface DebtPayoffResult {
  months: number;
  totalInterest: number;
  totalPaid: number;
  order: string[];
  balanceHistory: number[];
}

export function multiDebtPayoff(
  debts: DebtItem[],
  extraMonthly: number,
  strategy: PayoffStrategy
): DebtPayoffResult | null {
  const active = debts
    .filter((d) => Number.isFinite(d.balance) && d.balance > 0 && Number.isFinite(d.annualRate) && d.annualRate >= 0 && Number.isFinite(d.minPayment) && d.minPayment > 0)
    .map((d) => ({ ...d, remaining: d.balance, paidOff: false }));

  if (active.length === 0) return null;
  const extra = Math.max(0, Number.isFinite(extraMonthly) ? extraMonthly : 0);

  const totalMinBudget = active.reduce((s, d) => s + d.minPayment, 0);
  const monthlyBudget = totalMinBudget + extra;

  let month = 0;
  let totalInterest = 0;
  let totalPaid = 0;
  const order: string[] = [];
  const balanceHistory: number[] = [active.reduce((s, d) => s + d.remaining, 0)];
  const maxMonths = 600;

  while (active.some((d) => !d.paidOff) && month < maxMonths) {
    month++;
    let remainingBudget = monthlyBudget;

    // 1. Apply interest
    for (const d of active) {
      if (d.paidOff) continue;
      const interest = d.remaining * (d.annualRate / 12);
      d.remaining += interest;
      totalInterest += interest;
    }

    // 2. Pay minimum on every active debt
    for (const d of active) {
      if (d.paidOff) continue;
      const pay = Math.min(d.remaining, d.minPayment);
      d.remaining -= pay;
      remainingBudget -= pay;
      totalPaid += pay;
      if (d.remaining <= 0.005) {
        d.remaining = 0;
        d.paidOff = true;
        order.push(d.name);
      }
    }

    // 3. Apply remaining budget (snowball / avalanche)
    const sorted = active
      .filter((d) => !d.paidOff)
      .sort((a, b) =>
        strategy === 'avalanche' ? b.annualRate - a.annualRate : a.remaining - b.remaining
      );

    for (const d of sorted) {
      if (remainingBudget <= 0.005) break;
      const pay = Math.min(d.remaining, remainingBudget);
      d.remaining -= pay;
      remainingBudget -= pay;
      totalPaid += pay;
      if (d.remaining <= 0.005) {
        d.remaining = 0;
        d.paidOff = true;
        order.push(d.name);
      }
    }

    balanceHistory.push(active.reduce((s, d) => s + d.remaining, 0));

    // Guard against diverging balance (min payment < monthly interest)
    if (month === 12 && balanceHistory[12] > balanceHistory[0] * 1.05 && extra === 0) {
      return null;
    }
  }

  if (active.some((d) => !d.paidOff)) return null;

  return {
    months: month,
    totalInterest,
    totalPaid,
    order,
    balanceHistory,
  };
}

export interface CreditCardMinPayoffResult {
  months: number;
  totalInterest: number;
  totalPaid: number;
  balanceHistory: number[];
}

export function creditCardMinPayoff(
  balance: number,
  annualRate: number,
  minPct = 0.02,
  minFloor = 25,
  fixedMonthlyPayment?: number
): CreditCardMinPayoffResult | null {
  if (
    !Number.isFinite(balance) ||
    balance <= 0 ||
    !Number.isFinite(annualRate) ||
    annualRate < 0 ||
    !Number.isFinite(minPct) ||
    minPct <= 0 ||
    !Number.isFinite(minFloor) ||
    minFloor <= 0
  ) {
    return null;
  }

  let rem = balance;
  let month = 0;
  let totalInterest = 0;
  let totalPaid = 0;
  const balanceHistory: number[] = [rem];
  const r = annualRate / 12;

  while (rem > 0.005 && month < 600) {
    month++;
    const interest = rem * r;
    const computedMin = Math.max(minFloor, rem * minPct);
    const payTarget = fixedMonthlyPayment !== undefined && fixedMonthlyPayment > 0 ? fixedMonthlyPayment : computedMin;
    if (payTarget <= interest && rem > 0.01 && month > 1) return null;
    const pay = Math.min(rem + interest, payTarget);
    rem = rem + interest - pay;
    totalInterest += interest;
    totalPaid += pay;
    balanceHistory.push(Math.max(0, rem));
  }

  if (rem > 0.005) return null;
  return { months: month, totalInterest, totalPaid, balanceHistory };
}
