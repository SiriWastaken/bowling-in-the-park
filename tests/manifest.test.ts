import { expect, test } from 'vitest';
import { readManifest } from '../src/audio/manifest';

const files = { 'crash.ogg': '/assets/crash-1a2b.ogg' };

test('an empty list is fine and changes nothing', () => {
  expect(readManifest({}, files)).toEqual({ addresses: {}, problems: [] });
});

test('good lines are used and bad ones are explained', () => {
  const { addresses, problems } = readManifest(
    { strike: 'crash.ogg', spare: 'gone.ogg', miss: 7, stirke: 'crash.ogg', split: 'toString' },
    files,
  );
  expect(addresses).toEqual({ strike: ['/assets/crash-1a2b.ogg'] });
  expect(problems).toHaveLength(4);
  expect(problems.join()).toContain('gone.ogg');
  expect(problems.join()).toContain('stirke');
});

test('something that is not a list does not stop the game', () => {
  for (const broken of [null, [], 'strike.ogg', 3]) {
    const { addresses, problems } = readManifest(broken, files);
    expect(addresses).toEqual({});
    expect(problems).toHaveLength(1);
  }
});

test('a sound can have several takes, and a missing one does not spoil the rest', () => {
  const { addresses, problems } = readManifest(
    { strike: ['crash.ogg', 'gone.ogg', 'crash.ogg'], spare: [] },
    files,
  );
  expect(addresses).toEqual({ strike: ['/assets/crash-1a2b.ogg', '/assets/crash-1a2b.ogg'] });
  expect(problems).toHaveLength(1);
});
