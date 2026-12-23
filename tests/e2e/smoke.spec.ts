import { expect, test } from '@playwright/test';
import { CALCULATORS } from '../../src/calculators/registry';

test('hub renders all 71 calculators and search filters results', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.goto('/');
  await expect(page.locator('.calc-link')).toHaveCount(71);

  const search = page.locator('#hub-search');
  await search.fill('mortgage');
  await expect(page.locator('.search-wrap .calc-link').first()).toContainText('Mortgage');
  expect(errors).toEqual([]);
});

for (const calc of CALCULATORS) {
  test(`calculator /${calc.slug} renders, updates on input change, and persists URL state`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto(`/${calc.slug}`);
    const primary = page.getByTestId('primary-result');
    await expect(primary).toBeVisible({ timeout: 10000 });
    const initialText = (await primary.innerText()).trim();
    expect(initialText.length).toBeGreaterThan(0);

    // Change an input that affects the primary result and confirm reactivity + URL persistence
    const preferredSelector =
      calc.slug === 'home-equity-loan' ? '.inputs-panel input[name="loanAmount"]' : '.inputs-panel input[type="text"]';
    const textInput = calc.slug === 'irr' ? page.locator('__none__') : page.locator(preferredSelector).first();
    const textarea = page.locator('.inputs-panel textarea').first();

    if ((await textInput.count()) > 0) {
      const oldVal = await textInput.inputValue();
      const inputName = await textInput.getAttribute('name');
      let nextVal = '12345';
      if (oldVal === '12345') nextVal = '23456';
      else if (inputName && /age/i.test(inputName)) nextVal = oldVal === '73' ? '75' : '40';
      else if (inputName && /fromYear/i.test(inputName)) nextVal = '1990';
      else if (inputName && /toYear/i.test(inputName)) nextVal = '2024';
      else if (inputName && /rate|pct|apr|yield/i.test(inputName)) nextVal = '8.5';
      else if (inputName && /years|life/i.test(inputName)) nextVal = '12';
      else if (inputName && /months/i.test(inputName)) nextVal = '48';
      else if (inputName && /amount/i.test(inputName) && calc.slug === 'currency') nextVal = '250';

      await textInput.fill(nextVal);
      // Wait for debounced URL replaceState (150ms) and re-render
      await page.waitForTimeout(300);

      const updatedText = (await primary.innerText()).trim();
      expect(updatedText).not.toBe(initialText);

      // Verify URL state persists across reload for calculators with named URL inputs
      if (inputName && page.url().includes('?')) {
        const urlWithParams = page.url();
        await page.goto(urlWithParams);
        await expect(primary).toBeVisible();
        const persistedVal = await page.locator(`.inputs-panel input[name="${inputName}"]`).inputValue();
        expect(persistedVal).toBe(nextVal);
      }
    } else if ((await textarea.count()) > 0) {
      const nextVal = calc.slug === 'average-return' ? '10, 15, 20' : '-50000, 20000, 25000, 30000';
      await textarea.fill(nextVal);
      await page.waitForTimeout(300);
      const updatedText = (await primary.innerText()).trim();
      expect(updatedText).not.toBe(initialText);
    }

    // Filter out benign external network errors (e.g. Frankfurter API offline)
    const fatalErrors = errors.filter((e) => !/frankfurter|Failed to fetch|NetworkError/i.test(e));
    expect(fatalErrors).toEqual([]);
  });
}

test('spot checks match known reference values', async ({ page }) => {
  // 1. Mortgage 300k loan (375k - 75k down) / 6.5% / 30y => P&I $1,896.20
  await page.goto('/mortgage');
  await expect(page.getByTestId('primary-result')).toBeVisible();
  await expect(page.locator('.primary-sub')).toContainText('$1,896.20');

  // 2. 2026 Single $100k gross income tax => $13,170.00
  await page.goto('/income-tax');
  await expect(page.getByTestId('primary-result')).toContainText('$13,170.00');

  // 3. Compound interest $10k @ 5% monthly for 10y => $16,470.09
  await page.goto('/compound-interest');
  await expect(page.getByTestId('primary-result')).toContainText('$16,470.09');

  // 4. IRR([-100000, 39000, 59000, 55000, 20000]) => 28.09%
  await page.goto('/irr');
  await expect(page.getByTestId('primary-result')).toContainText('28.09%');

  // 5. Social Security AIME $5,000 claiming at 67 => $2,345.88
  await page.goto('/social-security');
  await expect(page.getByTestId('primary-result')).toContainText('$2,345.88');
});

test('mortgage sliders, $/% down-payment toggle, and OG/PWA metadata work', async ({ page }) => {
  await page.goto('/mortgage');
  await expect(page.getByTestId('primary-result')).toContainText('$2,321.20');

  // Toggle down payment from $75,000 -> 20%
  await page.getByRole('button', { name: '%', exact: true }).click();
  await expect(page.locator('input[name="down"]')).toHaveValue('20');
  await expect(page.getByTestId('primary-result')).toContainText('$2,321.20');

  // Adjust home price slider and verify text input + result update
  const priceSlider = page.getByLabel('Home price slider');
  await priceSlider.fill('500000');
  await expect(page.locator('input[name="price"]')).toHaveValue('500000');
  const updatedResult = (await page.getByTestId('primary-result').innerText()).trim();
  expect(updatedResult).not.toBe('$2,321.20');

  // Verify OG meta tags and favicon/manifest links
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/og-card\.png$/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.svg');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.webmanifest');
});

test('category hub and pSEO scenario pages render precomputed data and JSON-LD', async ({ page }) => {
  await page.goto('/category/mortgage-real-estate');
  await expect(page.locator('h1')).toContainText('Mortgage and Real Estate Calculators');
  await expect(page.locator('nav.breadcrumb')).toBeVisible();
  await expect(page.locator('.calc-link')).toHaveCount(16);

  const checks: Array<{ url: string; expectedText: string; ctaPrefix: string }> = [
    { url: '/mortgage/300000-mortgage-payment', expectedText: '$1,896.20', ctaPrefix: '/mortgage?price=' },
    { url: '/salary/50-an-hour-is-how-much-a-year', expectedText: '$104,000', ctaPrefix: '/salary?amount=50&period=hourly' },
    { url: '/income-tax/100000-single-2026', expectedText: '$13,170.00', ctaPrefix: '/income-tax?grossIncome=100000' },
    { url: '/auto-loan/30000-car-loan-payment', expectedText: '$592.62', ctaPrefix: '/auto-loan?price=30000' },
    { url: '/inflation/100-dollars-in-1990-to-2026', expectedText: 'CPI-U (1990)', ctaPrefix: '/inflation?mode=historical' },
    { url: '/take-home-paycheck/texas', expectedText: 'No state wage tax', ctaPrefix: '/take-home-paycheck?annualSalary=75000&stateRate=0' },
    { url: '/take-home-paycheck/north-carolina', expectedText: '3.99%', ctaPrefix: '/take-home-paycheck?annualSalary=75000&stateRate=3.99' },
    { url: '/take-home-paycheck/california', expectedText: '13.30%', ctaPrefix: '/take-home-paycheck?annualSalary=75000&stateRate=6' },
  ];

  for (const c of checks) {
    await page.goto(c.url);
    await expect(page.locator('body')).toContainText(c.expectedText);
    await expect(page.locator(`a[href^="${c.ctaPrefix}"]`).first()).toBeVisible();

    const ldScripts = await page.locator('script[type="application/ld+json"]').allInnerTexts();
    const types = ldScripts.map((s) => JSON.parse(s)['@type']);
    expect(types).toContain('BreadcrumbList');
    expect(types).toContain('FAQPage');
  }
});

test('Centwise brand, Guides, Glossary pop-up modal, and Embed widgets work', async ({ page }) => {
  // Brand & central glossary pop-up on homepage
  await page.goto('/');
  await expect(page).toHaveTitle(/Centwise/);
  await expect(page.locator('.brand')).toContainText('Centwise');

  await page.locator('#glossary .glossary-card').first().click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('APR');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();

  // Guides hub & article page
  await page.goto('/guides');
  await expect(page.locator('.guide-card')).toHaveCount(8);
  await page.goto('/guides/2026-federal-tax-brackets');
  await expect(page.locator('body')).toContainText('$16,100');
  const guideLd = await page.locator('script[type="application/ld+json"]').allInnerTexts();
  expect(guideLd.map((s) => JSON.parse(s)['@type'])).toContain('Article');

  // Full glossary page search + modal
  await page.goto('/glossary');
  await expect(page.locator('.glossary-card')).toHaveCount(36);
  await page.locator('#glossary-search').fill('RMD');
  await expect(page.locator('.glossary-card').first()).toContainText('RMD');

  // Embed hub & standalone widget with backlink + noindex
  await page.goto('/embed');
  await expect(page.locator('#embed-code')).toHaveValue(/Powered by/);
  await page.goto('/embed/mortgage');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
  await expect(page.locator('.embed-footer a')).toContainText('Powered by Centwise');

  // Inline embed panel on calculator page
  await page.goto('/mortgage');
  await page.locator('.embed-details summary').click();
  await expect(page.locator('#inline-embed-code')).toHaveValue(/\/embed\/mortgage/);
});

test('Personal Finance Studio (/learn) awards XP, tracks streak, and persists state', async ({ page }) => {
  await page.goto('/learn');
  await expect(page.locator('h1')).toContainText('Personal Finance & Investing Studio');
  await expect(page.getByTestId('studio-xp')).toContainText('0 XP');

  // Complete lesson 1 (2 sections => +25 XP)
  await page.getByRole('button', { name: '50% needs' }).click();
  await page.getByRole('button', { name: 'An FDIC-insured high-yield savings account' }).click();
  await expect(page.getByTestId('studio-xp')).toContainText('25 XP');
  await expect(page.getByTestId('studio-streak')).toContainText('1 day');

  // Flashcards tab: flip and grade Got It (+5 XP => 30 XP)
  await page.getByRole('tab', { name: /Flashcards/ }).click();
  await page.getByTestId('flashcard-stage').click();
  await page.getByRole('button', { name: /Got It/ }).click();
  await expect(page.getByTestId('studio-xp')).toContainText('30 XP');

  // Q&A tab: answer qa-1 correctly (+20 XP => 50 XP)
  await page.getByRole('tab', { name: /Q&A/ }).click();
  await page.getByRole('button', { name: '8 years' }).click();
  await expect(page.getByTestId('studio-xp')).toContainText('50 XP');

  // Verify persistence across reload
  await page.reload();
  await expect(page.getByTestId('studio-xp')).toContainText('50 XP');
  await expect(page.getByTestId('studio-streak')).toContainText('1 day');
});
