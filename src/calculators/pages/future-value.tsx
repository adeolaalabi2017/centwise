import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { fv, type PaymentType } from '../../lib/finance/tvm';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function FutureValueCalc() {
  const [s, set, , reset] = useStringUrlState({
    pvAmount: '10000',
    pmtAmount: '200',
    rate: '6.0',
    years: '10',
    py: '12',
    timing: '0',
  });

  const res = useMemo(() => {
    const pvVal = parseNum(s.pvAmount) ?? 0;
    const pmtVal = parseNum(s.pmtAmount) ?? 0;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    const py = Math.max(1, parseNum(s.py) ?? 12);
    if (rate === null || years === null || years < 0) return null;
    const n = years * py;
    const total = fv(rate / 100 / py, n, -pmtVal, -pvVal, (s.timing === '1' ? 1 : 0) as PaymentType);
    if (total === null) return null;
    const totalDeposits = pmtVal * n;
    return { total, totalDeposits, interest: total - pvVal - totalDeposits };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Starting amount" name="pvAmount" value={s.pvAmount} onChange={(v) => set('pvAmount', v)} />
          <FieldRow>
            <CurrencyField label="Periodic deposit" name="pmtAmount" value={s.pmtAmount} onChange={(v) => set('pmtAmount', v)} />
            <SelectField
              label="Frequency"
              name="py"
              value={s.py}
              onChange={(v) => set('py', v)}
              options={[
                { value: '12', label: 'Monthly' },
                { value: '4', label: 'Quarterly' },
                { value: '1', label: 'Annual' },
              ]}
            />
          </FieldRow>
          <FieldRow>
            <PercentField label="Annual interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Number of years" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
          <SelectField
            label="Deposit timing"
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
            <PrimaryResult label="Future value" value={formatCurrency(res.total)} />
            <MetricsGrid
              items={[
                { label: 'Starting amount', value: formatCurrency(parseNum(s.pvAmount) ?? 0) },
                { label: 'Total deposits', value: formatCurrency(res.totalDeposits) },
                { label: 'Total interest', value: formatCurrency(res.interest) },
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
