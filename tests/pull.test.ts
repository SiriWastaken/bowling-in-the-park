import { expect, test } from 'vitest';
import { gameplay } from '../src/config/gameplay';
import { readPull } from '../src/input/pull';

const SCREEN = 1000;
const { fullPower, cancel } = gameplay.pull;

test('a click or a push forward is not a throw', () => {
  expect(readPull(0, 0, SCREEN)).toBeNull();
  expect(readPull(0, cancel * SCREEN * 0.9, SCREEN)).toBeNull();
  expect(readPull(40, -300, SCREEN)).toBeNull();
});

test('pulling further throws harder, up to full power', () => {
  expect(readPull(0, (fullPower * SCREEN) / 2, SCREEN)?.power).toBeCloseTo(0.5);
  expect(readPull(0, fullPower * SCREEN * 3, SCREEN)?.power).toBe(1);
});

test('pulling left aims right', () => {
  expect(readPull(-100, 200, SCREEN)?.angle).toBeGreaterThan(0);
  expect(readPull(100, 200, SCREEN)?.angle).toBeLessThan(0);
});
