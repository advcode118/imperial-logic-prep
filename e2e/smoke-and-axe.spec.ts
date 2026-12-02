import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

async function setTheme(page: Page, theme: 'light' | 'dark') {
  const label = theme === 'light' ? 'Light' : 'Dark';
  await page.getByRole('group', { name: 'Color theme' }).getByRole('button', { name: label }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
}

async function assertAxeClean(page: Page, contextLabel: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(
    severe,
    `Axe serious/critical violations on ${contextLabel}: ${JSON.stringify(
      severe.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.html) })),
      null,
      2,
    )}`,
  ).toEqual([]);
}

const AXE_ROUTES = [
  { name: 'Home', hash: '#/' },
  { name: 'Module 4 (ND Core)', hash: '#/m/m4-nd-core' },
  { name: 'Prover Sandbox', hash: '#/prover' },
  { name: 'Rules Cheat Sheet', hash: '#/rules' },
];

for (const route of AXE_ROUTES) {
  for (const theme of ['light', 'dark'] as const) {
    test(`axe accessibility check (${theme}): ${route.name}`, async ({ page }) => {
      await page.goto(route.hash);
      await expect(page.locator('main')).toBeVisible();
      await setTheme(page, theme);
      await assertAxeClean(page, `${route.name} [${theme}]`);
    });
  }
}

test('smoke: solve a translation drill, persist progress, and navigate with keyboard', async ({ page }) => {
  await page.goto('#/m/m1-syntax/d/m1-d2');
  await expect(page.getByRole('heading', { name: /Translate "only if"/i })).toBeVisible();

  const input = page.getByLabel('Your propositional formula');
  await input.fill('d -> (t & ~s)');
  await expect(page.getByText('d → t ∧ ¬s')).toBeVisible();

  await page.getByRole('button', { name: 'Check translation' }).click();
  await expect(page.getByText(/Correct!/i)).toBeVisible();
  await expect(page.getByText('✓ Solved')).toBeVisible();

  // Navigate to next drill with ] key
  await input.blur();
  await page.keyboard.press(']');
  await expect(page).toHaveURL(/#\/m\/m1-syntax\/d\/m1-d3/);

  // Home reflects saved progress
  await page.goto('#/');
  await expect(page.getByText(/1 of 18 drills solved/i)).toBeVisible();
});

test('smoke: prover sandbox loads preset sample proof and verifies completion', async ({ page }) => {
  await page.goto('#/prover');
  await expect(page.getByRole('heading', { name: /Fitch Natural Deduction Prover/i })).toBeVisible();

  await page.getByRole('button', { name: 'Load sample proof' }).click();
  await expect(page.getByText('✓ Proof complete', { exact: true })).toBeVisible();
});

test('smoke: truth table builder checks answers and marks solved', async ({ page }) => {
  await page.goto('#/m/m2-semantics/d/m2-d1');
  await expect(page.getByRole('heading', { name: /Modus Tollens tautology/i })).toBeVisible();

  // Fill all 4 rows of ((p → q) ∧ ¬q) → ¬p with T (1 click each)
  const cellButtons = page.locator('.tt-cell-btn');
  const count = await cellButtons.count();
  expect(count).toBe(4);
  for (let i = 0; i < count; i++) {
    await cellButtons.nth(i).click();
  }
  await page.getByLabel('Valid (tautology)').check();
  await page.getByRole('button', { name: 'Check table' }).click();
  await expect(page.getByText(/✓ Correct!/i)).toBeVisible();
  await expect(page.getByText('✓ Solved')).toBeVisible();
});

test('smoke: 404 route renders gracefully', async ({ page }) => {
  await page.goto('#/does-not-exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});
