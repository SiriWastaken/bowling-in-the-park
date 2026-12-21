import { expect, test } from 'vitest';
import { obstacles } from '../src/config/obstacles';
import { physics } from '../src/config/physics';
import { FAMILIES, halfWidth, KINDS } from '../src/obstacles/course';
import { budgetFor, costOf, makeCourse } from '../src/obstacles/generate';

const FRAMES = Array.from({ length: 10 }, (_, frame) => frame);
const SEEDS = Array.from({ length: 300 }, (_, seed) => seed);

test('the same seed makes the same course, and anything else another one', () => {
  expect(makeCourse(4, 6)).toEqual(makeCourse(4, 6));
  expect(makeCourse(4, 6)).not.toEqual(makeCourse(5, 6));
  expect(makeCourse(4, 6)).not.toEqual(makeCourse(4, 7));
  expect(makeCourse(4, 6)).not.toEqual(makeCourse(4, 6, 1));
});

test('frames get harder a little at a time', () => {
  const budgets = FRAMES.map(budgetFor);
  budgets.slice(1).forEach((budget, i) => {
    const step = budget - (budgets[i] ?? 0);
    expect(step).toBeGreaterThanOrEqual(0);
    expect(step).toBeLessThanOrEqual(1);
  });
  expect(budgets.at(-1)).toBeGreaterThan((budgets[0] ?? 0) * 4);
  expect(budgets.at(-1)).toBeGreaterThan((budgets[0] ?? 0) * 4);
});

test('every course is worth exactly its budget', () => {
  for (const seed of SEEDS) {
    for (const frame of FRAMES) expect(costOf(makeCourse(seed, frame))).toBe(budgetFor(frame));
  }
});

test('everything stands on the lane, in a row of its own, and not before its time', () => {
  const half = physics.lane.width / 2;
  for (const seed of SEEDS) {
    for (const frame of FRAMES) {
      const course = makeCourse(seed, frame);
      const rows = course.map(({ z }) => z).sort((a, b) => a - b);
      rows.slice(1).forEach((z, i) => expect(z - (rows[i] ?? 0)).toBeGreaterThan(1.3));
      for (const { kind, x, z } of course) {
        expect(Math.abs(x) + (kind === 'fan' ? 0 : halfWidth(kind))).toBeLessThanOrEqual(half);
        expect(z).toBeLessThan(-3);
        expect(z).toBeGreaterThan(-15);
        expect(obstacles[kind].from).toBeLessThanOrEqual(frame + 1);
      }
      const isBonus = ({ kind }: { kind: string }) =>
        (FAMILIES.bonus as readonly string[]).includes(kind);
      expect(course.filter(isBonus)).toHaveLength(1);
    }
  }
});

test('everything turns up sooner or later', () => {
  const seen = SEEDS.flatMap((seed) => makeCourse(seed, 9).map(({ kind }) => kind));
  for (const kind of KINDS) {
    expect(seen.filter((other) => other === kind).length).toBeGreaterThan(SEEDS.length / 10);
  }
});
