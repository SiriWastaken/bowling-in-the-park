import { expect, test } from '@playwright/test';
import { startGame } from './start';

test('the tuning panel only opens with ?dev', async ({ page }) => {
  await startGame(page);
  await expect(page.locator('#hint')).toBeVisible();
  await expect(page.locator('.lil-gui')).toHaveCount(0);
});

test('changing a number rebuilds the lane and the game still works', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await startGame(page, ['Ada'], '/?dev');

  await page.getByRole('button', { name: /lane$/ }).click();
  const width = page.getByRole('textbox', { name: 'width' });
  await width.fill('1.6');
  await width.press('Enter');
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'test-results/panel.png' });

  await page.mouse.move(500, 420);
  await page.mouse.down();
  await page.mouse.move(500, 620, { steps: 3 });
  await page.mouse.up();
  await expect(page.locator('#hint')).toBeHidden();
  expect(errors).toEqual([]);
});
