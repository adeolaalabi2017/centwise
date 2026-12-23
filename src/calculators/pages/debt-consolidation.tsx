import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { schedule } from '../../lib/finance/amortize';
import { multiDebtPayoff } from '../../lib/finance/debt';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function DebtConsolidationCalc() {
  const [s, set, , reset] = useStringUrlState({
    d1Bal: '8000',
    d1Rate: '22.0',
    d1Min: '220',
    d2Bal: '6000',
    d2Rate: '18.5',
    d2Min: '170',
    newRate: '9.5',
    newYears: '4',
    newFeePct: '2.0',
  });

  const res = useMemo(() => {
    const debts = [
      { name: 'Debt 1', balance: parseNum(s.d1Bal) ?? 0, annualRate: (parseNum(s.d1Rate) ?? 0) / 100, minPayment: parseNum(s.d1Min) ?? 0 },
      { name: 'Debt 2', balance: parseNum(s.d2Bal) ?? 0, annualRate: (parseNum(s.d2Rate) ?? 0) / 100, minPayment: parseNum(s.d2Min) ?? 0 },
    ].filter((d) => d.balance > 0 && d.minPayment > 0);
    if (debts.length === 0) return null;
    const totalBal = debts.reduce((sum, d) => sum + d.balance, 0);
    const weightedApr = debts.reduce((sum, d) => sum + d.balance * d.annualRate, 0) / totalBal;
    const curPay = multiDebtPayoff(debts, 0, 'avalanche');
    const newRate = parseNum(s.newRate);
    const newYears = parseNum(s.newYears);
    const feePct = (parseNum(s.newFeePct) ?? 0) / 100;
    if (!curPay || newRate === null || !newYears || newYears <= 0) return null;
    const fee = totalBal * Math.max(0, feePct);
    const newLoan = schedule({ principal: totalBal + fee, annualRate: newRate / 100, months: Math.round(newYears * 12) });
    if (!newLoan) return null;
    const netSavings = curPay.totalPaid - newLoan.totalPayment;
    return { totalBal, weightedApr, curPay, newLoan, fee, netSavings };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <h3>Existing debt 1</h3>
          <FieldRow>
            <CurrencyField label="Balance" name="d1Bal" value={s.d1Bal} onChange={(v) => set('d1Bal', v)} />
            <PercentField label="APR" name="d1Rate" value={s.d1Rate} onChange={(v) => set('d1Rate', v)} />
          </FieldRow>
          <CurrencyField label="Monthly payment" name="d1Min" value={s.d1Min} onChange={(v) => set('d1Min', v)} />
          <h3>Existing debt 2</h3>
          <FieldRow>
            <CurrencyField label="Balance" name="d2Bal" value={s.d2Bal} onChange={(v) => set('d2Bal', v)} />
            <PercentField label="APR" name="d2Rate" value={s.d2Rate} onChange={(v) => set('d2Rate', v)} />
          </FieldRow>
          <CurrencyField label="Monthly payment" name="d2Min" value={s.d2Min} onChange={(v) => set('d2Min', v)} />
          <h3>New consolidation loan</h3>
          <FieldRow>
            <PercentField label="New APR" name="newRate" value={s.newRate} onChange={(v) => set('newRate', v)} />
            <NumberField label="Term" name="newYears" suffix="yr" value={s.newYears} onChange={(v) => set('newYears', v)} />
          </FieldRow>
          <PercentField label="Origination / transfer fee" name="newFeePct" value={s.newFeePct} onChange={(v) => set('newFeePct', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label={res.netSavings >= 0 ? 'Estimated total savings' : 'Extra cost of consolidating'}
              value={formatCurrency(Math.abs(res.netSavings))}
              sub={`New payment: ${formatCurrency(res.newLoan.monthlyPayment)} / mo · Weighted current APR: ${formatPercent(res.weightedApr, 2)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Total consolidated balance', value: formatCurrency(res.totalBal) },
                { label: 'Origination fee', value: formatCurrency(res.fee) },
                { label: 'Current total paid', value: formatCurrency(res.curPay.totalPaid) },
                { label: 'New loan total paid', value: formatCurrency(res.newLoan.totalPayment) },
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
