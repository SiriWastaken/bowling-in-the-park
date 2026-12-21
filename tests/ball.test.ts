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

/** Throws from one side with some spin, and looks at the ball just before it touches the head pin. */
function hook(x: number, spin: number) {
  const bowling = new Bowling();
  bowling.throwBall({ x, power: 0.55, angle: 0, spin });
  let widest = 0;
  // The ball touches the pin 17 cm from its middle, so this stops well short of that.
  while (bowling.ball.translation().z > -physics.lane.length + 0.25) {
    bowling.step();
    widest = Math.max(widest, Math.abs(bowling.ball.translation().x));
  }
  const { x: across, z: along } = bowling.ball.linvel();
  return {
    drift: bowling.ball.translation().x - x,
    angle: (Math.atan2(across, -along) * 180) / Math.PI,
    isOnLane: widest < physics.lane.width / 2,
  };
}

test('spin bends the path to its own side, and none leaves it straight', () => {
  expect(hook(0, 0).drift).toBeCloseTo(0, 2);
  expect(hook(-0.3, 0.5).drift).toBeGreaterThan(0.1);
  expect(hook(0.3, -0.5).drift).toBeCloseTo(-hook(-0.3, 0.5).drift, 2);
  expect(hook(-0.3, 1).drift).toBeGreaterThan(hook(-0.3, 0.5).drift);
});

test('full spin is a third of the lane, and a little spin is next to nothing', () => {
  const full = hook(0, 1);
  expect(full.isOnLane).toBe(true);
  expect(full.drift).toBeGreaterThan(0.25);
  expect(full.drift).toBeLessThan(0.45);
  expect(full.angle).toBeGreaterThan(1.5);
  expect(hook(0, 0.25).drift).toBeLessThan(0.06);
  expect(hook(0, 0.1).drift).toBeLessThan(0.02);
});
