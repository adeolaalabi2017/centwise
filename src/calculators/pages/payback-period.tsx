import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, PercentField, TextAreaField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { paybackPeriod } from '../../lib/finance/cashflow';
import { formatCurrency, formatNumber, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function PaybackPeriodCalc() {
  const [s, set, , reset] = useStringUrlState({
    initial: '100000',
    discountRate: '8.0',
    cashflows: '30000, 35000, 40000, 45000, 50000',
  });

  const res = useMemo(() => {
    const initial = parseNum(s.initial);
    const rate = (parseNum(s.discountRate) ?? 0) / 100;
    const flows = s.cashflows
      .split(/[\s,;]+/)
      .map((x) => parseFloat(x.replace(/[$,]/g, '')))
      .filter((x) => Number.isFinite(x));
    if (!initial || flows.length === 0) return null;
    return paybackPeriod(initial, flows, Math.max(0, rate));
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Initial investment" name="initial" value={s.initial} onChange={(v) => set('initial', v)} />
          <PercentField label="Discount rate (for discounted payback)" name="discountRate" value={s.discountRate} onChange={(v) => set('discountRate', v)} />
          <TextAreaField
            label="Annual cash inflows ($)"
            name="cashflows"
            value={s.cashflows}
            onChange={(v) => set('cashflows', v)}
            help="Comma- or line-separated inflows for Year 1, Year 2, etc."
          />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Simple payback period"
              value={res.simple !== null ? `${formatNumber(res.simple, 2)} yr` : 'Not recovered'}
              sub={`Discounted payback: ${res.discounted !== null ? `${formatNumber(res.discounted, 2)} yr` : 'Not recovered'}`}
            />
            <MetricsGrid
              items={[
                { label: 'Ending cumulative cash flow', value: formatCurrency(res.cumulative[res.cumulative.length - 1]) },
                { label: 'Ending discounted cash flow', value: formatCurrency(res.discountedCumulative[res.discountedCumulative.length - 1]) },
              ]}
            />
            {res.cumulative.length >= 2 && (
              <LineChart
                title="Cumulative cash flow"
                xLabels={res.cumulative.map((_, i) => i + 1)}
                series={[
                  { label: 'Simple cumulative', values: res.cumulative },
                  { label: 'Discounted cumulative', values: res.discountedCumulative },
                ]}
              />
            )}
          </>
        ) : (
          <EmptyState />
        )
      }
    />
  );
}
