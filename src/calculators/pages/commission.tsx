import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { tieredCommission } from '../../lib/finance/misc';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function CommissionCalc() {
  const [s, set, , reset] = useStringUrlState({
    mode: 'flat',
    sales: '120000',
    baseSalary: '40000',
    flatRate: '6.0',
    tier1Max: '50000',
    tier1Rate: '4.0',
    tier2Max: '100000',
    tier2Rate: '7.0',
    tier3Rate: '10.0',
  });

  const res = useMemo(() => {
    const sales = parseNum(s.sales);
    const base = parseNum(s.baseSalary) ?? 0;
    if (sales === null || sales < 0) return null;
    if (s.mode === 'flat') {
      const r = (parseNum(s.flatRate) ?? 0) / 100;
      const comm = sales * Math.max(0, r);
      return { commission: comm, effectiveRate: sales > 0 ? comm / sales : 0, totalPay: base + comm, base };
    }
    const t1 = parseNum(s.tier1Max) ?? 50000;
    const t2 = parseNum(s.tier2Max) ?? 100000;
    const calc = tieredCommission(sales, [
      { upTo: t1, rate: (parseNum(s.tier1Rate) ?? 0) / 100 },
      { upTo: t2, rate: (parseNum(s.tier2Rate) ?? 0) / 100 },
      { upTo: null, rate: (parseNum(s.tier3Rate) ?? 0) / 100 },
    ]);
    if (!calc) return null;
    return { commission: calc.totalCommission, effectiveRate: calc.effectiveRate, totalPay: base + calc.totalCommission, base };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <SelectField
            label="Commission structure"
            name="mode"
            value={s.mode}
            onChange={(v) => set('mode', v)}
            options={[
              { value: 'flat', label: 'Flat rate' },
              { value: 'tiered', label: 'Tiered bands' },
            ]}
          />
          <FieldRow>
            <CurrencyField label="Total sales volume" name="sales" value={s.sales} onChange={(v) => set('sales', v)} />
            <CurrencyField label="Base salary (optional)" name="baseSalary" value={s.baseSalary} onChange={(v) => set('baseSalary', v)} />
          </FieldRow>
          {s.mode === 'flat' ? (
            <PercentField label="Commission rate" name="flatRate" value={s.flatRate} onChange={(v) => set('flatRate', v)} />
          ) : (
            <>
              <FieldRow>
                <CurrencyField label="Tier 1 up to" name="tier1Max" value={s.tier1Max} onChange={(v) => set('tier1Max', v)} />
                <PercentField label="Tier 1 rate" name="tier1Rate" value={s.tier1Rate} onChange={(v) => set('tier1Rate', v)} />
              </FieldRow>
              <FieldRow>
                <CurrencyField label="Tier 2 up to" name="tier2Max" value={s.tier2Max} onChange={(v) => set('tier2Max', v)} />
                <PercentField label="Tier 2 rate" name="tier2Rate" value={s.tier2Rate} onChange={(v) => set('tier2Rate', v)} />
              </FieldRow>
              <PercentField label="Above Tier 2 rate" name="tier3Rate" value={s.tier3Rate} onChange={(v) => set('tier3Rate', v)} />
            </>
          )}
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Total compensation" value={formatCurrency(res.totalPay)} sub={`Commission earned: ${formatCurrency(res.commission)} (${formatPercent(res.effectiveRate, 2)} effective)`} />
            <MetricsGrid
              items={[
                { label: 'Base salary', value: formatCurrency(res.base) },
                { label: 'Commission', value: formatCurrency(res.commission) },
                { label: 'Effective commission rate', value: formatPercent(res.effectiveRate, 2) },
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
