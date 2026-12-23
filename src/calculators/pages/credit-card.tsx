import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { creditCardMinPayoff } from '../../lib/finance/debt';
import { formatCurrency, formatMonths, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function CreditCardCalc() {
  const [s, set, , reset] = useStringUrlState({
    balance: '5000',
    apr: '21.99',
    monthlyPayment: '175',
    minPct: '2.0',
    minFloor: '25',
  });

  const res = useMemo(() => {
    const bal = parseNum(s.balance);
    const apr = parseNum(s.apr);
    const fixedPay = parseNum(s.monthlyPayment);
    const minPct = (parseNum(s.minPct) ?? 2) / 100;
    const minFloor = parseNum(s.minFloor) ?? 25;
    if (!bal || apr === null || bal <= 0 || apr < 0) return null;
    const fixed = fixedPay && fixedPay > 0 ? creditCardMinPayoff(bal, apr / 100, minPct, minFloor, fixedPay) : null;
    const minimum = creditCardMinPayoff(bal, apr / 100, minPct, minFloor);
    if (!fixed && !minimum) return null;
    return { fixed, minimum };
  }, [s]);

  const chart = useMemo(() => {
    if (!res?.fixed) return null;
    const len = Math.max(res.fixed.balanceHistory.length, Math.min(res.minimum?.balanceHistory.length ?? 0, 120));
    const x = Array.from({ length: len }, (_, i) => i);
    return {
      x,
      fixed: x.map((i) => res.fixed!.balanceHistory[i] ?? 0),
      min: res.minimum ? x.map((i) => res.minimum!.balanceHistory[i] ?? 0) : null,
    };
  }, [res]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Card balance" name="balance" value={s.balance} onChange={(v) => set('balance', v)} />
            <PercentField label="APR" name="apr" value={s.apr} onChange={(v) => set('apr', v)} />
          </FieldRow>
          <CurrencyField label="Planned fixed monthly payment" name="monthlyPayment" value={s.monthlyPayment} onChange={(v) => set('monthlyPayment', v)} />
          <FieldRow>
            <PercentField label="Minimum payment %" name="minPct" value={s.minPct} onChange={(v) => set('minPct', v)} />
            <CurrencyField label="Minimum floor" name="minFloor" value={s.minFloor} onChange={(v) => set('minFloor', v)} />
          </FieldRow>
        </>
      }
      results={
        res?.fixed ? (
          <>
            <PrimaryResult
              label="Payoff time (fixed payment)"
              value={formatMonths(res.fixed.months)}
              sub={`Total interest: ${formatCurrency(res.fixed.totalInterest)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Total paid (fixed)', value: formatCurrency(res.fixed.totalPaid) },
                ...(res.minimum
                  ? [
                      { label: 'Minimum-only payoff', value: formatMonths(res.minimum.months) },
                      { label: 'Minimum-only interest', value: formatCurrency(res.minimum.totalInterest) },
                      { label: 'Interest saved vs min', value: formatCurrency(Math.max(0, res.minimum.totalInterest - res.fixed.totalInterest)) },
                    ]
                  : []),
              ]}
            />
            {chart && (
              <LineChart
                title="Balance payoff comparison"
                xLabels={chart.x}
                series={[
                  { label: 'Fixed payment', values: chart.fixed },
                  ...(chart.min ? [{ label: 'Minimum payments', values: chart.min }] : []),
                ]}
              />
            )}
          </>
        ) : (
          <EmptyState message="Payment must exceed monthly interest charges." />
        )
      }
    />
  );
}
