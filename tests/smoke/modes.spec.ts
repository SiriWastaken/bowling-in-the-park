import { expect, type Page, test } from '@playwright/test';
import { skipDrawing } from './start';

async function start(page: Page, mode: string) {
  await skipDrawing(page);
  await page.goto('/?seed=5');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.getByRole('button', { name: 'Skip this' }).click();
  await page.getByRole('button', { name: mode }).click();
  await expect(page.getByRole('button', { name: mode })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Start bowling' }).click();
  await page.clock.runFor(100);
}

/** Pulls the ball back this far to the side, and returns what the throw was called. */
async function bowl(page: Page, sideways: number) {
  await page.mouse.move(640, 420);
  await page.mouse.down();
  await page.mouse.move(640 + sideways, 620);
  await page.mouse.up();
  await page.clock.runFor(300);
  const result = page.locator('#result');
  for (let i = 0; i < 40 && !(await result.textContent()); i++) await page.clock.runFor(500);
  const words = await result.textContent();
  for (let i = 0; i < 40; i++) {
    if (await page.locator('#hint, #finish').filter({ visible: true }).count()) break;
    await page.clock.runFor(500);
  }
  return words;
}

test('a whole game of Park Rules can be played, and the bonus shows on the board', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page, 'Park Rules');
  const finish = page.locator('#finish');
  for (let i = 0; i < 21 && !(await finish.isVisible()); i++) await bowl(page, ((i % 5) - 2) * 9);
  await expect(finish).toBeVisible();
  await expect(page.locator('#board .bonus')).toHaveText(/^\+\d+$/);

  // Another game brings other obstacles, and the bonus is gone.
  await page.getByRole('button', { name: 'Bowl again' }).click();
  await page.clock.runFor(100);
  await expect(page.locator('#board .bonus')).toHaveCount(0);
  await bowl(page, 0);
  expect(errors).toEqual([]);
});

test('a crooked throw is a miss in Classic and hits something with bumpers', async ({ page }) => {
  await start(page, 'Classic');
  expect(await bowl(page, 150)).toBe('Missed!');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Leave this game' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'Bumpers' }).click();
  await page.getByRole('button', { name: 'Start bowling' }).click();
  await page.clock.runFor(100);
  expect(await bowl(page, 150)).not.toBe('Missed!');
});

test('a mode can be chosen with the keyboard', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.getByRole('button', { name: 'Skip this' }).click();
  await page.getByRole('button', { name: 'Park Rules' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#setup')).toContainText('flower pots');
  await expect(page.getByRole('button', { name: 'Classic' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});
