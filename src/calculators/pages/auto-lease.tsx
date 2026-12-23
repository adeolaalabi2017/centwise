import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown } from '../../components/Chart';
import { formatCurrency, formatPercentRaw, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function AutoLeaseCalc() {
  const [s, set, , reset] = useStringUrlState({
    msrp: '38000',
    capCost: '36000',
    down: '2000',
    residualPct: '58',
    moneyFactor: '0.0025',
    months: '36',
    tax: '6.5',
    fees: '895',
  });

  const res = useMemo(() => {
    const msrp = parseNum(s.msrp);
    const cap = parseNum(s.capCost);
    const down = parseNum(s.down) ?? 0;
    const resPct = parseNum(s.residualPct);
    const mf = parseNum(s.moneyFactor);
    const months = parseNum(s.months);
    const taxRate = (parseNum(s.tax) ?? 0) / 100;
    const fees = parseNum(s.fees) ?? 0;
    if (!msrp || !cap || resPct === null || mf === null || !months || months < 1) return null;
    const residualValue = msrp * (resPct / 100);
    const netCap = Math.max(0, cap + fees - down);
    const monthlyDepreciation = (netCap - residualValue) / months;
    const monthlyFinance = (netCap + residualValue) * mf;
    const preTaxMonthly = monthlyDepreciation + monthlyFinance;
    const monthlyTax = Math.max(0, preTaxMonthly * taxRate);
    const monthlyPayment = preTaxMonthly + monthlyTax;
    const impliedApr = mf * 2400;
    const totalLeaseCost = down + monthlyPayment * months;
    return { residualValue, netCap, monthlyDepreciation, monthlyFinance, monthlyTax, monthlyPayment, impliedApr, totalLeaseCost };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="MSRP" name="msrp" value={s.msrp} onChange={(v) => set('msrp', v)} />
            <CurrencyField label="Negotiated price" name="capCost" value={s.capCost} onChange={(v) => set('capCost', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Down payment / trade" name="down" value={s.down} onChange={(v) => set('down', v)} />
            <CurrencyField label="Acquisition / fees" name="fees" value={s.fees} onChange={(v) => set('fees', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Residual value" name="residualPct" value={s.residualPct} onChange={(v) => set('residualPct', v)} />
            <NumberField label="Money factor" name="moneyFactor" value={s.moneyFactor} onChange={(v) => set('moneyFactor', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="Lease term" name="months" suffix="mo" value={s.months} onChange={(v) => set('months', v)} />
            <PercentField label="Sales tax" name="tax" value={s.tax} onChange={(v) => set('tax', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Monthly lease payment"
              value={formatCurrency(res.monthlyPayment)}
              sub={`Implied APR: ${formatPercentRaw(res.impliedApr, 2)} · Residual: ${formatCurrency(res.residualValue)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Net cap cost', value: formatCurrency(res.netCap) },
                { label: 'Monthly depreciation', value: formatCurrency(res.monthlyDepreciation) },
                { label: 'Monthly finance fee', value: formatCurrency(res.monthlyFinance) },
                { label: 'Monthly tax', value: formatCurrency(res.monthlyTax) },
                { label: 'Total lease cost', value: formatCurrency(res.totalLeaseCost) },
              ]}
            />
            <BarBreakdown
              title="Monthly payment components"
              items={[
                { label: 'Depreciation', value: Math.max(0, res.monthlyDepreciation), display: formatCurrency(res.monthlyDepreciation) },
                { label: 'Finance charge', value: Math.max(0, res.monthlyFinance), display: formatCurrency(res.monthlyFinance) },
                { label: 'Sales tax', value: Math.max(0, res.monthlyTax), display: formatCurrency(res.monthlyTax) },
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
