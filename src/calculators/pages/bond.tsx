import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { bondAccruedInterest30360, bondCurrentYield, bondPrice, bondYtm } from '../../lib/finance/bond';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function BondCalc() {
  const [s, set, , reset] = useStringUrlState({
    mode: 'price',
    faceValue: '1000',
    couponRate: '5.0',
    years: '10',
    ytm: '6.0',
    price: '925.61',
    freq: '2',
    accruedDays: '0',
  });

  const res = useMemo(() => {
    const face = parseNum(s.faceValue);
    const coupon = parseNum(s.couponRate);
    const years = parseNum(s.years);
    const freq = (parseNum(s.freq) === 1 ? 1 : parseNum(s.freq) === 4 ? 4 : 2) as 1 | 2 | 4;
    const days = parseNum(s.accruedDays) ?? 0;
    if (!face || coupon === null || !years || face <= 0 || years <= 0) return null;

    if (s.mode === 'price') {
      const ytmVal = parseNum(s.ytm);
      if (ytmVal === null) return null;
      const p = bondPrice({ faceValue: face, couponRate: coupon / 100, yearsToMaturity: years, ytm: ytmVal / 100, frequency: freq });
      if (p === null) return null;
      const cy = bondCurrentYield(face, coupon / 100, p);
      const accrued = bondAccruedInterest30360(face, coupon / 100, days, freq);
      return { primaryLabel: 'Clean bond price', primaryValue: formatCurrency(p), price: p, ytm: ytmVal / 100, cy, accrued: accrued ?? 0 };
    } else {
      const priceVal = parseNum(s.price);
      if (!priceVal || priceVal <= 0) return null;
      const y = bondYtm({ faceValue: face, couponRate: coupon / 100, yearsToMaturity: years, price: priceVal, frequency: freq });
      if (y === null) return null;
      const cy = bondCurrentYield(face, coupon / 100, priceVal);
      const accrued = bondAccruedInterest30360(face, coupon / 100, days, freq);
      return { primaryLabel: 'Yield to Maturity (YTM)', primaryValue: formatPercent(y, 3), price: priceVal, ytm: y, cy, accrued: accrued ?? 0 };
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
              { value: 'price', label: 'Bond price (from YTM)' },
              { value: 'ytm', label: 'YTM (from market price)' },
            ]}
          />
          <FieldRow>
            <CurrencyField label="Face (par) value" name="faceValue" value={s.faceValue} onChange={(v) => set('faceValue', v)} />
            <PercentField label="Annual coupon rate" name="couponRate" value={s.couponRate} onChange={(v) => set('couponRate', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="Years to maturity" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
            <SelectField
              label="Coupon frequency"
              name="freq"
              value={s.freq}
              onChange={(v) => set('freq', v)}
              options={[
                { value: '2', label: 'Semiannual' },
                { value: '1', label: 'Annual' },
                { value: '4', label: 'Quarterly' },
              ]}
            />
          </FieldRow>
          {s.mode === 'price' ? (
            <PercentField label="Yield to maturity (YTM)" name="ytm" value={s.ytm} onChange={(v) => set('ytm', v)} />
          ) : (
            <CurrencyField label="Market price" name="price" value={s.price} onChange={(v) => set('price', v)} />
          )}
          <NumberField label="Days since last coupon (30/360)" name="accruedDays" value={s.accruedDays} onChange={(v) => set('accruedDays', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label={res.primaryLabel} value={res.primaryValue} />
            <MetricsGrid
              items={[
                { label: 'Current yield', value: res.cy !== null ? formatPercent(res.cy, 2) : '—' },
                { label: 'Annual coupon', value: formatCurrency((parseNum(s.faceValue) ?? 0) * ((parseNum(s.couponRate) ?? 0) / 100)) },
                { label: 'Accrued interest', value: formatCurrency(res.accrued) },
                { label: 'Dirty price', value: formatCurrency(res.price + res.accrued) },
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
