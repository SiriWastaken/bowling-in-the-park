import { expect, test } from '@playwright/test';
import { skipDrawing } from './start';

test('the tutorial teaches four things and only shows once', async ({ page }) => {
  await skipDrawing(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Play' }).click();
  await page.clock.runFor(100);
  const hint = page.locator('#hint');
  await expect(hint).toHaveText('Move the mouse to line up');
  const started = await page.evaluate(() => Date.now());

  /** Pulls back along these points and waits for the next hint. */
  const pull = async (...points: [number, number][]) => {
    await page.mouse.move(700, 420);
    await page.clock.runFor(100);
    await page.mouse.down();
    for (const [x, y] of points) await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
    for (let i = 0; i < 60; i++) {
      await page.clock.runFor(400);
      if ((await hint.isVisible()) || (await page.locator('#setup').isVisible())) return;
    }
  };

  await page.mouse.move(700, 420);
  await page.clock.runFor(100);
  await expect(hint).toHaveText('Pull back and let go');
  await pull([700, 600]);
  await expect(hint).toContainText('sideways');
  await pull([780, 600]);
  await expect(hint).toContainText('Bend');
  await pull([770, 500], [700, 600]);
  await expect(page.locator('#setup')).toBeVisible();
  // It promises to take about a minute, and most of that is reading.
  expect((await page.evaluate(() => Date.now())) - started).toBeLessThan(45_000);

  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect(page.locator('#setup')).toBeVisible();
});
