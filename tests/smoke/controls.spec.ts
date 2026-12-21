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
  await expect(page.getByRole('button', { name: 'Keep bowling' })).toBeFocused();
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

/** Plugs in a made-up controller and returns a way to use it. */
async function plugIn(page: Page, mapping = 'standard') {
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

test('a controller can open practice, throw and pause', async ({ page }) => {
  await skipDrawing(page);
  const pad = await plugIn(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();
  await page.clock.runFor(100);
  await pad.set('axes', 1, 1);
  await pad.set('axes', 1, 0);
  await expect(page.getByRole('button', { name: 'Practice' })).toBeFocused();
  await pad.press(0);
  await pad.set('axes', 0, 1, 300);
  await expect(hint(page)).toHaveText('Hold the right trigger for power, then let go');
  await pad.set('axes', 0, 0);
  await pad.set('buttons', 7, 1, 800);
  await pad.set('buttons', 7, 0);
  await waitForCall(page);
  await pad.press(9);
  await expect(page.locator('#paused')).toBeVisible();
  await pad.press(1);
  await expect(page.locator('#paused')).toBeHidden();
});

test('a controller with an unknown layout has to be set up first', async ({ page }) => {
  await skipDrawing(page);
  const pad = await plugIn(page, '');
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();
  await page.clock.runFor(100);
  await pad.press(0);
  await expect(page.locator('#menu')).toBeVisible();

  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.locator('#settings')).toContainText('unusual layout');
  const start = page.getByRole('button', { name: 'Set it up' });
  await start.click();
  await page.clock.runFor(100);

  // Giving up halfway leaves the controller as useless as before.
  await pad.set('axes', 0, 1);
  await pad.set('axes', 0, 0);
  await page.keyboard.press('Escape');
  await expect(start).toBeVisible();

  await start.click();
  await page.clock.runFor(100);
  const push = async (axis: number) => {
    await pad.set('axes', axis, 1);
    await pad.set('axes', axis, 0);
  };
  await push(0);
  await push(3);
  await pad.press(4);
  await pad.press(8);
  await push(1);
  await pad.press(2);
  await pad.press(3);
  await expect(page.locator('[data-action="throw"]')).toHaveText('button 5');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();
  await page.clock.runFor(100);
  await pad.press(0);
  await expect(page.locator('#setup')).toBeHidden();
  await pad.press(2);
  await expect(page.locator('#skip')).toBeVisible();
});

test('one-handed throwing takes four presses and no holding', async ({ page }) => {
  await skipDrawing(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('One-handed throwing').check();
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Practice' }).click();
  await page.clock.runFor(100);
  for (const step of ['move the ball', 'to aim', 'to spin', 'as long as you want']) {
    await page.keyboard.down('ArrowRight');
    await page.clock.runFor(200);
    await page.keyboard.up('ArrowRight');
    await page.clock.runFor(100);
    await expect(hint(page)).toContainText(step);
    await page.keyboard.down('Space');
    await page.clock.runFor(50);
    await page.keyboard.up('Space');
    await page.clock.runFor(50);
  }
  await expect(hint(page)).toBeHidden();
  await waitForCall(page);
});

test('a controller can skip the tutorial', async ({ page }) => {
  await skipDrawing(page);
  const pad = await plugIn(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();
  await page.clock.runFor(100);
  await pad.press(0);
  await expect(page.locator('#skip')).toBeVisible();
  await pad.press(9);
  // It is the first thing in the panel, and the panel starts at the last.
  await pad.set('axes', 1, 1);
  await pad.set('axes', 1, 0);
  await expect(page.getByRole('button', { name: 'Skip the tutorial' })).toBeFocused();
  await pad.press(0);
  await expect(page.locator('#setup')).toBeVisible();
});
