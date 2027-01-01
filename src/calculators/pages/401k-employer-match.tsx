import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { StackedAreaChart } from '../../components/Chart';
import { ScheduleTable } from '../../components/ScheduleTable';
import { calcEmployerMatch, type MatchFormula } from '../../lib/finance/retirement';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function EmployerMatchPage() {
  const [s, set, , reset] = useStringUrlState({
    currentAge: '32',
    retireAge: '65',
    salary: '75000',
    contribPct: '6',
    formula: 'simple',
    matchRate: '50',
    matchCapPct: '6',
    tier1CapPct: '3',
    tier2Rate: '50',
    tier2CapPct: '2',
    flatPct: '3',
    salaryGrowth: '2.5',
    annualReturn: '7.0',
  });

  const res = useMemo(() => {
    const currentAge = parseNum(s.currentAge);
    const retireAge = parseNum(s.retireAge);
    const salary = parseNum(s.salary);
    if (currentAge === null || retireAge === null || !salary) return null;

    let formula: MatchFormula;
    if (s.formula === 'tiered') {
      formula = {
        type: 'tiered',
        tier1Rate: 1,
        tier1CapPct: (parseNum(s.tier1CapPct) ?? 0) / 100,
        tier2Rate: (parseNum(s.tier2Rate) ?? 0) / 100,
        tier2CapPct: (parseNum(s.tier2CapPct) ?? 0) / 100,
      };
    } else if (s.formula === 'flat') {
      formula = { type: 'flat', pct: (parseNum(s.flatPct) ?? 0) / 100 };
    } else {
      formula = {
        type: 'simple',
        rate: (parseNum(s.matchRate) ?? 0) / 100,
        capPct: (parseNum(s.matchCapPct) ?? 0) / 100,
      };
    }

    const calc = calcEmployerMatch({
      currentAge,
      retireAge,
      salary,
      contribPct: (parseNum(s.contribPct) ?? 0) / 100,
      formula,
      salaryGrowth: (parseNum(s.salaryGrowth) ?? 0) / 100,
      annualReturn: (parseNum(s.annualReturn) ?? 0) / 100,
    });
    if (!calc) return null;

    const r = (parseNum(s.annualReturn) ?? 0) / 100;
    let bal = 0;
    let cumEmp = 0;
    let cumMatch = 0;
    let cumGrowth = 0;
    const cumEmpSeries: number[] = [];
    const cumMatchSeries: number[] = [];
    const cumGrowthSeries: number[] = [];
    for (const row of calc.rows) {
      const growth = (bal + row.combined / 2) * r;
      bal += row.combined + growth;
      cumEmp += row.employeeDeferral;
      cumMatch += row.employerMatch;
      cumGrowth += Math.max(0, growth);
      cumEmpSeries.push(cumEmp);
      cumMatchSeries.push(cumMatch);
      cumGrowthSeries.push(cumGrowth);
    }

    return { ...calc, cumEmpSeries, cumMatchSeries, cumGrowthSeries };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField
            label="Annual salary"
            name="salary"
            value={s.salary}
            slider={{ min: 25000, max: 500000, step: 1000 }}
            onChange={(v) => set('salary', v)}
          />
          <FieldRow>
            <NumberField label="Current age" name="currentAge" value={s.currentAge} onChange={(v) => set('currentAge', v)} />
            <NumberField label="Retirement age" name="retireAge" value={s.retireAge} onChange={(v) => set('retireAge', v)} />
          </FieldRow>
          <PercentField
            label="Your contribution (% of salary)"
            name="contribPct"
            value={s.contribPct}
            slider={{ min: 0, max: 30, step: 0.5 }}
            onChange={(v) => set('contribPct', v)}
          />
          <SelectField
            label="Match formula"
            name="formula"
            value={s.formula}
            onChange={(v) => set('formula', v)}
            options={[
              { value: 'simple', label: '% of contribution, capped at % of salary' },
              { value: 'tiered', label: 'Tiered bands (100% of band 1, rate on band 2)' },
              { value: 'flat', label: 'Flat % of salary (non-elective)' },
            ]}
            help="Check your plan's Summary Plan Description for the exact formula"
          />
          {s.formula === 'simple' && (
            <FieldRow>
              <PercentField
                label="Match rate on contributions"
                name="matchRate"
                value={s.matchRate}
                slider={{ min: 0, max: 100, step: 5 }}
                onChange={(v) => set('matchRate', v)}
              />
              <PercentField label="Match ends at % of salary" name="matchCapPct" value={s.matchCapPct} onChange={(v) => set('matchCapPct', v)} />
            </FieldRow>
          )}
          {s.formula === 'tiered' && (
            <>
              <FieldRow>
                <PercentField label="Band 1: 100% match up to % of salary" name="tier1CapPct" value={s.tier1CapPct} onChange={(v) => set('tier1CapPct', v)} />
                <PercentField label="Band 2: match rate on next % of salary" name="tier2Rate" value={s.tier2Rate} onChange={(v) => set('tier2Rate', v)} />
              </FieldRow>
              <PercentField label="Band 2: additional % of salary matched" name="tier2CapPct" value={s.tier2CapPct} onChange={(v) => set('tier2CapPct', v)} />
            </>
          )}
          {s.formula === 'flat' && (
            <PercentField label="Employer contributes % of salary" name="flatPct" value={s.flatPct} onChange={(v) => set('flatPct', v)} />
          )}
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
              label="Annual employer match"
              value={formatCurrency(res.annualMatch)}
              sub={`${formatPercent(res.matchPctOfSalary)} of salary in free money · Combined savings rate ${formatPercent(res.combinedPct)} · 2027 IRS limits applied`}
            />
            <MetricsGrid
              items={[
                {
                  label: res.leftOnTable > 0 ? 'Match left on the table' : 'Match fully captured',
                  value: res.leftOnTable > 0 ? `${formatCurrency(res.leftOnTable)}/yr` : '✓',
                },
                { label: 'Total match over career', value: formatCurrency(res.totalMatch) },
                { label: 'Match value at retirement', value: formatCurrency(res.projectedMatchValue) },
              ]}
            />
            <StackedAreaChart
              title="Contribution buildup by age"
              xLabels={res.rows.map((r) => r.age)}
              series={[
                { label: 'Your deferrals', values: res.cumEmpSeries },
                { label: 'Employer match', values: res.cumMatchSeries },
                { label: 'Investment growth', values: res.cumGrowthSeries },
              ]}
            />
            <ScheduleTable
              title="Annual match detail"
              csvFilename="401k-employer-match.csv"
              columns={[
                { key: 'age', label: 'Age' },
                { key: 'salary', label: 'Salary' },
                { key: 'emp', label: 'Your deferral' },
                { key: 'match', label: 'Employer match' },
                { key: 'pct', label: 'Match % of salary' },
              ]}
              rows={res.rows.map((r) => ({
                age: r.age,
                salary: formatCurrency(r.salary),
                emp: formatCurrency(r.employeeDeferral),
                match: formatCurrency(r.employerMatch),
                pct: formatPercent(r.matchPctOfSalary),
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
