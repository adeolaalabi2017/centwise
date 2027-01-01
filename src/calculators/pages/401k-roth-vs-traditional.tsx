import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { calc401kRothVsTraditional } from '../../lib/finance/retirement';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RothVsTrad401kPage() {
  const [s, set, , reset] = useStringUrlState({
    currentAge: '32',
    retireAge: '65',
    currentTradBalance: '45000',
    currentRothBalance: '5000',
    salary: '95000',
    rothPct: '10',
    matchRate: '50',
    matchCapPct: '6',
    curTaxRate: '22',
    retireTaxRate: '22',
    salaryGrowth: '2.5',
    annualReturn: '7.0',
  });

  const res = useMemo(() => {
    const currentAge = parseNum(s.currentAge);
    const retireAge = parseNum(s.retireAge);
    const salary = parseNum(s.salary);
    if (currentAge === null || retireAge === null || !salary) return null;
    const calc = calc401kRothVsTraditional({
      currentAge,
      retireAge,
      currentTradBalance: parseNum(s.currentTradBalance) ?? 0,
      currentRothBalance: parseNum(s.currentRothBalance) ?? 0,
      salary,
      rothPct: (parseNum(s.rothPct) ?? 0) / 100,
      curTaxRate: (parseNum(s.curTaxRate) ?? 0) / 100,
      retireTaxRate: (parseNum(s.retireTaxRate) ?? 0) / 100,
      matchRate: (parseNum(s.matchRate) ?? 0) / 100,
      matchCapPct: (parseNum(s.matchCapPct) ?? 0) / 100,
      salaryGrowth: (parseNum(s.salaryGrowth) ?? 0) / 100,
      annualReturn: (parseNum(s.annualReturn) ?? 0) / 100,
    });
    if (!calc) return null;
    return { ...calc, currentAge: Math.round(currentAge) };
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
          <CurrencyField
            label="Annual salary"
            name="salary"
            value={s.salary}
            slider={{ min: 25000, max: 500000, step: 1000 }}
            onChange={(v) => set('salary', v)}
          />
          <FieldRow>
            <CurrencyField label="Current Traditional 401(k) balance" name="currentTradBalance" value={s.currentTradBalance} onChange={(v) => set('currentTradBalance', v)} />
            <CurrencyField label="Current Roth 401(k) balance" name="currentRothBalance" value={s.currentRothBalance} onChange={(v) => set('currentRothBalance', v)} />
          </FieldRow>
          <PercentField
            label="Deferral designated Roth (% of salary)"
            name="rothPct"
            value={s.rothPct}
            slider={{ min: 0, max: 30, step: 0.5 }}
            help="Traditional side defers this ÷ (1 − current tax rate) to match your take-home pay"
            onChange={(v) => set('rothPct', v)}
          />
          <FieldRow>
            <PercentField
              label="Current tax rate"
              name="curTaxRate"
              value={s.curTaxRate}
              slider={{ min: 0, max: 45, step: 0.5 }}
              onChange={(v) => set('curTaxRate', v)}
            />
            <PercentField
              label="Tax rate in retirement"
              name="retireTaxRate"
              value={s.retireTaxRate}
              slider={{ min: 0, max: 45, step: 0.5 }}
              onChange={(v) => set('retireTaxRate', v)}
            />
          </FieldRow>
          <FieldRow>
            <PercentField
              label="Employer match rate"
              name="matchRate"
              value={s.matchRate}
              slider={{ min: 0, max: 100, step: 5 }}
              onChange={(v) => set('matchRate', v)}
            />
            <PercentField label="Match ends at % of salary" name="matchCapPct" value={s.matchCapPct} onChange={(v) => set('matchCapPct', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Annual salary growth" name="salaryGrowth" value={s.salaryGrowth} onChange={(v) => set('salaryGrowth', v)} />
            <PercentField
              label="Expected annual return"
              name="annualReturn"
              value={s.annualReturn}
              slider={{ min: 1, max: 12, step: 0.25 }}
              onChange={(v) => set('annualReturn', v)}
            />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Roth 401(k) balance (tax-free)"
              value={formatCurrency(res.rothEnd)}
              sub={`${res.winner} wins by ${formatCurrency(res.difference)} in after-tax value · Applies 2027 IRS deferral limits`}
            />
            <MetricsGrid
              items={[
                { label: 'Traditional after taxes', value: formatCurrency(res.tradAfterTax) },
                { label: 'Traditional pre-tax balance', value: formatCurrency(res.tradEnd) },
                { label: 'Employer match (pre-tax)', value: formatCurrency(res.totalMatch) },
              ]}
            />
            <LineChart
              title="After-tax value by age"
              xLabels={res.rows.map((r) => r.age)}
              series={[
                { label: 'Roth 401(k) (tax-free)', values: res.rows.map((r) => r.rothEnd) },
                { label: 'Traditional after taxes', values: res.rows.map((r) => r.tradAfterTax) },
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
