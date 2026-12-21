/// <reference types="vite/client" />
import { expect, test } from 'vitest';
import licenses from '../assets/LICENSES.md?raw';
import manifest from '../assets/sfx/manifest.json';
import { readManifest } from '../src/audio/manifest';

const recordings = Object.keys(import.meta.glob('../assets/sfx/*.{ogg,mp3,wav,m4a,flac}')).map(
  (path) => path.split('/').at(-1) ?? path,
);

test('every recording is on the list, and the list has no mistakes', () => {
  const files = Object.fromEntries(recordings.map((name) => [name, name]));
  const { addresses, problems } = readManifest(manifest, files);
  expect(problems).toEqual([]);
  expect(new Set(Object.values(addresses).flat())).toEqual(new Set(recordings));
});

test('every recording has a license', () => {
  for (const name of recordings) expect(licenses).toContain(name);
});
