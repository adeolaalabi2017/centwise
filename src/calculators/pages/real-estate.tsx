import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { schedule } from '../../lib/finance/amortize';
import { irr } from '../../lib/finance/cashflow';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RealEstateCalc() {
  const [s, set, , reset] = useStringUrlState({
    price: '450000',
    downPct: '20',
    rate: '6.5',
    years: '30',
    appreciation: '3.5',
    holdYears: '10',
    annualCosts: '6000',
    sellingCostPct: '6.0',
  });

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const downPct = (parseNum(s.downPct) ?? 20) / 100;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    const appr = (parseNum(s.appreciation) ?? 0) / 100;
    const hold = Math.max(1, Math.round(parseNum(s.holdYears) ?? 10));
    const annCosts = parseNum(s.annualCosts) ?? 0;
    const sellPct = (parseNum(s.sellingCostPct) ?? 6) / 100;
    if (!price || rate === null || !years) return null;

    const down = price * downPct;
    const loan = price - down;
    const sched = schedule({ principal: loan, annualRate: rate / 100, months: Math.round(years * 12) });
    if (!sched) return null;
    const salePrice = price * Math.pow(1 + appr, hold);
    const sellingCosts = salePrice * sellPct;
    const remBal = sched.yearlyRows[Math.min(hold, sched.yearlyRows.length) - 1]?.endingBalance ?? 0;
    const netProceeds = salePrice - sellingCosts - remBal;
    const totalOutflowYr = sched.monthlyPayment * 12 + annCosts;
    const flows = [-down];
    for (let y = 1; y <= hold; y++) {
      flows.push(y === hold ? netProceeds - totalOutflowYr : -totalOutflowYr);
    }
    const irrVal = irr(flows);
    return { salePrice, sellingCosts, remBal, netProceeds, irrVal, totalEquityGain: netProceeds - down };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Purchase price" name="price" value={s.price} onChange={(v) => set('price', v)} />
            <PercentField label="Down payment %" name="downPct" value={s.downPct} onChange={(v) => set('downPct', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Mortgage rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <NumberField label="Loan term" name="years" suffix="yr" value={s.years} onChange={(v) => set('years', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Appreciation / yr" name="appreciation" value={s.appreciation} onChange={(v) => set('appreciation', v)} />
            <NumberField label="Holding period" name="holdYears" suffix="yr" value={s.holdYears} onChange={(v) => set('holdYears', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Taxes/ins/maint / yr" name="annualCosts" value={s.annualCosts} onChange={(v) => set('annualCosts', v)} />
            <PercentField label="Selling cost %" name="sellingCostPct" value={s.sellingCostPct} onChange={(v) => set('sellingCostPct', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label={`Net proceeds after ${s.holdYears} years`}
              value={formatCurrency(res.netProceeds, true)}
              sub={`Projected sale price: ${formatCurrency(res.salePrice, true)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Remaining mortgage', value: formatCurrency(res.remBal, true) },
                { label: 'Selling costs', value: formatCurrency(res.sellingCosts, true) },
                { label: 'Net equity gain', value: formatCurrency(res.totalEquityGain, true) },
                { label: 'Cash flow IRR (owner-occ.)', value: res.irrVal !== null ? formatPercent(res.irrVal, 2) : '—' },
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
