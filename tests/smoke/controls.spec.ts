import { expect, type Page, test } from '@playwright/test';
import { skipDrawing } from './start';

const hint = (page: Page) => page.locator('#hint');

/** Lets the game run until a throw has been called. */
async function waitForCall(page: Page) {
  for (let i = 0; i < 40; i++) {
    await page.clock.runFor(400);
    if (await page.locator('#result').textContent()) return;
  }
  throw new Error('The throw never ended');
}

test('the keyboard is enough to practice, pause and leave', async ({ page }) => {
  await skipDrawing(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.clock.runFor(100);

  await page.keyboard.down('KeyD');
  await page.clock.runFor(200);
  await page.keyboard.up('KeyD');
  await expect(hint(page)).toHaveText('Hold space for power, then let go');
  await page.keyboard.down('Space');
  await page.clock.runFor(700);

  // Pausing in the middle of charging puts the ball back down.
  await page.keyboard.press('Escape');
  await expect(page.locator('#paused')).toBeVisible();
  await page.keyboard.up('Space');
  await page.keyboard.press('Escape');
  await page.clock.runFor(200);
  await expect(page.locator('#paused')).toBeHidden();
  await expect(hint(page)).toBeVisible();

  await page.keyboard.down('Space');
  await page.clock.runFor(700);
  await page.keyboard.up('Space');
  await page.clock.runFor(100);
  await expect(hint(page)).toBeHidden();
  await waitForCall(page);

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Leave this game' }).press('Enter');
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();
});
