import { beforeAll, expect, test } from 'vitest';
import type { Course } from '../src/obstacles/course';
import { Bowling, loadPhysics } from '../src/sim/bowling';

beforeAll(loadPhysics);

const throws = [
  { x: 0.06, power: 0.5, angle: 0, spin: 0 },
  { x: -0.2, power: 0.55, angle: -1.6, spin: 1 },
  { x: 0.3, power: 1, angle: -0.8, spin: -0.4 },
  { x: 0, power: 0, angle: 2.5, spin: 0 },
];

/** Everything about where things ended up, to the last digit. */
const ending = ({ bodies }: Bowling) =>
  bodies.map((body) => [body.translation(), body.rotation(), body.isEnabled()]);

test('a copy made mid-throw ends exactly like the original, second balls included', () => {
  let count = 0;
  // Keeps the pins that are left every other time.
  const bowling = new Bowling({ judge: () => count++ % 2 === 1 });
  for (const wanted of throws) {
    bowling.throwBall(wanted);
    const copy = bowling.copy();
    const judged = count;
    while (copy.phase === 'rolling') copy.step();
    expect(count).toBe(judged);
    expect(bowling.phase).toBe('rolling');
    while (bowling.phase === 'rolling') bowling.step();
    expect(ending(bowling)).toEqual(ending(copy));
    copy.dispose();
    while (bowling.phase !== 'ready') bowling.step();
  }
  bowling.dispose();
});

test('a copy knows about the obstacles, and where the moving ones are', () => {
  const course: Course = [
    { kind: 'crate', x: 0.1, z: -4, side: 1, phase: 0 },
    { kind: 'star', x: -0.1, z: -5, side: 1, phase: 0 },
    { kind: 'duck', x: 0, z: -7, side: -1, phase: 0.3 },
    { kind: 'roundabout', x: -0.2, z: -10, side: 1, phase: 0.6 },
    { kind: 'fan', x: 0, z: -12, side: 1, phase: 0 },
  ];
  const bowling = new Bowling({ course: () => course });
  // The moving ones are somewhere else every time, because the clock keeps going between throws.
  for (const wanted of throws) {
    bowling.throwBall(wanted);
    for (let i = 0; i < 50; i++) bowling.step();
    const copy = bowling.copy();
    while (copy.phase === 'rolling') copy.step();
    while (bowling.phase === 'rolling') bowling.step();
    expect(ending(bowling)).toEqual(ending(copy));
    expect(bowling.points).toBe(copy.points);
    expect(copy.course).toBe(course);
    copy.dispose();
    while (bowling.phase !== 'ready') bowling.step();
  }
  bowling.dispose();
});
