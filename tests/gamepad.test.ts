import { expect, test } from 'vitest';
import { bindingsFor, type Pad, readPad, standardBindings } from '../src/input/gamepad';

/** A made-up controller. */
function pad(axes: number[], pressed: Record<number, number> = {}, mapping = 'standard'): Pad {
  const buttons = Array.from({ length: 17 }, (_, i) => ({ value: pressed[i] ?? 0 }));
  return { id: 'Test pad', mapping: mapping as Pad['mapping'], axes, buttons };
}

test('the left stick slides, and aims while the trigger is held', () => {
  expect(readPad(pad([1, 0, 0, 0]), standardBindings)).toMatchObject({ slide: 1, aim: 0 });
  expect(readPad(pad([1, 0, 0, 0], { 7: 1 }), standardBindings)).toMatchObject({
    slide: 0,
    aim: 1,
    hold: true,
  });
});

test('the right stick sets the spin', () => {
  expect(readPad(pad([0, 0, -1, 0]), standardBindings).spinTo).toBe(-1);
});

test('a stick that does not rest at zero does nothing', () => {
  const resting = readPad(pad([0.1, 0, -0.12, 0], { 7: 0.1 }), standardBindings);
  expect(resting).toMatchObject({ slide: 0, spinTo: 0, hold: false });
});

test('an unknown layout does nothing until it is set up', () => {
  const odd = pad([1, 0, 0, 0], {}, '');
  expect(bindingsFor(odd, {})).toBeNull();
  expect(bindingsFor(odd, { 'Test pad': standardBindings })).toBe(standardBindings);
  expect(bindingsFor(pad([]), {})).toBe(standardBindings);
});
