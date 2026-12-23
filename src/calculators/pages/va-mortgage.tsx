import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CheckboxField, CurrencyField, FieldRow, PercentField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { BarBreakdown } from '../../components/Chart';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

function getVaFundingFeeRate(downPct: number, use: string, exempt: boolean): number {
  if (exempt) return 0;
  if (downPct >= 0.1) return 0.0125;
  if (downPct >= 0.05) return 0.015;
  return use === 'subsequent' ? 0.033 : 0.0215;
}

export default function VaMortgageCalc() {
  const [s, set, , reset] = useStringUrlState({
    price: '400000',
    downPct: '0',
    rate: '6.0',
    years: '30',
    use: 'first',
    exempt: '0',
    financeFee: '1',
    tax: '4000',
    insurance: '1500',
  });

  const res = useMemo(() => {
    const price = parseNum(s.price);
    const downPct = (parseNum(s.downPct) ?? 0) / 100;
    const rate = parseNum(s.rate);
    const years = parseNum(s.years);
    const taxYr = parseNum(s.tax) ?? 0;
    const insYr = parseNum(s.insurance) ?? 0;
    if (!price || rate === null || !years || downPct < 0 || downPct >= 1) return null;
    const downPayment = price * downPct;
    const baseLoan = price - downPayment;
    const feeRate = getVaFundingFeeRate(downPct, s.use, s.exempt === '1');
    const fundingFee = baseLoan * feeRate;
    const totalLoan = s.financeFee === '1' ? baseLoan + fundingFee : baseLoan;
    const sched = schedule({ principal: totalLoan, annualRate: rate / 100, months: Math.round(years * 12) });
    if (!sched) return null;
    const monthlyTax = taxYr / 12;
    const monthlyIns = insYr / 12;
    const totalMonthly = sched.monthlyPayment + monthlyTax + monthlyIns;
    return { downPayment, baseLoan, feeRate, fundingFee, totalLoan, monthlyTax, monthlyIns, totalMonthly, sched };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Home price" name="price" value={s.price} onChange={(v) => set('price', v)} />
            <PercentField label="Down payment" name="downPct" value={s.downPct} onChange={(v) => set('downPct', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Interest rate" name="rate" value={s.rate} onChange={(v) => set('rate', v)} />
            <SelectField
              label="Loan term"
              name="years"
              value={s.years}
              onChange={(v) => set('years', v)}
              options={[
                { value: '30', label: '30 years' },
                { value: '15', label: '15 years' },
              ]}
            />
          </FieldRow>
          <SelectField
            label="VA loan usage"
            name="use"
            value={s.use}
            onChange={(v) => set('use', v)}
            options={[
              { value: 'first', label: 'First-time use' },
              { value: 'subsequent', label: 'Subsequent use' },
            ]}
          />
          <FieldRow>
            <CurrencyField label="Property tax / yr" name="tax" value={s.tax} onChange={(v) => set('tax', v)} />
            <CurrencyField label="Home insurance / yr" name="insurance" value={s.insurance} onChange={(v) => set('insurance', v)} />
          </FieldRow>
          <CheckboxField
            label="Exempt from VA funding fee"
            name="exempt"
            checked={s.exempt === '1'}
            onChange={(c) => set('exempt', c ? '1' : '0')}
          />
          <CheckboxField
            label="Roll funding fee into loan"
            name="financeFee"
            checked={s.financeFee === '1'}
            onChange={(c) => set('financeFee', c ? '1' : '0')}
          />
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label="Total monthly VA payment"
              value={formatCurrency(res.totalMonthly)}
              sub={`Funding fee (${formatPercent(res.feeRate, 2)}): ${formatCurrency(res.fundingFee)} · No monthly PMI`}
            />
            <MetricsGrid
              items={[
                { label: 'Principal & interest', value: formatCurrency(res.sched.monthlyPayment) },
                { label: 'Base loan', value: formatCurrency(res.baseLoan) },
                { label: 'Total financed loan', value: formatCurrency(res.totalLoan) },
                { label: 'Total interest', value: formatCurrency(res.sched.totalInterest) },
              ]}
            />
            <BarBreakdown
              title="Monthly payment breakdown"
              items={[
                { label: 'Principal & interest', value: res.sched.monthlyPayment, display: formatCurrency(res.sched.monthlyPayment) },
                { label: 'Property tax', value: res.monthlyTax, display: formatCurrency(res.monthlyTax) },
                { label: 'Home insurance', value: res.monthlyIns, display: formatCurrency(res.monthlyIns) },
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
