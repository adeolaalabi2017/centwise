import { useMemo, useState } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown, LineChart } from '../../components/Chart';
import { ScheduleTable } from '../../components/ScheduleTable';
import { schedule, apr } from '../../lib/finance/amortize';
import { formatCurrency, formatMonths, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export interface SimpleLoanProps {
  defaultAmount?: string;
  defaultRate?: string;
  defaultYears?: string;
  defaultExtra?: string;
  defaultFeePct?: string;
  showExtra?: boolean;
  showFee?: boolean;
  csvName?: string;
}

export function SimpleLoanTemplate({
  defaultAmount = '25000',
  defaultRate = '7.5',
  defaultYears = '5',
  defaultExtra = '0',
  defaultFeePct = '0',
  showExtra = true,
  showFee = false,
  csvName = 'loan-schedule.csv',
}: SimpleLoanProps) {
  const [s, set, , reset] = useStringUrlState({
    amount: defaultAmount,
    rate: defaultRate,
    years: defaultYears,
    extra: defaultExtra,
    fee: defaultFeePct,
  });
  const [mode, setMode] = useState<'yearly' | 'monthly'>('yearly');

  const res = useMemo(() => {
    const p = parseNum(s.amount);
    const r = parseNum(s.rate);
    const y = parseNum(s.years);
    const ex = parseNum(s.extra) ?? 0;
    const feePct = parseNum(s.fee) ?? 0;
    if (p === null || r === null || y === null || p <= 0 || r < 0 || y <= 0) return null;
    const months = Math.round(y * 12);
    const sched = schedule({ principal: p, annualRate: r / 100, months, extraMonthly: Math.max(0, ex) });
    if (!sched) return null;
    const base = ex > 0 ? schedule({ principal: p, annualRate: r / 100, months }) : sched;
    const feeAmt = Math.max(0, p * (Math.max(0, feePct) / 100));
    const trueApr = feeAmt > 0 && feeAmt < p ? apr(p, feeAmt, r / 100, months) : r / 100;
    return {
      sched,
      base,
      feeAmt,
      trueApr,
      monthsSaved: base ? Math.max(0, base.actualMonths - sched.actualMonths) : 0,
      interestSaved: base ? Math.max(0, base.totalInterest - sched.totalInterest) : 0,
      principal: p,
    };
  }, [s]);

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

  const xLabels = useMemo(() => (res ? res.sched.yearlyRows.map((r) => r.year) : []), [res]);
  const balanceSeries = useMemo(
    () => (res ? [{ label: 'Remaining balance', values: res.sched.yearlyRows.map((r) => r.endingBalance) }] : []),
    [res]
  );

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Loan amount" name="amount" value={s.amount} onChange={(v) => set('amount', v)} />
          <FieldRow>
            <PercentField label="Annual interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Loan term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
          {showExtra && (
            <CurrencyField label="Extra monthly payment" name="extra" value={s.extra} onChange={(v) => set('extra', v)} />
          )}
          {showFee && (
            <PercentField label="Origination fee" name="fee" value={s.fee} onChange={(v) => set('fee', v)} />
          )}
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Monthly payment"
              value={formatCurrency(res.sched.monthlyPayment)}
              sub={`Payoff in ${formatMonths(res.sched.actualMonths)} (${res.sched.payoffDateLabel})`}
            />
            <MetricsGrid
              items={[
                { label: 'Total principal', value: formatCurrency(res.principal) },
                { label: 'Total interest', value: formatCurrency(res.sched.totalInterest) },
                { label: 'Total payments', value: formatCurrency(res.sched.totalPayment) },
                ...(showFee && res.feeAmt > 0
                  ? [
                      { label: 'Origination fee', value: formatCurrency(res.feeAmt) },
                      { label: 'Effective APR', value: formatPercent(res.trueApr, 3) },
                    ]
                  : []),
                ...(res.monthsSaved > 0
                  ? [
                      { label: 'Time saved', value: formatMonths(res.monthsSaved) },
                      { label: 'Interest saved', value: formatCurrency(res.interestSaved) },
                    ]
                  : []),
              ]}
            />
            <BarBreakdown
              title="Payment breakdown"
              items={[
                { label: 'Principal', value: res.principal, display: formatCurrency(res.principal) },
                { label: 'Interest', value: res.sched.totalInterest, display: formatCurrency(res.sched.totalInterest) },
              ]}
            />
            <LineChart title="Balance over time" xLabels={xLabels} series={balanceSeries} />
            <ScheduleTable
              title="Amortization schedule"
              csvFilename={csvName}
              toggleMode={{ mode, onChange: setMode }}
              columns={[
                { key: 'period', label: mode === 'yearly' ? 'Year' : 'Month' },
                { key: 'payment', label: 'Payment' },
                { key: 'principal', label: 'Principal' },
                { key: 'interest', label: 'Interest' },
                { key: 'balance', label: 'Ending balance' },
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
