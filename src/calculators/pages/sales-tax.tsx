import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { salesTaxForward, salesTaxReverse } from '../../lib/finance/misc';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function SalesTaxCalc() {
  const [s, set, , reset] = useStringUrlState({
    mode: 'forward',
    amount: '100',
    rate: '8.25',
  });

  const res = useMemo(() => {
    const amt = parseNum(s.amount);
    const rate = parseNum(s.rate);
    if (amt === null || rate === null || amt < 0 || rate < 0) return null;
    if (s.mode === 'forward') {
      const r = salesTaxForward(amt, rate / 100);
      return r ? { before: amt, tax: r.tax, after: r.afterTax } : null;
    }
    const r = salesTaxReverse(amt, rate / 100);
    return r ? { before: r.beforeTax, tax: r.tax, after: amt } : null;
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <SelectField
            label="Calculation mode"
            name="mode"
            value={s.mode}
            onChange={(v) => set('mode', v)}
            options={[
              { value: 'forward', label: 'Add sales tax (price before tax)' },
              { value: 'reverse', label: 'Remove sales tax (price after tax)' },
            ]}
          />
          <CurrencyField
            label={s.mode === 'forward' ? 'Price before tax' : 'Total price including tax'}
            name="amount"
            value={s.amount}
            onChange={(v) => set('amount', v)}
          />
          <PercentField label="Sales tax rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label={s.mode === 'forward' ? 'Total after tax' : 'Price before tax'}
              value={formatCurrency(s.mode === 'forward' ? res.after : res.before)}
              sub={`Sales tax (${s.rate}%): ${formatCurrency(res.tax)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Pre-tax price', value: formatCurrency(res.before) },
                { label: 'Tax amount', value: formatCurrency(res.tax) },
                { label: 'Total with tax', value: formatCurrency(res.after) },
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
