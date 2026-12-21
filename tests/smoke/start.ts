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

/**
 * Stops the page from drawing until `window.drawAgain()`, and takes over its clock. Drawing on the
 * CPU is nearly all of the work, so a test can then run through minutes of play in seconds.
 */
export async function skipDrawing(page: Page) {
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const { drawElements, drawArrays } = gl;
    gl.drawElements = gl.drawArrays = () => {};
    Object.assign(window, { drawAgain: () => Object.assign(gl, { drawElements, drawArrays }) });
  });
  await page.clock.install();
}
