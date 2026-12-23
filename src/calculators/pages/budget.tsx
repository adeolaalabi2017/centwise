import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown } from '../../components/Chart';
import { budget503020 } from '../../lib/finance/misc';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function BudgetCalc() {
  const [s, set, , reset] = useStringUrlState({
    netIncome: '6000',
    housing: '1800',
    utilities: '250',
    groceries: '600',
    transport: '450',
    debtMin: '300',
    dining: '400',
    entertainment: '250',
    shopping: '300',
    savings: '900',
  });

  const res = useMemo(() => {
    const inc = parseNum(s.netIncome);
    if (inc === null || inc < 0) return null;
    const needs =
      Math.max(0, parseNum(s.housing) ?? 0) +
      Math.max(0, parseNum(s.utilities) ?? 0) +
      Math.max(0, parseNum(s.groceries) ?? 0) +
      Math.max(0, parseNum(s.transport) ?? 0) +
      Math.max(0, parseNum(s.debtMin) ?? 0);
    const wants =
      Math.max(0, parseNum(s.dining) ?? 0) +
      Math.max(0, parseNum(s.entertainment) ?? 0) +
      Math.max(0, parseNum(s.shopping) ?? 0);
    const savings = Math.max(0, parseNum(s.savings) ?? 0);
    const allocated = needs + wants + savings;
    const remaining = inc - allocated;
    const target = budget503020(inc)!;
    return { inc, needs, wants, savings, allocated, remaining, target };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Monthly net (take-home) income" name="netIncome" value={s.netIncome} onChange={(v) => set('netIncome', v)} />
          <h3>Needs</h3>
          <FieldRow>
            <CurrencyField label="Housing" name="housing" value={s.housing} onChange={(v) => set('housing', v)} />
            <CurrencyField label="Utilities" name="utilities" value={s.utilities} onChange={(v) => set('utilities', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Groceries" name="groceries" value={s.groceries} onChange={(v) => set('groceries', v)} />
            <CurrencyField label="Transportation" name="transport" value={s.transport} onChange={(v) => set('transport', v)} />
          </FieldRow>
          <CurrencyField label="Minimum debt payments" name="debtMin" value={s.debtMin} onChange={(v) => set('debtMin', v)} />
          <h3>Wants</h3>
          <FieldRow>
            <CurrencyField label="Dining out" name="dining" value={s.dining} onChange={(v) => set('dining', v)} />
            <CurrencyField label="Entertainment" name="entertainment" value={s.entertainment} onChange={(v) => set('entertainment', v)} />
          </FieldRow>
          <CurrencyField label="Shopping & misc" name="shopping" value={s.shopping} onChange={(v) => set('shopping', v)} />
          <h3>Savings & investing</h3>
          <CurrencyField label="Monthly savings / investing" name="savings" value={s.savings} onChange={(v) => set('savings', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label={res.remaining >= 0 ? 'Unallocated monthly surplus' : 'Monthly budget shortfall'}
              value={formatCurrency(Math.abs(res.remaining))}
              sub={`Savings rate: ${res.inc > 0 ? formatPercent(res.savings / res.inc, 1) : '0%'}`}
            />
            <MetricsGrid
              items={[
                { label: 'Needs (50% target)', value: `${formatCurrency(res.needs, true)} / ${formatCurrency(res.target.needs, true)}` },
                { label: 'Wants (30% target)', value: `${formatCurrency(res.wants, true)} / ${formatCurrency(res.target.wants, true)}` },
                { label: 'Savings (20% target)', value: `${formatCurrency(res.savings, true)} / ${formatCurrency(res.target.savings, true)}` },
              ]}
            />
            <BarBreakdown
              title="Actual monthly budget breakdown"
              items={[
                { label: 'Needs', value: res.needs, display: formatCurrency(res.needs) },
                { label: 'Wants', value: res.wants, display: formatCurrency(res.wants) },
                { label: 'Savings', value: res.savings, display: formatCurrency(res.savings) },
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
