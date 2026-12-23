import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { ScheduleTable } from '../../components/ScheduleTable';
import { depreciationSchedule, type DepreciationMethod } from '../../lib/finance/misc';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function DepreciationCalc() {
  const [s, set, , reset] = useStringUrlState({
    method: 'sl',
    cost: '25000',
    salvage: '5000',
    life: '5',
    factor: '1.5',
  });

  const rows = useMemo(() => {
    const cost = parseNum(s.cost);
    const salvage = parseNum(s.salvage);
    const life = parseNum(s.life);
    const factor = parseNum(s.factor) ?? 1.5;
    if (cost === null || salvage === null || life === null) return null;
    return depreciationSchedule(cost, salvage, life, s.method as DepreciationMethod, factor);
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <SelectField
            label="Depreciation method"
            name="method"
            value={s.method}
            onChange={(v) => set('method', v)}
            options={[
              { value: 'sl', label: 'Straight-Line (SL)' },
              { value: 'ddb', label: 'Double Declining Balance (DDB)' },
              { value: 'db', label: 'Declining Balance (custom factor)' },
              { value: 'syd', label: "Sum-of-the-Years'-Digits (SYD)" },
            ]}
          />
          <FieldRow>
            <CurrencyField label="Asset cost" name="cost" value={s.cost} onChange={(v) => set('cost', v)} />
            <CurrencyField label="Salvage value" name="salvage" value={s.salvage} onChange={(v) => set('salvage', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="Useful life" name="life" suffix="yr" value={s.life} onChange={(v) => set('life', v)} />
            {s.method === 'db' ? (
              <NumberField label="DB factor" name="factor" value={s.factor} onChange={(v) => set('factor', v)} />
            ) : (
              <div />
            )}
          </FieldRow>
        </>
      }
      results={
        rows ? (
          <>
            <PrimaryResult
              label="Year 1 depreciation"
              value={formatCurrency(rows[0].depreciation)}
              sub={`Total depreciable base: ${formatCurrency((parseNum(s.cost) ?? 0) - (parseNum(s.salvage) ?? 0))}`}
            />
            <MetricsGrid
              items={[
                { label: 'Final book value', value: formatCurrency(rows[rows.length - 1].endingBook) },
                { label: 'Total depreciation', value: formatCurrency(rows[rows.length - 1].accumulated) },
              ]}
            />
            {rows.length >= 2 && (
              <LineChart
                title="Ending book value over useful life"
                xLabels={rows.map((r) => r.year)}
                series={[{ label: 'Ending book value', values: rows.map((r) => r.endingBook) }]}
              />
            )}
            <ScheduleTable
              title="Depreciation schedule"
              csvFilename="depreciation-schedule.csv"
              columns={[
                { key: 'year', label: 'Year' },
                { key: 'begin', label: 'Begin book' },
                { key: 'dep', label: 'Depreciation' },
                { key: 'acc', label: 'Accumulated' },
                { key: 'end', label: 'End book' },
              ]}
              rows={rows.map((r) => ({
                year: r.year,
                begin: formatCurrency(r.beginningBook),
                dep: formatCurrency(r.depreciation),
                acc: formatCurrency(r.accumulated),
                end: formatCurrency(r.endingBook),
              }))}
            />
          </>
        ) : (
          <EmptyState message="Ensure asset cost exceeds salvage value and useful life is at least 1 year." />
        )
      }
    />
  );
}
