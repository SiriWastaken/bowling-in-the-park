import type { Settings, SettingsStore } from '../settings';
import { createDialog } from './dialog';
import { element } from './element';

/** The settings of one kind, so a slider can only be given a number and a box only a yes or no. */
type KeysOf<T> = {
  [K in keyof Settings]: Settings[K] extends T ? K : never;
}[keyof Settings];

/** A label with its control. */
const line = (text: string, control: HTMLElement) =>
  element('label', 'line', element('span', '', text), control);

/** Fills the settings panel. Everything applies and is saved right away. */
export function createSettingsPanel(dialog: HTMLDialogElement, settings: SettingsStore) {
  const slider = (
    text: string,
    key: KeysOf<number>,
    [min, max, step]: [number, number, number],
  ) => {
    const input = element('input');
    input.type = 'range';
    Object.assign(input, { min, max, step });
    input.value = String(settings.current[key]);
    input.oninput = () => settings.change({ [key]: input.valueAsNumber });
    return line(text, input);
  };

  const box = (text: string, key: KeysOf<boolean>) => {
    const input = element('input');
    input.type = 'checkbox';
    input.checked = settings.current[key];
    input.oninput = () => settings.change({ [key]: input.checked });
    return line(text, input);
  };

  /** A list to pick from, with the words for each value. */
  const list = <K extends 'quality' | 'time'>(
    text: string,
    key: K,
    choices: Record<Settings[K], string>,
  ) => {
    const select = element('select');
    for (const [value, words] of Object.entries<string>(choices)) {
      select.append(new Option(words, value));
    }
    select.value = settings.current[key];
    select.oninput = () => settings.change({ [key]: select.value });
    return line(text, select);
  };

  const volume: [number, number, number] = [0, 1, 0.05];
  const { body } = createDialog(dialog, 'Settings', 'Done');
  body.append(
    list('Time of day', 'time', { noon: 'Noon', sunset: 'Sunset' }),
    list('Graphics', 'quality', { low: 'Low', medium: 'Medium', high: 'High' }),
    box('Less motion', 'reducedMotion'),
    box('Always replay strikes and splits', 'replays'),
    box('Colorblind-safe colors', 'colorSafe'),
    element('h3', '', 'Controls'),
    slider('Speed of keys and sticks', 'sensitivity', [0.25, 2, 0.05]),
    box('One-handed throwing', 'oneHanded'),
    element('p', 'note', 'With keys or a controller, set one thing at a time. No holding.'),
    element('h3', '', 'Sound'),
    slider('Music', 'music', volume),
    slider('Effects', 'effects', volume),
    slider('Park sounds', 'ambience', volume),
  );
  return body;
}
