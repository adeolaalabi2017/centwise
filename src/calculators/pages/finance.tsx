import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { fv, nper, pmt, pv, rate, type PaymentType } from '../../lib/finance/tvm';
import { formatCurrency, formatNumber, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function FinanceCalc() {
  const [s, set, , reset] = useStringUrlState({
    solveFor: 'fv',
    n: '120',
    iy: '6.0',
    pvVal: '-10000',
    pmtVal: '-200',
    fvVal: '0',
    py: '12',
    timing: '0',
  });

  const res = useMemo(() => {
    const n = parseNum(s.n);
    const iy = parseNum(s.iy);
    const pvNum = parseNum(s.pvVal);
    const pmtNum = parseNum(s.pmtVal);
    const fvNum = parseNum(s.fvVal);
    const py = Math.max(1, parseNum(s.py) ?? 12);
    const timing = (s.timing === '1' ? 1 : 0) as PaymentType;
    const r = iy !== null ? iy / 100 / py : null;

    if (s.solveFor === 'fv' && n !== null && r !== null && pmtNum !== null && pvNum !== null) {
      const val = fv(r, n, pmtNum, pvNum, timing);
      return val === null ? null : { label: 'Future Value (FV)', value: formatCurrency(val), raw: val };
    }
    if (s.solveFor === 'pv' && n !== null && r !== null && pmtNum !== null && fvNum !== null) {
      const val = pv(r, n, pmtNum, fvNum, timing);
      return val === null ? null : { label: 'Present Value (PV)', value: formatCurrency(val), raw: val };
    }
    if (s.solveFor === 'pmt' && n !== null && r !== null && pvNum !== null && fvNum !== null) {
      const val = pmt(r, n, pvNum, fvNum, timing);
      return val === null ? null : { label: 'Payment (PMT)', value: formatCurrency(val), raw: val };
    }
    if (s.solveFor === 'n' && r !== null && pmtNum !== null && pvNum !== null && fvNum !== null) {
      const val = nper(r, pmtNum, pvNum, fvNum, timing);
      return val === null ? null : { label: 'Number of Periods (N)', value: formatNumber(val, 2), raw: val };
    }
    if (s.solveFor === 'iy' && n !== null && pmtNum !== null && pvNum !== null && fvNum !== null) {
      const val = rate(n, pmtNum, pvNum, fvNum, timing);
      return val === null ? null : { label: 'Annual Rate (I/Y)', value: formatPercent(val * py, 4), raw: val * py };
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
              { value: 'fv', label: 'FV (Future value)' },
              { value: 'pmt', label: 'PMT (Periodic payment)' },
              { value: 'pv', label: 'PV (Present value)' },
              { value: 'n', label: 'N (Number of periods)' },
              { value: 'iy', label: 'I/Y (Annual interest rate)' },
            ]}
          />
          <FieldRow>
            <NumberField label="N (periods)" name="n" value={s.n} onChange={(v) => set('n', v)} />
            <PercentField label="I/Y (annual rate)" name="iy" value={s.iy} onChange={(v) => set('iy', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="PV (present value)" name="pvVal" value={s.pvVal} onChange={(v) => set('pvVal', v)} />
            <NumberField label="PMT (payment)" name="pmtVal" value={s.pmtVal} onChange={(v) => set('pmtVal', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="FV (future value)" name="fvVal" value={s.fvVal} onChange={(v) => set('fvVal', v)} />
            <SelectField
              label="Periods per year"
              name="py"
              value={s.py}
              onChange={(v) => set('py', v)}
              options={[
                { value: '12', label: 'Monthly (12)' },
                { value: '1', label: 'Annual (1)' },
                { value: '4', label: 'Quarterly (4)' },
                { value: '2', label: 'Semiannual (2)' },
              ]}
            />
          </FieldRow>
          <SelectField
            label="Payment timing"
            name="timing"
            value={s.timing}
            onChange={(v) => set('timing', v)}
            options={[
              { value: '0', label: 'End of period (ordinary)' },
              { value: '1', label: 'Beginning of period (due)' },
            ]}
          />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label={res.label} value={res.value} sub="Outflows are negative; inflows are positive." />
            <MetricsGrid
              items={[
                { label: 'Periods (N)', value: s.solveFor === 'n' ? res.value : s.n },
                { label: 'Annual rate (I/Y)', value: s.solveFor === 'iy' ? res.value : `${s.iy}%` },
                { label: 'PV', value: s.solveFor === 'pv' ? res.value : s.pvVal },
                { label: 'PMT', value: s.solveFor === 'pmt' ? res.value : s.pmtVal },
                { label: 'FV', value: s.solveFor === 'fv' ? res.value : s.fvVal },
              ]}
            />
          </>
        ) : (
          <EmptyState message="Unable to solve with those inputs. Check sign conventions." />
        )
      }
    />
  );
}
