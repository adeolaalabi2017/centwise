import { GrowthTemplate } from '../templates/GrowthTemplate';
export default function InterestCalc() {
  return <GrowthTemplate defaultInitial="10000" defaultContrib="150" defaultRate="5" defaultYears="10" csvName="interest.csv" />;
}
