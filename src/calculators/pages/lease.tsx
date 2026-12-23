import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function LeaseCalc() {
  const [s, set, , reset] = useStringUrlState({
    assetValue: '50000',
    residual: '15000',
    rate: '6.0',
    months: '36',
  });

  const res = useMemo(() => {
    const asset = parseNum(s.assetValue);
    const residual = parseNum(s.residual) ?? 0;
    const rate = parseNum(s.rate);
    const months = parseNum(s.months);
    if (!asset || rate === null || !months || asset <= 0 || months < 1 || residual < 0 || residual >= asset) return null;
    const depreciation = (asset - residual) / months;
    const finance = (asset + residual) * (rate / 100 / 24);
    const monthly = depreciation + finance;
    return { depreciation, finance, monthly, totalPaid: monthly * months, totalFinance: finance * months };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Asset value" name="assetValue" value={s.assetValue} onChange={(v) => set('assetValue', v)} />
            <CurrencyField label="Residual value" name="residual" value={s.residual} onChange={(v) => set('residual', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Annual interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Lease term" name="months" suffix="mo" value={s.months} onChange={(v) => set('months', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Monthly lease payment" value={formatCurrency(res.monthly)} />
            <MetricsGrid
              items={[
                { label: 'Depreciation / mo', value: formatCurrency(res.depreciation) },
                { label: 'Finance charge / mo', value: formatCurrency(res.finance) },
                { label: 'Total finance charges', value: formatCurrency(res.totalFinance) },
                { label: 'Total lease payments', value: formatCurrency(res.totalPaid) },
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
