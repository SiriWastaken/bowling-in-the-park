import { beforeAll, expect, test } from 'vitest';
import { Bowling, loadPhysics } from '../src/sim/bowling';

const inch = 0.0254;
const pound = 0.45359237;

beforeAll(loadPhysics);

function headPin() {
  const bowling = new Bowling();
  // The engine works out a body's mass during its first step.
  bowling.step();
  const [pin] = bowling.pins;
  if (!pin) throw new Error('No pins');
  return pin;
}

test('a pin weighs what USBC allows', () => {
  expect(headPin().mass()).toBeGreaterThan(3.375 * pound);
  expect(headPin().mass()).toBeLessThan(3.625 * pound);
});

test("a pin's center of gravity is where USBC wants it", () => {
  const { x, y, z } = headPin().localCom();
  expect(y).toBeGreaterThan(5.625 * inch);
  expect(y).toBeLessThan(5.9375 * inch);
  expect(Math.hypot(x, z)).toBeLessThan(0.0005);
});

test('a pin resists tipping as much as USBC says', () => {
  const pin = headPin();
  // Inverse inertia around the world's x, y and z axes. The pin is upright, so y runs along it.
  const { m11, m22, m33 } = pin.effectiveWorldInvInertia();
  const gyration = (inverse: number) => 1 / inverse / pin.mass() / inch ** 2;
  for (const tipping of [m11, m33]) {
    expect(gyration(tipping)).toBeGreaterThan(13.2);
    expect(gyration(tipping)).toBeLessThan(14.6);
  }
  expect(gyration(m22)).toBeCloseTo(1.89, 1);
});
