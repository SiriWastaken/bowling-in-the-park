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

  const quality = element('select');
  for (const [value, text] of [
    ['low', 'Low'],
    ['medium', 'Medium'],
    ['high', 'High'],
  ]) {
    quality.append(new Option(text, value));
  }
  quality.value = settings.current.quality;
  quality.oninput = () => settings.change({ quality: quality.value as Settings['quality'] });

  const volume: [number, number, number] = [0, 1, 0.05];
  const { body } = createDialog(dialog, 'Settings', 'Done');
  body.append(
    line('Graphics', quality),
    box('Less motion', 'reducedMotion'),
    box('Replay strikes and splits', 'replays'),
    box('Colorblind-safe colors', 'colorSafe'),
    element('h3', '', 'Controls'),
    slider('Speed of keys and sticks', 'sensitivity', [0.25, 2, 0.05]),
    box('One-handed throwing', 'oneHanded'),
    element('p', 'note', 'With keys or a controller, set one thing at a time. No holding.'),
    element('h3', '', 'Sound'),
    slider('Music', 'music', volume),
    slider('Effects', 'effects', volume),
    slider('Park sounds', 'ambience', volume),
    element('p', 'note', 'The game has no sound yet. These are ready for when it does.'),
  );
  return body;
}
