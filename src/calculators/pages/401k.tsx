import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown, StackedAreaChart } from '../../components/Chart';
import { ScheduleTable } from '../../components/ScheduleTable';
import { calc401k } from '../../lib/finance/retirement';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function Calc401kPage() {
  const [s, set, , reset] = useStringUrlState({
    currentAge: '32',
    retireAge: '65',
    balance: '45000',
    salary: '95000',
    contribPct: '10',
    matchPct: '50',
    matchCapPct: '6',
    salaryGrowth: '2.5',
    annualReturn: '7.0',
    inflation: '2.5',
  });

  const res = useMemo(() => {
    const currentAge = parseNum(s.currentAge);
    const retireAge = parseNum(s.retireAge);
    const currentBalance = parseNum(s.balance) ?? 0;
    const salary = parseNum(s.salary);
    if (currentAge === null || retireAge === null || !salary) return null;
    const calc = calc401k({
      currentAge,
      retireAge,
      currentBalance,
      salary,
      contributionPct: (parseNum(s.contribPct) ?? 0) / 100,
      employerMatchPct: (parseNum(s.matchPct) ?? 0) / 100,
      employerMatchCapPct: (parseNum(s.matchCapPct) ?? 0) / 100,
      salaryGrowth: (parseNum(s.salaryGrowth) ?? 0) / 100,
      annualReturn: (parseNum(s.annualReturn) ?? 0) / 100,
      inflation: (parseNum(s.inflation) ?? 0) / 100,
    });
    if (!calc) return null;

    let cumEmp = 0;
    let cumMatch = 0;
    let cumGrowth = 0;
    const cumStartSeries: number[] = [];
    const cumEmpSeries: number[] = [];
    const cumMatchSeries: number[] = [];
    const cumGrowthSeries: number[] = [];
    for (const r of calc.rows) {
      cumEmp += r.employeeContrib;
      cumMatch += r.employerContrib;
      cumGrowth += Math.max(0, r.investmentGrowth);
      cumStartSeries.push(currentBalance);
      cumEmpSeries.push(cumEmp);
      cumMatchSeries.push(cumMatch);
      cumGrowthSeries.push(cumGrowth);
    }

    return { ...calc, currentBalance, cumStartSeries, cumEmpSeries, cumMatchSeries, cumGrowthSeries };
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
          <CurrencyField label="Current 401(k) balance" name="balance" value={s.balance} onChange={(v) => set('balance', v)} />
          <FieldRow>
            <PercentField
              label="Your contribution"
              name="contribPct"
              value={s.contribPct}
              slider={{ min: 0, max: 30, step: 0.5 }}
              onChange={(v) => set('contribPct', v)}
            />
            <PercentField
              label="Employer match rate"
              name="matchPct"
              value={s.matchPct}
              slider={{ min: 0, max: 100, step: 5 }}
              onChange={(v) => set('matchPct', v)}
            />
          </FieldRow>
          <FieldRow>
            <PercentField label="Match ends at % of salary" name="matchCapPct" value={s.matchCapPct} onChange={(v) => set('matchCapPct', v)} />
            <PercentField label="Annual salary growth" name="salaryGrowth" value={s.salaryGrowth} onChange={(v) => set('salaryGrowth', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField
              label="Expected annual return"
              name="annualReturn"
              value={s.annualReturn}
              slider={{ min: 1, max: 12, step: 0.25 }}
              onChange={(v) => set('annualReturn', v)}
            />
            <PercentField label="Inflation rate" name="inflation" value={s.inflation} onChange={(v) => set('inflation', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Projected 401(k) balance"
              value={formatCurrency(res.endBalance)}
              sub={`In today's dollars: ${formatCurrency(res.realEndBalance)} · Applies 2026 IRS deferral limits`}
            />
            <MetricsGrid
              items={[
                { label: 'Your contributions', value: formatCurrency(res.totalEmployee) },
                { label: 'Employer match', value: formatCurrency(res.totalEmployer) },
                { label: 'Investment growth', value: formatCurrency(res.totalGrowth) },
              ]}
            />
            <BarBreakdown
              title="Final balance breakdown"
              items={[
                { label: 'Starting balance', value: res.currentBalance, display: formatCurrency(res.currentBalance) },
                { label: 'Your contributions', value: res.totalEmployee, display: formatCurrency(res.totalEmployee) },
                { label: 'Employer match', value: res.totalEmployer, display: formatCurrency(res.totalEmployer) },
                { label: 'Growth', value: Math.max(0, res.totalGrowth), display: formatCurrency(res.totalGrowth) },
              ]}
            />
            <StackedAreaChart
              title="401(k) balance buildup by age"
              xLabels={res.rows.map((r) => r.age)}
              series={[
                { label: 'Starting balance', values: res.cumStartSeries },
                { label: 'Your contributions', values: res.cumEmpSeries },
                { label: 'Employer match', values: res.cumMatchSeries },
                { label: 'Investment growth', values: res.cumGrowthSeries },
              ]}
            />
            <ScheduleTable
              title="Annual 401(k) projection"
              csvFilename="401k-projection.csv"
              columns={[
                { key: 'age', label: 'Age' },
                { key: 'emp', label: 'Employee' },
                { key: 'match', label: 'Match' },
                { key: 'growth', label: 'Growth' },
                { key: 'end', label: 'End balance' },
              ]}
              rows={res.rows.map((r) => ({
                age: r.age,
                emp: formatCurrency(r.employeeContrib),
                match: formatCurrency(r.employerContrib),
                growth: formatCurrency(r.investmentGrowth),
                end: formatCurrency(r.endBalance),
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
