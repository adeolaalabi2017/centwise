import { describe, expect, it } from 'vitest';
import { pv, fv, pmt, nper, rate, effectiveAnnualRate } from '../../src/lib/finance/tvm';
import { schedule, payoffWithExtra, apr } from '../../src/lib/finance/amortize';
import { project } from '../../src/lib/finance/growth';
import { npv, irr, paybackPeriod, roi, cagr, averageReturn } from '../../src/lib/finance/cashflow';
import { bondPrice, bondYtm, bondCurrentYield } from '../../src/lib/finance/bond';
import { multiDebtPayoff, creditCardMinPayoff } from '../../src/lib/finance/debt';
import { calc401k, calcRmd, calcSocialSecurity, comparePensionLumpSum, calcEmployerMatch, calc401kRothVsTraditional, electiveDeferralLimit2027 } from '../../src/lib/finance/retirement';
import { calculateTax, calculateMarriageTax, calculateEstateTax } from '../../src/lib/finance/tax/engine';
import {
  discount,
  marginFromCostRevenue,
  salesTaxForward,
  salesTaxReverse,
  depreciationSchedule,
  inflationHistorical,
  inflationForward,
  budget503020,
} from '../../src/lib/finance/misc';

describe('tvm', () => {
  it('matches Excel PMT(0.05/12, 360, 200000) = -1073.64', () => {
    expect(pmt(0.05 / 12, 360, 200000)).toBeCloseTo(-1073.64, 2);
  });

  it('matches Excel FV(0.06/12, 120, -200, 0) ≈ 32775.87', () => {
    expect(fv(0.06 / 12, 120, -200, 0)).toBeCloseTo(32775.87, 2);
  });

  it('matches Excel RATE(48, -200, 8000) ≈ 0.007701', () => {
    expect(rate(48, -200, 8000)).toBeCloseTo(0.007701, 5);
  });

  it('computes PV and NPER accurately and handles rate=0', () => {
    expect(pv(0.05 / 12, 360, -1073.643246)).toBeCloseTo(200000, 1);
    expect(pmt(0, 12, 1200)).toBeCloseTo(-100, 6);
    expect(fv(0, 10, -100, -500)).toBeCloseTo(1500, 6);
    expect(pv(0, 10, -100)).toBeCloseTo(1000, 6);
    expect(nper(0, -100, 1000)).toBeCloseTo(10, 6);
    expect(nper(0.05 / 12, -1073.643246, 200000)).toBeCloseTo(360, 1);
    expect(rate(10, -100, 1000)).toBeCloseTo(0, 8);
    expect(effectiveAnnualRate(0.06, 12)).toBeCloseTo(0.0616778, 6);
  });

  it('returns null for invalid inputs', () => {
    expect(pmt(0.05, 0, 1000)).toBeNull();
    expect(pv(0.05, -5, -100)).toBeNull();
    expect(nper(0, 0, 1000)).toBeNull();
    expect(pmt(NaN, 12, 1000)).toBeNull();
  });
});

describe('amortize', () => {
  it('computes 300k at 6.5% for 30y P&I = 1896.20 and zeros balance', () => {
    const res = schedule({ principal: 300000, annualRate: 0.065, months: 360 });
    expect(res).not.toBeNull();
    expect(res!.monthlyPayment).toBeCloseTo(1896.20, 2);
    expect(res!.actualMonths).toBe(360);
    expect(res!.rows[res!.rows.length - 1].endingBalance).toBe(0);
    expect(res!.rows[res!.rows.length - 1].totalPrincipal).toBeCloseTo(300000, 2);
  });

  it('handles 0% rate and term 1', () => {
    const zero = schedule({ principal: 12000, annualRate: 0, months: 12 });
    expect(zero!.monthlyPayment).toBeCloseTo(1000, 2);
    expect(zero!.totalInterest).toBe(0);
    const one = schedule({ principal: 1000, annualRate: 0.12, months: 1 });
    expect(one!.monthlyPayment).toBeCloseTo(1010, 2);
    expect(one!.rows[0].endingBalance).toBe(0);
  });

  it('saves months and interest with extra monthly payment', () => {
    const cmp = payoffWithExtra({ principal: 300000, annualRate: 0.065, months: 360, extraMonthly: 200 });
    expect(cmp).not.toBeNull();
    expect(cmp!.monthsSaved).toBeGreaterThan(50);
    expect(cmp!.interestSaved).toBeGreaterThan(50000);
  });

  it('calculates APR including fees', () => {
    const a = apr(200000, 4000, 0.06, 360);
    expect(a).not.toBeNull();
    expect(a!).toBeGreaterThan(0.06);
    expect(a!).toBeLessThan(0.065);
    expect(apr(200000, 0, 0.06, 360)).toBeCloseTo(0.06, 6);
  });

  it('returns null on invalid principal or term', () => {
    expect(schedule({ principal: 0, annualRate: 0.05, months: 12 })).toBeNull();
    expect(schedule({ principal: -100, annualRate: 0.05, months: 12 })).toBeNull();
    expect(schedule({ principal: 1000, annualRate: 0.05, months: 0 })).toBeNull();
  });
});

describe('growth', () => {
  it('matches 10000 at 5% monthly for 10y ≈ 16470.09', () => {
    const res = project({
      initial: 10000,
      contribution: 0,
      annualRate: 0.05,
      compounding: 'monthly',
      years: 10,
    });
    expect(res).not.toBeNull();
    expect(res!.endBalance).toBeCloseTo(16470.09, 2);
  });

  it('supports continuous compounding and inflation', () => {
    const res = project({
      initial: 1000,
      contribution: 0,
      annualRate: 0.05,
      compounding: 'continuous',
      years: 10,
      inflation: 0.02,
    });
    expect(res!.endBalance).toBeCloseTo(1000 * Math.exp(0.5), 2);
    expect(res!.realEndBalance).toBeLessThan(res!.endBalance);
  });
});

describe('cashflow', () => {
  it('matches IRR([-100, 39, 59, 55, 20]) ≈ 0.2809', () => {
    expect(irr([-100, 39, 59, 55, 20])).toBeCloseTo(0.2809, 3);
  });

  it('returns null for IRR with no sign change', () => {
    expect(irr([100, 20, 30])).toBeNull();
    expect(irr([-100, -20, -30])).toBeNull();
  });

  it('computes NPV, payback, ROI, CAGR, and average return', () => {
    expect(npv(0.1, [-100, 60, 60])).toBeCloseTo(4.132, 2);
    const pb3 = paybackPeriod(1000, [400, 400, 400], 0.1);
    expect(pb3!.simple).toBeCloseTo(2.5, 4);
    expect(pb3!.discounted).toBeNull();
    const pb4 = paybackPeriod(1000, [400, 400, 400, 400], 0.1);
    expect(pb4!.discounted!).toBeGreaterThan(2.5);
    expect(pb4!.discounted!).toBeLessThan(3.1);
    expect(roi(1000, 1500, 2)!.roi).toBeCloseTo(0.5, 6);
    expect(cagr(100, 200, 10)).toBeCloseTo(0.07177, 4);
    const avg = averageReturn([0.1, -0.1]);
    expect(avg!.arithmetic).toBeCloseTo(0, 6);
    expect(avg!.geometric).toBeLessThan(0);
  });
});

describe('bond', () => {
  it('prices par bond at face value and round-trips YTM', () => {
    expect(bondPrice({ faceValue: 1000, couponRate: 0.05, yearsToMaturity: 10, ytm: 0.05 })).toBeCloseTo(1000, 4);
    const p = bondPrice({ faceValue: 1000, couponRate: 0.05, yearsToMaturity: 10, ytm: 0.06 })!;
    expect(p).toBeLessThan(1000);
    expect(bondYtm({ faceValue: 1000, couponRate: 0.05, yearsToMaturity: 10, price: p })).toBeCloseTo(0.06, 5);
    expect(bondCurrentYield(1000, 0.05, 800)).toBeCloseTo(0.0625, 5);
  });
});

describe('debt', () => {
  it('avalanche pays less or equal interest than snowball', () => {
    const debts = [
      { name: 'Card A', balance: 5000, annualRate: 0.22, minPayment: 120 },
      { name: 'Card B', balance: 2000, annualRate: 0.12, minPayment: 60 },
      { name: 'Loan C', balance: 8000, annualRate: 0.08, minPayment: 200 },
    ];
    const av = multiDebtPayoff(debts, 200, 'avalanche')!;
    const sb = multiDebtPayoff(debts, 200, 'snowball')!;
    expect(av.totalInterest).toBeLessThanOrEqual(sb.totalInterest);
    expect(av.order).toHaveLength(3);
  });

  it('computes credit card minimum payment payoff', () => {
    const res = creditCardMinPayoff(3000, 0.18, 0.02, 25, 100);
    expect(res).not.toBeNull();
    expect(res!.months).toBeGreaterThan(30);
    expect(res!.months).toBeLessThan(60);
  });
});

describe('retirement', () => {
  it('computes 401k growth with match and limits', () => {
    const res = calc401k({
      currentAge: 30,
      retireAge: 65,
      currentBalance: 50000,
      salary: 100000,
      contributionPct: 0.1,
      employerMatchPct: 0.5,
      employerMatchCapPct: 0.06,
      salaryGrowth: 0.02,
      annualReturn: 0.07,
      inflation: 0.025,
    });
    expect(res).not.toBeNull();
    expect(res!.endBalance).toBeGreaterThan(1_000_000);
  });

  it('computes RMD using IRS Uniform Lifetime Table', () => {
    expect(calcRmd(500000, 73)!.divisor).toBe(26.5);
    expect(calcRmd(500000, 73)!.rmd).toBeCloseTo(500000 / 26.5, 2);
  });

  it('computes Social Security PIA with 2027 bend points and early/late adjustments', () => {
    const fra = calcSocialSecurity({ aime: 5000, claimAge: 67 })!;
    // 0.9 * 1340 + 0.32 * (5000 - 1340) = 1206.00 + 1171.20 = 2377.20
    expect(fra.pia).toBeCloseTo(2377.20, 2);
    expect(fra.monthlyBenefit).toBeCloseTo(2377.20, 2);
    const early = calcSocialSecurity({ aime: 5000, claimAge: 62 })!;
    expect(early.adjustmentFactor).toBeCloseTo(0.7, 4);
    const late = calcSocialSecurity({ aime: 5000, claimAge: 70 })!;
    expect(late.adjustmentFactor).toBeCloseTo(1.24, 4);
  });

  it('compares pension lump sum vs annuity PV', () => {
    const cmp = comparePensionLumpSum(400000, 2000, 25, 0.05)!;
    expect(cmp.winner).toBe('lump-sum');
  });

  it('uses 2027 elective deferral limits by age', () => {
    expect(electiveDeferralLimit2027(40)).toBe(25500);
    expect(electiveDeferralLimit2027(52)).toBe(34000); // 25,500 + 8,500 catch-up
    expect(electiveDeferralLimit2027(61)).toBe(37250); // 25,500 + 11,750 super catch-up
    expect(electiveDeferralLimit2027(64)).toBe(34000);
  });

  it('computes employer match with the simple formula and reports match left on the table', () => {
    const res = calcEmployerMatch({
      currentAge: 40,
      retireAge: 45,
      salary: 100000,
      contribPct: 0.03, // below the 6% match cap
      formula: { type: 'simple', rate: 0.5, capPct: 0.06 },
      salaryGrowth: 0,
      annualReturn: 0,
    })!;
    // 50% of 3% of salary = 1,500; full-cap match would be 3,000
    expect(res.annualMatch).toBeCloseTo(1500, 2);
    expect(res.leftOnTable).toBeCloseTo(1500, 2);
    expect(res.rows).toHaveLength(5);
  });

  it('computes tiered match: 100% of first 3% plus 50% of next 2%', () => {
    const res = calcEmployerMatch({
      currentAge: 40,
      retireAge: 41,
      salary: 100000,
      contribPct: 0.06,
      formula: { type: 'tiered', tier1Rate: 1, tier1CapPct: 0.03, tier2Rate: 0.5, tier2CapPct: 0.02 },
      salaryGrowth: 0,
      annualReturn: 0,
    })!;
    // 3% + 50% of 2% = 4% of salary
    expect(res.annualMatch).toBeCloseTo(4000, 2);
  });

  it('computes flat non-elective contribution independent of deferral', () => {
    const res = calcEmployerMatch({
      currentAge: 40,
      retireAge: 41,
      salary: 100000,
      contribPct: 0,
      formula: { type: 'flat', pct: 0.03 },
      salaryGrowth: 0,
      annualReturn: 0,
    })!;
    expect(res.annualMatch).toBeCloseTo(3000, 2);
    expect(res.leftOnTable).toBe(0);
  });

  it('caps match at the 2027 section 415(c) annual additions limit', () => {
    const res = calcEmployerMatch({
      currentAge: 40,
      retireAge: 41,
      salary: 2000000,
      contribPct: 0.3, // deferral capped at 25,500; matched pct = min(30%, 20%) = 20%
      formula: { type: 'simple', rate: 1, capPct: 0.2 }, // match base capped at 375,000 × 20% = 75,000
      salaryGrowth: 0,
      annualReturn: 0,
    })!;
    // 415(c) 75,000 − deferral 25,500 = 49,500 max match
    expect(res.annualMatch).toBeCloseTo(49500, 2);
  });

  it('compares Roth vs Traditional 401(k) on equal take-home pay', () => {
    const res = calc401kRothVsTraditional({
      currentAge: 40,
      retireAge: 50,
      currentTradBalance: 0,
      currentRothBalance: 0,
      salary: 100000,
      rothPct: 0.1,
      curTaxRate: 0.22,
      retireTaxRate: 0.22,
      matchRate: 0,
      matchCapPct: 0,
      salaryGrowth: 0,
      annualReturn: 0,
    })!;
    // Roth defers 10,000/yr; Traditional defers 10,000/(1−0.22) = 12,820.51/yr
    expect(res.rows[0].rothEnd).toBeCloseTo(10000, 2);
    expect(res.rows[0].tradEnd).toBeCloseTo(12820.51, 2);
    // At equal retirement rate = current rate, after-tax values tie exactly
    expect(res.tradAfterTax).toBeCloseTo(res.rothEnd, 2);
    expect(res.winner).toBe('tie');
  });

  it('favors Traditional when the retirement tax rate is lower and Roth when higher', () => {
    const base = {
      currentAge: 40,
      retireAge: 50,
      currentTradBalance: 0,
      currentRothBalance: 0,
      salary: 100000,
      rothPct: 0.1,
      curTaxRate: 0.22,
      matchRate: 0,
      matchCapPct: 0,
      salaryGrowth: 0,
      annualReturn: 0.07,
    };
    const lowRetireTax = calc401kRothVsTraditional({ ...base, retireTaxRate: 0.12 })!;
    const highRetireTax = calc401kRothVsTraditional({ ...base, retireTaxRate: 0.32 })!;
    expect(lowRetireTax.winner).toBe('Traditional 401(k)');
    expect(highRetireTax.winner).toBe('Roth 401(k)');
  });

  it('adds the always-pre-tax employer match to both designs', () => {
    const res = calc401kRothVsTraditional({
      currentAge: 40,
      retireAge: 41,
      currentTradBalance: 0,
      currentRothBalance: 0,
      salary: 100000,
      rothPct: 0.1,
      curTaxRate: 0.22,
      retireTaxRate: 0.22,
      matchRate: 0.5,
      matchCapPct: 0.06,
      salaryGrowth: 0,
      annualReturn: 0,
    })!;
    // Match = 6% cap × 10% deferral (capped) → 3% of salary = 3,000, pre-tax (Traditional side)
    expect(res.rows[0].tradEnd).toBeCloseTo(12820.51 + 3000, 2);
    expect(res.totalMatch).toBeCloseTo(3000, 2);
  });

  it('returns null for invalid inputs', () => {
    expect(calcEmployerMatch({ currentAge: 65, retireAge: 65, salary: 50000, contribPct: 0.06, formula: { type: 'simple', rate: 0.5, capPct: 0.06 }, salaryGrowth: 0, annualReturn: 0 })).toBeNull();
    expect(calc401kRothVsTraditional({ currentAge: 40, retireAge: 30, currentTradBalance: 0, currentRothBalance: 0, salary: 100000, rothPct: 0.1, curTaxRate: 0.22, retireTaxRate: 0.22, matchRate: 0, matchCapPct: 0, salaryGrowth: 0, annualReturn: 0 })).toBeNull();
    expect(calc401kRothVsTraditional({ currentAge: 40, retireAge: 65, currentTradBalance: 0, currentRothBalance: 0, salary: 100000, rothPct: 0.1, curTaxRate: 1, retireTaxRate: 0.22, matchRate: 0, matchCapPct: 0, salaryGrowth: 0, annualReturn: 0 })).toBeNull();
  });
});

describe('tax 2027', () => {
  it('matches hand calculation for single filer earning $100,000 gross', () => {
    const res = calculateTax({ grossIncome: 100000, filingStatus: 'single' })!;
    // Taxable = 100,000 - 16,600 = 83,400
    // 10% of 12,800 = 1,280
    // 12% of (52,025 - 12,800) = 12% of 39,225 = 4,707
    // 22% of (83,400 - 52,025) = 22% of 31,375 = 6,902.50
    // Total federal tax = 1,280 + 4,707 + 6,902.50 = 12,889.50
    expect(res.taxableIncome).toBe(83400);
    expect(res.federalTax).toBeCloseTo(12889.5, 2);
    expect(res.marginalRate).toBe(0.22);
    expect(res.socialSecurityTax).toBeCloseTo(6200, 2);
    expect(res.medicareTax).toBeCloseTo(1450, 2);
  });

  it('caps Social Security tax at $192,300 wage base', () => {
    const res = calculateTax({ grossIncome: 250000, filingStatus: 'single' })!;
    expect(res.socialSecurityTax).toBeCloseTo(192300 * 0.062, 2);
    expect(res.additionalMedicareTax).toBeCloseTo(50000 * 0.009, 2);
  });

  it('computes marriage penalty/bonus and estate tax 2027', () => {
    const m = calculateMarriageTax(100000, 0)!;
    expect(m.difference).toBeLessThan(0); // marriage bonus for single-earner
    const e0 = calculateEstateTax({ grossEstate: 10_000_000 })!;
    expect(e0.estateTax).toBe(0);
    const e1 = calculateEstateTax({ grossEstate: 20_000_000 })!;
    expect(e1.estateTax).toBeCloseTo(4_520_000 * 0.4, 2);
  });
});

describe('misc', () => {
  it('computes discount, margin, sales tax, depreciation, inflation, and budget', () => {
    expect(discount(100, 0.25)!.finalPrice).toBe(75);
    expect(marginFromCostRevenue(60, 100)!.margin).toBeCloseTo(0.4, 5);
    expect(salesTaxForward(100, 0.08)!.afterTax).toBeCloseTo(108, 5);
    expect(salesTaxReverse(108, 0.08)!.beforeTax).toBeCloseTo(100, 5);
    const dep = depreciationSchedule(10000, 2000, 4, 'sl')!;
    expect(dep[0].depreciation).toBe(2000);
    expect(dep[3].endingBook).toBe(2000);
    expect(inflationHistorical(100, 2020, 2025)!.adjustedAmount).toBeCloseTo(124.39, 1);
    expect(inflationForward(100, 0.03, 10)!.futureCost).toBeCloseTo(134.39, 1);
    expect(budget503020(5000)!.needs).toBe(2500);
  });
});
