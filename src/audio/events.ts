/** Every sound the game can ask for. `assets/sfx/manifest.json` can give each one a file. */
export const EVENTS = [
  'ball-release',
  'ball-roll-lane',
  'ball-roll-grass',
  'ball-gutter',
  'pin-hit-light',
  'pin-hit-heavy',
  'strike',
  'spare',
  'split',
  'miss',
  'bump',
  'quack',
  'smash',
  'squelch',
  'boing',
  'boost',
  'gust',
  'bonus',
  'pinsetter-sweep',
  'pinsetter-rack',
  'ball-return',
  'ui-click',
  'ui-back',
  'ambience-park',
  'music-loop',
] as const;

export type SoundEvent = (typeof EVENTS)[number];

/** Sounds that go on until they are turned down. The rest play once. */
export const LOOPS = ['ball-roll-lane', 'ball-roll-grass', 'ambience-park', 'music-loop'] as const;

export type Loop = (typeof LOOPS)[number];

/** Each has its own volume in the settings. */
export type Channel = 'music' | 'effects' | 'ambience';

export function channelOf(event: SoundEvent): Channel {
  if (event === 'music-loop') return 'music';
  return event === 'ambience-park' ? 'ambience' : 'effects';
}
