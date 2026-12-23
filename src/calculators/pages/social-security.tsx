import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { calcSocialSecurity } from '../../lib/finance/retirement';
import { formatCurrency, formatPercent, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function SocialSecurityCalc() {
  const [s, set, , reset] = useStringUrlState({
    aime: '5000',
    claimAge: '67',
    fra: '67',
  });

  const res = useMemo(() => {
    const aime = parseNum(s.aime);
    const claimAge = parseNum(s.claimAge);
    const fra = parseNum(s.fra) ?? 67;
    if (aime === null || claimAge === null) return null;
    const primary = calcSocialSecurity({ aime, claimAge, fullRetirementAge: fra });
    if (!primary) return null;
    const ages = [62, 63, 64, 65, 66, 67, 68, 69, 70];
    const monthlyByAge = ages.map((a) => calcSocialSecurity({ aime, claimAge: a, fullRetirementAge: fra })?.monthlyBenefit ?? 0);
    return { primary, ages, monthlyByAge };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField
            label="Average Indexed Monthly Earnings (AIME)"
            name="aime"
            value={s.aime}
            onChange={(v) => set('aime', v)}
            help="Average of your highest 35 indexed earning years divided by 12."
          />
          <FieldRow>
            <NumberField label="Claiming age (62–70)" name="claimAge" value={s.claimAge} onChange={(v) => set('claimAge', v)} />
            <NumberField label="Full Retirement Age" name="fra" value={s.fra} onChange={(v) => set('fra', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label={`Estimated monthly benefit at age ${s.claimAge}`}
              value={formatCurrency(res.primary.monthlyBenefit)}
              sub={`Annual benefit: ${formatCurrency(res.primary.annualBenefit)} · Adjustment factor: ${formatPercent(res.primary.adjustmentFactor, 1)}`}
            />
            <MetricsGrid
              items={[
                { label: 'PIA (at FRA)', value: formatCurrency(res.primary.pia) },
                { label: 'Claim at 62 (min)', value: formatCurrency(res.monthlyByAge[0]) },
                { label: 'Claim at 70 (max)', value: formatCurrency(res.monthlyByAge[8]) },
              ]}
            />
            <LineChart
              title="Monthly benefit by claiming age (2026 bend points)"
              xLabels={res.ages}
              series={[{ label: 'Monthly benefit', values: res.monthlyByAge }]}
            />
          </>
        ) : (
          <EmptyState message="Enter valid AIME and claiming age between 62 and 70." />
        )
      }
    />
  );
}
