export interface BondInput {
  faceValue: number;
  couponRate: number; // annual decimal e.g. 0.05
  yearsToMaturity: number;
  frequency?: 1 | 2 | 4; // payments per year, default 2 (semi-annual)
}

export function bondPrice(input: BondInput & { ytm: number }): number | null {
  const { faceValue, couponRate, yearsToMaturity, ytm, frequency = 2 } = input;
  if (
    !Number.isFinite(faceValue) ||
    faceValue <= 0 ||
    !Number.isFinite(couponRate) ||
    couponRate < 0 ||
    !Number.isFinite(yearsToMaturity) ||
    yearsToMaturity <= 0 ||
    !Number.isFinite(ytm) ||
    ytm <= -1
  ) {
    return null;
  }
  const n = Math.round(yearsToMaturity * frequency);
  if (n < 1) return null;
  const c = (faceValue * couponRate) / frequency;
  const r = ytm / frequency;
  if (Math.abs(r) < 1e-12) {
    return c * n + faceValue;
  }
  const pvCoupons = c * ((1 - Math.pow(1 + r, -n)) / r);
  const pvFace = faceValue / Math.pow(1 + r, n);
  return pvCoupons + pvFace;
}

export function bondYtm(input: BondInput & { price: number }): number | null {
  const { faceValue, couponRate, yearsToMaturity, price, frequency = 2 } = input;
  if (
    !Number.isFinite(price) ||
    price <= 0 ||
    !Number.isFinite(faceValue) ||
    faceValue <= 0 ||
    !Number.isFinite(couponRate) ||
    couponRate < 0 ||
    !Number.isFinite(yearsToMaturity) ||
    yearsToMaturity <= 0
  ) {
    return null;
  }

  let lo = -0.5;
  let hi = 2.0;
  const f = (y: number) => {
    const p = bondPrice({ faceValue, couponRate, yearsToMaturity, frequency, ytm: y });
    return p === null ? NaN : p - price;
  };
  let fLo = f(lo);
  let fHi = f(hi);
  if (!Number.isFinite(fLo) || !Number.isFinite(fHi) || fLo * fHi > 0) return null;

  for (let i = 0; i < 120; i++) {
    const mid = (lo + hi) / 2;
    const fMid = f(mid);
    if (!Number.isFinite(fMid)) return null;
    if (Math.abs(fMid) < 1e-9 || Math.abs(hi - lo) < 1e-11) return mid;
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

export function bondCurrentYield(faceValue: number, couponRate: number, marketPrice: number): number | null {
  if (!Number.isFinite(faceValue) || faceValue <= 0 || !Number.isFinite(couponRate) || couponRate < 0 || !Number.isFinite(marketPrice) || marketPrice <= 0) {
    return null;
  }
  return (faceValue * couponRate) / marketPrice;
}

export function bondAccruedInterest30360(
  faceValue: number,
  couponRate: number,
  daysSinceLastCoupon: number,
  frequency: 1 | 2 | 4 = 2
): number | null {
  if (!Number.isFinite(faceValue) || faceValue <= 0 || !Number.isFinite(couponRate) || couponRate < 0 || !Number.isFinite(daysSinceLastCoupon) || daysSinceLastCoupon < 0) {
    return null;
  }
  const periodDays = 360 / frequency;
  const coupon = (faceValue * couponRate) / frequency;
  return coupon * (Math.min(daysSinceLastCoupon, periodDays) / periodDays);
}
