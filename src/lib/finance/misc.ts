import cpiData from '../../data/cpi-u.json';

export function discount(originalPrice: number, discountPct: number): {
  savings: number;
  finalPrice: number;
} | null {
  if (!Number.isFinite(originalPrice) || originalPrice < 0 || !Number.isFinite(discountPct) || discountPct < 0 || discountPct > 1) {
    return null;
  }
  const savings = originalPrice * discountPct;
  return { savings, finalPrice: originalPrice - savings };
}

export function marginFromCostRevenue(cost: number, revenue: number): {
  profit: number;
  margin: number;
  markup: number;
} | null {
  if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(revenue) || revenue <= 0) return null;
  const profit = revenue - cost;
  const margin = profit / revenue;
  const markup = cost > 0 ? profit / cost : 0;
  return { profit, margin, markup };
}

export function salesTaxForward(beforeTax: number, rate: number): { tax: number; afterTax: number } | null {
  if (!Number.isFinite(beforeTax) || beforeTax < 0 || !Number.isFinite(rate) || rate < 0) return null;
  const tax = beforeTax * rate;
  return { tax, afterTax: beforeTax + tax };
}

export function salesTaxReverse(afterTax: number, rate: number): { beforeTax: number; tax: number } | null {
  if (!Number.isFinite(afterTax) || afterTax < 0 || !Number.isFinite(rate) || rate < 0) return null;
  const beforeTax = afterTax / (1 + rate);
  return { beforeTax, tax: afterTax - beforeTax };
}

export function tieredCommission(sales: number, tiers: Array<{ upTo: number | null; rate: number }>): {
  totalCommission: number;
  effectiveRate: number;
} | null {
  if (!Number.isFinite(sales) || sales < 0 || tiers.length === 0) return null;
  let prev = 0;
  let total = 0;
  for (const t of tiers) {
    if (sales <= prev) break;
    const upper = t.upTo ?? Infinity;
    const slice = Math.min(sales, upper) - prev;
    if (slice > 0) total += slice * t.rate;
    if (t.upTo === null) break;
    prev = t.upTo;
  }
  return { totalCommission: total, effectiveRate: sales > 0 ? total / sales : 0 };
}

export type DepreciationMethod = 'sl' | 'ddb' | 'db' | 'syd';

export interface DepreciationRow {
  year: number;
  beginningBook: number;
  depreciation: number;
  accumulated: number;
  endingBook: number;
}

export function depreciationSchedule(
  cost: number,
  salvage: number,
  lifeYears: number,
  method: DepreciationMethod,
  dbFactor = 1.5
): DepreciationRow[] | null {
  if (
    !Number.isFinite(cost) ||
    cost <= 0 ||
    !Number.isFinite(salvage) ||
    salvage < 0 ||
    salvage >= cost ||
    !Number.isFinite(lifeYears) ||
    lifeYears < 1
  ) {
    return null;
  }
  const n = Math.round(lifeYears);
  const depreciableBase = cost - salvage;
  const rows: DepreciationRow[] = [];
  let book = cost;
  let acc = 0;
  const sydDenom = (n * (n + 1)) / 2;

  for (let y = 1; y <= n; y++) {
    let dep = 0;
    if (method === 'sl') {
      dep = depreciableBase / n;
    } else if (method === 'syd') {
      dep = depreciableBase * ((n - y + 1) / sydDenom);
    } else {
      const factor = method === 'ddb' ? 2 : dbFactor;
      dep = book * (factor / n);
      if (book - dep < salvage) dep = Math.max(0, book - salvage);
      if (y === n && book - dep > salvage) dep = book - salvage;
    }
    acc += dep;
    const ending = Math.max(salvage, book - dep);
    rows.push({
      year: y,
      beginningBook: book,
      depreciation: dep,
      accumulated: acc,
      endingBook: ending,
    });
    book = ending;
  }
  return rows;
}

export function inflationHistorical(amount: number, fromYear: number, toYear: number): {
  adjustedAmount: number;
  totalInflation: number;
  avgAnnualRate: number;
  fromCpi: number;
  toCpi: number;
} | null {
  const annual = cpiData.annual as Record<string, number>;
  const fromCpi = annual[String(fromYear)];
  const toCpi = annual[String(toYear)];
  if (!Number.isFinite(amount) || amount < 0 || !fromCpi || !toCpi) return null;
  const ratio = toCpi / fromCpi;
  const years = Math.abs(toYear - fromYear);
  const avgAnnualRate = years > 0 ? Math.pow(toYear >= fromYear ? ratio : 1 / ratio, 1 / years) - 1 : 0;
  return {
    adjustedAmount: amount * ratio,
    totalInflation: ratio - 1,
    avgAnnualRate,
    fromCpi,
    toCpi,
  };
}

export function inflationForward(amount: number, annualRate: number, years: number): {
  futureCost: number;
  purchasingPower: number;
} | null {
  if (!Number.isFinite(amount) || amount < 0 || !Number.isFinite(annualRate) || !Number.isFinite(years) || years < 0) {
    return null;
  }
  const factor = Math.pow(1 + annualRate, years);
  return {
    futureCost: amount * factor,
    purchasingPower: amount / factor,
  };
}

export function budget503020(monthlyNetIncome: number): {
  needs: number;
  wants: number;
  savings: number;
} | null {
  if (!Number.isFinite(monthlyNetIncome) || monthlyNetIncome < 0) return null;
  return {
    needs: monthlyNetIncome * 0.5,
    wants: monthlyNetIncome * 0.3,
    savings: monthlyNetIncome * 0.2,
  };
}
