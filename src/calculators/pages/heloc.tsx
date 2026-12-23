import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function HelocCalc() {
  const [s, set, , reset] = useStringUrlState({
    drawAmount: '50000',
    rate: '8.5',
    drawYears: '10',
    repayYears: '20',
  });

  const res = useMemo(() => {
    const amount = parseNum(s.drawAmount);
    const rate = parseNum(s.rate);
    const drawY = parseNum(s.drawYears);
    const repayY = parseNum(s.repayYears);
    if (!amount || rate === null || !drawY || !repayY || amount <= 0 || rate < 0 || repayY <= 0) return null;
    const drawMonthly = (amount * (rate / 100)) / 12;
    const drawTotalInterest = drawMonthly * drawY * 12;
    const repaySched = schedule({ principal: amount, annualRate: rate / 100, months: Math.round(repayY * 12) });
    if (!repaySched) return null;
    return {
      drawMonthly,
      drawTotalInterest,
      repayMonthly: repaySched.monthlyPayment,
      repayTotalInterest: repaySched.totalInterest,
      totalInterest: drawTotalInterest + repaySched.totalInterest,
    };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Amount drawn" name="drawAmount" value={s.drawAmount} onChange={(v) => set('drawAmount', v)} />
          <PercentField label="Interest rate (APR)" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
          <FieldRow>
            <NumberField label="Draw period" name="drawYears" suffix="yr" value={s.drawYears} onChange={(v) => set('drawYears', v)} />
            <NumberField label="Repayment period" name="repayYears" suffix="yr" value={s.repayYears} onChange={(v) => set('repayYears', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Repayment phase monthly payment"
              value={formatCurrency(res.repayMonthly)}
              sub={`Draw phase interest-only payment: ${formatCurrency(res.drawMonthly)} / mo`}
            />
            <MetricsGrid
              items={[
                { label: 'Draw phase interest', value: formatCurrency(res.drawTotalInterest) },
                { label: 'Repayment phase interest', value: formatCurrency(res.repayTotalInterest) },
                { label: 'Total interest paid', value: formatCurrency(res.totalInterest) },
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
