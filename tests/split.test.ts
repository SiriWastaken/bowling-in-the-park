import { expect, test } from 'vitest';
import { isSplit } from '../src/rules/split';

/** Stands the numbered pins up and leaves the rest down. */
const leave = (...pins: number[]) => Array.from({ length: 10 }, (_, i) => pins.includes(i + 1));

test.each([[[7, 9]], [[3, 10]], [[5, 6]]])('%j is a split in the USBC rules', (pins) => {
  expect(isSplit(leave(...pins))).toBe(true);
});

test.each([[[7, 10]], [[4, 6, 7, 10]], [[2, 7]], [[5, 7]], [[4, 5, 7]], [[8, 10]]])(
  '%j is a split',
  (pins) => {
    expect(isSplit(leave(...pins))).toBe(true);
  },
);

test.each([
  [[]],
  [[10]],
  [[2, 4, 5, 8]],
  [[3, 6, 10]],
  [[2, 8]],
  [[4, 7]],
  [[4, 7, 8]],
  [[6, 9, 10]],
])('%j is not a split', (pins) => {
  expect(isSplit(leave(...pins))).toBe(false);
});

test('nothing is a split while the head pin stands', () => {
  expect(isSplit(leave(1, 7, 10))).toBe(false);
});
