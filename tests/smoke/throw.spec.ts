import { expect, test } from '@playwright/test';
import { startGame } from './start';

test('a pull with the mouse throws the ball and counts the pins', async ({ page }) => {
  test.setTimeout(90_000);
  await startGame(page);
  await expect(page.locator('#hint')).toBeVisible();

  await page.mouse.move(640, 420);
  await page.mouse.down();
  await page.mouse.move(632, 620, { steps: 5 });
  await page.screenshot({ path: 'test-results/aim.png' });
  await page.mouse.up();
  await expect(page.locator('#hint')).toBeHidden();

  // Drawing on the CPU is slow, and the game slows down with it.
  await expect(page.locator('#result')).toHaveText(/^(Strike!|Split!|Missed!|\d down)$/, {
    timeout: 60_000,
  });
  await page.screenshot({ path: 'test-results/result.png' });

  await expect(page.locator('#hint')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('#result')).toBeEmpty();
});
