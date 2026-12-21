import { expect, test } from 'vitest';
import { createPlayer, recordThrow, whoseTurn, type Match } from '../src/rules/match';

const start = (...names: string[]): Match => names.map((name) => createPlayer(name, '#fff'));

/** The numbered pins are up, the rest are down. */
const leave = (...pins: number[]) => Array.from({ length: 10 }, (_, i) => pins.includes(i + 1));
const ALL = leave(1, 2, 3, 4, 5, 6, 7, 8, 9, 10);

const bowl = (match: Match, ...throws: boolean[][]) =>
  throws.reduce((now, standing) => recordThrow(now, standing).match, match);

test('players swap after a frame, and a strike ends one early', () => {
  let match = start('Ada', 'Bo');
  expect(whoseTurn(match)).toBe(0);
  match = bowl(match, leave(7));
  expect(whoseTurn(match)).toBe(0);
  match = bowl(match, leave(7));
  expect(whoseTurn(match)).toBe(1);
  match = bowl(match, leave());
  expect(whoseTurn(match)).toBe(0);
});

test('the second ball only counts the pins it knocked over', () => {
  const first = recordThrow(start('Ada'), leave(4, 7, 9));
  expect(first).toMatchObject({ pins: 7, call: 'split', newPins: false });
  const second = recordThrow(first.match, leave(7));
  expect(second).toMatchObject({ pins: 2, call: 'open', newPins: true });
  expect(second.match[0]).toMatchObject({ rolls: [7, 2], splits: [0] });
});

test('every kind of throw has a name', () => {
  const match = start('Ada');
  expect(recordThrow(match, leave()).call).toBe('strike');
  expect(recordThrow(match, ALL).call).toBe('miss');
  expect(recordThrow(bowl(match, leave(10)), leave()).call).toBe('spare');
  expect(recordThrow(bowl(match, ALL), leave()).call).toBe('spare');
  // Leftovers after the second ball are never a split.
  expect(recordThrow(bowl(match, leave(1, 7, 10)), leave(7, 10)).call).toBe('open');
});
