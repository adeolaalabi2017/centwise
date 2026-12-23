import { useMemo } from 'preact/hooks';
import { CalculatorShell } from '../../components/CalculatorShell';
import { CurrencyField, DownPaymentField, FieldRow, NumberField, PercentField } from '../../components/Fields';
import { EmptyState, MetricsGrid, PrimaryResult } from '../../components/ResultCard';
import { LineChart } from '../../components/Chart';
import { schedule } from '../../lib/finance/amortize';
import { formatCurrency, parseNum } from '../../lib/format';
import { useStringUrlState } from '../../lib/urlState';

export default function RentVsBuyCalc() {
  const [s, set, patch, reset] = useStringUrlState({
    homePrice: '400000',
    downPct: '20',
    downMode: 'percent',
    rate: '6.5',
    years: '10',
    appreciation: '3.0',
    monthlyRent: '2200',
    rentGrowth: '3.0',
    investReturn: '6.5',
    taxInsMaintPct: '2.2',
  });

  const downMode = s.downMode === 'dollar' ? 'dollar' : 'percent';
  const parsedPrice = parseNum(s.homePrice);

  const res = useMemo(() => {
    const price = parseNum(s.homePrice);
    const rawDown = parseNum(s.downPct) ?? (downMode === 'percent' ? 20 : 80000);
    const rate = parseNum(s.rate);
    const years = Math.max(1, Math.min(40, Math.round(parseNum(s.years) ?? 10)));
    const appr = (parseNum(s.appreciation) ?? 0) / 100;
    const rent0 = parseNum(s.monthlyRent);
    const rg = (parseNum(s.rentGrowth) ?? 0) / 100;
    const invR = (parseNum(s.investReturn) ?? 0) / 100;
    const ownPct = (parseNum(s.taxInsMaintPct) ?? 2.2) / 100;
    if (!price || rate === null || !rent0) return null;

    const down = downMode === 'percent' ? price * (Math.max(0, rawDown) / 100) : Math.max(0, rawDown);
    const buyClose = price * 0.03;
    const loan = Math.max(0, price - down);
    const sched = loan > 0 ? schedule({ principal: loan, annualRate: rate / 100, months: 360 }) : null;

    let renterPortfolio = down + buyClose;
    let rent = rent0;
    const buyEquity: number[] = [];
    const rentWealth: number[] = [];
    const xYears: number[] = [];

    for (let y = 1; y <= years; y++) {
      const homeVal = price * Math.pow(1 + appr, y);
      const loanBal = sched ? (sched.yearlyRows[y - 1]?.endingBalance ?? 0) : 0;
      const sellCost = homeVal * 0.06;
      const equity = homeVal - loanBal - sellCost;

      const ownMonthly = (sched ? sched.monthlyPayment : 0) + (homeVal * ownPct) / 12;
      for (let m = 0; m < 12; m++) {
        const diff = ownMonthly - rent;
        renterPortfolio = renterPortfolio * (1 + invR / 12) + diff;
      }

      buyEquity.push(equity);
      rentWealth.push(renterPortfolio);
      xYears.push(y);
      rent *= 1 + rg;
    }

    const endBuy = buyEquity[buyEquity.length - 1];
    const endRent = rentWealth[rentWealth.length - 1];
    const winner = endBuy >= endRent ? 'Buying wins' : 'Renting wins';
    return { winner, diff: Math.abs(endBuy - endRent), endBuy, endRent, buyEquity, rentWealth, xYears };
  }, [s, downMode]);

  return (
    <CalculatorShell
      onReset={reset}
      inputs={
        <>
          <CurrencyField
            label="Home price"
            name="homePrice"
            value={s.homePrice}
            slider={{ min: 100000, max: 2000000, step: 10000 }}
            onChange={(v) => set('homePrice', v)}
          />
          <DownPaymentField
            name="downPct"
            price={parsedPrice}
            value={s.downPct}
            mode={downMode}
            onValueChange={(v) => set('downPct', v)}
            onModeChange={(nextMode, converted) => patch({ downMode: nextMode, downPct: converted })}
          />
          <FieldRow>
            <PercentField
              label="Mortgage rate"
              name="rate"
              value={s.rate}
              slider={{ min: 2, max: 12, step: 0.125 }}
              onChange={(v) => set('rate', v)}
            />
            <NumberField
              label="Horizon"
              name="years"
              suffix="yr"
              value={s.years}
              slider={{ min: 1, max: 30, step: 1 }}
              onChange={(v) => set('years', v)}
            />
          </FieldRow>
          <CurrencyField
            label="Starting monthly rent"
            name="monthlyRent"
            value={s.monthlyRent}
            slider={{ min: 500, max: 10000, step: 50 }}
            onChange={(v) => set('monthlyRent', v)}
          />
          <FieldRow>
            <PercentField label="Rent growth / yr" name="rentGrowth" value={s.rentGrowth} onChange={(v) => set('rentGrowth', v)} />
            <PercentField label="Home appreciation / yr" name="appreciation" value={s.appreciation} onChange={(v) => set('appreciation', v)} />
          </FieldRow>
          <FieldRow>
            <PercentField label="Investment return / yr" name="investReturn" value={s.investReturn} onChange={(v) => set('investReturn', v)} />
            <PercentField label="Tax + ins + maint (% of value/yr)" name="taxInsMaintPct" value={s.taxInsMaintPct} onChange={(v) => set('taxInsMaintPct', v)} />
          </FieldRow>
        </>
      }
      results={
        res ? (
          <>
            <PrimaryResult
              label={`After ${s.years} years`}
              value={res.winner}
              sub={`Net worth advantage: ${formatCurrency(res.diff, true)}`}
            />
            <MetricsGrid
              items={[
                { label: 'Buyer net equity (after sell costs)', value: formatCurrency(res.endBuy, true) },
                { label: 'Renter invested portfolio', value: formatCurrency(res.endRent, true) },
              ]}
            />
            {res.xYears.length >= 2 && (
              <LineChart
                title="Net wealth comparison over time"
                xLabels={res.xYears}
                series={[
                  { label: 'Buy (net equity)', values: res.buyEquity },
                  { label: 'Rent (invested)', values: res.rentWealth },
                ]}
              />
            )}
          </>
        ) : (
          <EmptyState />
        )
      }
    />
  );
}
