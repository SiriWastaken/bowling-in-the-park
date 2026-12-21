import { expect, test } from 'vitest';
import { addRoll, isGameOver, toFrames, type Rolls } from '../src/rules/scoring';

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
