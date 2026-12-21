import { expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { hasSettled, startSettle, trackSettle } from '../src/sim/settle';

const { quietTime, timeLimit } = physics.settle;

test('a throw settles after enough quiet time', () => {
  const almost = trackSettle(startSettle(), false, quietTime * 0.9);
  expect(hasSettled(almost)).toBe(false);
  expect(hasSettled(trackSettle(almost, false, quietTime * 0.2))).toBe(true);
});

test('a late wobble starts the quiet time over', () => {
  let settle = trackSettle(startSettle(), false, quietTime * 0.9);
  settle = trackSettle(settle, true, 0.01);
  settle = trackSettle(settle, false, quietTime * 0.9);
  expect(hasSettled(settle)).toBe(false);
});

test('a pin that never stops cannot hold up the game', () => {
  expect(hasSettled(trackSettle(startSettle(), true, timeLimit))).toBe(true);
});
