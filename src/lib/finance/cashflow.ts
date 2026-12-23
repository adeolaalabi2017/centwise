export function npv(rate: number, cashflows: number[]): number | null {
  if (!Number.isFinite(rate) || rate <= -1 || cashflows.length === 0) return null;
  let total = 0;
  for (let t = 0; t < cashflows.length; t++) {
    const cf = cashflows[t];
    if (!Number.isFinite(cf)) return null;
    total += cf / Math.pow(1 + rate, t);
  }
  return Number.isFinite(total) ? total : null;
}

/**
 * Internal Rate of Return (IRR) using Newton-Raphson with bisection fallback.
 * Returns null if cashflows have no sign change or no finite solution is found.
 */
export function irr(cashflows: number[], guess = 0.1): number | null {
  if (cashflows.length < 2 || cashflows.some((c) => !Number.isFinite(c))) return null;
  const hasPos = cashflows.some((c) => c > 0);
  const hasNeg = cashflows.some((c) => c < 0);
  if (!hasPos || !hasNeg) return null;

  const evalNpv = (r: number) => {
    let sum = 0;
    for (let t = 0; t < cashflows.length; t++) {
      sum += cashflows[t] / Math.pow(1 + r, t);
    }
    return sum;
  };

  const evalDnpv = (r: number) => {
    let sum = 0;
    for (let t = 1; t < cashflows.length; t++) {
      sum -= (t * cashflows[t]) / Math.pow(1 + r, t + 1);
    }
    return sum;
  };

  // Newton-Raphson
  let r = guess;
  for (let i = 0; i < 100; i++) {
    if (r <= -0.999999) break;
    const f = evalNpv(r);
    if (!Number.isFinite(f)) break;
    if (Math.abs(f) < 1e-10) return r;
    const df = evalDnpv(r);
    if (!Number.isFinite(df) || Math.abs(df) < 1e-15) break;
    const next = r - f / df;
    if (!Number.isFinite(next) || next <= -0.999999 || next > 1000) break;
    if (Math.abs(next - r) < 1e-11) return next;
    r = next;
  }

  // Grid + bisection fallback
  const ranges: Array<[number, number]> = [
    [-0.95, 1.0],
    [-0.99, 10.0],
    [-0.99, 100.0],
  ];
  for (const [loBound, hiBound] of ranges) {
    const steps = 200;
    let prevX = loBound;
    let prevF = evalNpv(prevX);
    for (let s = 1; s <= steps; s++) {
      const x = loBound + ((hiBound - loBound) * s) / steps;
      const fx = evalNpv(x);
      if (Number.isFinite(fx) && Math.abs(fx) < 1e-10) return x;
      if (Number.isFinite(prevF) && Number.isFinite(fx) && prevF * fx < 0) {
        let lo = prevX;
        let hi = x;
        let fLo = prevF;
        for (let i = 0; i < 120; i++) {
          const mid = (lo + hi) / 2;
          const fMid = evalNpv(mid);
          if (!Number.isFinite(fMid)) break;
          if (Math.abs(fMid) < 1e-10 || Math.abs(hi - lo) < 1e-12) return mid;
          if (fLo * fMid < 0) {
            hi = mid;
          } else {
            lo = mid;
            fLo = fMid;
          }
        }
        return (lo + hi) / 2;
      }
      prevX = x;
      prevF = fx;
    }
  }

  return null;
}

export function paybackPeriod(
  initialInvestment: number,
  annualCashFlows: number[],
  discountRate = 0
): { simple: number | null; discounted: number | null; cumulative: number[]; discountedCumulative: number[] } | null {
  if (!Number.isFinite(initialInvestment) || initialInvestment <= 0 || annualCashFlows.length === 0) return null;
  if (!Number.isFinite(discountRate) || discountRate < 0) return null;

  let cum = -initialInvestment;
  let dCum = -initialInvestment;
  let simple: number | null = null;
  let discounted: number | null = null;
  const cumulative: number[] = [];
  const discountedCumulative: number[] = [];

  for (let i = 0; i < annualCashFlows.length; i++) {
    const cf = annualCashFlows[i];
    if (!Number.isFinite(cf)) return null;
    const prev = cum;
    cum += cf;
    cumulative.push(cum);
    if (simple === null && cum >= 0 && cf > 0) {
      simple = i + Math.abs(prev) / cf;
    }

    const dcf = cf / Math.pow(1 + discountRate, i + 1);
    const dPrev = dCum;
    dCum += dcf;
    discountedCumulative.push(dCum);
    if (discounted === null && dCum >= 0 && dcf > 0) {
      discounted = i + Math.abs(dPrev) / dcf;
    }
  }

  return { simple, discounted, cumulative, discountedCumulative };
}

export function roi(invested: number, returned: number, years?: number): {
  gain: number;
  roi: number;
  annualizedRoi: number | null;
} | null {
  if (!Number.isFinite(invested) || invested <= 0 || !Number.isFinite(returned) || returned < 0) return null;
  const gain = returned - invested;
  const r = gain / invested;
  let annualizedRoi: number | null = null;
  if (years !== undefined && Number.isFinite(years) && years > 0 && returned > 0) {
    annualizedRoi = Math.pow(returned / invested, 1 / years) - 1;
  }
  return { gain, roi: r, annualizedRoi };
}

export function cagr(beginValue: number, endValue: number, years: number): number | null {
  if (!Number.isFinite(beginValue) || beginValue <= 0 || !Number.isFinite(endValue) || endValue <= 0 || !Number.isFinite(years) || years <= 0) {
    return null;
  }
  return Math.pow(endValue / beginValue, 1 / years) - 1;
}

export function averageReturn(returns: number[]): {
  arithmetic: number;
  geometric: number;
  cumulative: number;
} | null {
  if (returns.length === 0 || returns.some((r) => !Number.isFinite(r) || r <= -1)) return null;
  const arithmetic = returns.reduce((s, r) => s + r, 0) / returns.length;
  const growth = returns.reduce((p, r) => p * (1 + r), 1);
  const geometric = Math.pow(growth, 1 / returns.length) - 1;
  return { arithmetic, geometric, cumulative: growth - 1 };
}
