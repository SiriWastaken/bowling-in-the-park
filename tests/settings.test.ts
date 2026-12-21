import { expect, test } from 'vitest';
import { standardBindings } from '../src/input/gamepad';
import { defaultSettings, openSettings, parseSettings } from '../src/settings';

test('nothing saved, or something unreadable, gives the defaults', () => {
  for (const text of [null, '', '{', 'null', '[]', '7', '"hi"']) {
    expect(parseSettings(text)).toEqual(defaultSettings);
  }
});

test('settings from another version are ignored', () => {
  expect(parseSettings('{"version":0,"music":0.1}')).toEqual(defaultSettings);
  expect(parseSettings('{"music":0.1}')).toEqual(defaultSettings);
});

test('good values are kept and bad ones replaced one by one', () => {
  const saved = {
    version: 1,
    music: 0.1,
    effects: 9,
    quality: 'ultra',
    time: 'midnight',
    colorSafe: true,
    extra: 1,
  };
  expect(parseSettings(JSON.stringify(saved))).toEqual({
    ...defaultSettings,
    music: 0.1,
    colorSafe: true,
  });
});

test('a change is saved and read back', () => {
  const saved = new Map<string, string>();
  const storage = {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  } as unknown as Storage;
  openSettings(() => storage).change({ music: 0.2, oneHanded: true });
  expect(openSettings(() => storage).current).toMatchObject({ music: 0.2, oneHanded: true });
});

test('storage that refuses everything does not stop the game', () => {
  const settings = openSettings(() => {
    throw new Error('denied');
  });
  const heard: number[] = [];
  settings.watch(({ music }) => heard.push(music));
  settings.change({ music: 0.3 });
  expect(heard).toEqual([defaultSettings.music, 0.3]);
});

test('damaged controller bindings are dropped', () => {
  const read = (pads: unknown) => parseSettings(JSON.stringify({ version: 1, pads })).pads;
  expect(read({ standard: standardBindings })).toEqual({ standard: standardBindings });
  expect(read({ standard: { ...standardBindings, throw: 'x' } })).toEqual({});
  expect(read({ standard: { ...standardBindings, spin: null } })).toEqual({});
  expect(read(7)).toEqual({});
});

test('a setting that is newer than what was saved gets its default, and the rest stay', () => {
  const pads = { 'Some pad': standardBindings };
  const saved = JSON.stringify({ version: 1, pads, tutorialSeen: true });
  expect(parseSettings(saved)).toEqual({ ...defaultSettings, pads, tutorialSeen: true });
});

test('a controller set up before there was a replay button keeps its setup', () => {
  const { replay, ...before } = standardBindings;
  const read = (bindings: object) =>
    parseSettings(JSON.stringify({ version: 1, pads: { Odd: bindings } })).pads.Odd;
  expect(read(before)).toEqual({ ...before, replay });
  // Its usual button is throwing the ball here, so it takes the next free one.
  expect(read({ ...before, throw: 3, back: 4 })).toEqual({
    ...before,
    throw: 3,
    back: 4,
    replay: 5,
  });
});
