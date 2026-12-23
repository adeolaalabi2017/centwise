import { GrowthTemplate } from '../templates/GrowthTemplate';
export default function AnnuityCalc() {
  return <GrowthTemplate defaultInitial="50000" defaultContrib="500" defaultRate="5.5" defaultYears="15" showTaxInflation={false} csvName="annuity-growth.csv" />;
}
