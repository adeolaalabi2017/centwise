import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { rate } from '../../lib/finance/tvm';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function InterestRateCalc() {
  const [s, set, , reset] = useStringUrlState({
    amount: '8000',
    payment: '200',
    months: '48',
  });

  const res = useMemo(() => {
    const amount = parseNum(s.amount);
    const payment = parseNum(s.payment);
    const months = parseNum(s.months);
    if (!amount || !payment || !months || amount <= 0 || payment <= 0 || months < 1) return null;
    const mr = rate(months, -payment, amount);
    if (mr === null) return null;
    const totalPaid = payment * months;
    return { annualRate: mr * 12, monthlyRate: mr, totalPaid, totalInterest: totalPaid - amount };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Loan amount" name="amount" value={s.amount} onChange={(v) => set('amount', v)} />
          <FieldRow>
            <CurrencyField label="Monthly payment" name="payment" value={s.payment} onChange={(v) => set('payment', v)} />
            <NumberField label="Term" name="months" suffix="mo" value={s.months} onChange={(v) => set('months', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Annual interest rate" value={formatPercent(res.annualRate, 3)} sub={`Monthly rate: ${formatPercent(res.monthlyRate, 4)}`} />
            <MetricsGrid
              items={[
                { label: 'Total repaid', value: formatCurrency(res.totalPaid) },
                { label: 'Total interest', value: formatCurrency(res.totalInterest) },
              ]}
            />
          </>
        ) : (
          <EmptyState message="Enter valid loan amount, payment, and term." />
        )
      }
    />
  );
}
