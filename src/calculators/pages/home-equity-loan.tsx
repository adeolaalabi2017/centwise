import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function HomeEquityLoanCalc() {
  const [s, set, , reset] = useStringUrlState({
    homeValue: '450000',
    mortgageBalance: '250000',
    loanAmount: '60000',
    rate: '8.0',
    years: '15',
  });

  const res = useMemo(() => {
    const hv = parseNum(s.homeValue);
    const bal = parseNum(s.mortgageBalance) ?? 0;
    const loan = parseNum(s.loanAmount);
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    if (!hv || !loan || rate === null || !years || hv <= 0 || loan <= 0 || years <= 0) return null;
    const sched = schedule({ principal: loan, annualRate: rate / 100, months: Math.round(years * 12) });
    if (!sched) return null;
    const cltv = (bal + loan) / hv;
    const maxAt80 = Math.max(0, hv * 0.8 - bal);
    const maxAt85 = Math.max(0, hv * 0.85 - bal);
    return { cltv, maxAt80, maxAt85, sched };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Current home value" name="homeValue" value={s.homeValue} onChange={(v) => set('homeValue', v)} />
            <CurrencyField label="Existing mortgage balance" name="mortgageBalance" value={s.mortgageBalance} onChange={(v) => set('mortgageBalance', v)} />
          </FieldRow>
          <CurrencyField label="Home equity loan amount" name="loanAmount" value={s.loanAmount} onChange={(v) => set('loanAmount', v)} />
          <FieldRow>
            <PercentField label="Fixed APR" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Loan term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Monthly payment"
              value={formatCurrency(res.sched.monthlyPayment)}
              sub={`Combined LTV (CLTV): ${formatPercent(res.cltv, 1)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Total interest', value: formatCurrency(res.sched.totalInterest) },
                { label: 'Total repayment', value: formatCurrency(res.sched.totalPayment) },
                { label: 'Max borrowable @ 80% CLTV', value: formatCurrency(res.maxAt80) },
                { label: 'Max borrowable @ 85% CLTV', value: formatCurrency(res.maxAt85) },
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
