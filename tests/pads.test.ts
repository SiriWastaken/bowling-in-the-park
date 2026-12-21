import { expect, test } from 'vitest';
import type { Pad } from '../src/input/gamepad';
import { createPadReader, createRepeater } from '../src/input/pads';

test('a held direction steps once, waits, then repeats', () => {
  const repeat = createRepeater(0.5, 0.25);
  const steps = Array.from({ length: 10 }, () => repeat(1, 0.125));
  expect(steps).toEqual([1, 0, 0, 0, 1, 0, 1, 0, 1, 0]);
  expect(repeat(0, 0.1)).toBe(0);
  expect(repeat(-1, 0.1)).toBe(-1);
});

test('a button counts once per press', () => {
  const buttons = Array.from({ length: 17 }, () => ({ value: 0 }));
  const pad: Pad = { id: 'Test pad', mapping: 'standard', axes: [0, 0, 0, 0], buttons };
  const read = createPadReader(() => [pad]);
  const press = (value: number) => {
    buttons[0] = { value };
    return read({}, 0.02)?.confirm;
  };
  expect([press(0), press(1), press(1), press(0), press(1)]).toEqual([
    false,
    true,
    false,
    false,
    true,
  ]);
});

test('no usable controller reads as nothing', () => {
  const odd: Pad = { id: 'Odd', mapping: '', axes: [1], buttons: [] };
  expect(createPadReader(() => [])({}, 0.02)).toBeNull();
  expect(createPadReader(() => [odd])({}, 0.02)).toBeNull();
});
