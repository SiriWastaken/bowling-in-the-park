export const defaultSettings = {
  quality: 'high' as 'low' | 'medium' | 'high',
  /** 0 to 1. */
  music: 0.6,
  effects: 1,
  ambience: 0.7,
  /** How fast sticks and keys move things. 1 is normal. */
  sensitivity: 1,
  reducedMotion: false,
  colorSafe: false,
  oneHanded: false,
  tutorialSeen: false,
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

const QUALITIES: unknown[] = ['low', 'medium', 'high'];

/** Whether a saved value can be used for this setting. */
function fits(key: keyof Settings, value: unknown): boolean {
  if (key === 'quality') return QUALITIES.includes(value);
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
  const usable = Object.entries(saved).filter(
    ([key, value]) => key in defaults && fits(key as keyof Settings, value),
  );
  return { ...defaults, ...Object.fromEntries(usable) };
}
