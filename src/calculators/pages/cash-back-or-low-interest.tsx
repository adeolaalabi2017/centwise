import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function CashBackOrLowInterestCalc() {
  const [s, set, , reset] = useStringUrlState({
    price: '32000',
    down: '3000',
    tax: '6.5',
    months: '60',
    rebate: '2500',
    standardRate: '6.9',
    promoRate: '1.9',
  });

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const down = parseNum(s.down) ?? 0;
    const taxRate = (parseNum(s.tax) ?? 0) / 100;
    const months = parseNum(s.months);
    const rebate = parseNum(s.rebate) ?? 0;
    const stdRate = parseNum(s.standardRate);
    const promoRate = parseNum(s.promoRate);
    if (!price || !months || stdRate === null || promoRate === null || months < 1) return null;
    const salesTax = price * Math.max(0, taxRate);
    const loanA = Math.max(0, price + salesTax - down - rebate);
    const loanB = Math.max(0, price + salesTax - down);
    const schedA = schedule({ principal: loanA, annualRate: stdRate / 100, months: Math.round(months) });
    const schedB = schedule({ principal: loanB, annualRate: promoRate / 100, months: Math.round(months) });
    if (!schedA || !schedB) return null;
    const totalA = schedA.totalPayment + down;
    const totalB = schedB.totalPayment + down;
    const winner = totalA < totalB ? 'Take Cash Back Rebate' : totalB < totalA ? 'Take Low-Interest Offer' : 'Both Cost the Same';
    return { schedA, schedB, totalA, totalB, diff: Math.abs(totalA - totalB), winner };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Vehicle price" name="price" value={s.price} onChange={(v) => set('price', v)} />
            <CurrencyField label="Down payment" name="down" value={s.down} onChange={(v) => set('down', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Sales tax" name="tax" value={s.tax} onChange={(v) => set('tax', v)} />
            <NumberField label="Term" name="months" suffix="mo" value={s.months} onChange={(v) => set('months', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Cash back rebate" name="rebate" value={s.rebate} onChange={(v) => set('rebate', v)} />
            <PercentField label="Standard APR (with rebate)" name="standardRate" value={s.standardRate} onChange={(v) => set('standardRate', v)} />
          </FieldRow>
          <PercentField label="Low promotional APR (no rebate)" name="promoRate" value={s.promoRate} onChange={(v) => set('promoRate', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Better option" value={res.winner} sub={`Saves ${formatCurrency(res.diff)} over the loan term`} />
            <MetricsGrid
              items={[
                { label: 'Cash back monthly', value: formatCurrency(res.schedA.monthlyPayment) },
                { label: 'Cash back total cost', value: formatCurrency(res.totalA) },
                { label: 'Cash back interest', value: formatCurrency(res.schedA.totalInterest) },
                { label: 'Low APR monthly', value: formatCurrency(res.schedB.monthlyPayment) },
                { label: 'Low APR total cost', value: formatCurrency(res.totalB) },
                { label: 'Low APR interest', value: formatCurrency(res.schedB.totalInterest) },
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
