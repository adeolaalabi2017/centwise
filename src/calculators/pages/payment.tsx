import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { nper, pmt } from '../../lib/finance/tvm';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function PaymentCalc() {
  const [s, set, , reset] = useStringUrlState({
    mode: 'payment',
    amount: '20000',
    rate: '6.5',
    years: '5',
    monthly: '400',
  });

  const res = useMemo(() => {
    const amount = parseNum(s.amount);
    const rate = parseNum(s.rate);
    if (!amount || rate === null || amount <= 0 || rate < 0) return null;
    const mr = rate / 100 / 12;
    if (s.mode === 'payment') {
      const years = parseNum(s.years);
      if (!years || years <= 0) return null;
      const n = Math.round(years * 12);
      const p = pmt(mr, n, -amount);
      if (p === null) return null;
      return { primaryLabel: 'Monthly payment', primaryValue: formatCurrency(p), months: n, totalPaid: p * n, totalInterest: p * n - amount };
    } else {
      const m = parseNum(s.monthly);
      if (!m || m <= 0) return null;
      const n = nper(mr, -m, amount);
      if (n === null) return null;
      return { primaryLabel: 'Time to pay off', primaryValue: formatMonths(n), months: n, totalPaid: m * n, totalInterest: m * n - amount };
    }
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <SelectField
            label="Solve for"
            name="mode"
            value={s.mode}
            onChange={(v) => set('mode', v)}
            options={[
              { value: 'payment', label: 'Monthly payment' },
              { value: 'term', label: 'Loan term' },
            ]}
          />
          <CurrencyField label="Loan amount" name="amount" value={s.amount} onChange={(v) => set('amount', v)} />
          <FieldRow>
            <PercentField label="Annual interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            {s.mode === 'payment' ? (
              <NumberField label="Loan term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
            ) : (
              <CurrencyField label="Monthly payment" name="monthly" value={s.monthly} onChange={(v) => set('monthly', v)} />
            )}
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label={res.primaryLabel} value={res.primaryValue} />
            <MetricsGrid
              items={[
                { label: 'Number of payments', value: String(Math.ceil(res.months)) },
                { label: 'Total interest', value: formatCurrency(res.totalInterest) },
                { label: 'Total repaid', value: formatCurrency(res.totalPaid) },
              ]}
            />
          </>
        ) : (
          <EmptyState message="Enter valid values (monthly payment must exceed monthly interest)." />
        )
      }
    />
  );
}
