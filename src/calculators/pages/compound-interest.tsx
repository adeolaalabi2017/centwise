import { GrowthTemplate } from '../templates/GrowthTemplate';
export default function CompoundInterestCalc() {
  return (
    <GrowthTemplate
      defaultInitial="10000"
      defaultContrib="0"
      defaultRate="5"
      defaultYears="10"
      defaultCompounding="monthly"
      showTaxInflation={false}
      enableSliders
      csvName="compound-interest.csv"
    />
  );
}
