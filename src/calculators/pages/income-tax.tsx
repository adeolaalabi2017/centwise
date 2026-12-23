import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown } from '../../components/Chart';
import { ScheduleTable } from '../../components/ScheduleTable';
import { calculateTax2026, type FilingStatus } from '../../lib/finance/tax/engine';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function IncomeTaxCalc() {
  const [s, set, , reset] = useStringUrlState({
    grossIncome: '100000',
    filingStatus: 'single',
    preTax: '0',
    itemized: '0',
    children: '0',
    stateRate: '0',
  });

  const res = useMemo(() => {
    const gross = parseNum(s.grossIncome);
    if (gross === null || gross < 0) return null;
    return calculateTax2026({
      grossIncome: gross,
      filingStatus: s.filingStatus as FilingStatus,
      preTaxDeductions: parseNum(s.preTax) ?? 0,
      itemizedDeduction: parseNum(s.itemized) ?? 0,
      children: parseNum(s.children) ?? 0,
      stateTaxRate: (parseNum(s.stateRate) ?? 0) / 100,
    });
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField
            label="Annual gross income"
            name="grossIncome"
            value={s.grossIncome}
            slider={{ min: 0, max: 500000, step: 1000 }}
            onChange={(v) => set('grossIncome', v)}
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
          <FieldRow>
            <CurrencyField
              label="Pre-tax deductions (401k/HSA)"
              name="preTax"
              value={s.preTax}
              slider={{ min: 0, max: 40000, step: 500 }}
              onChange={(v) => set('preTax', v)}
            />
            <CurrencyField label="Itemized deductions (optional)" name="itemized" value={s.itemized} onChange={(v) => set('itemized', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="Qualifying children" name="children" value={s.children} onChange={(v) => set('children', v)} />
            <PercentField
              label="State tax rate (flat %)"
              name="stateRate"
              value={s.stateRate}
              slider={{ min: 0, max: 13, step: 0.25 }}
              onChange={(v) => set('stateRate', v)}
            />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="2026 federal income tax"
              value={formatCurrency(res.federalTax)}
              sub={`Effective federal rate: ${formatPercent(res.effectiveFederalRate, 2)} · Marginal bracket: ${formatPercent(res.marginalRate, 0)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Taxable income', value: formatCurrency(res.taxableIncome) },
                { label: 'Deduction used', value: `${formatCurrency(res.deductionUsed)} (${res.usedStandard ? 'std' : 'item.'})` },
                { label: 'FICA tax (SS + Medicare)', value: formatCurrency(res.ficaTax) },
                { label: 'State tax (est.)', value: formatCurrency(res.stateTax) },
                { label: 'Total tax burden', value: formatCurrency(res.totalTax) },
                { label: 'Net after-tax income', value: formatCurrency(res.netIncome) },
              ]}
            />
            <BarBreakdown
              title="Gross income breakdown"
              items={[
                { label: 'Net income', value: res.netIncome, display: formatCurrency(res.netIncome) },
                { label: 'Federal tax', value: res.federalTax, display: formatCurrency(res.federalTax) },
                { label: 'FICA', value: res.ficaTax, display: formatCurrency(res.ficaTax) },
                { label: 'State tax', value: res.stateTax, display: formatCurrency(res.stateTax) },
                { label: 'Pre-tax savings', value: res.preTaxDeductions, display: formatCurrency(res.preTaxDeductions) },
              ]}
            />
            <ScheduleTable
              title="2026 federal bracket breakdown"
              csvFilename="income-tax-2026.csv"
              columns={[
                { key: 'rate', label: 'Rate' },
                { key: 'range', label: 'Bracket range' },
                { key: 'taxable', label: 'Taxable in bracket' },
                { key: 'tax', label: 'Tax' },
              ]}
              rows={res.lines.map((l) => ({
                rate: formatPercent(l.rate, 0),
                range: `${formatCurrency(l.lower, true)} – ${l.upper === null ? '+' : formatCurrency(l.upper, true)}`,
                taxable: formatCurrency(l.taxableInBracket),
                tax: formatCurrency(l.tax),
              }))}
            />
          </>
        ) : (
          <EmptyState />
        )
      }
    />
  );
}
