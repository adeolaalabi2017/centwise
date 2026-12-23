import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { calculateMarriageTax2026 } from '../../lib/finance/tax/engine';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function MarriageTaxCalc() {
  const [s, set, , reset] = useStringUrlState({
    income1: '100000',
    income2: '75000',
  });

  const res = useMemo(() => {
    const i1 = parseNum(s.income1);
    const i2 = parseNum(s.income2);
    if (i1 === null || i2 === null || i1 < 0 || i2 < 0) return null;
    return calculateMarriageTax2026(i1, i2);
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <FieldRow>
          <CurrencyField label="Partner 1 annual income" name="income1" value={s.income1} onChange={(v) => set('income1', v)} />
          <CurrencyField label="Partner 2 annual income" name="income2" value={s.income2} onChange={(v) => set('income2', v)} />
        </FieldRow>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label={res.difference > 0 ? 'Estimated marriage penalty' : res.difference < 0 ? 'Estimated marriage bonus' : 'No tax difference'}
              value={formatCurrency(Math.abs(res.difference))}
              sub="2026 federal income tax using standard deductions"
            />
            <MetricsGrid
              items={[
                { label: 'Partner 1 (Single)', value: formatCurrency(res.single1.federalTax) },
                { label: 'Partner 2 (Single)', value: formatCurrency(res.single2.federalTax) },
                { label: 'Combined filing Single', value: formatCurrency(res.combinedSingleFedTax) },
                { label: 'Married Filing Jointly', value: formatCurrency(res.marriedJoint.federalTax) },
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
