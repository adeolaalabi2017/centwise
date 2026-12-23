import { SimpleLoanTemplate } from '../templates/SimpleLoanTemplate';
export default function PersonalLoanCalc() {
  return <SimpleLoanTemplate defaultAmount="15000" defaultRate="11.5" defaultYears="4" defaultFeePct="3" showFee csvName="personal-loan.csv" />;
}
