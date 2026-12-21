import type { TimeOfDay } from './config/graphics';
import { addReplay, isBindings, type SavedBindings } from './input/gamepad';

export const defaultSettings = {
  time: 'noon' as TimeOfDay,
  quality: 'high' as 'low' | 'medium' | 'high',
  /** 0 to 1. */
  music: 0.6,
  effects: 1,
  ambience: 0.7,
  /** How fast sticks and keys move things. 1 is normal. */
  sensitivity: 1,
  reducedMotion: false,
  /** Whether strikes and splits are shown again. */
  replays: true,
  colorSafe: false,
  oneHanded: false,
  tutorialSeen: false,
  pads: {} as SavedBindings,
};

export type Settings = typeof defaultSettings;

/** Goes up when saved settings change shape. Older ones are then ignored. */
const VERSION = 1;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** The lowest and highest value a number may have. */
const RANGES: Partial<Record<keyof Settings, [number, number]>> = {
  music: [0, 1],
  effects: [0, 1],
  ambience: [0, 1],
  sensitivity: [0.25, 2],
};

/** What can be picked from a list. */
const CHOICES: Partial<Record<keyof Settings, unknown[]>> = {
  time: ['noon', 'sunset'],
  quality: ['low', 'medium', 'high'],
};

/** Whether a saved value can be used for this setting. */
function fits(key: keyof Settings, value: unknown): boolean {
  const choices = CHOICES[key];
  if (choices) return choices.includes(value);
  if (key === 'pads') return isObject(value) && Object.values(value).every(isBindings);
  const range = RANGES[key];
  if (range) return typeof value === 'number' && value >= range[0] && value <= range[1];
  return typeof value === 'boolean';
}

/** Reads what was saved. Anything missing, damaged or out of range falls back to the default. */
export function parseSettings(text: string | null, defaults = defaultSettings): Settings {
  let saved: unknown;
  try {
    saved = JSON.parse(text ?? '');
  } catch {
    return { ...defaults };
  }
  if (!isObject(saved) || saved.version !== VERSION) return { ...defaults };
  if (isObject(saved.pads)) {
    saved.pads = Object.fromEntries(
      Object.entries(saved.pads).map(([pad, bindings]) => [pad, addReplay(bindings)]),
    );
  }
  const usable = Object.entries(saved).filter(
    ([key, value]) => key in defaults && fits(key as keyof Settings, value),
  );
  return { ...defaults, ...Object.fromEntries(usable) };
}

const KEY = 'bowling-in-the-park';

/**
 * Loads the settings and keeps them saved. Storage can be switched off or full, and then the game
 * still works but forgets them on reload.
 */
export function openSettings(storage: () => Storage, defaults = defaultSettings) {
  let text: string | null = null;
  try {
    text = storage().getItem(KEY);
  } catch {
    // Private windows and strict privacy settings can refuse this.
  }
  let current = parseSettings(text, defaults);
  const listeners: ((settings: Settings) => void)[] = [];

  return {
    get current(): Readonly<Settings> {
      return current;
    },
    change: (changes: Partial<Settings>) => {
      current = { ...current, ...changes };
      try {
        storage().setItem(KEY, JSON.stringify({ version: VERSION, ...current }));
      } catch {
        // Same as above.
      }
      for (const listener of listeners) listener(current);
    },
    /** Calls the listener now and after every change. */
    watch: (listener: (settings: Settings) => void) => {
      listeners.push(listener);
      listener(current);
    },
  };
}

export type SettingsStore = ReturnType<typeof openSettings>;
