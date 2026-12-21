import { expect, test } from 'vitest';
import { gameplay } from '../src/config/gameplay';
import { readPull } from '../src/input/pull';

const SCREEN = 1000;
const { fullPower, cancel } = gameplay.pull;

/** Reads a pull straight from one point to another. */
const pullTo = (x: number, y: number) =>
  readPull(
    [
      { x: 0, y: 0 },
      { x, y },
    ],
    SCREEN,
  );

test('a click or a push forward is not a throw', () => {
  expect(pullTo(0, 0)).toBeNull();
  expect(pullTo(0, cancel * SCREEN * 0.9)).toBeNull();
  expect(pullTo(40, -300)).toBeNull();
});

test('pulling further throws harder, up to full power', () => {
  expect(pullTo(0, (fullPower * SCREEN) / 2)?.power).toBeCloseTo(0.5);
  expect(pullTo(0, fullPower * SCREEN * 3)?.power).toBe(1);
});

test('pulling left aims right', () => {
  expect(pullTo(-100, 200)?.angle).toBeGreaterThan(0);
  expect(pullTo(100, 200)?.angle).toBeLessThan(0);
});

/** Pulls straight back 300 pixels, bowing out sideways by `bow` pixels halfway. */
const bowed = (bow: number) =>
  readPull(
    Array.from({ length: 21 }, (_, i) => ({ x: Math.sin((i / 20) * Math.PI) * bow, y: i * 15 })),
    SCREEN,
  );

test('the ball follows the bend of the pull', () => {
  expect(bowed(0)?.spin).toBe(0);
  expect(bowed(50)?.spin).toBeLessThan(0);
  expect(bowed(-50)?.spin).toBeGreaterThan(0);
  expect(bowed(500)?.spin).toBe(-1);
});

test('a slightly shaky hand adds no spin', () => {
  expect(bowed(12)?.spin).toBe(0);
});
