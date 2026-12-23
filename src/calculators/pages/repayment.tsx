import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { nper } from '../../lib/finance/tvm';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RepaymentCalc() {
  const [s, set, , reset] = useStringUrlState({
    balance: '12000',
    rate: '14.9',
    payment: '350',
  });

  const res = useMemo(() => {
    const balance = parseNum(s.balance);
    const rate = parseNum(s.rate);
    const payment = parseNum(s.payment);
    if (!balance || rate === null || !payment || balance <= 0 || rate < 0 || payment <= 0) return null;
    const months = nper(rate / 100 / 12, -payment, balance);
    if (months === null) return null;
    const totalPaid = months * payment;
    return { months, totalPaid, totalInterest: totalPaid - balance };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Loan balance" name="balance" value={s.balance} onChange={(v) => set('balance', v)} />
          <FieldRow>
            <PercentField label="Annual interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <CurrencyField label="Monthly payment" name="payment" value={s.payment} onChange={(v) => set('payment', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Payoff time" value={formatMonths(res.months)} sub={`${Math.ceil(res.months)} monthly payments`} />
            <MetricsGrid
              items={[
                { label: 'Total interest', value: formatCurrency(res.totalInterest) },
                { label: 'Total paid', value: formatCurrency(res.totalPaid) },
              ]}
            />
          </>
        ) : (
          <EmptyState message="Payment must be high enough to cover monthly interest." />
        )
      }
    />
  );
}
