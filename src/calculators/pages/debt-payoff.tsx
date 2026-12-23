import { MultiDebtTemplate } from './credit-card-payoff';

export default function DebtPayoffCalc() {
  return (
    <MultiDebtTemplate
      initialDebts={[
        { name: 'Credit Card', balance: '5500', rate: '22.0', min: '140' },
        { name: 'Auto Loan', balance: '12000', rate: '6.5', min: '280' },
        { name: 'Student Loan', balance: '8500', rate: '5.5', min: '120' },
      ]}
      defaultExtra="300"
    />
  );
}
