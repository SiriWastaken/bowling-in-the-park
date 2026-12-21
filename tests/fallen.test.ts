import { expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { isDown, tiltOf } from '../src/sim/fallen';

/** A pin leaning over sideways, then turned around its own axis by `spin`. */
function lean(degrees: number, spin = 0) {
  const a = (degrees * Math.PI) / 360;
  const b = (spin * Math.PI) / 360;
  return {
    x: -Math.sin(a) * Math.sin(b),
    y: Math.cos(a) * Math.sin(b),
    z: Math.sin(a) * Math.cos(b),
    w: Math.cos(a) * Math.cos(b),
  };
}

test('measures the lean and ignores the way a pin faces', () => {
  expect(tiltOf(lean(0))).toBeCloseTo(0);
  expect(tiltOf(lean(35))).toBeCloseTo(35);
  expect(tiltOf(lean(35, 120))).toBeCloseTo(35);
  expect(tiltOf(lean(180))).toBeCloseTo(180);
});

test('standing, wobbling and spun pins are up', () => {
  expect(isDown(0, lean(0))).toBe(false);
  expect(isDown(0, lean(physics.fallen.tilt - 5))).toBe(false);
  expect(isDown(0, lean(0, 90))).toBe(false);
});

test('pins on their side are down', () => {
  expect(isDown(0.05, lean(90))).toBe(true);
});

test('a pin that lands upright in the pit is down', () => {
  expect(isDown(-0.3, lean(0))).toBe(true);
});
