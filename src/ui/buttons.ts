import type { Action, Bindings } from '../input/gamepad';

/** What the parts of a standard controller are called, without any brand's letters or shapes. */
const BUTTONS = [
  'bottom button',
  'right button',
  'left button',
  'top button',
  'left bumper',
  'right bumper',
  'left trigger',
  'right trigger',
  'select button',
  'start button',
  'left stick press',
  'right stick press',
  'up arrow',
  'down arrow',
  'left arrow',
  'right arrow',
];
const STICKS = ['left stick', 'left stick', 'right stick', 'right stick'];

/** The name of whatever an action is bound to. Only standard controllers have names for things. */
export function inputName(bindings: Bindings, action: Action, isStandard: boolean): string {
  const input = bindings[action];
  if (typeof input === 'number') {
    return (isStandard && BUTTONS[input]) || `button ${input + 1}`;
  }
  return (isStandard && STICKS[input.axis]) || `stick direction ${input.axis + 1}`;
}
