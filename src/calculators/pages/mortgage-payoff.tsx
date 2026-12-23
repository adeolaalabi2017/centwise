import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CheckboxField, CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { payoffWithExtra } from '../../lib/finance/amortize';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function MortgagePayoffCalc() {
  const [s, set, , reset] = useStringUrlState({
    balance: '300000',
    rate: '6.5',
    years: '25',
    extraMonthly: '200',
    extraYearly: '0',
    extraOnce: '0',
    onceMonth: '1',
    biweekly: '0',
  });

  const res = useMemo(() => {
    const balance = parseNum(s.balance);
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    if (balance === null || rate === null || years === null || balance <= 0 || rate < 0 || years <= 0) return null;
    const extraOnceAmt = parseNum(s.extraOnce) ?? 0;
    const onceMonth = Math.max(1, Math.round(parseNum(s.onceMonth) ?? 1));
    return payoffWithExtra({
      principal: balance,
      annualRate: rate / 100,
      months: Math.round(years * 12),
      extraMonthly: parseNum(s.extraMonthly) ?? 0,
      extraYearly: parseNum(s.extraYearly) ?? 0,
      extraOnce: extraOnceAmt > 0 ? [{ month: onceMonth, amount: extraOnceAmt }] : [],
      biweekly: s.biweekly === '1',
    });
  }, [s]);

  const chartData = useMemo(() => {
    if (!res) return null;
    const len = res.baseline.yearlyRows.length;
    const x = Array.from({ length: len }, (_, i) => i + 1);
    const base = res.baseline.yearlyRows.map((r) => r.endingBalance);
    const accel = x.map((_, i) => res.accelerated.yearlyRows[i]?.endingBalance ?? 0);
    return { x, base, accel };
  }, [res]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Current loan balance" name="balance" value={s.balance} onChange={(v) => set('balance', v)} />
          <FieldRow>
            <PercentField label="Interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Remaining term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Extra monthly" name="extraMonthly" value={s.extraMonthly} onChange={(v) => set('extraMonthly', v)} />
            <CurrencyField label="Extra yearly" name="extraYearly" value={s.extraYearly} onChange={(v) => set('extraYearly', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="One-time extra" name="extraOnce" value={s.extraOnce} onChange={(v) => set('extraOnce', v)} />
            <NumberField label="At payment #" name="onceMonth" value={s.onceMonth} onChange={(v) => set('onceMonth', v)} />
          </FieldRow>
          <CheckboxField
            label="Biweekly equivalent (13 payments / yr)"
            name="biweekly"
            checked={s.biweekly === '1'}
            onChange={(c) => set('biweekly', c ? '1' : '0')}
          />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Total interest saved"
              value={formatCurrency(res.interestSaved)}
              sub={`Time saved: ${formatMonths(res.monthsSaved)} · New payoff: ${res.accelerated.payoffDateLabel}`}
            />
            <MetricsGrid
              items={[
                { label: 'Base monthly P&I', value: formatCurrency(res.baseline.monthlyPayment) },
                { label: 'Baseline payoff', value: formatMonths(res.baseline.actualMonths) },
                { label: 'Accelerated payoff', value: formatMonths(res.accelerated.actualMonths) },
                { label: 'Baseline interest', value: formatCurrency(res.baseline.totalInterest) },
                { label: 'New interest', value: formatCurrency(res.accelerated.totalInterest) },
                { label: 'Total extra paid', value: formatCurrency(res.accelerated.totalExtra) },
              ]}
            />
            {chartData && (
              <LineChart
                title="Baseline vs accelerated balance"
                xLabels={chartData.x}
                series={[
                  { label: 'Baseline balance', values: chartData.base },
                  { label: 'With extra payments', values: chartData.accel },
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
