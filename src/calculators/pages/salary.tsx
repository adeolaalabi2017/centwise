import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, FieldRow, NumberField, SelectField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function SalaryCalc() {
  const [s, set, , reset] = useStringUrlState({
    amount: '35',
    period: 'hourly',
    hoursPerWeek: '40',
    daysPerWeek: '5',
    holidays: '10',
    vacationDays: '15',
  });

  const res = useMemo(() => {
    const amt = parseNum(s.amount);
    const hpw = parseNum(s.hoursPerWeek) ?? 40;
    const dpw = parseNum(s.daysPerWeek) ?? 5;
    const hol = parseNum(s.holidays) ?? 0;
    const vac = parseNum(s.vacationDays) ?? 0;
    if (amt === null || amt < 0 || hpw <= 0 || dpw <= 0) return null;

    const totalHoursYr = hpw * 52;
    const hoursPerDay = hpw / dpw;
    const paidOffDays = Math.max(0, hol + vac);
    const workedDays = Math.max(1, dpw * 52 - paidOffDays);
    const workedHours = workedDays * hoursPerDay;

    let annual = 0;
    switch (s.period) {
      case 'hourly':
        annual = amt * totalHoursYr;
        break;
      case 'daily':
        annual = amt * dpw * 52;
        break;
      case 'weekly':
        annual = amt * 52;
        break;
      case 'biweekly':
        annual = amt * 26;
        break;
      case 'semimonthly':
        annual = amt * 24;
        break;
      case 'monthly':
        annual = amt * 12;
        break;
      default:
        annual = amt;
    }

    const adjFactor = workedHours / totalHoursYr;
    return {
      annual,
      monthly: annual / 12,
      semimonthly: annual / 24,
      biweekly: annual / 26,
      weekly: annual / 52,
      daily: annual / (dpw * 52),
      hourly: annual / totalHoursYr,
      adjAnnual: annual * adjFactor,
      adjHourly: annual / workedHours,
    };
  }, [s]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <FieldRow>
            <CurrencyField label="Salary amount" name="amount" value={s.amount} onChange={(v) => set('amount', v)} />
            <SelectField
              label="Per"
              name="period"
              value={s.period}
              onChange={(v) => set('period', v)}
              options={[
                { value: 'hourly', label: 'Hour' },
                { value: 'daily', label: 'Day' },
                { value: 'weekly', label: 'Week' },
                { value: 'biweekly', label: 'Biweek' },
                { value: 'semimonthly', label: 'Semimonth' },
                { value: 'monthly', label: 'Month' },
                { value: 'annual', label: 'Year' },
              ]}
            />
          </FieldRow>
          <FieldRow>
            <NumberField label="Hours per week" name="hoursPerWeek" value={s.hoursPerWeek} onChange={(v) => set('hoursPerWeek', v)} />
            <NumberField label="Days per week" name="daysPerWeek" value={s.daysPerWeek} onChange={(v) => set('daysPerWeek', v)} />
          </FieldRow>
          <FieldRow>
            <NumberField label="Holidays per year" name="holidays" value={s.holidays} onChange={(v) => set('holidays', v)} />
            <NumberField label="Vacation days / yr" name="vacationDays" value={s.vacationDays} onChange={(v) => set('vacationDays', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult label="Annual salary (unadjusted)" value={formatCurrency(res.annual)} sub={`Adjusted if unpaid time off: ${formatCurrency(res.adjAnnual)}`} />
            <MetricsGrid
              items={[
                { label: 'Hourly', value: formatCurrency(res.hourly) },
                { label: 'Daily', value: formatCurrency(res.daily) },
                { label: 'Weekly', value: formatCurrency(res.weekly) },
                { label: 'Biweekly', value: formatCurrency(res.biweekly) },
                { label: 'Semimonthly', value: formatCurrency(res.semimonthly) },
                { label: 'Monthly', value: formatCurrency(res.monthly) },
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
