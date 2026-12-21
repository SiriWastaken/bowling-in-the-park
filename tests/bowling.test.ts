import { beforeAll, expect, test } from 'vitest';
import { physics } from '../src/config/physics';
import { Bowling, loadPhysics } from '../src/sim/bowling';
import { tiltOf } from '../src/sim/fallen';
import { pinSpots } from '../src/sim/layout';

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
