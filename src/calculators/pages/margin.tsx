import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { marginFromCostRevenue } from '../../lib/finance/misc';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function MarginCalc() {
  const [s, set, , reset] = useStringUrlState({
    cost: '60',
    revenue: '100',
  });

  const res = useMemo(() => {
    const cost = parseNum(s.cost);
    const rev = parseNum(s.revenue);
    if (cost === null || rev === null) return null;
    return marginFromCostRevenue(cost, rev);
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <FieldRow>
          <CurrencyField label="Cost" name="cost" value={s.cost} onChange={(v) => set('cost', v)} />
          <CurrencyField label="Revenue (selling price)" name="revenue" value={s.revenue} onChange={(v) => set('revenue', v)} />
        </FieldRow>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Gross profit margin" value={formatPercent(res.margin, 2)} sub={`Markup: ${formatPercent(res.markup, 2)} · Gross profit: ${formatCurrency(res.profit)}`} />
            <MetricsGrid
              items={[
                { label: 'Gross profit', value: formatCurrency(res.profit) },
                { label: 'Margin (profit / revenue)', value: formatPercent(res.margin, 2) },
                { label: 'Markup (profit / cost)', value: formatPercent(res.markup, 2) },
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
