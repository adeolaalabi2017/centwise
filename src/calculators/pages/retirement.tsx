import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { project } from '../../lib/finance/growth';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RetirementCalc() {
  const [s, set, , reset] = useStringUrlState({
    currentAge: '35',
    retireAge: '65',
    balance: '75000',
    monthlyContrib: '1000',
    annualReturn: '7.0',
    inflation: '2.5',
    annualSpend: '60000',
    retireYears: '30',
  });

  const res = useMemo(() => {
    const age = parseNum(s.currentAge);
    const retAge = parseNum(s.retireAge);
    const bal = parseNum(s.balance) ?? 0;
    const contrib = parseNum(s.monthlyContrib) ?? 0;
    const r = (parseNum(s.annualReturn) ?? 0) / 100;
    const inf = (parseNum(s.inflation) ?? 0) / 100;
    const spend = parseNum(s.annualSpend) ?? 0;
    const retYears = Math.max(1, parseNum(s.retireYears) ?? 30);
    if (age === null || retAge === null || retAge <= age) return null;
    const years = Math.round(retAge - age);
    const accum = project({ initial: bal, contribution: contrib, annualRate: r, compounding: 'monthly', years, inflation: inf });
    if (!accum) return null;
    const realReturn = (1 + r) / (1 + inf) - 1;
    const neededAnnualToday = spend;
    const targetNestEggToday =
      realReturn === 0 ? neededAnnualToday * retYears : neededAnnualToday * ((1 - Math.pow(1 + realReturn, -retYears)) / realReturn);
    const surplus = accum.realEndBalance - targetNestEggToday;
    return { accum, years, targetNestEggToday, surplus, safe4Pct: accum.realEndBalance * 0.04 };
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
            <CurrencyField label="Current savings" name="balance" value={s.balance} onChange={(v) => set('balance', v)} />
            <CurrencyField label="Monthly contribution" name="monthlyContrib" value={s.monthlyContrib} onChange={(v) => set('monthlyContrib', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Expected annual return" name="annualReturn" value={s.annualReturn} onChange={(v) => set('annualReturn', v)} />
            <PercentField label="Inflation rate" name="inflation" value={s.inflation} onChange={(v) => set('inflation', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Desired spending / yr (today's $)" name="annualSpend" value={s.annualSpend} onChange={(v) => set('annualSpend', v)} />
            <NumberField label="Years in retirement" name="retireYears" value={s.retireYears} onChange={(v) => set('retireYears', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Projected balance at retirement"
              value={formatCurrency(res.accum.endBalance)}
              sub={`In today's dollars: ${formatCurrency(res.accum.realEndBalance)} · Target needed: ${formatCurrency(res.targetNestEggToday)}`}
            />
            <MetricsGrid
              items={[
                { label: res.surplus >= 0 ? 'Projected surplus (real $)' : 'Projected shortfall (real $)', value: formatCurrency(Math.abs(res.surplus)) },
                { label: '4% rule income / yr (real $)', value: formatCurrency(res.safe4Pct) },
                { label: 'Total contributions', value: formatCurrency(res.accum.totalContributions) },
                { label: 'Investment growth', value: formatCurrency(res.accum.totalInterest) },
              ]}
            />
            <LineChart
              title="Portfolio growth to retirement"
              xLabels={res.accum.rows.map((r) => Math.round(parseNum(s.currentAge) ?? 35) + r.year)}
              series={[
                { label: 'Nominal balance', values: res.accum.rows.map((r) => r.endBalance) },
                { label: "Today's dollars", values: res.accum.rows.map((r) => r.realEndBalance) },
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
