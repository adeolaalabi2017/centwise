// Contextual cross-links to Tool Kraft (toolkraft.cc), a sister site of free
// browser tools by the same owner. Each entry only pairs pages where the tool
// genuinely complements the calculator. Every URL is verified live (HTTP 200).
export interface CrossLink {
  /** Descriptive anchor text that names the target tool. */
  label: string;
  /** Absolute URL on toolkraft.cc. */
  href: string;
}

export const TOOLKRAFT_HOME = 'https://toolkraft.cc';

export const CROSS_LINKS: Record<string, CrossLink[]> = {
  'compound-interest': [
    {
      label: 'Compound interest calculator with yearly breakdown',
      href: 'https://toolkraft.cc/tools/compound-interest/',
    },
  ],
  'simple-interest': [
    {
      label: 'Simple interest calculator for flat-rate loans',
      href: 'https://toolkraft.cc/tools/simple-interest/',
    },
  ],
  loan: [
    {
      label: 'Quick loan payment calculator on Tool Kraft',
      href: 'https://toolkraft.cc/tools/loan-calculator/',
    },
  ],
  discount: [
    {
      label: 'Sale price and percent-off calculator',
      href: 'https://toolkraft.cc/tools/discount-calculator/',
    },
    {
      label: 'Percentage calculator for any base amount',
      href: 'https://toolkraft.cc/tools/percentage-calculator/',
    },
  ],
  margin: [
    {
      label: 'Profit margin calculator for pricing decisions',
      href: 'https://toolkraft.cc/tools/profit-margin/',
    },
    {
      label: 'Break-even calculator for units sold',
      href: 'https://toolkraft.cc/tools/break-even-calculator/',
    },
  ],
  'payback-period': [
    {
      label: 'Break-even point calculator from Tool Kraft',
      href: 'https://toolkraft.cc/tools/break-even-calculator/',
    },
  ],
  roi: [
    {
      label: 'ROI calculator with annualized return option',
      href: 'https://toolkraft.cc/tools/roi-calculator/',
    },
  ],
  salary: [
    {
      label: 'Hourly to salary conversion on Tool Kraft',
      href: 'https://toolkraft.cc/tools/salary-calculator/',
    },
    {
      label: 'Work hours calculator for timesheets and breaks',
      href: 'https://toolkraft.cc/tools/work-hours-calculator/',
    },
  ],
  'take-home-paycheck': [
    {
      label: 'How to calculate work hours and breaks (guide)',
      href: 'https://toolkraft.cc/guides/calculate-work-hours-and-breaks/',
    },
  ],
  commission: [
    {
      label: 'Percentage calculator for commission rates',
      href: 'https://toolkraft.cc/tools/percentage-calculator/',
    },
  ],
  'sales-tax': [
    {
      label: 'Percentage calculator for tax-inclusive prices',
      href: 'https://toolkraft.cc/tools/percentage-calculator/',
    },
  ],
};
