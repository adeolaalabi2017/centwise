import { useMemo, useState } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { multiDebtPayoff, type DebtItem } from '../../lib/finance/debt';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';

export interface MultiDebtTemplateProps {
  initialDebts: Array<{ name: string; balance: string; rate: string; min: string }>;
  defaultExtra?: string;
}

export function MultiDebtTemplate({ initialDebts, defaultExtra = '200' }: MultiDebtTemplateProps) {
  const [debts, setDebts] = useState(initialDebts);
  const [extra, setExtra] = useState(defaultExtra);

  const res = useMemo(() => {
    const items: DebtItem[] = debts
      .map((d) => ({
        name: d.name.trim() || 'Debt',
        balance: parseNum(d.balance) ?? 0,
        annualRate: (parseNum(d.rate) ?? 0) / 100,
        minPayment: parseNum(d.min) ?? 0,
      }))
      .filter((d) => d.balance > 0 && d.minPayment > 0);
    if (items.length === 0) return null;
    const ex = parseNum(extra) ?? 0;
    const avalanche = multiDebtPayoff(items, ex, 'avalanche');
    const snowball = multiDebtPayoff(items, ex, 'snowball');
    if (!avalanche || !snowball) return null;
    return { avalanche, snowball, savings: Math.max(0, snowball.totalInterest - avalanche.totalInterest) };
  }, [debts, extra]);

  const updateDebt = (idx: number, key: 'name' | 'balance' | 'rate' | 'min', value: string) => {
    setDebts((prev) => prev.map((d, i) => (i === idx ? { ...d, [key]: value } : d)));
  };

  const addDebt = () => {
    setDebts((prev) => [...prev, { name: `Debt ${prev.length + 1}`, balance: '2000', rate: '18.0', min: '60' }]);
  };

  const removeDebt = (idx: number) => {
    setDebts((prev) => prev.filter((_, i) => i !== idx));
  };

  const chart = useMemo(() => {
    if (!res) return null;
    const len = Math.max(res.avalanche.balanceHistory.length, res.snowball.balanceHistory.length);
    const x = Array.from({ length: len }, (_, i) => i);
    return {
      x,
      av: x.map((i) => res.avalanche.balanceHistory[i] ?? 0),
      sb: x.map((i) => res.snowball.balanceHistory[i] ?? 0),
    };
  }, [res]);

  return (
    <CalculatorShell
      onReset={() => {
        setDebts(initialDebts);
        setExtra(defaultExtra);
      }}
      inputs={
        <>
          <CurrencyField label="Extra monthly payment" name="extra" value={extra} onChange={setExtra} />
          {debts.map((d, idx) => (
            <div class="debt-item" key={idx}>
              <div class="debt-item-head">
                <span>{d.name || `Debt ${idx + 1}`}</span>
                {debts.length > 1 && (
                  <button type="button" class="btn" style={{ padding: '2px 8px', fontSize: '0.78rem' }} onClick={() => removeDebt(idx)}>
                    Remove
                  </button>
                )}
              </div>
              <FieldRow>
                <CurrencyField label="Balance" value={d.balance} onChange={(v) => updateDebt(idx, 'balance', v)} />
                <PercentField label="APR" value={d.rate} onChange={(v) => updateDebt(idx, 'rate', v)} />
              </FieldRow>
              <CurrencyField label="Minimum payment" value={d.min} onChange={(v) => updateDebt(idx, 'min', v)} />
            </div>
          ))}
          <button type="button" class="btn" style={{ marginTop: 8 }} onClick={addDebt}>
            + Add another debt
          </button>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Avalanche payoff time"
              value={formatMonths(res.avalanche.months)}
              sub={`Interest saved vs snowball: ${formatCurrency(res.savings)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Avalanche interest', value: formatCurrency(res.avalanche.totalInterest) },
                { label: 'Snowball payoff', value: formatMonths(res.snowball.months) },
                { label: 'Snowball interest', value: formatCurrency(res.snowball.totalInterest) },
              ]}
            />
            {chart && (
              <LineChart
                title="Combined balance: avalanche vs snowball"
                xLabels={chart.x}
                series={[
                  { label: 'Avalanche (highest APR first)', values: chart.av },
                  { label: 'Snowball (lowest balance first)', values: chart.sb },
                ]}
              />
            )}
          </>
        ) : (
          <EmptyState message="Ensure minimum payments plus extra cover monthly interest." />
        )
      }
    />
  );
}

export default function CreditCardPayoffCalc() {
  return (
    <MultiDebtTemplate
      initialDebts={[
        { name: 'Card 1', balance: '6000', rate: '23.99', min: '150' },
        { name: 'Card 2', balance: '3500', rate: '18.99', min: '90' },
        { name: 'Card 3', balance: '1800', rate: '15.49', min: '55' },
      ]}
      defaultExtra="250"
    />
  );
}
