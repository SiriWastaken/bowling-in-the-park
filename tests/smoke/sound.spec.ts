import { expect, type Page, test } from '@playwright/test';
import { plugIn, skipDrawing, startGame } from './start';

/** Keeps a list of what starts playing, and a meter on what goes to the speakers. */
async function wiretap(page: Page) {
  await page.addInitScript(() => {
    const started: { seconds: number; loop: boolean }[] = [];
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...when) {
      started.push({ seconds: this.buffer?.duration ?? 0, loop: this.loop });
      start.apply(this, when);
    };
    const { connect } = AudioNode.prototype as unknown as {
      connect(this: AudioNode, to: AudioNode, ...rest: number[]): AudioNode;
    };
    Object.assign(AudioNode.prototype, {
      connect(this: AudioNode, to: AudioNode, ...rest: number[]) {
        if (to instanceof AudioDestinationNode) {
          const meter = new AnalyserNode(this.context, { fftSize: 32768 });
          connect.call(this, meter);
          Object.assign(window, {
            loudest: () => {
              const data = new Float32Array(meter.fftSize);
              meter.getFloatTimeDomainData(data);
              return data.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
            },
          });
        }
        return connect.call(this, to, ...rest);
      },
    });
    Object.assign(window, { started });
  });
}

const count = (page: Page, loop: boolean) =>
  page.evaluate(`started.filter((sound) => sound.loop === ${loop}).length`);
const loudest = (page: Page) => page.evaluate<number>('loudest()');

test('sound starts with the first click, plays a throw, and follows the sliders', async ({
  page,
}) => {
  const warnings: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'warning' && /sfx|recording/.test(message.text())) {
      warnings.push(message.text());
    }
  });
  await wiretap(page);
  await skipDrawing(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();
  expect(await count(page, true)).toBe(0);

  await startGame(page);
  // The park and the music.
  await expect.poll(() => count(page, true), { timeout: 15_000 }).toBe(2);
  await expect.poll(() => loudest(page)).toBeGreaterThan(0.005);

  const before = Number(await count(page, false));
  await page.clock.runFor(100);
  await page.mouse.move(655, 420);
  await page.mouse.down();
  await page.mouse.move(655, 620);
  await page.mouse.up();
  let most = 0;
  for (let i = 0; i < 40; i++) {
    await page.clock.runFor(100);
    // Sound runs on real time, whatever the page's clock says.
    await page.waitForTimeout(100);
    most = Math.max(most, await loudest(page));
  }
  expect(Number(await count(page, false)) - before).toBeGreaterThan(5);
  // The rolling ball is the third loop.
  expect(await count(page, true)).toBe(3);
  expect(most).toBeGreaterThan(0.05);
  expect(most).toBeLessThan(1);

  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings' }).click();
  for (const name of ['Music', 'Effects', 'Park sounds']) {
    await page.getByLabel(name).press('Home');
  }
  await expect.poll(() => loudest(page)).toBeLessThan(0.0005);
  expect(warnings).toEqual([]);
});

test('menus click, and going back sounds different', async ({ page }) => {
  await wiretap(page);
  await page.addInitScript(() =>
    localStorage.setItem('bowling-in-the-park', '{"version":1,"tutorialSeen":true}'),
  );
  await skipDrawing(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();
  // The first press only wakes the sound up.
  await page.mouse.click(5, 5);
  await expect.poll(() => count(page, true), { timeout: 15_000 }).toBe(2);
  const heard = () =>
    page.evaluate(
      'started.splice(0).filter((sound) => !sound.loop).map(({ seconds }) => seconds.toFixed(2))',
    );
  const [click, back] = [['0.09'], ['0.11']];
  await heard();

  await page.getByRole('button', { name: 'Play' }).click();
  await expect.poll(heard).toEqual(click);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect.poll(heard).toEqual(back);
  await page.getByRole('button', { name: 'Play' }).click();
  await expect.poll(heard).toEqual(click);
  await page.keyboard.press('Escape');
  await expect.poll(heard).toEqual(back);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect.poll(heard).toEqual(click);
  await page.getByLabel('Less motion').click();
  await expect.poll(heard).toEqual(click);
  await page.getByRole('button', { name: 'Done' }).click();
  await expect.poll(heard).toEqual(back);
});

test('someone with only a controller is told how to get the sound', async ({ page }) => {
  // The scripts that work the made-up controller count as the player pressing something. This stands in
  // for a browser that waits for a real key.
  await page.addInitScript(() => {
    let state = 'suspended';
    addEventListener('keydown', () => (state = 'running'), { capture: true });
    Object.defineProperty(AudioContext.prototype, 'state', { get: () => state });
  });
  await skipDrawing(page);
  const pad = await plugIn(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Play' })).toBeFocused();
  await page.clock.runFor(100);
  const note = page.locator('#quiet');
  await expect(note).toBeHidden();
  await pad.press(0);
  await expect(note).toBeVisible();
  await page.keyboard.press('q');
  await expect(async () => {
    await page.clock.runFor(100);
    await expect(note).toBeHidden({ timeout: 100 });
  }).toPass();
});
