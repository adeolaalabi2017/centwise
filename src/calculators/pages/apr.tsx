import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { apr, schedule } from '../../lib/finance/amortize';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function AprCalc() {
  const [s, set, , reset] = useStringUrlState({
    amount: '300000',
    rate: '6.25',
    years: '30',
    fees: '5500',
  });

  const res = useMemo(() => {
    const amount = parseNum(s.amount);
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    const fees = parseNum(s.fees) ?? 0;
    if (!amount || rate === null || !years || amount <= 0 || rate < 0 || years <= 0 || fees < 0 || fees >= amount) return null;
    const months = Math.round(years * 12);
    const realApr = apr(amount, fees, rate / 100, months);
    const sched = schedule({ principal: amount, annualRate: rate / 100, months });
    if (realApr === null || !sched) return null;
    return { realApr, sched, fees, netProceeds: amount - fees, rateSpread: realApr - rate / 100 };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Loan amount" name="amount" value={s.amount} onChange={(v) => set('amount', v)} />
          <FieldRow>
            <PercentField label="Nominal interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Loan term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
          <CurrencyField label="Loan fees / points / closing costs" name="fees" value={s.fees} onChange={(v) => set('fees', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Effective APR" value={formatPercent(res.realApr, 3)} sub={`+${formatPercent(res.rateSpread, 3)} above nominal rate`} />
            <MetricsGrid
              items={[
                { label: 'Monthly payment', value: formatCurrency(res.sched.monthlyPayment) },
                { label: 'Net proceeds', value: formatCurrency(res.netProceeds) },
                { label: 'Total fees', value: formatCurrency(res.fees) },
                { label: 'Total interest', value: formatCurrency(res.sched.totalInterest) },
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
