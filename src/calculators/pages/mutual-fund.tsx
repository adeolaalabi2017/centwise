import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { project } from '../../lib/finance/growth';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function MutualFundCalc() {
  const [s, set, , reset] = useStringUrlState({
    initial: '25000',
    monthly: '500',
    years: '20',
    grossReturn: '8.0',
    expenseRatio: '0.65',
    frontLoad: '0',
  });

  const res = useMemo(() => {
    const initial = parseNum(s.initial) ?? 0;
    const monthly = parseNum(s.monthly) ?? 0;
    const years = parseNum(s.years);
    const gross = (parseNum(s.grossReturn) ?? 0) / 100;
    const er = (parseNum(s.expenseRatio) ?? 0) / 100;
    const load = (parseNum(s.frontLoad) ?? 0) / 100;
    if (!years || years < 1 || load < 0 || load >= 1) return null;
    const noFees = project({ initial, contribution: monthly, annualRate: gross, compounding: 'monthly', years });
    const withFees = project({
      initial: initial * (1 - load),
      contribution: monthly * (1 - load),
      annualRate: gross - er,
      compounding: 'monthly',
      years,
    });
    if (!noFees || !withFees) return null;
    return { noFees, withFees, feeCost: noFees.endBalance - withFees.endBalance };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Initial investment" name="initial" value={s.initial} onChange={(v) => set('initial', v)} />
            <CurrencyField label="Monthly contribution" name="monthly" value={s.monthly} onChange={(v) => set('monthly', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="Holding period" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
            <PercentField label="Gross annual return" name="grossReturn" value={s.grossReturn} onChange={(v) => set('grossReturn', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Expense ratio" name="expenseRatio" value={s.expenseRatio} onChange={(v) => set('expenseRatio', v)} />
            <PercentField label="Front-end sales load" name="frontLoad" value={s.frontLoad} onChange={(v) => set('frontLoad', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Ending balance (after fees)"
              value={formatCurrency(res.withFees.endBalance)}
              sub={`Total lost to fees & missed growth: ${formatCurrency(res.feeCost)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Ending balance (no fees)', value: formatCurrency(res.noFees.endBalance) },
                { label: 'Cost of fees', value: formatCurrency(res.feeCost) },
              ]}
            />
            <LineChart
              title="Portfolio growth: no fees vs after fees"
              xLabels={res.noFees.rows.map((r) => r.year)}
              series={[
                { label: 'Without fees', values: res.noFees.rows.map((r) => r.endBalance) },
                { label: 'After fees', values: res.withFees.rows.map((r) => r.endBalance) },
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
