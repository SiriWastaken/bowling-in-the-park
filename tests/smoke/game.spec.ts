import { expect, test } from '@playwright/test';
import { startGame } from './start';

test('two players bowl a whole game and can play again', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.install();
  await startGame(page, ['Ada', '<b>Bo</b>']);
  await expect(page.locator('#hint')).toHaveText('Ada, pull back and let go');

  // Drawing a whole game on the CPU takes minutes, so nothing is drawn until the end.
  await page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype;
    const { drawElements, drawArrays } = gl;
    gl.drawElements = gl.drawArrays = () => {};
    Object.assign(window, { drawAgain: () => Object.assign(gl, { drawElements, drawArrays }) });
  });

  const finish = page.locator('#finish');
  const hint = page.locator('#hint');
  // Two players never need more than 21 throws each.
  for (let i = 0; i < 42 && !(await finish.isVisible()); i++) {
    await page.mouse.move(640, 420);
    await page.mouse.down();
    await page.mouse.move(636 + (i % 3) * 4, 620);
    await page.mouse.up();
    await page.clock.runFor(100);
    await expect(hint).toBeHidden();
    for (let wait = 0; wait < 30; wait++) {
      await page.clock.runFor(1000);
      if ((await hint.isVisible()) || (await finish.isVisible())) break;
    }
  }

  await expect(finish).toContainText(/wins!|A tie at/);
  await expect(page.locator('#board')).toContainText('<b>Bo</b>');
  await page.evaluate('drawAgain()');
  await page.clock.runFor(100);
  await page.screenshot({ path: 'test-results/finish.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.runFor(100);
  await page.screenshot({ path: 'test-results/finish-phone.png' });

  await page.getByRole('button', { name: 'Bowl again' }).click();
  await page.clock.runFor(100);
  await expect(finish).toBeHidden();
  await expect(hint).toHaveText('Ada, pull back and let go');
  expect(errors).toEqual([]);
});
