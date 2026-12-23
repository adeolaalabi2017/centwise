import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { salesTaxForward, salesTaxReverse } from '../../lib/finance/misc';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function VatCalc() {
  const [s, set, , reset] = useStringUrlState({
    mode: 'add',
    amount: '100',
    rate: '20',
  });

  const res = useMemo(() => {
    const amt = parseNum(s.amount);
    const rate = parseNum(s.rate);
    if (amt === null || rate === null || amt < 0 || rate < 0) return null;
    if (s.mode === 'add') {
      const r = salesTaxForward(amt, rate / 100);
      return r ? { net: amt, vat: r.tax, gross: r.afterTax } : null;
    }
    const r = salesTaxReverse(amt, rate / 100);
    return r ? { net: r.beforeTax, vat: r.tax, gross: amt } : null;
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <SelectField
            label="Mode"
            name="mode"
            value={s.mode}
            onChange={(v) => set('mode', v)}
            options={[
              { value: 'add', label: 'Add VAT (from net price)' },
              { value: 'remove', label: 'Remove VAT (from gross price)' },
            ]}
          />
          <CurrencyField
            label={s.mode === 'add' ? 'Net price (excl. VAT)' : 'Gross price (incl. VAT)'}
            name="amount"
            value={s.amount}
            onChange={(v) => set('amount', v)}
          />
          <PercentField label="VAT rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label={s.mode === 'add' ? 'Gross price (incl. VAT)' : 'Net price (excl. VAT)'}
              value={formatCurrency(s.mode === 'add' ? res.gross : res.net)}
              sub={`VAT (${s.rate}%): ${formatCurrency(res.vat)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Net price', value: formatCurrency(res.net) },
                { label: 'VAT amount', value: formatCurrency(res.vat) },
                { label: 'Gross price', value: formatCurrency(res.gross) },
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
