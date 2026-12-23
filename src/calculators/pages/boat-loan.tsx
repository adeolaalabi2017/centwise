import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown } from '../../components/Chart';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function BoatLoanCalc() {
  const [s, set, , reset] = useStringUrlState({
    price: '45000',
    down: '9000',
    trade: '0',
    tax: '6.5',
    fees: '500',
    rate: '7.5',
    years: '10',
  });

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const down = parseNum(s.down) ?? 0;
    const trade = parseNum(s.trade) ?? 0;
    const taxRate = (parseNum(s.tax) ?? 0) / 100;
    const fees = parseNum(s.fees) ?? 0;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    if (price === null || rate === null || years === null || price <= 0 || rate < 0 || years <= 0) return null;
    const salesTax = Math.max(0, price - trade) * Math.max(0, taxRate);
    const financed = Math.max(0, price - down - trade + salesTax + fees);
    if (financed <= 0) return null;
    const sched = schedule({ principal: financed, annualRate: rate / 100, months: Math.round(years * 12) });
    if (!sched) return null;
    return { financed, salesTax, fees, down, sched };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Boat price" name="price" value={s.price} onChange={(v) => set('price', v)} />
          <FieldRow>
            <CurrencyField label="Down payment" name="down" value={s.down} onChange={(v) => set('down', v)} />
            <CurrencyField label="Trade-in value" name="trade" value={s.trade} onChange={(v) => set('trade', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Sales tax" name="tax" value={s.tax} onChange={(v) => set('tax', v)} />
            <CurrencyField label="Fees / registration" name="fees" value={s.fees} onChange={(v) => set('fees', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Loan term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Monthly payment" value={formatCurrency(res.sched.monthlyPayment)} sub={`Payoff in ${formatMonths(res.sched.actualMonths)}`} />
            <MetricsGrid
              items={[
                { label: 'Amount financed', value: formatCurrency(res.financed) },
                { label: 'Sales tax', value: formatCurrency(res.salesTax) },
                { label: 'Total interest', value: formatCurrency(res.sched.totalInterest) },
                { label: 'Total loan payments', value: formatCurrency(res.sched.totalPayment) },
              ]}
            />
            <BarBreakdown
              title="Cost breakdown"
              items={[
                { label: 'Principal financed', value: res.financed, display: formatCurrency(res.financed) },
                { label: 'Total interest', value: res.sched.totalInterest, display: formatCurrency(res.sched.totalInterest) },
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
