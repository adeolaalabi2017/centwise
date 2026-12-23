import { GrowthTemplate } from '../templates/GrowthTemplate';
export default function SavingsCalc() {
  return <GrowthTemplate defaultInitial="5000" defaultContrib="300" defaultRate="4.5" defaultYears="15" csvName="savings.csv" />;
}
