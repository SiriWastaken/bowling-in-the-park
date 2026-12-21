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

/** Plugs in a made-up controller and returns a way to use it. */
export async function plugIn(page: Page, mapping = 'standard') {
  await page.addInitScript((layout) => {
    const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false }));
    const pad = { id: 'Made-up pad', mapping: layout, axes: [0, 0, 0, 0], buttons };
    Object.assign(window, { pad });
    navigator.getGamepads = () => [pad] as unknown as Gamepad[];
  }, mapping);
  const set = async (kind: 'axes' | 'buttons', index: number, value: number, time = 100) => {
    await page.evaluate(
      ([kind, index, value]) => {
        const { pad } = window as unknown as { pad: Record<string, unknown[]> };
        const list = pad[kind] ?? [];
        list[index] = kind === 'axes' ? value : { value, pressed: value > 0 };
      },
      [kind, index, value] as const,
    );
    await page.clock.runFor(time);
  };
  return {
    set,
    press: async (button: number) => {
      await set('buttons', button, 1);
      await set('buttons', button, 0);
    },
  };
}
