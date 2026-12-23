import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { schedule } from '../../lib/finance/amortize';
import { irr } from '../../lib/finance/cashflow';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RentalPropertyCalc() {
  const [s, set, , reset] = useStringUrlState({
    price: '300000',
    downPct: '25',
    closingCosts: '6000',
    rate: '7.0',
    years: '30',
    monthlyRent: '2400',
    vacancyPct: '5',
    expensesMonthly: '650',
    appreciation: '3.0',
    holdYears: '10',
  });

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const downPct = (parseNum(s.downPct) ?? 25) / 100;
    const close = parseNum(s.closingCosts) ?? 0;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    const rent = parseNum(s.monthlyRent);
    const vac = (parseNum(s.vacancyPct) ?? 0) / 100;
    const exp = parseNum(s.expensesMonthly) ?? 0;
    const appr = (parseNum(s.appreciation) ?? 0) / 100;
    const hold = Math.max(1, Math.round(parseNum(s.holdYears) ?? 10));
    if (!price || rate === null || !years || !rent) return null;

    const down = price * downPct;
    const totalCashIn = down + close;
    const loan = price - down;
    const sched = schedule({ principal: loan, annualRate: rate / 100, months: Math.round(years * 12) });
    if (!sched) return null;

    const effectiveRentYr = rent * 12 * (1 - vac);
    const operatingExpYr = exp * 12;
    const noi = effectiveRentYr - operatingExpYr;
    const capRate = noi / price;
    const debtServiceYr = sched.monthlyPayment * 12;
    const annualCashFlow = noi - debtServiceYr;
    const cashOnCash = totalCashIn > 0 ? annualCashFlow / totalCashIn : 0;

    const exitValue = price * Math.pow(1 + appr, hold);
    const remBal = sched.yearlyRows[Math.min(hold, sched.yearlyRows.length) - 1]?.endingBalance ?? 0;
    const netSale = exitValue * 0.94 - remBal;
    const flows = [-totalCashIn];
    for (let y = 1; y <= hold; y++) {
      flows.push(y === hold ? annualCashFlow + netSale : annualCashFlow);
    }
    const irrVal = irr(flows);

    return { noi, capRate, monthlyCashFlow: annualCashFlow / 12, annualCashFlow, cashOnCash, totalCashIn, irrVal, sched };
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
            <CurrencyField label="Closing / rehab costs" name="closingCosts" value={s.closingCosts} onChange={(v) => set('closingCosts', v)} />
            <PercentField label="Loan rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Monthly rent" name="monthlyRent" value={s.monthlyRent} onChange={(v) => set('monthlyRent', v)} />
            <PercentField label="Vacancy rate" name="vacancyPct" value={s.vacancyPct} onChange={(v) => set('vacancyPct', v)} />
          </FieldRow>
          <FieldRow>
            <CurrencyField label="Operating expenses / mo" name="expensesMonthly" value={s.expensesMonthly} onChange={(v) => set('expensesMonthly', v)} />
            <PercentField label="Appreciation / yr" name="appreciation" value={s.appreciation} onChange={(v) => set('appreciation', v)} />
          </FieldRow>
          <NumberField label="Hold period" name="holdYears" suffix="yr" value={s.holdYears} onChange={(v) => set('holdYears', v)} />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Monthly pre-tax cash flow"
              value={formatCurrency(res.monthlyCashFlow)}
              sub={`Annual: ${formatCurrency(res.annualCashFlow)} · Cap rate: ${formatPercent(res.capRate, 2)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Cash-on-cash return', value: formatPercent(res.cashOnCash, 2) },
                { label: 'Annual NOI', value: formatCurrency(res.noi) },
                { label: 'Total cash invested', value: formatCurrency(res.totalCashIn) },
                { label: 'Monthly mortgage P&I', value: formatCurrency(res.sched.monthlyPayment) },
                { label: `${s.holdYears}-yr IRR`, value: res.irrVal !== null ? formatPercent(res.irrVal, 2) : '—' },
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
