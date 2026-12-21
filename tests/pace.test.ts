import { expect, test } from 'vitest';
import { feel } from '../src/config/feel';
import { paceAt } from '../src/sim/pace';

test('time is slowest right after the hit and normal before and after', () => {
  const { speed, lead, hold, recover } = feel.slow;
  expect(paceAt(-lead - 1)).toBe(1);
  expect(paceAt(0)).toBeCloseTo(speed);
  expect(paceAt(hold)).toBeCloseTo(speed);
  expect(paceAt(hold + recover + 1)).toBe(1);
  // Never stops or runs backwards on the way.
  for (let t = -1; t < 2; t += 0.01) {
    expect(paceAt(t)).toBeGreaterThanOrEqual(speed - 1e-9);
    expect(paceAt(t)).toBeLessThanOrEqual(1 + 1e-9);
  }
});
