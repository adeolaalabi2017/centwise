import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { ScheduleTable } from '../../components/ScheduleTable';
import { calcRmd } from '../../lib/finance/retirement';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RmdCalc() {
  const [s, set, , reset] = useStringUrlState({
    age: '73',
    balance: '500000',
    annualReturn: '5.0',
  });

  const res = useMemo(() => {
    const age = parseNum(s.age);
    const bal = parseNum(s.balance);
    const r = (parseNum(s.annualReturn) ?? 0) / 100;
    if (age === null || bal === null || bal < 0 || age < 72 || age > 120) return null;
    const first = calcRmd(bal, age);
    if (!first) return null;
    const rows = [];
    let cur = bal;
    for (let a = Math.floor(age); a <= Math.min(100, Math.floor(age) + 25); a++) {
      const step = calcRmd(cur, a);
      if (!step) break;
      const endBal = (cur - step.rmd) * (1 + r);
      rows.push({
        age: a,
        start: formatCurrency(cur),
        divisor: step.divisor.toFixed(1),
        rmd: formatCurrency(step.rmd),
        end: formatCurrency(Math.max(0, endBal)),
      });
      cur = Math.max(0, endBal);
    }
    return { first, rows };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <NumberField label="Age this year (72–120)" name="age" value={s.age} onChange={(v) => set('age', v)} />
            <PercentField label="Expected annual return" name="annualReturn" value={s.annualReturn} onChange={(v) => set('annualReturn', v)} />
          </FieldRow>
          <CurrencyField label="Prior year-end balance" name="balance" value={s.balance} onChange={(v) => set('balance', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Required Minimum Distribution (this year)"
              value={formatCurrency(res.first.rmd)}
              sub={`IRS Uniform Lifetime divisor: ${res.first.divisor.toFixed(1)} · Monthly equivalent: ${formatCurrency(res.first.rmd / 12)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Distribution factor', value: res.first.divisor.toFixed(1) },
                { label: 'RMD % of balance', value: `${((1 / res.first.divisor) * 100).toFixed(2)}%` },
              ]}
            />
            <ScheduleTable
              title="Projected RMD schedule"
              csvFilename="rmd-schedule.csv"
              columns={[
                { key: 'age', label: 'Age' },
                { key: 'start', label: 'Start balance' },
                { key: 'divisor', label: 'IRS divisor' },
                { key: 'rmd', label: 'RMD' },
                { key: 'end', label: 'End balance' },
              ]}
              rows={res.rows}
            />
          </>
        ) : (
          <EmptyState message="Enter age between 72 and 120 and a valid account balance." />
        )
      }
    />
  );
}
