import { expect, test } from 'vitest';
import { between, createRandom, mixSeeds, pick, shuffle } from '../src/obstacles/random';

const take = (seed: number, count: number) => {
  const random = createRandom(seed);
  return Array.from({ length: count }, random);
};

test('the same seed always gives the same numbers, and another seed others', () => {
  expect(take(7, 20)).toEqual(take(7, 20));
  expect(take(7, 20)).not.toEqual(take(8, 20));
});

test('the numbers are spread evenly from 0 to 1', () => {
  const tenths = Array<number>(10).fill(0);
  for (const x of take(3, 10_000)) {
    const tenth = Math.floor(x * 10);
    tenths[tenth] = (tenths[tenth] ?? 0) + 1;
  }
  for (const count of tenths) {
    expect(count).toBeGreaterThan(850);
    expect(count).toBeLessThan(1150);
  }
});

test('neighboring frames of a game do not start alike', () => {
  const firsts = Array.from({ length: 200 }, (_, frame) => createRandom(mixSeeds(1, frame))());
  expect(new Set(firsts).size).toBe(200);
  expect(mixSeeds(1, 2)).not.toBe(mixSeeds(2, 1));
});

test('picking and shuffling use everything there is', () => {
  const random = createRandom(5);
  const list = ['a', 'b', 'c'];
  expect(new Set(Array.from({ length: 50 }, () => pick(random, list)))).toEqual(new Set(list));
  expect(shuffle(random, list).sort()).toEqual(list);
  for (let i = 0; i < 50; i++) {
    const x = between(random, 2, 3);
    expect(x).toBeGreaterThanOrEqual(2);
    expect(x).toBeLessThan(3);
  }
});
