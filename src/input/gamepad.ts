import { gameplay } from '../config/gameplay';
import { type Controls, idle } from './launch';

export interface Stick {
  axis: number;
  /** For a stick that counts the other way around. */
  flip: boolean;
}

/** Which parts of a controller do what. */
export interface Bindings {
  /** Slides the ball, or aims while the throw button is held. */
  move: Stick;
  spin: Stick;
  menu: Stick;
  throw: number;
  confirm: number;
  back: number;
  pause: number;
}

/** The left stick, right stick and right trigger of a controller with the standard layout. */
export const standardBindings: Bindings = {
  move: { axis: 0, flip: false },
  spin: { axis: 2, flip: false },
  menu: { axis: 1, flip: false },
  throw: 7,
  confirm: 0,
  back: 1,
  pause: 9,
};

/** The parts of the browser's `Gamepad` this file reads. */
export type Pad = Pick<Gamepad, 'id' | 'mapping' | 'axes'> & {
  buttons: readonly Pick<GamepadButton, 'value'>[];
};

/** Reads a stick. The middle counts as zero, and the rest still covers the full range. */
export function readStick({ axes }: Pad, { axis, flip }: Stick): number {
  const { deadZone } = gameplay.pad;
  const value = axes[axis] ?? 0;
  const size = Math.min(1, Math.max(0, Math.abs(value) - deadZone) / (1 - deadZone));
  return size === 0 ? 0 : size * Math.sign(value) * (flip ? -1 : 1);
}

export const isPressed = ({ buttons }: Pad, button: number): boolean =>
  (buttons[button]?.value ?? 0) > gameplay.pad.press;

/** Works out what a controller asks for while lining up a throw. */
export function readPad(pad: Pad, bindings: Bindings): Controls {
  const hold = isPressed(pad, bindings.throw);
  const move = readStick(pad, bindings.move);
  return {
    ...idle,
    slide: hold ? 0 : move,
    aim: hold ? move : 0,
    spinTo: readStick(pad, bindings.spin),
    hold,
  };
}

/** Saved bindings, by controller. All controllers with the standard layout share one entry. */
export type SavedBindings = Readonly<Record<string, Bindings>>;

export const nameOf = ({ id, mapping }: Pad): string => (mapping === 'standard' ? mapping : id);

/**
 * The bindings to use for a controller. Null when its layout is not the standard one and nobody has
 * set it up yet, because then its button numbers could mean anything.
 */
export const bindingsFor = (pad: Pad, saved: SavedBindings): Bindings | null =>
  saved[nameOf(pad)] ?? (pad.mapping === 'standard' ? standardBindings : null);
