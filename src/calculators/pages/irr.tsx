import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { PercentField, TextAreaField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { irr, npv } from '../../lib/finance/cashflow';
import { formatCurrency, formatPercent } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function IrrCalc() {
  const [s, set, , reset] = useStringUrlState({
    cashflows: '-100000, 39000, 59000, 55000, 20000',
    discountRate: '10',
  });

  const res = useMemo(() => {
    const flows = s.cashflows
      .split(/[\s,;]+/)
      .map((x) => parseFloat(x.replace(/[$,]/g, '')))
      .filter((x) => Number.isFinite(x));
    if (flows.length < 2) return null;
    const rateVal = irr(flows);
    const disc = parseFloat(s.discountRate);
    const npvVal = Number.isFinite(disc) ? npv(disc / 100, flows) : null;
    const sum = flows.reduce((a, b) => a + b, 0);
    return { rateVal, npvVal, sum, count: flows.length };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <TextAreaField
            label="Cash flows (period 0, 1, 2, …)"
            name="cashflows"
            value={s.cashflows}
            onChange={(v) => set('cashflows', v)}
            help="Use negative numbers for outflows (initial investment) and positive for inflows."
            rows={4}
          />
          <PercentField label="Discount rate (for NPV)" name="discountRate" value={s.discountRate} onChange={(v) => set('discountRate', v)} />
        </>
      }
      results={
        res && res.rateVal !== null ? (
          <>
            <PrimaryResult label="Internal Rate of Return (IRR)" value={formatPercent(res.rateVal, 2)} sub={`Across ${res.count} periods`} />
            <MetricsGrid
              items={[
                { label: `NPV @ ${s.discountRate}%`, value: res.npvVal !== null ? formatCurrency(res.npvVal) : '—' },
                { label: 'Net undiscounted cash flow', value: formatCurrency(res.sum) },
              ]}
            />
          </>
        ) : (
          <EmptyState message="Enter cash flows with at least one negative and one positive value." />
        )
      }
    />
  );
}
