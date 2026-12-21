import { expect, test } from 'vitest';
import {
  createPlayer,
  leaders,
  recordThrow,
  scoreOf,
  whoseTurn,
  type Match,
  type Player,
} from '../src/rules/match';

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

test('a strike in the last frame leaves the next pins standing', () => {
  const nine = bowl(start('Ada'), ...Array<boolean[]>(18).fill(ALL));
  const strike = recordThrow(nine, leave());
  expect(strike.newPins).toBe(true);
  const second = recordThrow(strike.match, leave(1, 2, 3));
  expect(second.newPins).toBe(false);
  const last = recordThrow(second.match, leave());
  expect(last.call).toBe('spare');
  expect(whoseTurn(last.match)).toBeNull();
  expect(() => recordThrow(last.match, ALL)).toThrow('over');
});

test('pins cannot stand back up', () => {
  expect(() => recordThrow(bowl(start('Ada'), leave(7)), leave(7, 10))).toThrow(RangeError);
  expect(() => recordThrow(start('Ada'), [true])).toThrow(TypeError);
});

test('eight players finish a whole game', () => {
  let match = start('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H');
  for (let i = 0; i < 8 * 12; i++) match = bowl(match, leave());
  expect(whoseTurn(match)).toBeNull();
});

test('the highest score leads, and a tie has two leaders', () => {
  const tied = start('Ada', 'Bo');
  expect(leaders(tied)).toHaveLength(2);
  const match = bowl(tied, leave(1, 2, 3), leave(1), ALL, ALL);
  expect(scoreOf(match[0] as Player)).toBe(9);
  expect(leaders(match).map(({ name }) => name)).toEqual(['Ada']);
});

test('bonus points count on top, and the frames stay what they are', () => {
  const first = recordThrow(start('Ada', 'Bo'), leave(7), 5);
  expect(first.points).toBe(5);
  const second = recordThrow(first.match, leave(7), 10);
  const [ada, bo] = second.match;
  expect(ada).toMatchObject({ rolls: [9, 0], bonus: 15 });
  expect(scoreOf(ada as Player)).toBe(24);
  expect(scoreOf(bo as Player)).toBe(0);
  // A miss can still be worth something.
  expect(recordThrow(start('Ada'), ALL, 5)).toMatchObject({ call: 'miss', points: 5 });
});
