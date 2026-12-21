import { expect, test } from 'vitest';
import { defaultSettings, parseSettings } from '../src/settings';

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
  const saved = { version: 1, music: 0.1, effects: 9, quality: 'ultra', colorSafe: true, extra: 1 };
  expect(parseSettings(JSON.stringify(saved))).toEqual({
    ...defaultSettings,
    music: 0.1,
    colorSafe: true,
  });
});
