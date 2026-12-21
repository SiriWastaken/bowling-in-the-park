import { expect, type Page, test } from '@playwright/test';
import { skipDrawing, startGame } from './start';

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
  // The rolling loop, the park and the music. Nothing asks for grass yet.
  await expect.poll(() => count(page, true), { timeout: 15_000 }).toBe(3);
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
