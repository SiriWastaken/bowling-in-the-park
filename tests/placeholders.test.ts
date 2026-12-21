import { expect, test } from 'vitest';
import { EVENTS, LOOPS } from '../src/audio/events';
import { makePlaceholder } from '../src/audio/placeholders';

test.each(EVENTS)('%s can be heard, never clips and fades out or loops', (event) => {
  const { data, rate } = makePlaceholder(event);
  let peak = 0;
  let power = 0;
  let broken = 0;
  let step = 0;
  let last = data[0] ?? 0;
  for (const x of data) {
    step = Math.max(step, Math.abs(x - last));
    last = x;
    if (!Number.isFinite(x)) broken++;
    peak = Math.max(peak, Math.abs(x));
    power += x * x;
  }
  expect(broken).toBe(0);
  expect(peak).toBeGreaterThan(0.2);
  expect(peak).toBeLessThan(1);
  // Louder than a whisper on average, not one lonely spike.
  expect(Math.sqrt(power / data.length)).toBeGreaterThan(0.01);

  const isLoop = (LOOPS as readonly string[]).includes(event);
  const seconds = data.length / rate;
  if (isLoop) {
    expect(seconds).toBeGreaterThanOrEqual(3);
    // Going round again is no bigger a jump than those inside the sound.
    expect(Math.abs((data[0] ?? 0) - last)).toBeLessThanOrEqual(step);
  } else {
    expect(seconds).toBeLessThanOrEqual(2);
    expect(Math.abs(last)).toBeLessThan(0.02);
    expect(Math.abs(data[0] ?? 0)).toBeLessThan(0.05);
  }
});
