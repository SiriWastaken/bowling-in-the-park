import { beforeAll, expect, test } from 'vitest';
import { feel } from '../src/config/feel';
import { physics } from '../src/config/physics';
import { Bowling, loadPhysics } from '../src/sim/bowling';
import { Director } from '../src/sim/director';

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
