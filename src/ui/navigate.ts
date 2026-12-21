const REACHABLE = 'button, input, select, a[href]';

/** The menu on top, or null while nothing covers the game. */
export const openMenu = (): HTMLElement | null =>
  [...document.querySelectorAll<HTMLElement>('dialog[open], .screen:not([hidden])')].at(-1) ?? null;

const reachable = (menu: HTMLElement) =>
  [...menu.querySelectorAll<HTMLElement>(REACHABLE)].filter(
    (item) => item.getClientRects().length > 0 && !item.matches(':disabled'),
  );

/** Moves to the next or previous thing in a menu, going round at the ends. */
export function stepFocus(menu: HTMLElement, by: number) {
  const items = reachable(menu);
  const now = items.indexOf(document.activeElement as HTMLElement);
  const next = now < 0 ? 0 : (now + by + items.length) % items.length;
  // A controller does not count as a keyboard, so the browser would leave the focus ring out.
  items[next]?.focus({ focusVisible: true } as FocusOptions);
}

/** Changes the slider or list that has the focus. */
export function stepValue(by: number) {
  const item = document.activeElement;
  if (item instanceof HTMLInputElement && item.type === 'range') {
    if (by > 0) item.stepUp();
    else item.stepDown();
  } else if (item instanceof HTMLSelectElement) {
    item.selectedIndex = Math.min(item.length - 1, Math.max(0, item.selectedIndex + by));
  } else return;
  item.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Presses whatever has the focus, or picks the first thing when nothing has. */
export function pressFocused(menu: HTMLElement) {
  const item = document.activeElement;
  if (item instanceof HTMLElement && menu.contains(item) && item !== menu) item.click();
  else stepFocus(menu, 0);
}

/** Lets the up and down keys move through menus, next to Tab. */
export function listenForArrows() {
  addEventListener('keydown', (event) => {
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const menu = openMenu();
    // Lists and sliders use these keys themselves.
    if (!by || !menu || (event.target as HTMLElement).matches('select, [type="range"]')) return;
    event.preventDefault();
    stepFocus(menu, by);
  });
}
