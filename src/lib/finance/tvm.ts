/**
 * Time Value of Money (TVM) functions following Excel / HP-12C sign convention:
 * cash outflows are negative, inflows are positive.
 * `type = 0`: payments at end of period (ordinary annuity).
 * `type = 1`: payments at beginning of period (annuity due).
 */

export type PaymentType = 0 | 1;

function valid(...nums: number[]): boolean {
  return nums.every((n) => Number.isFinite(n));
}

export function pv(
  rate: number,
  nper: number,
  pmt: number,
  fv = 0,
  type: PaymentType = 0
): number | null {
  if (!valid(rate, nper, pmt, fv) || nper <= 0) return null;
  if (Math.abs(rate) < 1e-12) {
    return -(fv + pmt * nper);
  }
  const factor = Math.pow(1 + rate, nper);
  if (!Number.isFinite(factor)) return null;
  return -(fv + (pmt * (1 + rate * type) * (factor - 1)) / rate) / factor;
}

export function fv(
  rate: number,
  nper: number,
  pmt: number,
  pvVal = 0,
  type: PaymentType = 0
): number | null {
  if (!valid(rate, nper, pmt, pvVal) || nper < 0) return null;
  if (Math.abs(rate) < 1e-12) {
    return -(pvVal + pmt * nper);
  }
  const factor = Math.pow(1 + rate, nper);
  if (!Number.isFinite(factor)) return null;
  return -(pvVal * factor + (pmt * (1 + rate * type) * (factor - 1)) / rate);
}

export function pmt(
  rate: number,
  nper: number,
  pvVal: number,
  fvVal = 0,
  type: PaymentType = 0
): number | null {
  if (!valid(rate, nper, pvVal, fvVal) || nper <= 0) return null;
  if (Math.abs(rate) < 1e-12) {
    return -(pvVal + fvVal) / nper;
  }
  const factor = Math.pow(1 + rate, nper);
  if (!Number.isFinite(factor)) return null;
  const denom = (1 + rate * type) * (factor - 1);
  if (Math.abs(denom) < 1e-15) return null;
  return -(rate * (fvVal + pvVal * factor)) / denom;
}

export function nper(
  rate: number,
  pmtVal: number,
  pvVal: number,
  fvVal = 0,
  type: PaymentType = 0
): number | null {
  if (!valid(rate, pmtVal, pvVal, fvVal)) return null;
  if (Math.abs(rate) < 1e-12) {
    if (Math.abs(pmtVal) < 1e-15) return null;
    const n = -(pvVal + fvVal) / pmtVal;
    return n >= 0 && Number.isFinite(n) ? n : null;
  }
  const p = pmtVal * (1 + rate * type);
  const num = p - fvVal * rate;
  const den = p + pvVal * rate;
  if (den === 0 || num / den <= 0) return null;
  const n = Math.log(num / den) / Math.log(1 + rate);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function tvmEquation(r: number, n: number, p: number, pvVal: number, fvVal: number, type: PaymentType): number {
  if (Math.abs(r) < 1e-12) {
    return pvVal + p * n + fvVal;
  }
  const f = Math.pow(1 + r, n);
  return pvVal * f + (p * (1 + r * type) * (f - 1)) / r + fvVal;
}

/**
 * Solve for periodic interest rate using Newton-Raphson with bisection fallback.
 */
export function rate(
  nperVal: number,
  pmtVal: number,
  pvVal: number,
  fvVal = 0,
  type: PaymentType = 0,
  guess = 0.01
): number | null {
  if (!valid(nperVal, pmtVal, pvVal, fvVal) || nperVal <= 0) return null;

  // Quick check for zero-rate exact solution
  if (Math.abs(pvVal + pmtVal * nperVal + fvVal) < 1e-9) {
    return 0;
  }

  // Newton-Raphson
  let r = guess;
  const eps = 1e-11;
  for (let i = 0; i < 100; i++) {
    if (r <= -0.999999) break;
    const f = tvmEquation(r, nperVal, pmtVal, pvVal, fvVal, type);
    if (!Number.isFinite(f)) break;
    if (Math.abs(f) < eps) return r;
    const dr = Math.max(1e-8, Math.abs(r) * 1e-6);
    const f2 = tvmEquation(r + dr, nperVal, pmtVal, pvVal, fvVal, type);
    const df = (f2 - f) / dr;
    if (!Number.isFinite(df) || Math.abs(df) < 1e-15) break;
    const next = r - f / df;
    if (!Number.isFinite(next) || next <= -0.999999 || next > 100) break;
    if (Math.abs(next - r) < 1e-12) return next;
    r = next;
  }

  // Bisection fallback across progressive brackets
  const brackets: Array<[number, number]> = [
    [-0.5, 0.5],
    [-0.99, 1.0],
    [0, 5.0],
    [0, 20.0],
  ];

  for (const [loInit, hiInit] of brackets) {
    let lo = loInit;
    let hi = hiInit;
    let fLo = tvmEquation(lo, nperVal, pmtVal, pvVal, fvVal, type);
    let fHi = tvmEquation(hi, nperVal, pmtVal, pvVal, fvVal, type);
    if (!Number.isFinite(fLo) || !Number.isFinite(fHi)) continue;
    if (Math.abs(fLo) < eps) return lo;
    if (Math.abs(fHi) < eps) return hi;
    if (fLo * fHi > 0) {
      // Sample grid inside bracket to locate a sign change
      let found = false;
      const steps = 60;
      let prevX = lo;
      let prevF = fLo;
      for (let s = 1; s <= steps; s++) {
        const x = lo + ((hi - lo) * s) / steps;
        const fx = tvmEquation(x, nperVal, pmtVal, pvVal, fvVal, type);
        if (Number.isFinite(fx) && Math.abs(fx) < eps) return x;
        if (Number.isFinite(fx) && prevF * fx < 0) {
          lo = prevX;
          hi = x;
          fLo = prevF;
          fHi = fx;
          found = true;
          break;
        }
        prevX = x;
        prevF = fx;
      }
      if (!found) continue;
    }
    for (let i = 0; i < 120; i++) {
      const mid = (lo + hi) / 2;
      const fMid = tvmEquation(mid, nperVal, pmtVal, pvVal, fvVal, type);
      if (!Number.isFinite(fMid)) break;
      if (Math.abs(fMid) < eps || Math.abs(hi - lo) < 1e-12) return mid;
      if (fLo * fMid < 0) {
        hi = mid;
        fHi = fMid;
      } else {
        lo = mid;
        fLo = fMid;
      }
    }
    return (lo + hi) / 2;
  }

  return null;
}

export function effectiveAnnualRate(nominalRate: number, compoundingPerYear: number): number | null {
  if (!valid(nominalRate, compoundingPerYear) || compoundingPerYear <= 0) return null;
  return Math.pow(1 + nominalRate / compoundingPerYear, compoundingPerYear) - 1;
}

export function periodicRateFromNominal(
  nominalAnnualRate: number,
  compoundingPerYear: number,
  paymentsPerYear: number
): number | null {
  if (!valid(nominalAnnualRate, compoundingPerYear, paymentsPerYear) || compoundingPerYear <= 0 || paymentsPerYear <= 0) {
    return null;
  }
  if (Math.abs(nominalAnnualRate) < 1e-12) return 0;
  return Math.pow(1 + nominalAnnualRate / compoundingPerYear, compoundingPerYear / paymentsPerYear) - 1;
}
