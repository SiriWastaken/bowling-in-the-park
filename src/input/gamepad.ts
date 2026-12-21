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
  /** Shows the last throw again. */
  replay: number;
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
  replay: 3,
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

/** Every action that can be given another button or stick. */
export type Action = keyof Bindings;

const STICKS: readonly Action[] = ['move', 'spin', 'menu'];

export const isStick = (action: Action): action is 'move' | 'spin' | 'menu' =>
  STICKS.includes(action);

/** What to bind an action to, going by what changed on the controller. Null when nothing has yet. */
export function findInput(action: Action, before: Pad, now: Pad): Stick | number | null {
  if (isStick(action)) {
    // Sticks are bound by pushing them right, or down for menus.
    // It has to be pushed now, too. A stick going back to the middle also moves a long way.
    const axis = now.axes.findIndex(
      (value, i) => Math.abs(value) > 0.6 && Math.abs(value - (before.axes[i] ?? 0)) > 0.6,
    );
    return axis < 0 ? null : { axis, flip: (now.axes[axis] ?? 0) < 0 };
  }
  const button = now.buttons.findIndex((_, i) => isPressed(now, i) && !isPressed(before, i));
  return button < 0 ? null : button;
}

/** Whether two inputs are the same button, or the same stick pushed the same or the other way. */
export const isSameInput = (a: Stick | number, b: Stick | number): boolean =>
  typeof a === 'number' || typeof b === 'number' ? a === b : a.axis === b.axis;

/** Gives an action a new input. Whatever used that input before gets the old one. */
export function rebind(bindings: Bindings, action: Action, input: Stick | number): Bindings {
  const other = (Object.keys(bindings) as Action[]).find((key) =>
    isSameInput(bindings[key], input),
  );
  return { ...bindings, ...(other && { [other]: bindings[action] }), [action]: input };
}

/**
 * Brings bindings from before there was a replay button up to date. It gets a button that has no other
 * job, so nothing the player chose changes.
 */
export function addReplay(saved: unknown): unknown {
  if (typeof saved !== 'object' || saved === null || 'replay' in saved) return saved;
  const taken: unknown[] = Object.values(saved);
  let replay = standardBindings.replay;
  while (taken.includes(replay)) replay++;
  return { ...saved, replay };
}

const isCount = (value: unknown) => Number.isInteger(value) && Number(value) >= 0;

/** Whether something read from storage is a complete set of bindings. */
export function isBindings(value: unknown): value is Bindings {
  if (typeof value !== 'object' || value === null) return false;
  const saved = value as Partial<Record<Action, unknown>>;
  return (Object.keys(standardBindings) as Action[]).every((action) => {
    if (!isStick(action)) return isCount(saved[action]);
    const stick = saved[action] as Partial<Stick> | null | undefined;
    return isCount(stick?.axis) && typeof stick?.flip === 'boolean';
  });
}
