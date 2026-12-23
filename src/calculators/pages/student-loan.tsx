import { SimpleLoanTemplate } from '../templates/SimpleLoanTemplate';
export default function StudentLoanCalc() {
  return <SimpleLoanTemplate defaultAmount="35000" defaultRate="6.5" defaultYears="10" defaultExtra="50" csvName="student-loan.csv" />;
}
