import { expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { createClock } from '../src/sim/clock';

test('carries leftover time into the next frame', () => {
  const { stepsFor } = createClock();
  expect(stepsFor(physics.timestep * 1.6)).toBe(1);
  expect(stepsFor(physics.timestep * 0.6)).toBe(1);
});

test('limits how much a long pause can simulate', () => {
  const { stepsFor } = createClock();
  const most = Math.ceil(physics.maxFrameTime / physics.timestep);
  expect(stepsFor(60)).toBeLessThanOrEqual(most);
});

test('knows how far it is into the next step', () => {
  const clock = createClock();
  clock.stepsFor(physics.timestep * 2.25);
  expect(clock.part).toBeCloseTo(0.25);
});
