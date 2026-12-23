import { SimpleLoanTemplate } from '../templates/SimpleLoanTemplate';
export default function LoanCalc() {
  return <SimpleLoanTemplate defaultAmount="25000" defaultRate="7.5" defaultYears="5" csvName="loan-schedule.csv" />;
}
