import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { project } from '../../lib/finance/growth';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function IraCalc() {
  const [s, set, , reset] = useStringUrlState({
    currentAge: '30',
    retireAge: '65',
    balance: '10000',
    annualContrib: '7500',
    annualReturn: '7.0',
    currentTaxRate: '22',
    retireTaxRate: '12',
  });

  const res = useMemo(() => {
    const age = parseNum(s.currentAge);
    const retAge = parseNum(s.retireAge);
    const bal = parseNum(s.balance) ?? 0;
    const contrib = parseNum(s.annualContrib) ?? 0;
    const r = (parseNum(s.annualReturn) ?? 0) / 100;
    const curTax = (parseNum(s.currentTaxRate) ?? 0) / 100;
    const retTax = (parseNum(s.retireTaxRate) ?? 0) / 100;
    if (age === null || retAge === null || retAge <= age) return null;
    const years = Math.round(retAge - age);
    const ira = project({ initial: bal, contribution: contrib, freq: 'annual', annualRate: r, compounding: 'annual', years });
    const taxable = project({
      initial: bal * (1 - curTax),
      contribution: contrib * (1 - curTax),
      freq: 'annual',
      annualRate: r,
      compounding: 'annual',
      years,
      taxRate: Math.min(0.2, curTax * 0.7),
    });
    if (!ira || !taxable) return null;
    const afterTaxIra = ira.endBalance * (1 - retTax);
    return { ira, taxable, afterTaxIra, years, advantage: afterTaxIra - taxable.endBalance };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <NumberField label="Current age" name="currentAge" value={s.currentAge} onChange={(v) => set('currentAge', v)} />
            <NumberField label="Retirement age" name="retireAge" value={s.retireAge} onChange={(v) => set('retireAge', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Current IRA balance" name="balance" value={s.balance} onChange={(v) => set('balance', v)} />
            <CurrencyField label="Annual contribution (2026 limit $7,500)" name="annualContrib" value={s.annualContrib} onChange={(v) => set('annualContrib', v)} />
          </FieldRow>
          <PercentField label="Expected annual return" name="annualReturn" value={s.annualReturn} onChange={(v) => set('annualReturn', v)} />
          <FieldRow>
            <PercentField label="Current marginal tax rate" name="currentTaxRate" value={s.currentTaxRate} onChange={(v) => set('currentTaxRate', v)} />
            <PercentField label="Retirement tax rate" name="retireTaxRate" value={s.retireTaxRate} onChange={(v) => set('retireTaxRate', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Traditional IRA (after retirement tax)"
              value={formatCurrency(res.afterTaxIra)}
              sub={`Pre-tax balance: ${formatCurrency(res.ira.endBalance)} · Advantage vs taxable: ${formatCurrency(res.advantage)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Pre-tax IRA balance', value: formatCurrency(res.ira.endBalance) },
                { label: 'After-tax taxable account', value: formatCurrency(res.taxable.endBalance) },
                { label: 'Total contributions', value: formatCurrency(res.ira.totalContributions) },
              ]}
            />
            <LineChart
              title="Traditional IRA vs taxable brokerage"
              xLabels={res.ira.rows.map((r) => Math.round(parseNum(s.currentAge) ?? 30) + r.year)}
              series={[
                { label: 'IRA (pre-tax)', values: res.ira.rows.map((r) => r.endBalance) },
                { label: 'Taxable (after-tax)', values: res.taxable.rows.map((r) => r.endBalance) },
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
