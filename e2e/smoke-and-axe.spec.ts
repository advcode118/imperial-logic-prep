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

const MODULE_ROUTES = [
  { id: 'm1-syntax', heading: /Syntax, Binding & Translation/ },
  { id: 'm2-semantics', heading: /Truth Tables, Semantics/ },
  { id: 'm3-equivalences', heading: /Direct Arguments, Equivalences/ },
  { id: 'm4-nd-core', heading: /Primitive Rules/ },
  { id: 'm5-nd-derived', heading: /Derived Rules/ },
];

const AXE_ROUTES = [
  { name: 'Home', hash: '#/' },
  ...MODULE_ROUTES.map((m) => ({ name: `Module ${m.id}`, hash: `#/m/${m.id}` })),
  { name: 'Prover Sandbox', hash: '#/prover' },
  { name: 'Rules Cheat Sheet', hash: '#/rules' },
  { name: 'Exam drill (M5 Q2)', hash: '#/m/m5-nd-derived/d/m5-exam2' },
  { name: 'Spot-the-bug drill', hash: '#/m/m4-nd-core/d/m4-d2' },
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

test.describe('route smoke', () => {
  test('home lists all five modules and the 42-drill bank', async ({ page }) => {
    await page.goto('#/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const m of MODULE_ROUTES) {
      await expect(page.getByRole('heading', { name: m.heading })).toBeVisible();
    }
    await expect(page.getByText(/0 of 42 drills solved/i)).toBeVisible();
  });

  for (const m of MODULE_ROUTES) {
    test(`module ${m.id} renders lesson, exam traps and drills`, async ({ page }) => {
      await page.goto(`#/m/${m.id}`);
      await expect(page.getByRole('heading', { level: 1, name: m.heading })).toBeVisible();
      await expect(page.getByText(/Exam traps?/i).first()).toBeVisible();
      await page.getByRole('link', { name: /Start drills/i }).click();
      await expect(page).toHaveURL(new RegExp(`#/m/${m.id}/d/`));
      await expect(page.locator('.drill-card').first()).toBeVisible();
    });
  }

  test('prover and rules routes render', async ({ page }) => {
    await page.goto('#/prover');
    await expect(page.getByRole('heading', { name: /Fitch Natural Deduction Prover/i })).toBeVisible();
    await page.goto('#/rules');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText(/Disjunction Elimination/i).first()).toBeVisible();
  });

  test('404 route renders gracefully', async ({ page }) => {
    await page.goto('#/does-not-exist');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });
});

type Line = { formula: string; just: string; depth?: 'open' | 'close' };

/** Types lines from `from` (0-based) onwards; earlier lines are the prover's pre-filled premises. */
async function typeProof(page: Page, lines: Line[], from = 0) {
  for (let i = from; i < lines.length; i++) {
    const n = i + 1;
    const line = lines[i]!;
    const formula = page.getByLabel(`Line ${n} formula`, { exact: true });
    await formula.focus();
    if (line.depth === 'open') await formula.press('Tab');
    if (line.depth === 'close') await formula.press('Shift+Tab');
    await formula.fill(line.formula);
    const just = page.getByLabel(`Line ${n} justification`, { exact: true });
    await just.fill(line.just);
    if (i < lines.length - 1) await just.press('Enter');
  }
}

async function setCustomSequent(page: Page, sequent: string) {
  await page.getByLabel(/Or enter your own sequent/).fill(sequent);
  await page.getByRole('button', { name: 'Set goal sequent' }).click();
  await expect(page.locator('.prover-goal-sequent')).toBeVisible();
}

const VALID_PROOF: Line[] = [
  { formula: 'p -> q', just: 'premise' },
  { formula: 'p -> r', just: 'premise' },
  { formula: 'p', just: 'asm', depth: 'open' },
  { formula: 'q', just: '->E(1, 3)' },
  { formula: 'r', just: 'impE(2,3)' },
  { formula: 'q & r', just: '∧I(4, 5)' },
  { formula: 'p -> q & r', just: '→I(3–6)', depth: 'close' },
];

test('prover: builds a valid proof end-to-end and reports completion', async ({ page }) => {
  await page.goto('#/prover');
  await setCustomSequent(page, 'p -> q, p -> r |- p -> q & r');
  await expect(page.getByLabel('Line 1 formula', { exact: true })).toHaveValue('p → q');
  await expect(page.getByLabel('Line 2 justification', { exact: true })).toHaveValue('premise');
  await typeProof(page, VALID_PROOF, 2);
  await expect(page.locator('.prover-status-pill')).toHaveText('✓ Proof complete');
  await expect(page.locator('.fitch-editor .fitch-box-seg.seg-open')).toHaveCount(1);
});

test('prover: rejects citing a line inside a closed box with an explanation', async ({ page }) => {
  await page.goto('#/prover');
  await setCustomSequent(page, 'p -> q, p -> r |- p -> q & r');
  await typeProof(page, [...VALID_PROOF, { formula: 'q', just: '✓(4)' }], 2);
  const error = page.locator('.fitch-line-error').filter({ hasText: 'Line 8' });
  await expect(error).toContainText('Line 4 is inside the box 3–6, which closed at line 6');
  await expect(error).toContainText('nothing inside a closed box can be cited');
  await expect(page.locator('.prover-status-pill')).toHaveText('✗ Check errors');
  await expect(page.getByLabel('Line 9 formula', { exact: true })).toHaveCount(0);
});

test('prover: an empty proof shows a neutral not-started state', async ({ page }) => {
  await page.goto('#/prover');
  await setCustomSequent(page, '|- p | ~p');
  await expect(page.locator('.prover-status-pill')).toHaveText('○ Not started');
});

test('prover: sample proof preset verifies', async ({ page }) => {
  await page.goto('#/prover');
  await page.getByRole('button', { name: 'Load sample proof' }).click();
  await expect(page.locator('.prover-status-pill')).toHaveText('✓ Proof complete');
});

test('drill: translation graded correct, progress persists, keyboard navigation', async ({ page }) => {
  await page.goto('#/m/m1-syntax/d/m1-d2');
  await expect(page.getByRole('heading', { name: /Translate “only if”/ })).toBeVisible();

  const input = page.getByLabel('Your propositional formula');
  await input.fill('d -> ~(~t | s)');
  await page.getByRole('button', { name: 'Check translation' }).click();
  await expect(page.getByText(/Correct!/i)).toBeVisible();
  await expect(page.getByText('✓ Solved')).toBeVisible();

  await input.blur();
  await page.keyboard.press(']');
  await expect(page).toHaveURL(/#\/m\/m1-syntax\/d\/m1-necessary/);

  await page.goto('#/');
  await expect(page.getByText(/1 of 42 drills solved/i)).toBeVisible();
});

test('drill: wrong translation is rejected with a countermodel-style message', async ({ page }) => {
  await page.goto('#/m/m1-syntax/d/m1-d2');
  await page.getByLabel('Your propositional formula').fill('(t & ~s) -> d');
  await page.getByRole('button', { name: 'Check translation' }).click();
  await expect(page.getByText('✓ Solved')).toHaveCount(0);
  await expect(page.locator('.feedback-banner.is-bad')).toBeVisible();
});

test('drill: truth table builder graded correct', async ({ page }) => {
  await page.goto('#/m/m2-semantics/d/m2-d1');
  await expect(page.getByRole('heading', { name: /Modus Tollens tautology/i })).toBeVisible();

  const cellButtons = page.locator('.tt-cell-btn');
  await expect(cellButtons).toHaveCount(4);
  for (let i = 0; i < 4; i++) await cellButtons.nth(i).click();
  await page.getByLabel('Valid (tautology)').check();
  await page.getByRole('button', { name: 'Check table' }).click();
  await expect(page.getByText(/✓ Correct!/i)).toBeVisible();
  await expect(page.getByText('✓ Solved')).toBeVisible();
});

test('drill: justification editor renders nested assumption boxes', async ({ page }) => {
  await page.goto('#/m/m4-nd-core/d/m4-justify-nested');
  const list = page.locator('.fitch-justify-list');
  await expect(list).toBeVisible();
  expect(await list.locator('.fitch-box-seg.seg-open').count()).toBeGreaterThan(0);
  expect(await list.locator('.fitch-box-seg.seg-close').count()).toBeGreaterThan(0);
});

test('drill: three-atom truth table always grades sub-formula columns', async ({ page }) => {
  await page.goto('#/m/m2-semantics/d/m2-tt-three');
  await expect(page.getByText('Every sub-formula column is graded.')).toBeVisible();
  await expect(page.getByLabel('Show intermediate sub-formula columns')).toHaveCount(0);
});
