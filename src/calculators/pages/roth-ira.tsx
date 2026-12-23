import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { project } from '../../lib/finance/growth';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RothIraCalc() {
  const [s, set, , reset] = useStringUrlState({
    currentAge: '30',
    retireAge: '65',
    balance: '10000',
    annualContrib: '7500',
    annualReturn: '7.0',
    currentTaxRate: '22',
    retireTaxRate: '24',
  });

  const res = useMemo(() => {
    const age = parseNum(s.currentAge);
    const retAge = parseNum(s.retireAge);
    const bal = parseNum(s.balance) ?? 0;
    const contrib = parseNum(s.annualContrib) ?? 0;
    const r = (parseNum(s.annualReturn) ?? 0) / 100;
    const curTax = (parseNum(s.currentTaxRate) ?? 0) / 100;
    const retTax = (parseNum(s.retireTaxRate) ?? 0) / 100;
    if (age === null || retAge === null || retAge <= age || curTax >= 1 || retTax >= 1) return null;
    const years = Math.round(retAge - age);
    const roth = project({ initial: bal, contribution: contrib, freq: 'annual', annualRate: r, compounding: 'annual', years });
    // Equal pre-tax budget for Traditional IRA: contrib / (1 - curTax)
    const tradEquiv = project({
      initial: bal / (1 - curTax),
      contribution: contrib / (1 - curTax),
      freq: 'annual',
      annualRate: r,
      compounding: 'annual',
      years,
    });
    if (!roth || !tradEquiv) return null;
    const tradAfterTax = tradEquiv.endBalance * (1 - retTax);
    const diff = roth.endBalance - tradAfterTax;
    return { roth, tradAfterTax, diff, winner: diff >= 0 ? 'Roth IRA' : 'Traditional IRA' };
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
            <CurrencyField label="Current Roth IRA balance" name="balance" value={s.balance} onChange={(v) => set('balance', v)} />
            <CurrencyField label="Annual Roth contribution" name="annualContrib" value={s.annualContrib} onChange={(v) => set('annualContrib', v)} />
          </FieldRow>
          <PercentField label="Expected annual return" name="annualReturn" value={s.annualReturn} onChange={(v) => set('annualReturn', v)} />
          <FieldRow>
            <PercentField label="Current tax rate" name="currentTaxRate" value={s.currentTaxRate} onChange={(v) => set('currentTaxRate', v)} />
            <PercentField label="Retirement tax rate" name="retireTaxRate" value={s.retireTaxRate} onChange={(v) => set('retireTaxRate', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Tax-free Roth IRA balance"
              value={formatCurrency(res.roth.endBalance)}
              sub={`${res.winner} wins by ${formatCurrency(Math.abs(res.diff))} in after-tax value`}
            />
            <MetricsGrid
              items={[
                { label: 'Equivalent Traditional (after tax)', value: formatCurrency(res.tradAfterTax) },
                { label: 'Total Roth contributions', value: formatCurrency(res.roth.totalContributions) },
                { label: 'Tax-free growth', value: formatCurrency(res.roth.totalInterest) },
              ]}
            />
            <LineChart
              title="Roth IRA balance growth"
              xLabels={res.roth.rows.map((r) => Math.round(parseNum(s.currentAge) ?? 30) + r.year)}
              series={[{ label: 'Roth IRA balance', values: res.roth.rows.map((r) => r.endBalance) }]}
            />
          </>
        ) : (
          <EmptyState />
        )
      }
    />
  );
}
