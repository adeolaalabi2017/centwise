import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RefinanceCalc() {
  const [s, set, , reset] = useStringUrlState({
    balance: '300000',
    curRate: '7.25',
    curYearsLeft: '27',
    newRate: '5.75',
    newYears: '30',
    closingCosts: '4500',
  });

  const res = useMemo(() => {
    const bal = parseNum(s.balance);
    const curRate = parseNum(s.curRate);
    const curYears = parseNum(s.curYearsLeft);
    const newRate = parseNum(s.newRate);
    const newYears = parseNum(s.newYears);
    const costs = parseNum(s.closingCosts) ?? 0;
    if (!bal || curRate === null || !curYears || newRate === null || !newYears) return null;
    const cur = schedule({ principal: bal, annualRate: curRate / 100, months: Math.round(curYears * 12) });
    const next = schedule({ principal: bal, annualRate: newRate / 100, months: Math.round(newYears * 12) });
    if (!cur || !next) return null;
    const monthlySavings = cur.monthlyPayment - next.monthlyPayment;
    const breakEvenMonths = monthlySavings > 0 ? costs / monthlySavings : null;
    const lifetimeSavings = cur.totalInterest - next.totalInterest - costs;
    return { cur, next, monthlySavings, breakEvenMonths, lifetimeSavings };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Current loan balance" name="balance" value={s.balance} onChange={(v) => set('balance', v)} />
          <FieldRow>
            <PercentField label="Current rate" name="curRate" value={s.curRate} onChange={(v) => set('curRate', v)} />
            <NumberField label="Years remaining" name="curYearsLeft" suffix="yr" value={s.curYearsLeft} onChange={(v) => set('curYearsLeft', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="New rate" name="newRate" value={s.newRate} onChange={(v) => set('newRate', v)} />
            <NumberField label="New term" name="newYears" suffix="yr" value={s.newYears} onChange={(v) => set('newYears', v)} />
          </FieldRow>
          <CurrencyField label="Refinance closing costs" name="closingCosts" value={s.closingCosts} onChange={(v) => set('closingCosts', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Monthly payment change"
              value={res.monthlySavings >= 0 ? `Save ${formatCurrency(res.monthlySavings)}/mo` : `+${formatCurrency(Math.abs(res.monthlySavings))}/mo`}
              sub={res.breakEvenMonths !== null ? `Break-even: ${formatMonths(res.breakEvenMonths)}` : 'No monthly payment savings'}
            />
            <MetricsGrid
              items={[
                { label: 'Current monthly P&I', value: formatCurrency(res.cur.monthlyPayment) },
                { label: 'New monthly P&I', value: formatCurrency(res.next.monthlyPayment) },
                { label: 'Net lifetime interest diff', value: formatCurrency(res.lifetimeSavings) },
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
