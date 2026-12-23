import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { comparePensionLumpSum } from '../../lib/finance/retirement';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function PensionCalc() {
  const [s, set, , reset] = useStringUrlState({
    lumpSum: '400000',
    monthlyPension: '2400',
    years: '25',
    discountRate: '5.5',
    cola: '0',
  });

  const res = useMemo(() => {
    const lump = parseNum(s.lumpSum);
    const monthly = parseNum(s.monthlyPension);
    const years = parseNum(s.years);
    const rate = parseNum(s.discountRate);
    const cola = (parseNum(s.cola) ?? 0) / 100;
    if (lump === null || monthly === null || !years || rate === null) return null;
    return comparePensionLumpSum(lump, monthly, years, rate / 100, cola);
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Lump sum offer" name="lumpSum" value={s.lumpSum} onChange={(v) => set('lumpSum', v)} />
            <CurrencyField label="Monthly pension payment" name="monthlyPension" value={s.monthlyPension} onChange={(v) => set('monthlyPension', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="Expected years in retirement" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
            <PercentField label="Investment return / discount rate" name="discountRate" value={s.discountRate} onChange={(v) => set('discountRate', v)} />
          </FieldRow>
          <PercentField label="Annual COLA adjustment" name="cola" value={s.cola} onChange={(v) => set('cola', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Higher present value"
              value={res.winner === 'lump-sum' ? 'Lump Sum Offer' : res.winner === 'annuity' ? 'Monthly Pension' : 'Equal Value'}
              sub={`Present value advantage: ${formatCurrency(res.difference)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Lump sum offer', value: formatCurrency(parseNum(s.lumpSum) ?? 0) },
                { label: 'Present value of annuity', value: formatCurrency(res.annuityPv) },
                { label: 'Annual pension income', value: formatCurrency((parseNum(s.monthlyPension) ?? 0) * 12) },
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
