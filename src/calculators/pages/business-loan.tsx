import { SimpleLoanTemplate } from '../templates/SimpleLoanTemplate';
export default function BusinessLoanCalc() {
  return <SimpleLoanTemplate defaultAmount="100000" defaultRate="9.0" defaultYears="7" defaultFeePct="2" showFee csvName="business-loan.csv" />;
}
