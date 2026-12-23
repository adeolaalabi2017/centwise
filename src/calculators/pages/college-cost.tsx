import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { pmt } from '../../lib/finance/tvm';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function CollegeCostCalc() {
  const [s, set, , reset] = useStringUrlState({
    annualCost: '30000',
    collegeYears: '4',
    yearsUntilStart: '12',
    currentSavings: '15000',
    tuitionInflation: '5.0',
    investReturn: '6.5',
  });

  const res = useMemo(() => {
    const cost0 = parseNum(s.annualCost);
    const dur = Math.max(1, Math.round(parseNum(s.collegeYears) ?? 4));
    const startY = parseNum(s.yearsUntilStart);
    const saved = Math.max(0, parseNum(s.currentSavings) ?? 0);
    const inf = (parseNum(s.tuitionInflation) ?? 5) / 100;
    const ret = (parseNum(s.investReturn) ?? 6.5) / 100;
    if (!cost0 || startY === null || startY < 0) return null;

    let pvAtStartNeeded = 0;
    let totalNominalCost = 0;
    for (let i = 0; i < dur; i++) {
      const yrCost = cost0 * Math.pow(1 + inf, startY + i);
      totalNominalCost += yrCost;
      pvAtStartNeeded += yrCost / Math.pow(1 + ret, i);
    }

    const futureSavings = saved * Math.pow(1 + ret, startY);
    const gap = Math.max(0, pvAtStartNeeded - futureSavings);
    const monthlyNeeded = startY > 0 ? pmt(ret / 12, Math.round(startY * 12), 0, -gap) ?? 0 : gap;
    return { totalNominalCost, pvAtStartNeeded, futureSavings, gap, monthlyNeeded };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Annual cost (today's $)" name="annualCost" value={s.annualCost} onChange={(v) => set('annualCost', v)} />
            <NumberField label="Years in college" name="collegeYears" suffix="yr" value={s.collegeYears} onChange={(v) => set('collegeYears', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="Years until start" name="yearsUntilStart" suffix="yr" value={s.yearsUntilStart} onChange={(v) => set('yearsUntilStart', v)} />
            <CurrencyField label="Current college savings" name="currentSavings" value={s.currentSavings} onChange={(v) => set('currentSavings', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Tuition inflation / yr" name="tuitionInflation" value={s.tuitionInflation} onChange={(v) => set('tuitionInflation', v)} />
            <PercentField label="Investment return / yr" name="investReturn" value={s.investReturn} onChange={(v) => set('investReturn', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Monthly savings needed (529 / brokerage)"
              value={formatCurrency(res.monthlyNeeded)}
              sub={`Projected total cost across ${s.collegeYears} yr: ${formatCurrency(res.totalNominalCost, true)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Target balance at start', value: formatCurrency(res.pvAtStartNeeded, true) },
                { label: 'Projected existing savings', value: formatCurrency(res.futureSavings, true) },
                { label: 'Remaining funding gap', value: formatCurrency(res.gap, true) },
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
