import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { fv, nper, pmt, pv, rate } from '../../lib/finance/tvm';
import { formatCurrency, formatNumber, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function InvestmentCalc() {
  const [s, set, , reset] = useStringUrlState({
    solveFor: 'end',
    start: '20000',
    contrib: '500',
    rate: '7.0',
    years: '20',
    target: '500000',
  });

  const res = useMemo(() => {
    const start = parseNum(s.start) ?? 0;
    const contrib = parseNum(s.contrib) ?? 0;
    const rAnnual = parseNum(s.rate);
    const years = parseNum(s.years);
    const target = parseNum(s.target);
    const mr = rAnnual !== null ? rAnnual / 100 / 12 : null;
    const n = years !== null ? years * 12 : null;

    if (s.solveFor === 'end' && mr !== null && n !== null && n >= 0) {
      const val = fv(mr, n, -contrib, -start);
      if (val === null) return null;
      return { label: 'Ending balance', value: formatCurrency(val), sub: `Total invested: ${formatCurrency(start + contrib * n)}` };
    }
    if (s.solveFor === 'contrib' && mr !== null && n !== null && target !== null && n > 0) {
      const val = pmt(mr, n, -start, target);
      if (val === null) return null;
      return { label: 'Required monthly contribution', value: formatCurrency(-val), sub: `To reach ${formatCurrency(target)} in ${years} yr` };
    }
    if (s.solveFor === 'start' && mr !== null && n !== null && target !== null && n > 0) {
      const val = pv(mr, n, -contrib, target);
      if (val === null) return null;
      return { label: 'Starting amount needed', value: formatCurrency(-val), sub: `With ${formatCurrency(contrib)}/mo contributions` };
    }
    if (s.solveFor === 'years' && mr !== null && target !== null && target > 0) {
      const months = nper(mr, -contrib, -start, target);
      if (months === null) return null;
      return { label: 'Years to reach target', value: `${formatNumber(months / 12, 1)} yr`, sub: `${Math.ceil(months)} months` };
    }
    if (s.solveFor === 'rate' && n !== null && target !== null && n > 0) {
      const r = rate(n, -contrib, -start, target);
      if (r === null) return null;
      return { label: 'Required annual return', value: formatPercent(r * 12, 2), sub: `To reach ${formatCurrency(target)} in ${years} yr` };
    }
    return null;
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <SelectField
            label="Solve for"
            name="solveFor"
            value={s.solveFor}
            onChange={(v) => set('solveFor', v)}
            options={[
              { value: 'end', label: 'Ending balance' },
              { value: 'contrib', label: 'Monthly contribution' },
              { value: 'rate', label: 'Annual return rate' },
              { value: 'start', label: 'Starting amount' },
              { value: 'years', label: 'Investment length' },
            ]}
          />
          <FieldRow>
            <CurrencyField label="Starting amount" name="start" value={s.start} onChange={(v) => set('start', v)} />
            <CurrencyField label="Monthly contribution" name="contrib" value={s.contrib} onChange={(v) => set('contrib', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Annual return rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Length" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
          {s.solveFor !== 'end' && (
            <CurrencyField label="Target end balance" name="target" value={s.target} onChange={(v) => set('target', v)} />
          )}
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label={res.label} value={res.value} sub={res.sub} />
            <MetricsGrid
              items={[
                { label: 'Starting amount', value: formatCurrency(parseNum(s.start) ?? 0) },
                { label: 'Monthly contribution', value: formatCurrency(parseNum(s.contrib) ?? 0) },
                { label: 'Return assumption', value: `${s.rate}%` },
                { label: 'Horizon', value: `${s.years} yr` },
              ]}
            />
          </>
        ) : (
          <EmptyState message="Could not solve with the entered values." />
        )
      }
    />
  );
}
