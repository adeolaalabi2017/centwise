import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { pv, type PaymentType } from '../../lib/finance/tvm';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function PresentValueCalc() {
  const [s, set, , reset] = useStringUrlState({
    fvAmount: '10000',
    pmtAmount: '0',
    rate: '6.0',
    years: '10',
    timing: '0',
  });

  const res = useMemo(() => {
    const fvVal = parseNum(s.fvAmount) ?? 0;
    const pmtVal = parseNum(s.pmtAmount) ?? 0;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    if (rate === null || years === null || years <= 0) return null;
    const pvTotal = pv(rate / 100, years, -pmtVal, -fvVal, (s.timing === '1' ? 1 : 0) as PaymentType);
    const pvLump = pv(rate / 100, years, 0, -fvVal, 0);
    const pvStream = pv(rate / 100, years, -pmtVal, 0, (s.timing === '1' ? 1 : 0) as PaymentType);
    if (pvTotal === null || pvLump === null || pvStream === null) return null;
    return { pvTotal, pvLump, pvStream, totalNominal: fvVal + pmtVal * years };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Future value (lump sum)" name="fvAmount" value={s.fvAmount} onChange={(v) => set('fvAmount', v)} />
          <CurrencyField label="Annual payment (optional)" name="pmtAmount" value={s.pmtAmount} onChange={(v) => set('pmtAmount', v)} />
          <FieldRow>
            <PercentField label="Discount rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Number of years" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
          <SelectField
            label="Payment timing"
            name="timing"
            value={s.timing}
            onChange={(v) => set('timing', v)}
            options={[
              { value: '0', label: 'End of period' },
              { value: '1', label: 'Beginning of period' },
            ]}
          />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Present value" value={formatCurrency(res.pvTotal)} />
            <MetricsGrid
              items={[
                { label: 'PV of lump sum', value: formatCurrency(res.pvLump) },
                { label: 'PV of payments', value: formatCurrency(res.pvStream) },
                { label: 'Total future cash', value: formatCurrency(res.totalNominal) },
                { label: 'Total discount', value: formatCurrency(res.totalNominal - res.pvTotal) },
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
