import { expect, test } from '@playwright/test';
import { skipDrawing, startGame } from './start';

test('settings apply at once and are still there after a reload', async ({ page }) => {
  await skipDrawing(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Less motion').check();
  await page.getByLabel('Music').fill('0.2');
  await page.getByLabel('Graphics').selectOption('low');
  await page.getByLabel('Time of day').selectOption('sunset');
  await expect(page.locator('html')).toHaveClass('still');
  await page.reload();
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByLabel('Less motion')).toBeChecked();
  await expect(page.getByLabel('Music')).toHaveValue('0.2');
  await expect(page.getByLabel('Graphics')).toHaveValue('low');
  await expect(page.getByLabel('Time of day')).toHaveValue('sunset');
});

test('the colorblind-safe colors reach a game that has started', async ({ page }) => {
  await skipDrawing(page);
  await startGame(page, ['Ada', 'Bo']);
  await page.clock.runFor(100);
  const dot = page.locator('.dot').first();
  const before = await dot.getAttribute('style');
  await page.keyboard.press('Escape');
  await page.locator('#paused').getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Colorblind-safe colors').check();
  expect(await dot.getAttribute('style')).not.toBe(before);
});
