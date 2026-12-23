import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { inflationForward, inflationHistorical } from '../../lib/finance/misc';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function InflationCalc() {
  const [s, set, , reset] = useStringUrlState({
    mode: 'historical',
    amount: '100',
    fromYear: '2000',
    toYear: '2025',
    rate: '3.0',
    years: '10',
  });

  const res = useMemo(() => {
    const amount = parseNum(s.amount);
    if (amount === null || amount < 0) return null;
    if (s.mode === 'historical') {
      const from = Math.round(parseNum(s.fromYear) ?? 2000);
      const to = Math.round(parseNum(s.toYear) ?? 2025);
      const h = inflationHistorical(amount, from, to);
      return h ? { type: 'hist' as const, ...h, from, to } : null;
    } else {
      const r = parseNum(s.rate);
      const y = parseNum(s.years);
      if (r === null || y === null || y < 0) return null;
      const f = inflationForward(amount, r / 100, y);
      return f ? { type: 'fwd' as const, ...f, y } : null;
    }
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <SelectField
            label="Mode"
            name="mode"
            value={s.mode}
            onChange={(v) => set('mode', v)}
            options={[
              { value: 'historical', label: 'Historical CPI-U (1913–2026)' },
              { value: 'forward', label: 'Future inflation projection' },
            ]}
          />
          <CurrencyField label="Amount" name="amount" value={s.amount} onChange={(v) => set('amount', v)} />
          {s.mode === 'historical' ? (
            <FieldRow>
              <NumberField label="From year" name="fromYear" value={s.fromYear} onChange={(v) => set('fromYear', v)} />
              <NumberField label="To year" name="toYear" value={s.toYear} onChange={(v) => set('toYear', v)} />
            </FieldRow>
          ) : (
            <FieldRow>
              <PercentField label="Annual inflation rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
              <NumberField label="Years" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
            </FieldRow>
          )}
        </>
      }
      results={
        res ? (
          res.type === 'hist' ? (
            <>
              <PrimaryResult
                label={`Equivalent in ${res.to} dollars`}
                value={formatCurrency(res.adjustedAmount)}
                sub={`Cumulative inflation: ${formatPercent(res.totalInflation, 1)} · Avg annual: ${formatPercent(res.avgAnnualRate, 2)}`}
              />
              <MetricsGrid
                items={[
                  { label: `CPI-U (${res.from})`, value: res.fromCpi.toFixed(3) },
                  { label: `CPI-U (${res.to})`, value: res.toCpi.toFixed(3) },
                ]}
              />
            </>
          ) : (
            <>
              <PrimaryResult
                label={`Equivalent cost in ${res.y} years`}
                value={formatCurrency(res.futureCost)}
                sub={`Today's ${formatCurrency(parseNum(s.amount) ?? 0)} buys ${formatCurrency(res.purchasingPower)} in ${res.y} years`}
              />
            </>
          )
        ) : (
          <EmptyState message="Choose years between 1913 and 2026 (2026 is YTD Jan–Nov)." />
        )
      }
    />
  );
}
