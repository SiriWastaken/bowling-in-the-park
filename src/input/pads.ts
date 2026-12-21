import {
  type Bindings,
  bindingsFor,
  isPressed,
  type Pad,
  readPad,
  readStick,
  type SavedBindings,
} from './gamepad';
import type { Controls } from './launch';

/** Every connected controller, in the browser's order. */
export const connectedPads = (): Gamepad[] =>
  // Browsers leave this out on pages that are not served securely.
  'getGamepads' in navigator ? navigator.getGamepads().filter((pad) => pad !== null) : [];

export interface PadNews {
  controls: Controls;
  /** Buttons that went down since the last look. */
  confirm: boolean;
  back: boolean;
  pause: boolean;
  replay: boolean;
  /** Steps through a menu: up and down, left and right. */
  down: number;
  across: number;
}

const BUTTONS = ['confirm', 'back', 'pause', 'replay'] as const;
/** The four-way pad on controllers with the standard layout. */
const ARROWS = { up: 12, down: 13, left: 14, right: 15 };

/** Turns a direction being held into steps: one at once, then more after a wait. */
export function createRepeater(first = 0.4, next = 0.15) {
  let held = 0;
  let wait = 0;
  return (direction: number, seconds: number): number => {
    const now = Math.abs(direction) > 0.5 ? Math.sign(direction) : 0;
    if (now !== held) {
      held = now;
      wait = first;
      return now;
    }
    wait -= seconds;
    if (now === 0 || wait > 0) return 0;
    wait = next;
    return now;
  };
}

/** Looks at the controllers once per frame. */
export function createPadReader(pads: () => readonly Pad[] = connectedPads) {
  let before = { confirm: true, back: true, pause: true, replay: true };
  const down = createRepeater();
  const across = createRepeater();

  const arrow = (pad: Pad, less: number, more: number) =>
    pad.mapping === 'standard' ? Number(isPressed(pad, more)) - Number(isPressed(pad, less)) : 0;

  return (saved: SavedBindings, seconds: number): PadNews | null => {
    let found: [Pad, Bindings] | undefined;
    for (const pad of pads()) {
      const bindings = bindingsFor(pad, saved);
      if (bindings) found ??= [pad, bindings];
    }
    if (!found) return null;
    const [pad, bindings] = found;
    const pressed = Object.fromEntries(
      BUTTONS.map((name) => [name, isPressed(pad, bindings[name])]),
    ) as typeof before;
    const news = Object.fromEntries(
      BUTTONS.map((name) => [name, pressed[name] && !before[name]]),
    ) as typeof before;
    before = pressed;
    return {
      ...news,
      controls: readPad(pad, bindings),
      down: down(readStick(pad, bindings.menu) || arrow(pad, ARROWS.up, ARROWS.down), seconds),
      across: across(
        readStick(pad, bindings.move) || arrow(pad, ARROWS.left, ARROWS.right),
        seconds,
      ),
    };
  };
}
