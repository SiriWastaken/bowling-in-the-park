import { beforeAll, expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { createPlayer, recordThrow, whoseTurn, type Match } from '../src/rules/match';
import { totals } from '../src/rules/scoring';
import type { Throw } from '../src/sim/ball';
import { Bowling, loadPhysics } from '../src/sim/bowling';
import { tiltOf } from '../src/sim/fallen';
import { laneEnd, pinSpots } from '../src/sim/layout';

beforeAll(loadPhysics);

function run(bowling: Bowling, seconds: number) {
  for (let t = 0; t < seconds; t += physics.timestep) bowling.step();
}

test('a fresh rack stands still on its own', () => {
  const bowling = new Bowling();
  run(bowling, 5);
  const spots = pinSpots();
  bowling.pins.forEach((pin, i) => {
    const { x, z } = pin.translation();
    expect(tiltOf(pin.rotation())).toBeLessThan(1);
    expect(x).toBeCloseTo(spots[i]?.x ?? NaN, 2);
    expect(z).toBeCloseTo(spots[i]?.z ?? NaN, 2);
  });
});

/** Throws and waits for the result. */
function bowl(wanted: Throw) {
  const bowling = new Bowling();
  bowling.throwBall(wanted);
  let seconds = 0;
  while (bowling.phase === 'rolling' && seconds < 60) {
    bowling.step();
    seconds += physics.timestep;
  }
  return { bowling, seconds };
}

test('a firm throw down the middle knocks over several pins and settles', () => {
  const { bowling, seconds } = bowl({ x: 0, power: 0.6, angle: 0 });
  expect(bowling.phase).toBe('settled');
  expect(bowling.fallen).toBeGreaterThanOrEqual(4);
  expect(seconds).toBeLessThan(physics.settle.timeLimit);
});

test('a throw into the gutter knocks over nothing', () => {
  const { bowling } = bowl({ x: 0.3, power: 0.5, angle: 4 });
  expect(bowling.phase).toBe('settled');
  expect(bowling.fallen).toBe(0);
});

test('the ball stays in the pit once it falls in', () => {
  const { bowling, seconds } = bowl({ x: -0.3, power: 0.6, angle: -0.5 });
  expect(seconds).toBeLessThan(physics.settle.timeLimit);
  run(bowling, physics.rack.pause * 0.9);
  expect(bowling.ball.translation().z).toBeLessThan(laneEnd());
});

test('a second throw has to wait for the first', () => {
  const bowling = new Bowling();
  expect(bowling.throwBall({ x: 0, power: 0.5, angle: 0 })).toBe(true);
  expect(bowling.throwBall({ x: 0, power: 0.5, angle: 0 })).toBe(false);
});

test('the pinsetter puts everything back for the next throw', () => {
  const { bowling } = bowl({ x: 0, power: 0.6, angle: 0 });
  run(bowling, physics.rack.pause + physics.rack.lowerTime + 1);
  expect(bowling.phase).toBe('ready');
  expect(bowling.fallen).toBe(0);
  expect(bowling.ball.translation().z).toBeCloseTo(physics.ball.start, 1);
  expect(bowling.throwBall({ x: 0, power: 0.6, angle: 0 })).toBe(true);
});

test('a ball that drops into the gutter never counts a pin', () => {
  // These used to brush the corner pin on the way past.
  for (const [power, angle, x] of [
    [0.6, -3, -0.25],
    [0.6, -3, -0.1],
    [0.6, 3, 0.25],
  ] as const) {
    expect(bowl({ x, power, angle }).bowling.fallen).toBe(0);
  }
});

test('the second ball faces the pins the first one left, where it left them', () => {
  const bowling = new Bowling({ judge: () => false });
  bowling.throwBall({ x: 0.35, power: 0.6, angle: 0 });
  while (bowling.phase === 'rolling') bowling.step();
  const left = bowling.standing;
  const before = bowling.pins.map((pin) => pin.translation());
  expect(bowling.fallen).toBeGreaterThan(0);
  expect(bowling.fallen).toBeLessThan(10);

  while (bowling.phase !== 'ready') bowling.step();
  run(bowling, 1);
  expect(bowling.standing).toEqual(left);
  bowling.pins.forEach((pin, i) => {
    if (!left[i]) return;
    expect(pin.translation().x).toBeCloseTo(before[i]?.x ?? NaN, 2);
    expect(pin.translation().z).toBeCloseTo(before[i]?.z ?? NaN, 2);
  });
});

test('bowling a whole game feeds the rules throws they accept', () => {
  let match: Match = [createPlayer('Ada', '#fff'), createPlayer('Bo', '#fff')];
  const bowling = new Bowling({
    judge: (standing) => {
      const outcome = recordThrow(match, standing);
      match = outcome.match;
      return outcome.newPins;
    },
  });
  for (let i = 0; whoseTurn(match) !== null; i++) {
    bowling.throwBall({ x: ((i * 7) % 9) / 15 - 0.27, power: (i % 4) / 3, angle: 0 });
    while (bowling.phase !== 'ready') bowling.step();
  }
  for (const { rolls } of match) expect(totals(rolls)[9]).toBeGreaterThan(20);
  // Forty throws take a while when the computer is busy with something else.
});

test('with bumpers up no throw ends in the gutter, and they are not a trampoline', () => {
  const { width } = physics.lane;
  for (const [x, angle, power, spin] of [
    [0.4, 4, 1, 0],
    [-0.4, -4, 0.5, 0],
    [0, 4, 0.2, 1],
    [0.3, 3, 0, -1],
  ] as const) {
    const bowling = new Bowling({ hasBumpers: true });
    bowling.throwBall({ x, angle, power, spin });
    let hop = 0;
    while (bowling.ball.translation().z > -physics.lane.length && bowling.phase === 'rolling') {
      bowling.step();
      hop = Math.max(hop, bowling.ball.translation().y - physics.ball.radius);
      expect(Math.abs(bowling.ball.translation().x)).toBeLessThan(width / 2);
    }
    while (bowling.phase === 'rolling') bowling.step();
    expect(hop).toBeLessThan(0.05);
    expect(bowling.fallen).toBeGreaterThan(0);
    bowling.dispose();
  }
});
