import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { TextAreaField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { averageReturn } from '../../lib/finance/cashflow';
import { formatPercent } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function AverageReturnCalc() {
  const [s, set, , reset] = useStringUrlState({
    returns: '12, -5, 18, 7, 10, -2',
  });

  const res = useMemo(() => {
    const nums = s.returns
      .split(/[\s,;]+/)
      .map((x) => parseFloat(x.replace('%', '')))
      .filter((x) => Number.isFinite(x))
      .map((x) => x / 100);
    if (nums.length === 0) return null;
    const stats = averageReturn(nums);
    return stats ? { ...stats, count: nums.length } : null;
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <TextAreaField
          label="Annual returns (%)"
          name="returns"
          value={s.returns}
          onChange={(v) => set('returns', v)}
          help="Separate values with commas, spaces, or new lines."
          rows={4}
        />
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Geometric average return (CAGR)" value={formatPercent(res.geometric, 2)} sub={`Across ${res.count} periods`} />
            <MetricsGrid
              items={[
                { label: 'Arithmetic average', value: formatPercent(res.arithmetic, 2) },
                { label: 'Cumulative return', value: formatPercent(res.cumulative, 2) },
              ]}
            />
          </>
        ) : (
          <EmptyState message="Enter one or more valid percentage returns greater than -100%." />
        )
      }
    />
  );
}
