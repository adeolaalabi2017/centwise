import { SimpleLoanTemplate } from '../templates/SimpleLoanTemplate';
export default function AmortizationCalc() {
  return <SimpleLoanTemplate defaultAmount="250000" defaultRate="6.5" defaultYears="30" csvName="amortization-schedule.csv" />;
}
