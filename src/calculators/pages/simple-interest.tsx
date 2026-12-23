import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown } from '../../components/Chart';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function SimpleInterestCalc() {
  const [s, set, , reset] = useStringUrlState({
    principal: '10000',
    rate: '5.0',
    years: '5',
  });

  const res = useMemo(() => {
    const p = parseNum(s.principal);
    const r = parseNum(s.rate);
    const y = parseNum(s.years);
    if (p === null || r === null || y === null || p < 0 || r < 0 || y < 0) return null;
    const interest = p * (r / 100) * y;
    return { principal: p, interest, endBalance: p + interest, perYear: y > 0 ? interest / y : 0 };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Principal" name="principal" value={s.principal} onChange={(v) => set('principal', v)} />
          <FieldRow>
            <PercentField label="Annual interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Ending balance" value={formatCurrency(res.endBalance)} sub={`Simple interest earned: ${formatCurrency(res.interest)}`} />
            <MetricsGrid
              items={[
                { label: 'Principal', value: formatCurrency(res.principal) },
                { label: 'Total interest', value: formatCurrency(res.interest) },
                { label: 'Interest per year', value: formatCurrency(res.perYear) },
              ]}
            />
            <BarBreakdown
              title="Balance composition"
              items={[
                { label: 'Principal', value: res.principal, display: formatCurrency(res.principal) },
                { label: 'Simple interest', value: res.interest, display: formatCurrency(res.interest) },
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
