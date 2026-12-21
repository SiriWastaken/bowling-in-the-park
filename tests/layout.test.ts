import { expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { pinSpots } from '../src/sim/layout';

test('ten pins, with the head pin alone in front', () => {
  const [head, ...rest] = pinSpots();
  expect(rest).toHaveLength(9);
  expect(head).toEqual({ x: 0, z: -physics.lane.length });
  for (const spot of rest) expect(spot.z).toBeLessThan(-physics.lane.length);
});

test('no two pins are closer than the spacing', () => {
  const spots = pinSpots();
  spots.forEach((a, i) => {
    for (const b of spots.slice(i + 1)) {
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(physics.pins.spacing - 1e-6);
    }
  });
});
