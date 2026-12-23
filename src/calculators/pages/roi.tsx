import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { roi } from '../../lib/finance/cashflow';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RoiCalc() {
  const [s, set, , reset] = useStringUrlState({
    invested: '10000',
    returned: '16500',
    years: '4',
  });

  const res = useMemo(() => {
    const inv = parseNum(s.invested);
    const ret = parseNum(s.returned);
    const y = parseNum(s.years);
    if (inv === null || ret === null) return null;
    return roi(inv, ret, y !== null && y > 0 ? y : undefined);
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Amount invested" name="invested" value={s.invested} onChange={(v) => set('invested', v)} />
            <CurrencyField label="Amount returned" name="returned" value={s.returned} onChange={(v) => set('returned', v)} />
          </FieldRow>
          <NumberField label="Investment length (optional)" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Return on Investment (ROI)" value={formatPercent(res.roi, 2)} sub={`Net gain: ${formatCurrency(res.gain)}`} />
            <MetricsGrid
              items={[
                { label: 'Investment gain / loss', value: formatCurrency(res.gain) },
                { label: 'Annualized ROI (CAGR)', value: res.annualizedRoi !== null ? formatPercent(res.annualizedRoi, 2) : '—' },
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
