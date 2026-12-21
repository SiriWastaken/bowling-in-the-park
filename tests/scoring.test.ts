import { expect, test } from 'vitest';
import {
  addRoll,
  isGameOver,
  marksFor,
  nextRack,
  toFrames,
  totals,
  type Rolls,
} from '../src/rules/scoring';

test('a strike ends its frame at once and other frames take two throws', () => {
  expect(toFrames([10, 3, 4, 0, 10, 5])).toEqual([[10], [3, 4], [0, 10], [5]]);
});

/** Plays a whole list of throws through the checks. */
const play = (...pins: number[]) => pins.reduce<Rolls>(addRoll, []);

test('no throw is accepted after the game is over', () => {
  const finished = play(...Array<number>(20).fill(0));
  expect(isGameOver(finished)).toBe(true);
  expect(() => addRoll(finished, 0)).toThrow('over');
});

test('a foul or a missing pin count is rejected', () => {
  for (const wrong of [undefined, null, NaN, 'F', 3.5]) {
    expect(() => addRoll([], wrong as number)).toThrow(TypeError);
  }
});

test('a throw cannot knock over more pins than are standing', () => {
  expect(() => addRoll([], 11)).toThrow(RangeError);
  expect(() => addRoll([], -1)).toThrow(RangeError);
  expect(() => addRoll([7], 4)).toThrow(RangeError);
  expect(addRoll([7], 3)).toEqual([7, 3]);
});

/** The final score, or null while it is still open. */
const score = (...pins: number[]) => totals(play(...pins))[9] ?? null;

const repeat = (times: number, ...pins: number[]) => Array(times).fill(pins).flat() as number[];

test('all gutters is 0', () => {
  expect(score(...repeat(20, 0))).toBe(0);
});

test('twelve strikes is 300', () => {
  expect(score(...repeat(12, 10))).toBe(300);
  expect(isGameOver(play(...repeat(12, 10)))).toBe(true);
});

test('a spare then 5 in every frame is 150', () => {
  expect(score(...repeat(21, 5))).toBe(150);
});

test('nine then a miss each frame is 90', () => {
  expect(score(...repeat(10, 9, 0))).toBe(90);
});

test('a strike counts the next two throws', () => {
  expect(totals([10, 3, 4])).toEqual([17, 24]);
});

test('two strikes then an open frame', () => {
  expect(totals([10, 10, 3, 4])).toEqual([23, 40, 47]);
});

test('a spare followed by a strike', () => {
  expect(totals([6, 4, 10])).toEqual([20, null]);
});

test('a strike in the tenth frame earns two fill balls', () => {
  const nine = repeat(18, 0);
  expect(isGameOver(play(...nine, 10, 7))).toBe(false);
  expect(score(...nine, 10, 7, 2)).toBe(19);
  expect(isGameOver(play(...nine, 10, 7, 2))).toBe(true);
});

test('a spare in the tenth frame earns one fill ball', () => {
  const nine = repeat(18, 0);
  expect(isGameOver(play(...nine, 6, 4))).toBe(false);
  expect(score(...nine, 6, 4, 10)).toBe(20);
});

test('an open tenth frame ends the game after two balls', () => {
  const finished = play(...repeat(18, 0), 6, 3);
  expect(isGameOver(finished)).toBe(true);
  expect(score(...finished)).toBe(9);
});

const pinsUp = (rolls: Rolls) => nextRack(rolls).up;

test('the tenth frame gets new pins only after they are all down', () => {
  const nine = repeat(18, 0);
  expect(pinsUp(play(...nine, 10))).toBe(10);
  expect(pinsUp(play(...nine, 10, 7))).toBe(3);
  expect(pinsUp(play(...nine, 10, 10))).toBe(10);
  expect(pinsUp(play(...nine, 6, 4))).toBe(10);
  expect(() => play(...nine, 10, 7, 4)).toThrow(RangeError);
});

/** Scores a finished game the way people do it by hand, walking frame by frame. */
function byHand(rolls: Rolls): number {
  const at = (i: number) => rolls[i] ?? NaN;
  let sum = 0;
  let i = 0;
  for (let frame = 0; frame < 10; frame++) {
    const strike = at(i) === 10;
    const two = at(i) + at(i + 1);
    sum += strike || two === 10 ? two + at(i + 2) : two;
    i += strike ? 1 : 2;
  }
  return sum;
}

test('5000 random games agree with scoring by hand', () => {
  let seed = 1;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let game = 0; game < 5000; game++) {
    let rolls: Rolls = [];
    while (!isGameOver(rolls)) {
      const up = pinsUp(rolls);
      // Clearing the pins often, so that strikes and spares follow each other.
      rolls = addRoll(rolls, random() < 0.4 ? up : Math.floor(random() * (up + 1)));
    }
    expect(totals(rolls)[9]).toBe(byHand(rolls));
  }
});

test('ten pins left after a miss are not a fresh rack', () => {
  expect(nextRack([])).toEqual({ up: 10, fresh: true });
  expect(nextRack([0])).toEqual({ up: 10, fresh: false });
  expect(nextRack([0, 10])).toEqual({ up: 10, fresh: true });
});

test('frames are written with strikes, spares and misses', () => {
  expect(marksFor([10])).toEqual(['X']);
  expect(marksFor([0, 10])).toEqual(['-', '/']);
  expect(marksFor([7, 0])).toEqual(['7', '-']);
  expect(marksFor([10, 10, 10])).toEqual(['X', 'X', 'X']);
  expect(marksFor([10, 3, 7])).toEqual(['X', '3', '/']);
  expect(marksFor([6, 4, 10])).toEqual(['6', '/', 'X']);
});
