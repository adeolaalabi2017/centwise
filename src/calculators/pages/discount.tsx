import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { discount } from '../../lib/finance/misc';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function DiscountCalc() {
  const [s, set, , reset] = useStringUrlState({
    price: '120',
    pct1: '25',
    pct2: '0',
  });

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const p1 = (parseNum(s.pct1) ?? 0) / 100;
    const p2 = (parseNum(s.pct2) ?? 0) / 100;
    if (price === null || price < 0 || p1 < 0 || p1 > 1 || p2 < 0 || p2 > 1) return null;
    const d1 = discount(price, p1);
    if (!d1) return null;
    const d2 = discount(d1.finalPrice, p2);
    if (!d2) return null;
    const totalSavings = price - d2.finalPrice;
    return { finalPrice: d2.finalPrice, totalSavings, effectivePct: price > 0 ? totalSavings / price : 0 };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Original price" name="price" value={s.price} onChange={(v) => set('price', v)} />
          <FieldRow>
            <PercentField label="Discount (% off)" name="pct1" value={s.pct1} onChange={(v) => set('pct1', v)} />
            <PercentField label="Additional discount (optional)" name="pct2" value={s.pct2} onChange={(v) => set('pct2', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Final sale price" value={formatCurrency(res.finalPrice)} sub={`You save ${formatCurrency(res.totalSavings)} (${formatPercent(res.effectivePct, 1)} off)`} />
            <MetricsGrid
              items={[
                { label: 'Original price', value: formatCurrency(parseNum(s.price) ?? 0) },
                { label: 'Total savings', value: formatCurrency(res.totalSavings) },
                { label: 'Effective discount', value: formatPercent(res.effectivePct, 2) },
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
