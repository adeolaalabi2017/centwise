import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function DownPaymentCalc() {
  const [s, set, , reset] = useStringUrlState({
    price: '400000',
    downPct: '20',
    closingPct: '3.0',
    rate: '6.5',
    years: '30',
  });

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const downPct = (parseNum(s.downPct) ?? 0) / 100;
    const closingPct = (parseNum(s.closingPct) ?? 0) / 100;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    if (!price || rate === null || !years || downPct < 0 || downPct >= 1) return null;
    const down = price * downPct;
    const closing = price * closingPct;
    const totalCash = down + closing;
    const loan = price - down;
    const ltv = loan / price;
    const sched = schedule({ principal: loan, annualRate: rate / 100, months: Math.round(years * 12) });
    if (!sched) return null;
    return { down, closing, totalCash, loan, ltv, sched };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Home price" name="price" value={s.price} onChange={(v) => set('price', v)} />
            <PercentField label="Down payment %" name="downPct" value={s.downPct} onChange={(v) => set('downPct', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Closing costs %" name="closingPct" value={s.closingPct} onChange={(v) => set('closingPct', v)} />
            <PercentField label="Mortgage rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
          </FieldRow>
          <NumberField label="Loan term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Total cash needed at closing" value={formatCurrency(res.totalCash, true)} sub={`Down payment: ${formatCurrency(res.down, true)} + closing costs: ${formatCurrency(res.closing, true)}`} />
            <MetricsGrid
              items={[
                { label: 'Loan amount', value: formatCurrency(res.loan, true) },
                { label: 'Loan-to-Value (LTV)', value: formatPercent(res.ltv, 1) },
                { label: 'Monthly P&I', value: formatCurrency(res.sched.monthlyPayment) },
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
