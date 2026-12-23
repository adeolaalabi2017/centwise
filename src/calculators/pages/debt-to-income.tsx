import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown } from '../../components/Chart';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function DebtToIncomeCalc() {
  const [s, set, , reset] = useStringUrlState({
    monthlyIncome: '8000',
    housing: '2000',
    auto: '400',
    student: '250',
    cards: '150',
    otherDebt: '0',
  });

  const res = useMemo(() => {
    const inc = parseNum(s.monthlyIncome);
    if (!inc || inc <= 0) return null;
    const housing = Math.max(0, parseNum(s.housing) ?? 0);
    const other =
      Math.max(0, parseNum(s.auto) ?? 0) +
      Math.max(0, parseNum(s.student) ?? 0) +
      Math.max(0, parseNum(s.cards) ?? 0) +
      Math.max(0, parseNum(s.otherDebt) ?? 0);
    const totalDebt = housing + other;
    const front = housing / inc;
    const back = totalDebt / inc;
    const rating = back <= 0.36 ? 'Strong (≤ 36%)' : back <= 0.43 ? 'Manageable (36–43%)' : 'High (> 43%)';
    return { inc, housing, other, totalDebt, front, back, rating };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Gross monthly income" name="monthlyIncome" value={s.monthlyIncome} onChange={(v) => set('monthlyIncome', v)} />
          <CurrencyField label="Housing (rent or PITI)" name="housing" value={s.housing} onChange={(v) => set('housing', v)} />
          <FieldRow>
            <CurrencyField label="Auto loans" name="auto" value={s.auto} onChange={(v) => set('auto', v)} />
            <CurrencyField label="Student loans" name="student" value={s.student} onChange={(v) => set('student', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Credit cards (min)" name="cards" value={s.cards} onChange={(v) => set('cards', v)} />
            <CurrencyField label="Other debt" name="otherDebt" value={s.otherDebt} onChange={(v) => set('otherDebt', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Back-end DTI ratio" value={formatPercent(res.back, 1)} sub={`Status: ${res.rating}`} />
            <MetricsGrid
              items={[
                { label: 'Front-end (housing) DTI', value: formatPercent(res.front, 1) },
                { label: 'Total monthly debt', value: formatCurrency(res.totalDebt) },
                { label: 'Remaining gross income', value: formatCurrency(Math.max(0, res.inc - res.totalDebt)) },
              ]}
            />
            <BarBreakdown
              title="Monthly gross income allocation"
              items={[
                { label: 'Housing', value: res.housing, display: formatCurrency(res.housing) },
                { label: 'Other debt', value: res.other, display: formatCurrency(res.other) },
                { label: 'Remaining', value: Math.max(0, res.inc - res.totalDebt), display: formatCurrency(Math.max(0, res.inc - res.totalDebt)) },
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
