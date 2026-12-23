import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown } from '../../components/Chart';
import { calculateTax2026, type FilingStatus } from '../../lib/finance/tax/engine';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function TakeHomePaycheckCalc() {
  const [s, set, , reset] = useStringUrlState({
    annualSalary: '85000',
    frequency: '26',
    filingStatus: 'single',
    k401Pct: '6',
    hsaAnnual: '1500',
    stateRate: '4.5',
  });

  const res = useMemo(() => {
    const gross = parseNum(s.annualSalary);
    const freq = Math.max(1, parseNum(s.frequency) ?? 26);
    const k401 = (parseNum(s.k401Pct) ?? 0) / 100;
    const hsa = parseNum(s.hsaAnnual) ?? 0;
    const stateRate = (parseNum(s.stateRate) ?? 0) / 100;
    if (!gross || gross <= 0) return null;
    const k401Amt = Math.min(gross * Math.max(0, k401), 24500);
    const tax = calculateTax2026({
      grossIncome: gross,
      filingStatus: s.filingStatus as FilingStatus,
      preTaxDeductions: k401Amt + Math.max(0, hsa),
      stateTaxRate: Math.max(0, stateRate),
    });
    if (!tax) return null;
    return { tax, freq, k401Amt, hsa: Math.max(0, hsa), netPerCheck: tax.netIncome / freq, grossPerCheck: gross / freq };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Annual gross salary" name="annualSalary" value={s.annualSalary} onChange={(v) => set('annualSalary', v)} />
          <FieldRow>
            <SelectField
              label="Pay frequency"
              name="frequency"
              value={s.frequency}
              onChange={(v) => set('frequency', v)}
              options={[
                { value: '52', label: 'Weekly (52)' },
                { value: '26', label: 'Biweekly (26)' },
                { value: '24', label: 'Semimonthly (24)' },
                { value: '12', label: 'Monthly (12)' },
              ]}
            />
            <SelectField
              label="Filing status"
              name="filingStatus"
              value={s.filingStatus}
              onChange={(v) => set('filingStatus', v)}
              options={[
                { value: 'single', label: 'Single' },
                { value: 'mfj', label: 'Married Filing Jointly' },
                { value: 'mfs', label: 'Married Filing Separately' },
                { value: 'hoh', label: 'Head of Household' },
              ]}
            />
          </FieldRow>
          <FieldRow>
            <PercentField label="Pre-tax 401(k) %" name="k401Pct" value={s.k401Pct} onChange={(v) => set('k401Pct', v)} />
            <CurrencyField label="Pre-tax HSA / yr" name="hsaAnnual" value={s.hsaAnnual} onChange={(v) => set('hsaAnnual', v)} />
          </FieldRow>
          <PercentField label="State income tax (flat %)" name="stateRate" value={s.stateRate} onChange={(v) => set('stateRate', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Estimated take-home pay per paycheck"
              value={formatCurrency(res.netPerCheck)}
              sub={`Gross per check: ${formatCurrency(res.grossPerCheck)} · Total tax rate: ${formatPercent(res.tax.effectiveTotalRate, 1)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Federal tax / check', value: formatCurrency(res.tax.federalTax / res.freq) },
                { label: 'FICA / check', value: formatCurrency(res.tax.ficaTax / res.freq) },
                { label: 'State tax / check', value: formatCurrency(res.tax.stateTax / res.freq) },
                { label: '401(k) + HSA / check', value: formatCurrency((res.k401Amt + res.hsa) / res.freq) },
                { label: 'Annual net take-home', value: formatCurrency(res.tax.netIncome) },
              ]}
            />
            <BarBreakdown
              title="Per-paycheck allocation"
              items={[
                { label: 'Take-home pay', value: res.netPerCheck, display: formatCurrency(res.netPerCheck) },
                { label: 'Federal tax', value: res.tax.federalTax / res.freq, display: formatCurrency(res.tax.federalTax / res.freq) },
                { label: 'FICA', value: res.tax.ficaTax / res.freq, display: formatCurrency(res.tax.ficaTax / res.freq) },
                { label: 'State tax', value: res.tax.stateTax / res.freq, display: formatCurrency(res.tax.stateTax / res.freq) },
                { label: '401(k) + HSA', value: (res.k401Amt + res.hsa) / res.freq, display: formatCurrency((res.k401Amt + res.hsa) / res.freq) },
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
