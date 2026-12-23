import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CheckboxField, CurrencyField, FieldRow, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown } from '../../components/Chart';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

function getFhaAnnualMipRate(baseLoan: number, termYears: number, ltv: number): number {
  const highCost = baseLoan > 726200;
  if (termYears <= 15) {
    if (!highCost) return ltv <= 0.9 ? 0.0015 : 0.004;
    if (ltv <= 0.78) return 0.0015;
    if (ltv <= 0.9) return 0.004;
    return 0.0065;
  }
  if (!highCost) return ltv <= 0.95 ? 0.005 : 0.0055;
  return ltv <= 0.95 ? 0.007 : 0.0075;
}

export default function FhaLoanCalc() {
  const [s, set, , reset] = useStringUrlState({
    price: '350000',
    downPct: '3.5',
    rate: '6.25',
    years: '30',
    tax: '3500',
    insurance: '1400',
    financeUfmip: '1',
  });

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const downPct = (parseNum(s.downPct) ?? 0) / 100;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    const taxYr = parseNum(s.tax) ?? 0;
    const insYr = parseNum(s.insurance) ?? 0;
    if (!price || rate === null || !years || downPct < 0 || downPct >= 1) return null;
    const downPayment = price * downPct;
    const baseLoan = price - downPayment;
    const ltv = baseLoan / price;
    const ufmip = baseLoan * 0.0175;
    const totalLoan = s.financeUfmip === '1' ? baseLoan + ufmip : baseLoan;
    const annualMipRate = getFhaAnnualMipRate(baseLoan, years, ltv);
    const monthlyMip = (baseLoan * annualMipRate) / 12;
    const mipDuration = downPct >= 0.1 ? '11 years' : `Full ${years}-year term`;
    const sched = schedule({ principal: totalLoan, annualRate: rate / 100, months: Math.round(years * 12) });
    if (!sched) return null;
    const monthlyTax = taxYr / 12;
    const monthlyIns = insYr / 12;
    const totalMonthly = sched.monthlyPayment + monthlyMip + monthlyTax + monthlyIns;
    return { downPayment, baseLoan, ufmip, totalLoan, annualMipRate, monthlyMip, mipDuration, monthlyTax, monthlyIns, totalMonthly, sched };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Home price" name="price" value={s.price} onChange={(v) => set('price', v)} />
            <PercentField label="Down payment" name="downPct" value={s.downPct} onChange={(v) => set('downPct', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <SelectField
              label="Loan term"
              name="years"
              value={s.years}
              onChange={(v) => set('years', v)}
              options={[
                { value: '30', label: '30 years' },
                { value: '15', label: '15 years' },
              ]}
            />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Property tax / yr" name="tax" value={s.tax} onChange={(v) => set('tax', v)} />
            <CurrencyField label="Home insurance / yr" name="insurance" value={s.insurance} onChange={(v) => set('insurance', v)} />
          </FieldRow>
          <CheckboxField
            label="Finance 1.75% upfront MIP into loan"
            name="financeUfmip"
            checked={s.financeUfmip === '1'}
            onChange={(c) => set('financeUfmip', c ? '1' : '0')}
          />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Total monthly FHA payment"
              value={formatCurrency(res.totalMonthly)}
              sub={`UFMIP (1.75%): ${formatCurrency(res.ufmip)} · Annual MIP: ${formatPercent(res.annualMipRate, 2)} (${res.mipDuration})`}
            />
            <MetricsGrid
              items={[
                { label: 'Principal & interest', value: formatCurrency(res.sched.monthlyPayment) },
                { label: 'Monthly MIP', value: formatCurrency(res.monthlyMip) },
                { label: 'Down payment', value: formatCurrency(res.downPayment) },
                { label: 'Total financed loan', value: formatCurrency(res.totalLoan) },
                { label: 'Total interest', value: formatCurrency(res.sched.totalInterest) },
              ]}
            />
            <BarBreakdown
              title="Monthly payment breakdown"
              items={[
                { label: 'Principal & interest', value: res.sched.monthlyPayment, display: formatCurrency(res.sched.monthlyPayment) },
                { label: 'FHA MIP', value: res.monthlyMip, display: formatCurrency(res.monthlyMip) },
                { label: 'Property tax', value: res.monthlyTax, display: formatCurrency(res.monthlyTax) },
                { label: 'Home insurance', value: res.monthlyIns, display: formatCurrency(res.monthlyIns) },
              ]}
            />
          </>
        ) : (
          <EmptyState />
        )
      }
    />
  );
}
