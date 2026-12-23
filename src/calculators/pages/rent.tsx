import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RentCalc() {
  const [s, set, , reset] = useStringUrlState({
    annualIncome: '84000',
    monthlyDebt: '400',
  });

  const res = useMemo(() => {
    const inc = parseNum(s.annualIncome);
    const debt = Math.max(0, parseNum(s.monthlyDebt) ?? 0);
    if (!inc || inc <= 0) return null;
    const monthlyGross = inc / 12;
    const rule30 = monthlyGross * 0.3;
    const conservative25 = monthlyGross * 0.25;
    const dti36Max = Math.max(0, monthlyGross * 0.36 - debt);
    return { monthlyGross, rule30, conservative25, dti36Max };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <FieldRow>
          <CurrencyField label="Annual gross income" name="annualIncome" value={s.annualIncome} onChange={(v) => set('annualIncome', v)} />
          <CurrencyField label="Monthly debt payments" name="monthlyDebt" value={s.monthlyDebt} onChange={(v) => set('monthlyDebt', v)} />
        </FieldRow>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Recommended max rent (30% rule)" value={formatCurrency(res.rule30, true)} sub={`Monthly gross income: ${formatCurrency(res.monthlyGross, true)}`} />
            <MetricsGrid
              items={[
                { label: 'Conservative (25% rule)', value: formatCurrency(res.conservative25, true) },
                { label: 'Debt-adjusted cap (36% DTI)', value: formatCurrency(res.dti36Max, true) },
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
