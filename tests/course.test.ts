import { expect, test } from 'vitest';
import { obstacles } from '../src/config/obstacles';
import { physics } from '../src/config/physics';
import { FAMILIES, halfWidth, KINDS, type Obstacle, placeAt } from '../src/obstacles/course';

const make = (kind: Obstacle['kind']): Obstacle => ({ kind, x: 0, z: -6, side: 1, phase: 0 });

test('every family has at least two members, and none is in two', () => {
  for (const members of Object.values(FAMILIES)) expect(members.length).toBeGreaterThanOrEqual(2);
  expect(new Set(KINDS).size).toBe(KINDS.length);
});

test('a ball fits past everything that is solid', () => {
  const { width } = physics.lane;
  const ball = physics.ball.radius * 2;
  for (const kind of ['pot', 'hedge', 'roundabout', 'crate', 'fence'] as const) {
    // Pushed all the way to one side, the rest of the lane is free.
    expect(width - halfWidth(kind) * 2).toBeGreaterThan(ball * obstacles.room);
  }
});

test('a duck goes back and forth on the lane and looks where it is going', () => {
  const { period, reach, radius } = obstacles.duck;
  const at = (share: number) => placeAt(make('duck'), period * share);
  expect(at(0).x).toBeCloseTo(0);
  expect(at(0.25).x).toBeCloseTo(reach);
  expect(at(0.75).x).toBeCloseTo(-reach);
  expect(at(1).x).toBeCloseTo(0);
  expect(at(0).turn).toBeGreaterThan(1.5);
  expect(at(0.5).turn).toBeLessThan(-1.5);
  expect(reach + radius).toBeLessThan(physics.lane.width / 2);
});

test('a roundabout turns and everything else stays put', () => {
  const quarter = placeAt(make('roundabout'), obstacles.roundabout.period / 4);
  expect(quarter).toMatchObject({ x: 0, z: -6 });
  expect(quarter.turn).toBeCloseTo(Math.PI / 2);
  for (const kind of KINDS) {
    if (kind === 'duck' || kind === 'roundabout') continue;
    expect(placeAt(make(kind), 1.7)).toEqual({ x: 0, z: -6, turn: 0 });
  }
});
