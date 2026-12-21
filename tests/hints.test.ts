import { expect, test } from 'vitest';
import { rebind, standardBindings } from '../src/input/gamepad';
import { type HintFor, hintFor } from '../src/ui/hints';

const base: HintFor = {
  device: 'mouse',
  stage: null,
  lesson: null,
  bindings: standardBindings,
  isStandard: true,
};

test('the hint names what the player is holding', () => {
  expect(hintFor(base)).toBe('Pull back and let go');
  expect(hintFor({ ...base, device: 'keys' })).toContain('space');
  expect(hintFor({ ...base, device: 'pad' })).toContain('right trigger');
});

test('a hint follows a button that was moved', () => {
  const bindings = rebind(standardBindings, 'throw', 5);
  expect(hintFor({ ...base, device: 'pad', bindings })).toContain('right bumper');
  expect(hintFor({ ...base, device: 'pad', bindings, isStandard: false })).toContain('button 6');
});

test('one-handed hints go step by step, except for a mouse, which only needs one hand', () => {
  expect(hintFor({ ...base, device: 'keys', stage: 'aim' })).toContain('to aim');
  expect(hintFor({ ...base, stage: 'aim' })).toBe('Pull back and let go');
});
