import { beforeAll, expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { Bowling, loadPhysics } from '../src/sim/bowling';

beforeAll(loadPhysics);

const { radius } = physics.ball;

/** Rolls a ball to just before the head pin and watches it on the way. */
function rollToPins(power: number) {
  const bowling = new Bowling();
  bowling.throwBall({ x: 0, power, angle: 0 });
  let hop = 0;
  while (bowling.ball.translation().z > 0.3 - physics.lane.length) {
    bowling.step();
    hop = Math.max(hop, bowling.ball.translation().y - radius);
  }
  return { hop, speed: -bowling.ball.linvel().z, spin: -bowling.ball.angvel().x * radius };
}

test('the ball stays on the lane all the way down', () => {
  for (const power of [0, 0.5, 1]) expect(rollToPins(power).hop).toBeLessThan(0.002);
});

test('friction turns a sliding ball into a rolling one, as the textbook says', () => {
  for (const power of [0, 0.5, 1]) {
    const { minSpeed, maxSpeed, roll } = physics.throw;
    const released = minSpeed + power * (maxSpeed - minSpeed);
    // A solid ball settles at this speed however slippery the lane is, once it stops sliding.
    const rolling = (released * (5 + 2 * roll)) / 7;
    const { speed, spin } = rollToPins(power);
    expect(speed / rolling).toBeCloseTo(1, 1);
    expect(spin / speed).toBeCloseTo(1, 1);
  }
});

/** How far to the right a straight throw with this much spin is when it gets to the pins. */
function driftOf(spin: number) {
  const bowling = new Bowling();
  bowling.throwBall({ x: 0, power: 0.55, angle: 0, spin });
  while (bowling.ball.translation().z > -physics.lane.length + 0.15) bowling.step();
  return bowling.ball.translation().x;
}

test('spin bends the path to its own side, and none leaves it straight', () => {
  expect(driftOf(0)).toBeCloseTo(0, 2);
  expect(driftOf(0.5)).toBeGreaterThan(0.1);
  expect(driftOf(-0.5)).toBeCloseTo(-driftOf(0.5), 2);
  expect(driftOf(1)).toBeGreaterThan(driftOf(0.5));
});
