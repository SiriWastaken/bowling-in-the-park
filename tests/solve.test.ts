import { beforeAll, expect, test } from 'vitest';
import type { Course, Kind } from '../src/obstacles/course';
import { budgetFor, costOf, makeCourse } from '../src/obstacles/generate';
import { createPlan } from '../src/obstacles/plan';
import { checkCourse } from '../src/obstacles/solve';
import { loadPhysics } from '../src/sim/bowling';

beforeAll(loadPhysics);

const put = (kind: Kind, x: number, z = -8) => ({ kind, x, z, side: 1, phase: 0 });

/** The answer, and how many pieces of work it took. */
function check(course: Course) {
  const work = checkCourse(course);
  let pieces = 1;
  for (;;) {
    const { done, value } = work.next();
    if (done) return { isFine: value, pieces };
    pieces++;
  }
}

test('an empty lane can be played, and it takes little work to see that', () => {
  const { isFine, pieces } = check([]);
  expect(isFine).toBe(true);
  expect(pieces).toBeLessThan(120);
});

test('a wall across the lane cannot', () => {
  expect(check([put('hedge', -0.3), put('hedge', 0.1), put('pot', 0.42)]).isFine).toBe(false);
});

test('a lane that only leaves one side of the pins is not good enough', () => {
  // Close to the pins there is no way around them.
  expect(check([put('hedge', 0.32, -17), put('hedge', 0.05, -17)]).isFine).toBe(false);
});

test('a plan makes the same playable courses for the same seed, whether or not it was ready', () => {
  const [early, late] = [createPlan(3), createPlan(3)];
  for (let i = 0; i < 300; i++) early.work();
  for (const frame of [0, 2, 4]) {
    const course = late.courseFor(frame);
    expect(early.courseFor(frame)).toEqual(course);
    expect(costOf(course)).toBe(budgetFor(frame));
    expect(check(course).isFine).toBe(true);
  }
  early.dispose();
  late.dispose();
});

test('a course that cannot be played is made again', () => {
  // Found by trying: the first one for this frame is blocked.
  const [seed, frame] = [17, 1];
  expect(check(makeCourse(seed, frame)).isFine).toBe(false);
  const plan = createPlan(seed);
  expect(plan.courseFor(frame)).not.toEqual(makeCourse(seed, frame));
  plan.dispose();
});
