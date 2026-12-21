import type { Page } from '@playwright/test';

/** Opens the page and starts a game with these players, going past the tutorial. */
export async function startGame(page: Page, names = ['Ada'], address = '/') {
  await page.goto(address);
  await page.getByRole('button', { name: 'Play' }).click();
  await page.getByRole('button', { name: 'Skip this' }).click();
  const inputs = page.locator('#setup input');
  for (const [i, name] of names.entries()) {
    if (i > 0) await page.getByRole('button', { name: 'Add a player' }).click();
    await inputs.nth(i).fill(name);
  }
  await page.getByRole('button', { name: 'Start bowling' }).click();
}
