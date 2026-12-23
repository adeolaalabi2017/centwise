import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { nper, pmt } from '../../lib/finance/tvm';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function AnnuityPayoutCalc() {
  const [s, set, , reset] = useStringUrlState({
    mode: 'payout',
    principal: '500000',
    rate: '5.5',
    years: '20',
    monthlyPayout: '3500',
  });

  const res = useMemo(() => {
    const p = parseNum(s.principal);
    const r = parseNum(s.rate);
    if (!p || r === null || p <= 0 || r < 0) return null;
    const mr = r / 100 / 12;
    if (s.mode === 'payout') {
      const y = parseNum(s.years);
      if (!y || y <= 0) return null;
      const n = Math.round(y * 12);
      const draw = pmt(mr, n, -p);
      if (draw === null) return null;
      return { label: 'Monthly payout', value: formatCurrency(draw), totalPaid: draw * n, totalInterest: draw * n - p, months: n };
    } else {
      const draw = parseNum(s.monthlyPayout);
      if (!draw || draw <= 0) return null;
      const n = nper(mr, -draw, p);
      if (n === null) return null;
      return { label: 'Payout duration', value: formatMonths(n), totalPaid: draw * n, totalInterest: draw * n - p, months: n };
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
              { value: 'payout', label: 'Fixed monthly payout' },
              { value: 'duration', label: 'How long principal lasts' },
            ]}
          />
          <CurrencyField label="Starting principal" name="principal" value={s.principal} onChange={(v) => set('principal', v)} />
          <FieldRow>
            <PercentField label="Annual interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            {s.mode === 'payout' ? (
              <NumberField label="Payout period" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
            ) : (
              <CurrencyField label="Monthly withdrawal" name="monthlyPayout" value={s.monthlyPayout} onChange={(v) => set('monthlyPayout', v)} />
            )}
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label={res.label} value={res.value} />
            <MetricsGrid
              items={[
                { label: 'Total payouts', value: formatCurrency(res.totalPaid) },
                { label: 'Total interest earned', value: formatCurrency(res.totalInterest) },
                { label: 'Duration', value: formatMonths(res.months) },
              ]}
            />
          </>
        ) : (
          <EmptyState message="Withdrawal must exceed monthly interest earned." />
        )
      }
    />
  );
}
