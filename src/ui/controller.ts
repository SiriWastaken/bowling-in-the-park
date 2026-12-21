import {
  type Action,
  type Bindings,
  bindingsFor,
  findInput,
  isBindings,
  isSameInput,
  isStick,
  nameOf,
  type Pad,
  rebind,
  standardBindings,
} from '../input/gamepad';
import { connectedPads } from '../input/pads';
import type { SettingsStore } from '../settings';
import { inputName } from './buttons';
import { menuButton } from './dialog';
import { element } from './element';

const ACTIONS: [Action, string][] = [
  ['move', 'Move and aim'],
  ['spin', 'Spin'],
  ['throw', 'Throw'],
  ['pause', 'Pause'],
  ['replay', 'Watch again'],
  ['menu', 'Up and down in menus'],
  ['confirm', 'Choose'],
  ['back', 'Go back'],
];

/** Seconds to wait for a button before giving up. */
const PATIENCE = 6;

/** The part of the settings where buttons and sticks are given other jobs. */
export function createControllerSettings(body: HTMLElement, settings: SettingsStore) {
  const status = element('p', 'note');
  status.setAttribute('role', 'status');
  const list = element('div', 'bindings');
  const reset = menuButton('Use the usual buttons', () => {
    const pad = connectedPads()[0];
    if (!pad) return;
    settings.change({ pads: { ...settings.current.pads, [nameOf(pad)]: standardBindings } });
    draw();
  });
  body.append(element('h3', '', 'Controller'), status, list, reset);

  /** The action waiting for a button, and how the controller looked a moment ago. */
  let waiting: { action: Action; before: Pad; left: number } | null = null;
  /** What has been set so far on a controller that is being set up from nothing. */
  let draft: Partial<Bindings> | null = null;

  const draw = () => {
    const pad = connectedPads()[0];
    list.hidden = reset.hidden = !pad;
    if (!pad) {
      status.textContent = 'To set one up, plug it in and press any of its buttons.';
      return;
    }
    const isStandard = pad.mapping === 'standard';
    const bindings = bindingsFor(pad, settings.current.pads);
    status.textContent = bindings
      ? ''
      : 'This controller has an unusual layout. Go through its buttons once before you play with it.';
    if (!bindings) {
      reset.hidden = true;
      list.replaceChildren(
        menuButton('Set it up', () => {
          draft = {};
          listen('move');
        }),
      );
      return;
    }
    list.replaceChildren(
      ...ACTIONS.map(([action, text]) => {
        const button = menuButton(inputName(bindings, action, isStandard), () => listen(action));
        button.dataset.action = action;
        return element('label', 'line', element('span', '', text), button);
      }),
    );
  };

  const buttonFor = (action: Action) =>
    list.querySelector<HTMLElement>(`[data-action="${action}"]`);

  const listen = (action: Action) => {
    const pad = connectedPads()[0];
    if (!pad) return;
    waiting = { action, before: snapshot(pad), left: PATIENCE };
    const button = buttonFor(action);
    if (button) button.textContent = isStick(action) ? 'push a stick' : 'press a button';
    let what = isStick(action) ? 'push the stick right' : 'press the button';
    if (action === 'menu') what = 'push the stick down';
    const job = ACTIONS.find(([key]) => key === action)?.[1] ?? '';
    status.textContent = `${job}: ${what}.`;
  };

  const save = (pad: Pad, bindings: Bindings) => {
    settings.change({ pads: { ...settings.current.pads, [nameOf(pad)]: bindings } });
    stop();
  };

  const stop = () => {
    const action = waiting?.action;
    waiting = null;
    draft = null;
    draw();
    if (action) buttonFor(action)?.focus();
  };

  return {
    draw,
    /** Whether the next button belongs to this panel and not to the menu. */
    get isListening() {
      return waiting !== null;
    },
    stop,
    /** Call once per frame. */
    update: (seconds: number) => {
      if (!waiting) return;
      const pad = connectedPads()[0];
      waiting.left -= seconds;
      if (!pad || waiting.left < 0) return stop();
      const { action, before } = waiting;
      const input = findInput(action, before, pad);
      // Buttons are compared with the last frame, so one held from before can be let go and used.
      waiting.before = { ...before, buttons: snapshot(pad).buttons };
      if (input === null) return;
      if (!draft)
        return save(
          pad,
          rebind(bindingsFor(pad, settings.current.pads) ?? standardBindings, action, input),
        );
      const isTaken = Object.values(draft).some((used) => isSameInput(used, input));
      if (isTaken) return;
      draft = { ...draft, [action]: input };
      const next = ACTIONS.find(([key]) => !(draft && key in draft));
      // Nothing counts until every action has a button, or the rest would be guesses.
      if (next) listen(next[0]);
      else if (isBindings(draft)) save(pad, draft);
    },
  };
}

/** Browsers may keep changing the same object, so what it says now has to be copied. */
const snapshot = ({ id, mapping, axes, buttons }: Pad): Pad => ({
  id,
  mapping,
  axes: [...axes],
  buttons: buttons.map(({ value }) => ({ value })),
});
