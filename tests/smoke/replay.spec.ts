import { expect, type Page, test } from '@playwright/test';
import { skipDrawing, startGame } from './start';

/** Throws the same strike every time and waits for its result. */
async function strike(page: Page) {
  await expect(page.locator('#hint')).toBeVisible();
  await page.mouse.move(655, 420);
  await page.mouse.down();
  await page.mouse.move(655, 620);
  await page.mouse.up();
  for (let i = 0; i < 60; i++) {
    await page.clock.runFor(250);
    if (await page.locator('#result').textContent()) break;
  }
  await expect(page.locator('#result')).toHaveText('Strike!');
}

test('a strike is shown again, can be skipped, and can be turned off', async ({ page }) => {
  await skipDrawing(page);
  await startGame(page);
  const tag = page.locator('#replay');
  const hint = page.locator('#hint');
  await page.clock.runFor(100);

  await strike(page);
  await page.clock.runFor(1500);
  await expect(tag).toBeVisible();
  await expect(page.locator('#result')).toBeHidden();
  // Pausing holds it.
  await page.keyboard.press('Escape');
  await page.clock.runFor(10_000);
  await expect(tag).toBeVisible();
  await page.keyboard.press('Escape');
  await page.clock.runFor(6000);
  await expect(tag).toBeHidden();
  await page.clock.runFor(3000);

  for (const skip of [
    () => page.getByRole('button', { name: 'Skip this' }).click(),
    () => page.keyboard.press('Space'),
    () => page.mouse.click(400, 500),
  ]) {
    await strike(page);
    await page.clock.runFor(1500);
    await expect(tag).toBeVisible();
    await skip();
    await page.clock.runFor(50);
    await expect(tag).toBeHidden();
    await page.clock.runFor(3000);
    await expect(hint).toBeVisible();
  }

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Replay strikes and splits').uncheck();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.clock.runFor(100);
  await strike(page);
  await page.clock.runFor(1500);
  await expect(tag).toBeHidden();
});
