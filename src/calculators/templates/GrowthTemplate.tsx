import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown, LineChart, StackedAreaChart } from '../../components/Chart';
import { ScheduleTable } from '../../components/ScheduleTable';
import { project, type Compounding, type ContributionFreq } from '../../lib/finance/growth';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export interface GrowthTemplateProps {
  defaultInitial?: string;
  defaultContrib?: string;
  defaultRate?: string;
  defaultYears?: string;
  defaultCompounding?: Compounding;
  defaultFreq?: ContributionFreq;
  showTaxInflation?: boolean;
  showContrib?: boolean;
  yearsLabel?: string;
  yearsInMonths?: boolean;
  csvName?: string;
  enableSliders?: boolean;
}

export function GrowthTemplate({
  defaultInitial = '10000',
  defaultContrib = '200',
  defaultRate = '5.0',
  defaultYears = '10',
  defaultCompounding = 'monthly',
  defaultFreq = 'monthly',
  showTaxInflation = true,
  showContrib = true,
  yearsLabel = 'Time horizon',
  yearsInMonths = false,
  csvName = 'growth-schedule.csv',
  enableSliders = false,
}: GrowthTemplateProps) {
  const [s, set, , reset] = useStringUrlState({
    initial: defaultInitial,
    contrib: defaultContrib,
    freq: defaultFreq,
    rate: defaultRate,
    comp: defaultCompounding,
    years: defaultYears,
    tax: '0',
    inflation: '2.5',
  });

  const res = useMemo(() => {
    const initial = parseNum(s.initial);
    const contrib = showContrib ? parseNum(s.contrib) ?? 0 : 0;
    const rate = parseNum(s.rate);
    const rawTerm = parseNum(s.years);
    const tax = showTaxInflation ? (parseNum(s.tax) ?? 0) / 100 : 0;
    const inflation = showTaxInflation ? (parseNum(s.inflation) ?? 0) / 100 : 0;
    if (initial === null || rate === null || rawTerm === null || initial < 0 || rawTerm <= 0) return null;
    const years = yearsInMonths ? rawTerm / 12 : rawTerm;
    if (years <= 0) return null;
    const fullYears = Math.max(1, Math.ceil(years));
    const proj = project({
      initial,
      contribution: contrib,
      freq: s.freq as ContributionFreq,
      annualRate: rate / 100,
      compounding: s.comp as Compounding,
      years: fullYears,
      inflation,
      taxRate: Math.max(0, Math.min(0.99, tax)),
    });
    if (!proj) return null;
    return { proj, initial };
  }, [s, showContrib, showTaxInflation, yearsInMonths]);

  const xLabels = useMemo(() => (res ? res.proj.rows.map((r) => r.year) : []), [res]);
  const series = useMemo(
    () =>
      res
        ? [
            { label: 'Total balance', values: res.proj.rows.map((r) => r.endBalance) },
            { label: 'Contributions', values: res.proj.rows.map((r) => res.initial + r.totalContributions) },
            ...(showTaxInflation && (parseNum(s.inflation) ?? 0) > 0
              ? [{ label: 'Inflation-adjusted', values: res.proj.rows.map((r) => r.realEndBalance) }]
              : []),
          ]
        : [],
    [res, s.inflation, showTaxInflation]
  );

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField
            label="Starting balance"
            name="initial"
            value={s.initial}
            slider={enableSliders ? { min: 0, max: 500000, step: 500 } : undefined}
            onChange={(v) => set('initial', v)}
          />
          {showContrib && (
            <FieldRow>
              <CurrencyField label="Contribution" name="contrib" value={s.contrib} onChange={(v) => set('contrib', v)} />
              <SelectField
                label="Frequency"
                name="freq"
                value={s.freq}
                onChange={(v) => set('freq', v)}
                options={[
                  { value: 'monthly', label: 'Monthly' },
                  { value: 'biweekly', label: 'Biweekly' },
                  { value: 'quarterly', label: 'Quarterly' },
                  { value: 'annual', label: 'Annual' },
                ]}
              />
            </FieldRow>
          )}
          <FieldRow>
            <PercentField
              label="Annual interest rate"
              name="rate"
              value={s.rate}
              slider={enableSliders ? { min: 0, max: 15, step: 0.25 } : undefined}
              onChange={(v) => set('rate', v)}
            />
            <NumberField
              label={yearsLabel}
              name="years"
              suffix={yearsInMonths ? 'mo' : 'yr'}
              value={s.years}
              slider={enableSliders && !yearsInMonths ? { min: 1, max: 50, step: 1 } : undefined}
              onChange={(v) => set('years', v)}
            />
          </FieldRow>
          <SelectField
            label="Compounding"
            name="comp"
            value={s.comp}
            onChange={(v) => set('comp', v)}
            options={[
              { value: 'annual', label: 'Annually' },
              { value: 'semi', label: 'Semiannually' },
              { value: 'quarterly', label: 'Quarterly' },
              { value: 'monthly', label: 'Monthly' },
              { value: 'daily', label: 'Daily' },
              { value: 'continuous', label: 'Continuously' },
            ]}
          />
          {showTaxInflation && (
            <FieldRow>
              <PercentField label="Tax rate on interest" name="tax" value={s.tax} onChange={(v) => set('tax', v)} />
              <PercentField label="Inflation rate" name="inflation" value={s.inflation} onChange={(v) => set('inflation', v)} />
            </FieldRow>
          )}
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Ending balance"
              value={formatCurrency(res.proj.endBalance)}
              sub={`Effective annual yield (APY): ${formatPercent(res.proj.effectiveAnnualRate, 2)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Starting principal', value: formatCurrency(res.initial) },
                { label: 'Total contributions', value: formatCurrency(res.proj.totalContributions) },
                { label: 'Total interest (net)', value: formatCurrency(res.proj.totalInterest) },
                ...(showTaxInflation && (parseNum(s.inflation) ?? 0) > 0
                  ? [{ label: "In today's dollars", value: formatCurrency(res.proj.realEndBalance) }]
                  : []),
                ...(res.proj.totalTaxes > 0
                  ? [{ label: 'Total taxes paid', value: formatCurrency(res.proj.totalTaxes) }]
                  : []),
              ]}
            />
            <BarBreakdown
              title="Final balance composition"
              items={[
                { label: 'Starting principal', value: res.initial, display: formatCurrency(res.initial) },
                { label: 'Contributions', value: res.proj.totalContributions, display: formatCurrency(res.proj.totalContributions) },
                { label: 'Interest earned', value: Math.max(0, res.proj.totalInterest), display: formatCurrency(res.proj.totalInterest) },
              ]}
            />
            {enableSliders ? (
              <StackedAreaChart
                title="Principal vs compound interest over time"
                xLabels={xLabels}
                series={[
                  { label: 'Principal & contributions', values: res.proj.rows.map((r) => res.initial + r.totalContributions) },
                  { label: 'Compound interest', values: res.proj.rows.map((r) => Math.max(0, r.totalInterest)) },
                ]}
              />
            ) : (
              <LineChart title="Growth over time" xLabels={xLabels} series={series} />
            )}
            <ScheduleTable
              title="Yearly schedule"
              csvFilename={csvName}
              columns={[
                { key: 'year', label: 'Year' },
                { key: 'start', label: 'Start' },
                { key: 'contrib', label: 'Contributions' },
                { key: 'interest', label: 'Interest (net)' },
                { key: 'end', label: 'End balance' },
              ]}
              rows={res.proj.rows.map((r) => ({
                year: r.year,
                start: formatCurrency(r.startBalance),
                contrib: formatCurrency(r.contributions),
                interest: formatCurrency(r.interest),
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
