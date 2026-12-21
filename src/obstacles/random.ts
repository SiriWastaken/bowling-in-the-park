/** Gives another number from 0 up to 1 every time. */
export type Random = () => number;

/**
 * Random numbers that are the same every time for the same seed, so a layout can be made again. This
 * is the well-known mulberry32.
 */
export function createRandom(seed: number): Random {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Makes one seed out of several numbers. A small change to any of them gives a very different one. */
export const mixSeeds = (...parts: number[]): number =>
  parts.reduce(
    (seed, part) => (createRandom(seed ^ Math.imul(part + 1, 0x9e3779b1))() * 2 ** 32) | 0,
    0,
  );

export const between = (random: Random, low: number, high: number): number =>
  low + random() * (high - low);

export const pick = <T>(random: Random, list: readonly T[]): T | undefined =>
  list[Math.floor(random() * list.length)];

/** The same things in another order. */
export function shuffle<T>(random: Random, list: readonly T[]): T[] {
  return list
    .map((item) => ({ item, place: random() }))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);
}
