import { GrowthTemplate } from '../templates/GrowthTemplate';
export default function CdCalc() {
  return <GrowthTemplate defaultInitial="25000" defaultContrib="0" defaultRate="4.75" defaultYears="12" defaultCompounding="daily" showContrib={false} yearsLabel="CD term" yearsInMonths csvName="cd-schedule.csv" />;
}
