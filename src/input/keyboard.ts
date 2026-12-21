import type { Controls } from './launch';

/** Keys by where they sit on the keyboard, so A and D stay side by side on every layout. */
const KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  aimLeft: 'ArrowLeft',
  aimRight: 'ArrowRight',
  spinLeft: 'KeyQ',
  spinRight: 'KeyE',
  hold: 'Space',
};

const USED = Object.values(KEYS);

/** Works out what the pressed keys ask for. */
export function readKeys(down: ReadonlySet<string>): Controls {
  const between = (left: string, right: string) => Number(down.has(right)) - Number(down.has(left));
  return {
    slide: between(KEYS.left, KEYS.right),
    aim: between(KEYS.aimLeft, KEYS.aimRight),
    spin: between(KEYS.spinLeft, KEYS.spinRight),
    spinTo: null,
    hold: down.has(KEYS.hold),
  };
}

/** Keeps track of the keys being held. Keys pressed while `isPlaying` is false belong to the menus. */
export function listenToKeyboard(isPlaying: () => boolean) {
  const down = new Set<string>();
  addEventListener('keydown', (event) => {
    if (!isPlaying() || !USED.includes(event.code)) return;
    // Space on a focused button should press that button.
    if ((event.target as HTMLElement).closest('button')) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    // Space and the arrows would scroll the page.
    event.preventDefault();
    down.add(event.code);
  });
  addEventListener('keyup', (event) => down.delete(event.code));
  // A key let go in another window never reports it.
  addEventListener('blur', () => down.clear());
  return { read: () => readKeys(down), clear: () => down.clear() };
}
