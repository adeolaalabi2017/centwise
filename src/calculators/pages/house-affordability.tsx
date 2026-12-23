import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { pv } from '../../lib/finance/tvm';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function HouseAffordabilityCalc() {
  const [s, set, , reset] = useStringUrlState({
    income: '120000',
    monthlyDebt: '500',
    downPayment: '60000',
    rate: '6.5',
    years: '30',
    taxRate: '1.1',
    insurance: '1500',
    hoa: '0',
  });

  const res = useMemo(() => {
    const inc = parseNum(s.income);
    const debt = parseNum(s.monthlyDebt) ?? 0;
    const down = parseNum(s.downPayment) ?? 0;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    const taxPct = (parseNum(s.taxRate) ?? 1.1) / 100;
    const insYr = parseNum(s.insurance) ?? 0;
    const hoa = parseNum(s.hoa) ?? 0;
    if (!inc || inc <= 0 || rate === null || !years || years <= 0) return null;

    const monthlyGross = inc / 12;
    const frontCap = monthlyGross * 0.28;
    const backCap = monthlyGross * 0.36 - debt;
    const maxHousing = Math.max(0, Math.min(frontCap, backCap));
    const fixedCosts = insYr / 12 + hoa;
    const mr = rate / 100 / 12;
    const n = Math.round(years * 12);

    // Solve for price P where P&I(P - down) + P * taxPct / 12 + fixedCosts = maxHousing
    const pFactor = pv(mr, n, -1) ?? 0;
    const available = maxHousing - fixedCosts;
    if (available <= 0 || pFactor <= 0) return null;
    const maxPrice = (available + down / pFactor) / (1 / pFactor + taxPct / 12);
    const loan = Math.max(0, maxPrice - down);
    const monthlyPi = loan / pFactor;
    const monthlyTax = (maxPrice * taxPct) / 12;
    return { maxPrice, loan, maxHousing, monthlyPi, monthlyTax, monthlyIns: insYr / 12, frontCap, backCap };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Annual gross income" name="income" value={s.income} onChange={(v) => set('income', v)} />
            <CurrencyField label="Monthly debt payments" name="monthlyDebt" value={s.monthlyDebt} onChange={(v) => set('monthlyDebt', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Down payment cash" name="downPayment" value={s.downPayment} onChange={(v) => set('downPayment', v)} />
            <PercentField label="Mortgage rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="Loan term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
            <PercentField label="Property tax rate / yr" name="taxRate" value={s.taxRate} onChange={(v) => set('taxRate', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Home insurance / yr" name="insurance" value={s.insurance} onChange={(v) => set('insurance', v)} />
            <CurrencyField label="HOA / mo" name="hoa" value={s.hoa} onChange={(v) => set('hoa', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Estimated affordable home price"
              value={formatCurrency(res.maxPrice, true)}
              sub={`Max total monthly housing payment: ${formatCurrency(res.maxHousing)} (28/36 rule)`}
            />
            <MetricsGrid
              items={[
                { label: 'Max loan amount', value: formatCurrency(res.loan, true) },
                { label: 'Principal & interest', value: formatCurrency(res.monthlyPi) },
                { label: 'Property tax / mo', value: formatCurrency(res.monthlyTax) },
                { label: '28% front-end cap', value: formatCurrency(res.frontCap) },
                { label: '36% back-end cap', value: formatCurrency(res.backCap) },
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
