import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { calculateEstateTax2026 } from '../../lib/finance/tax/engine';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function EstateTaxCalc() {
  const [s, set, , reset] = useStringUrlState({
    grossEstate: '20000000',
    debts: '0',
    charitable: '0',
    marital: '0',
    priorGifts: '0',
  });

  const res = useMemo(() => {
    const gross = parseNum(s.grossEstate);
    if (gross === null || gross < 0) return null;
    return calculateEstateTax2026({
      grossEstate: gross,
      debtsAndExpenses: Math.max(0, parseNum(s.debts) ?? 0),
      charitableDeduction: Math.max(0, parseNum(s.charitable) ?? 0),
      maritalDeduction: Math.max(0, parseNum(s.marital) ?? 0),
      priorTaxableGifts: Math.max(0, parseNum(s.priorGifts) ?? 0),
    });
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField label="Gross estate value" name="grossEstate" value={s.grossEstate} onChange={(v) => set('grossEstate', v)} />
          <FieldRow>
            <CurrencyField label="Debts & expenses" name="debts" value={s.debts} onChange={(v) => set('debts', v)} />
            <CurrencyField label="Charitable deduction" name="charitable" value={s.charitable} onChange={(v) => set('charitable', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Marital deduction" name="marital" value={s.marital} onChange={(v) => set('marital', v)} />
            <CurrencyField label="Prior taxable gifts" name="priorGifts" value={s.priorGifts} onChange={(v) => set('priorGifts', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Estimated 2026 federal estate tax"
              value={formatCurrency(res.estateTax, true)}
              sub={`Effective rate: ${formatPercent(res.effectiveRate, 2)} · 2026 basic exclusion: $15,000,000`}
            />
            <MetricsGrid
              items={[
                { label: 'Net estate', value: formatCurrency(res.netEstate, true) },
                { label: 'Taxable estate', value: formatCurrency(res.taxableEstate, true) },
                { label: 'Net to heirs (after fed tax)', value: formatCurrency(res.netToHeirs, true) },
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
