import { expect, test } from 'vitest';
import { readKeys } from '../src/input/keyboard';

test('keys slide, aim, spin and charge', () => {
  expect(readKeys(new Set(['KeyA', 'ArrowRight', 'KeyE', 'Space']))).toEqual({
    slide: -1,
    aim: 1,
    spin: 1,
    spinTo: null,
    hold: true,
  });
});

test('opposite keys cancel out', () => {
  expect(readKeys(new Set(['KeyA', 'KeyD']))).toMatchObject({ slide: 0, hold: false });
});
