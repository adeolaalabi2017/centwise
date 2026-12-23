import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, DownPaymentField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown, StackedAreaChart } from '../../components/Chart';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function AutoLoanCalc() {
  const [s, set, patch, reset] = useStringUrlState({
    price: '35000',
    down: '5000',
    downMode: 'dollar',
    trade: '4000',
    owedOnTrade: '0',
    tax: '6.5',
    fees: '600',
    rate: '6.9',
    months: '60',
  });

  const downMode = s.downMode === 'percent' ? 'percent' : 'dollar';
  const parsedPrice = parseNum(s.price);

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const rawDown = parseNum(s.down) ?? 0;
    const trade = parseNum(s.trade) ?? 0;
    const owed = parseNum(s.owedOnTrade) ?? 0;
    const taxRate = (parseNum(s.tax) ?? 0) / 100;
    const fees = parseNum(s.fees) ?? 0;
    const rate = parseNum(s.rate);
    const months = parseNum(s.months);
    if (price === null || rate === null || months === null || price <= 0 || rate < 0 || months < 1) return null;
    const down = downMode === 'percent' ? price * (Math.max(0, rawDown) / 100) : Math.max(0, rawDown);
    const taxable = Math.max(0, price - trade);
    const salesTax = taxable * Math.max(0, taxRate);
    const financed = Math.max(0, price - down - trade + owed + salesTax + fees);
    if (financed <= 0) return null;
    const sched = schedule({ principal: financed, annualRate: rate / 100, months: Math.round(months) });
    if (!sched) return null;
    const totalCost = down + Math.max(0, trade - owed) + sched.totalPayment;
    return { financed, salesTax, totalCost, sched };
  }, [s, downMode]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField
            label="Vehicle price"
            name="price"
            value={s.price}
            slider={{ min: 5000, max: 150000, step: 500 }}
            onChange={(v) => set('price', v)}
          />
          <DownPaymentField
            name="down"
            price={parsedPrice}
            value={s.down}
            mode={downMode}
            onValueChange={(v) => set('down', v)}
            onModeChange={(nextMode, converted) => patch({ downMode: nextMode, down: converted })}
          />
          <FieldRow>
            <CurrencyField label="Trade-in value" name="trade" value={s.trade} onChange={(v) => set('trade', v)} />
            <CurrencyField label="Amount owed on trade" name="owedOnTrade" value={s.owedOnTrade} onChange={(v) => set('owedOnTrade', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Sales tax" name="tax" value={s.tax} onChange={(v) => set('tax', v)} />
            <CurrencyField label="Title / dealer fees" name="fees" value={s.fees} onChange={(v) => set('fees', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField
              label="Interest rate (APR)"
              name="rate"
              value={s.rate}
              slider={{ min: 0, max: 20, step: 0.1 }}
              onChange={(v) => set('rate', v)}
            />
            <NumberField
              label="Loan term"
              name="months"
              suffix="mo"
              value={s.months}
              slider={{ min: 12, max: 84, step: 6 }}
              onChange={(v) => set('months', v)}
            />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Monthly payment" value={formatCurrency(res.sched.monthlyPayment)} sub={`Loan term: ${formatMonths(res.sched.actualMonths)}`} />
            <MetricsGrid
              items={[
                { label: 'Amount financed', value: formatCurrency(res.financed) },
                { label: 'Sales tax', value: formatCurrency(res.salesTax) },
                { label: 'Total interest', value: formatCurrency(res.sched.totalInterest) },
                { label: 'Total vehicle cost', value: formatCurrency(res.totalCost) },
              ]}
            />
            <BarBreakdown
              title="Loan cost breakdown"
              items={[
                { label: 'Principal financed', value: res.financed, display: formatCurrency(res.financed) },
                { label: 'Total interest', value: res.sched.totalInterest, display: formatCurrency(res.sched.totalInterest) },
              ]}
            />
            {res.sched.yearlyRows.length >= 2 && (
              <StackedAreaChart
                title="Cumulative principal vs interest paid"
                xLabels={res.sched.yearlyRows.map((r) => r.year)}
                series={[
                  { label: 'Cumulative principal', values: res.sched.yearlyRows.map((r) => r.totalPrincipal) },
                  { label: 'Cumulative interest', values: res.sched.yearlyRows.map((r) => r.totalInterest) },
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
