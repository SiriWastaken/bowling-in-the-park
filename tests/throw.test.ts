import { expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { limitThrow } from '../src/sim/ball';

test('leaves a sensible throw alone', () => {
  const sensible = { x: 0.1, power: 0.5, angle: -1, spin: 0.5 };
  expect(limitThrow(sensible)).toEqual(sensible);
});

test('pulls a wild throw back onto the lane', () => {
  const { x, power, angle } = limitThrow({ x: -9, power: 7, angle: 80 });
  expect(x).toBeCloseTo(physics.ball.radius - physics.lane.width / 2);
  expect(power).toBe(1);
  expect(angle).toBe(physics.throw.maxAngle);
});
