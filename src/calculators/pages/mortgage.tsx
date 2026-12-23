import { useMemo, useState } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, DownPaymentField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown, LineChart, StackedAreaChart } from '../../components/Chart';
import { ScheduleTable } from '../../components/ScheduleTable';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function MortgageCalc() {
  const [s, set, patch, reset] = useStringUrlState({
    price: '375000',
    down: '75000',
    downMode: 'dollar',
    rate: '6.5',
    years: '30',
    tax: '3600',
    insurance: '1500',
    hoa: '0',
    pmi: '0.5',
    extra: '0',
  });
  const [mode, setMode] = useState<'yearly' | 'monthly'>('yearly');

  const downMode = s.downMode === 'percent' ? 'percent' : 'dollar';
  const parsedPrice = parseNum(s.price);

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const rawDown = parseNum(s.down) ?? 0;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    const taxYr = parseNum(s.tax) ?? 0;
    const insYr = parseNum(s.insurance) ?? 0;
    const hoa = parseNum(s.hoa) ?? 0;
    const pmiRate = (parseNum(s.pmi) ?? 0) / 100;
    const extra = parseNum(s.extra) ?? 0;
    if (price === null || rate === null || years === null || price <= 0 || rate < 0 || years <= 0) return null;
    const down = downMode === 'percent' ? price * (Math.max(0, rawDown) / 100) : Math.max(0, rawDown);
    const loan = Math.max(0, price - down);
    if (loan <= 0) return null;
    const sched = schedule({ principal: loan, annualRate: rate / 100, months: Math.round(years * 12), extraMonthly: Math.max(0, extra) });
    if (!sched) return null;
    const ltv = loan / price;
    const monthlyTax = taxYr / 12;
    const monthlyIns = insYr / 12;
    const monthlyPmi = ltv > 0.8 ? (loan * pmiRate) / 12 : 0;
    const pmiMonths = ltv > 0.8 ? sched.rows.filter((r) => r.beginningBalance > price * 0.8).length : 0;
    const totalMonthly = sched.monthlyPayment + monthlyTax + monthlyIns + hoa + monthlyPmi;
    return { loan, down, ltv, monthlyTax, monthlyIns, hoa, monthlyPmi, pmiMonths, totalMonthly, sched };
  }, [s, downMode]);

  const rows = useMemo(() => {
    if (!res) return [];
    if (mode === 'yearly') {
      return res.sched.yearlyRows.map((r) => ({
        period: `Year ${r.year}`,
        payment: formatCurrency(r.payment),
        principal: formatCurrency(r.principal),
        interest: formatCurrency(r.interest),
        balance: formatCurrency(r.endingBalance),
      }));
    }
    return res.sched.rows.map((r) => ({
      period: `${r.month} (${r.dateLabel})`,
      payment: formatCurrency(r.payment),
      principal: formatCurrency(r.principal),
      interest: formatCurrency(r.interest),
      balance: formatCurrency(r.endingBalance),
    }));
  }, [res, mode]);

  const xYears = useMemo(() => (res ? res.sched.yearlyRows.map((r) => r.year) : []), [res]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField
            label="Home price"
            name="price"
            value={s.price}
            slider={{ min: 50000, max: 2000000, step: 5000 }}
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
            <PercentField
              label="Interest rate"
              name="rate"
              value={s.rate}
              slider={{ min: 1, max: 12, step: 0.125 }}
              onChange={(v) => set('rate', v)}
            />
            <NumberField
              label="Loan term"
              name="years"
              suffix="yr"
              value={s.years}
              slider={{ min: 5, max: 40, step: 1 }}
              onChange={(v) => set('years', v)}
            />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Property tax / yr" name="tax" value={s.tax} onChange={(v) => set('tax', v)} />
            <CurrencyField label="Home insurance / yr" name="insurance" value={s.insurance} onChange={(v) => set('insurance', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="HOA / mo" name="hoa" value={s.hoa} onChange={(v) => set('hoa', v)} />
            <PercentField label="PMI rate (if LTV > 80%)" name="pmi" value={s.pmi} onChange={(v) => set('pmi', v)} />
          </FieldRow>
          <CurrencyField label="Extra monthly principal" name="extra" value={s.extra} onChange={(v) => set('extra', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Total monthly payment"
              value={formatCurrency(res.totalMonthly)}
              sub={`P&I: ${formatCurrency(res.sched.monthlyPayment)} · Loan: ${formatCurrency(res.loan)} · Payoff: ${formatMonths(res.sched.actualMonths)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Principal & interest', value: formatCurrency(res.sched.monthlyPayment) },
                { label: 'Property tax / mo', value: formatCurrency(res.monthlyTax) },
                { label: 'Home insurance / mo', value: formatCurrency(res.monthlyIns) },
                { label: 'Total interest paid', value: formatCurrency(res.sched.totalInterest) },
                ...(res.monthlyPmi > 0 ? [{ label: `PMI / mo (${res.pmiMonths} mo)`, value: formatCurrency(res.monthlyPmi) }] : []),
                ...(res.hoa > 0 ? [{ label: 'HOA / mo', value: formatCurrency(res.hoa) }] : []),
              ]}
            />
            <BarBreakdown
              title="Monthly payment breakdown"
              items={[
                { label: 'Principal & interest', value: res.sched.monthlyPayment, display: formatCurrency(res.sched.monthlyPayment) },
                { label: 'Property tax', value: res.monthlyTax, display: formatCurrency(res.monthlyTax) },
                { label: 'Home insurance', value: res.monthlyIns, display: formatCurrency(res.monthlyIns) },
                { label: 'PMI', value: res.monthlyPmi, display: formatCurrency(res.monthlyPmi) },
                { label: 'HOA', value: res.hoa, display: formatCurrency(res.hoa) },
              ]}
            />
            <StackedAreaChart
              title="Cumulative principal vs interest paid"
              xLabels={xYears}
              series={[
                { label: 'Cumulative principal', values: res.sched.yearlyRows.map((r) => r.totalPrincipal) },
                { label: 'Cumulative interest', values: res.sched.yearlyRows.map((r) => r.totalInterest) },
              ]}
            />
            <LineChart
              title="Remaining mortgage balance"
              xLabels={xYears}
              series={[{ label: 'Remaining balance', values: res.sched.yearlyRows.map((r) => r.endingBalance) }]}
            />
            <ScheduleTable
              title="Amortization schedule"
              csvFilename="mortgage-schedule.csv"
              toggleMode={{ mode, onChange: setMode }}
              columns={[
                { key: 'period', label: mode === 'yearly' ? 'Year' : 'Month' },
                { key: 'payment', label: 'Payment' },
                { key: 'principal', label: 'Principal' },
                { key: 'interest', label: 'Interest' },
                { key: 'balance', label: 'Balance' },
              ]}
              rows={rows}
            />
          </>
        ) : (
          <EmptyState />
        )
      }
    />
  );
}
