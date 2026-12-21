import { beforeAll, expect, test } from 'vitest';
import { feel } from '../src/config/feel';
import { physics } from '../src/config/physics';
import type { Course } from '../src/obstacles/course';
import { Bowling, loadPhysics } from '../src/sim/bowling';
import { Director } from '../src/sim/director';
import { isPresent } from '../src/sim/recording';

beforeAll(loadPhysics);

/** A strike, and one that leaves pins. */
const STRIKE = { x: 0.06, power: 0.5, angle: 0 };

function watch(deserves: boolean) {
  const bowling = new Bowling();
  const asked: boolean[][] = [];
  const director = new Director(bowling, {
    deserves: (standing) => {
      asked.push(standing);
      return deserves;
    },
    wantsReplay: () => false,
  });
  director.throwBall(STRIKE);
  let slowest = 1;
  let hits = 0;
  let seconds = 0;
  while (bowling.phase === 'rolling') {
    director.advance(1 / 60);
    hits += director.impacts.length;
    slowest = Math.min(slowest, director.pace);
    seconds += 1 / 60;
  }
  const ending = bowling.pins.map((pin) => [pin.translation(), pin.rotation()]);
  const { standing } = bowling;
  director.dispose();
  bowling.dispose();
  return { asked, ending, standing, slowest, seconds, hits };
}

test('slow motion takes longer and changes nothing about the throw', () => {
  const normal = watch(false);
  const slow = watch(true);
  expect(normal.slowest).toBe(1);
  expect(slow.slowest).toBeCloseTo(feel.slow.speed, 1);
  expect(slow.seconds).toBeGreaterThan(normal.seconds + 0.5);
  expect(slow.ending).toEqual(normal.ending);
  expect(slow.hits).toBe(normal.hits);
  expect(slow.hits).toBeGreaterThan(10);
  // Asked once, about the pins that were really left.
  expect(slow.asked).toEqual([slow.standing]);
});

/** Bowls a strike and stops right when the replay would start. */
function settle(wantsReplay: boolean) {
  const bowling = new Bowling();
  const director = new Director(bowling, { deserves: () => true, wantsReplay: () => wantsReplay });
  director.throwBall(STRIKE);
  while (bowling.phase !== 'racking' && !director.isReplaying) director.advance(1 / 60);
  return { bowling, director };
}

test('a replay shows the hit again while the lane stands still', () => {
  const { bowling, director } = settle(true);
  expect(bowling.phase).toBe('settled');
  const { time } = bowling;
  // The ball is back in front of the pins, on its way to them.
  const ballZ = () => director.moment.from[2] ?? 0;
  expect(ballZ()).toBeGreaterThan(-physics.lane.length);
  let seconds = 0;
  let hits = 0;
  for (; director.isReplaying; seconds += 1 / 60) {
    director.advance(1 / 60);
    hits += director.impacts.length;
  }
  expect(hits).toBeGreaterThan(10);
  const { before, after, speed } = feel.replay;
  expect(seconds).toBeCloseTo((before + after) / speed, 0);
  expect(bowling.time).toBe(time);
  expect(ballZ()).toBeLessThan(-physics.lane.length);

  // Then the pins are set, and it does not play a second time.
  while (bowling.phase !== 'ready') {
    director.advance(1 / 60);
    expect(director.isReplaying).toBe(false);
  }
  director.dispose();
  bowling.dispose();
});

test('a replay can be skipped, or never start', () => {
  const { bowling, director } = settle(true);
  director.stopReplay();
  while (bowling.phase !== 'ready') director.advance(1 / 60);
  expect(settle(false).bowling.phase).toBe('racking');
});

/** Watches a replay to its end. */
function watchReplay(director: Director) {
  const scenes: (string | null)[] = [];
  let seconds = 0;
  for (; director.isReplaying && seconds < 60; seconds += 1 / 60) {
    if (director.scene !== scenes.at(-1)) scenes.push(director.scene);
    director.advance(1 / 60);
  }
  return { scenes, seconds };
}

test('any throw can be shown again from the start, even after the pins were cleared', () => {
  const bowling = new Bowling();
  const director = new Director(bowling, { deserves: () => false, wantsReplay: () => true });
  expect(director.canReplay).toBe(false);
  director.throwBall(STRIKE);
  expect(director.canReplay).toBe(false);
  while (bowling.phase !== 'ready') director.advance(1 / 60);

  for (let again = 0; again < 2; again++) {
    director.replay();
    expect(director.moment.from[2]).toBeCloseTo(physics.ball.start);
    expect(director.canReplay).toBe(false);
    expect(watchReplay(director).scenes).toEqual(['ride', 'pins']);
  }
  expect(bowling.phase).toBe('ready');
  director.dispose();
  bowling.dispose();
});

test('a throw that hit nothing is shown at normal speed, to the end', () => {
  const bowling = new Bowling();
  const director = new Director(bowling, { deserves: () => false, wantsReplay: () => true });
  director.throwBall({ x: 0.4, power: 0.5, angle: 4 });
  while (bowling.phase === 'rolling') director.advance(1 / 60);
  const { time } = bowling;
  director.replay();
  const { scenes, seconds } = watchReplay(director);
  expect(scenes).toEqual(['ride']);
  expect(seconds).toBeGreaterThan(2);
  expect(bowling.time).toBe(time);
  director.dispose();
  bowling.dispose();
});

test('a strike that was asked for does not come back by itself', () => {
  const lane = new Bowling();
  const eager = new Director(lane, { deserves: () => true, wantsReplay: () => true });
  eager.throwBall(STRIKE);
  while (lane.phase === 'rolling') eager.advance(1 / 60);
  eager.replay();
  watchReplay(eager);
  while (lane.phase !== 'ready') {
    eager.advance(1 / 60);
    expect(eager.isReplaying).toBe(false);
  }
  eager.dispose();
  lane.dispose();
});

test('a replay belongs to the course the ball was thrown on', () => {
  const star = (z: number): Course => [{ kind: 'star', x: 0.06, z, side: 1, phase: 0 }];
  const courses = [star(-5), star(-9)];
  const bowling = new Bowling({ course: () => courses.shift() ?? [] });
  const director = new Director(bowling, { deserves: () => false, wantsReplay: () => false });
  const first = bowling.course;
  director.throwBall(STRIKE);
  while (bowling.phase !== 'ready') director.advance(1 / 60);
  expect(director.moment.course[0]?.z).toBe(-9);
  director.replay();
  expect(director.moment.course).toBe(first);
  // It is back where it was, and gone again once the ball has been there.
  expect(isPresent(director.moment.to, 11)).toBe(true);
  while (director.scene === 'ride') director.advance(1 / 60);
  expect(isPresent(director.moment.to, 11)).toBe(false);
  director.stopReplay();
  expect(isPresent(director.moment.to, 11)).toBe(true);
  director.dispose();
  bowling.dispose();
});
