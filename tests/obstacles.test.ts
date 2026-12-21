import { beforeAll, expect, test } from 'vitest';
import { obstacles } from '../src/config/obstacles';
import { physics } from '../src/config/physics';
import type { Kind, Obstacle } from '../src/obstacles/course';
import type { Throw } from '../src/sim/ball';
import { Bowling, loadPhysics } from '../src/sim/bowling';

beforeAll(loadPhysics);

const put = (kind: Kind, more: Partial<Obstacle> = {}): Obstacle => ({
  kind,
  x: 0,
  z: -7,
  side: 1,
  phase: 0,
  ...more,
});

/** Rolls a ball down the middle with things in the way, and says what came of it. */
function roll(course: Obstacle[], wanted: Partial<Throw> = {}) {
  const bowling = new Bowling({ course: () => course });
  bowling.throwBall({ x: 0, power: 0.55, angle: 0, ...wanted });
  const deeds: string[] = [];
  let hop = 0;
  /** Where and how fast the ball gets to the pins, if it does. */
  let arrival: { x: number; speed: number } | null = null;
  while (bowling.phase === 'rolling') {
    bowling.step();
    deeds.push(...bowling.news.map(({ deed }) => deed));
    const { x, y, z } = bowling.ball.translation();
    hop = Math.max(hop, y - physics.ball.radius);
    if (z < 0.3 - physics.lane.length) arrival ??= { x, speed: -bowling.ball.linvel().z };
  }
  const { time, points, fallen } = bowling;
  const isThere = bowling.bodies.slice(11).map((body) => body.isEnabled());
  bowling.dispose();
  return { deeds, hop, arrival, time, points, fallen, isThere };
}

test('a pot and a hedge stop the ball, and it does not hold up the game', () => {
  for (const kind of ['pot', 'hedge'] as const) {
    const { deeds, arrival, fallen, time } = roll([put(kind)]);
    expect(deeds).toEqual(['bump']);
    expect(arrival).toBeNull();
    expect(fallen).toBe(0);
    expect(time).toBeLessThan(4);
  }
});

test('there is a way past', () => {
  expect(roll([put('hedge', { x: -0.3 })], { x: 0.2 })).toMatchObject({ deeds: [] });
  expect(roll([put('hedge', { x: -0.3 })], { x: 0.2 }).arrival?.x).toBeCloseTo(0.2, 2);
});

test('a duck is in the way at one moment and gone at another', () => {
  // The ball needs about a second to get there.
  const { period } = obstacles.duck;
  const results = [0, 0.25, 0.5, 0.75].map((phase) => roll([put('duck', { phase })]).deeds);
  expect(period).toBeGreaterThan(2);
  expect(results).toContainEqual([]);
  expect(results).toContainEqual(['quack']);
});

test('a roundabout knocks the ball away', () => {
  expect(roll([put('roundabout')]).deeds).toContain('bump');
});

test('mud slows the ball down and a speed pad speeds it up', () => {
  const plain = roll([]).arrival?.speed ?? 0;
  const mud = roll([put('mud')]);
  const booster = roll([put('booster')]);
  expect(mud.deeds).toEqual(['squelch']);
  expect(mud.arrival?.speed).toBeLessThan(plain - 0.5);
  expect(booster.deeds).toEqual(['boost']);
  expect(booster.arrival?.speed).toBeGreaterThan(plain + 0.5);
});

test('a trampoline carries the ball over a hedge', () => {
  const { deeds, arrival, hop } = roll([put('trampoline'), put('hedge', { z: -8.8 })]);
  expect(deeds).toEqual(['boing']);
  expect(hop).toBeGreaterThan(obstacles.hedge.height);
  expect(arrival).not.toBeNull();
});

test('a fan blows the ball to its side', () => {
  const right = roll([put('fan')]);
  expect(right.deeds).toEqual(['gust']);
  expect(right.arrival?.x).toBeGreaterThan(0.1);
  expect(right.arrival?.x).toBeLessThan(0.35);
  expect(roll([put('fan', { side: -1 })]).arrival?.x).toBeCloseTo(-(right.arrival?.x ?? 0), 2);
});

test('a crate always breaks, and a fence only when the ball is fast', () => {
  const crate = roll([put('crate')], { power: 0 });
  expect(crate).toMatchObject({ deeds: ['smash'], isThere: [false] });
  expect(crate.arrival).not.toBeNull();
  const slow = roll([put('fence')], { power: 0.2 });
  expect(slow).toMatchObject({ deeds: ['bump'], arrival: null, isThere: [true] });
  expect(roll([put('fence')], { power: 0.7 })).toMatchObject({
    deeds: ['smash'],
    isThere: [false],
  });
});

test('a star and a hoop are worth points, once', () => {
  const both = roll([put('star'), put('hoop', { z: -10 })]);
  expect(both.deeds).toEqual(['bonus', 'bonus']);
  expect(both.points).toBe(obstacles.star.points + obstacles.hoop.points);
  // Rolling past does not count.
  expect(
    roll([put('star', { x: -0.35 }), put('hoop', { x: -0.25, z: -10 })], { x: 0.3 }),
  ).toMatchObject({ points: 0, isThere: [true, true] });
});

test('what broke stays broken for the second ball, and a new rack brings the next course', () => {
  const courses = [[put('crate'), put('pot', { x: 0.35 })], [put('star')]];
  let newPins = false;
  const points: number[] = [];
  const bowling = new Bowling({
    judge: (_, worth) => {
      points.push(worth);
      return newPins;
    },
    course: () => courses.shift() ?? [],
  });
  const throwOne = () => {
    bowling.throwBall({ x: 0, power: 0.55, angle: 0 });
    while (bowling.phase !== 'ready') bowling.step();
    return bowling.bodies.slice(11).map((body) => body.isEnabled());
  };
  expect(throwOne()).toEqual([false, true]);
  newPins = true;
  expect(throwOne()).toEqual([true]);
  expect(bowling.course[0]?.kind).toBe('star');
  throwOne();
  expect(points).toEqual([0, 0, obstacles.star.points]);
  bowling.dispose();
});
