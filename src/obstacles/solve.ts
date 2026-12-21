import { physics } from '../config/physics';
import type { Throw } from '../sim/ball';
import { Bowling } from '../sim/bowling';
import type { Course } from './course';

/** The left, the middle and the right of the pins, by where the ball crosses the lane. */
const TARGETS: [from: number, to: number][] = [
  [-0.45, -0.17],
  [-0.17, 0.17],
  [0.17, 0.45],
];

const spread = (reach: number, count: number) =>
  Array.from({ length: count }, (_, i) => reach * ((2 * i) / (count - 1) - 1));

/**
 * Throws that anybody could make, all over the lane. The straight ones go first and are often enough.
 * More crooked ones would save a few courses, and take twice as long to give up on the rest.
 */
const TRIALS: Throw[] = [0.5, 0.8]
  .flatMap((power) =>
    spread(0.39, 7).flatMap((x) =>
      spread(1, 3).flatMap((angle) => [
        { x, power, angle, spin: 0 },
        { x, power, angle, spin: x < 0 ? 0.6 : -0.6 },
      ]),
    ),
  )
  .sort((a, b) => Math.abs(a.angle) - Math.abs(b.angle));

/** This many steps at a time, or a slow phone would drop a frame. */
const STEPS = 100;

/** Where a ball gets to the pins, or null if it never does. */
function* rollTo(lane: Bowling, wanted: Throw): Generator<undefined, number | null> {
  const { ball } = lane;
  lane.throwBall(wanted);
  for (let steps = 1; lane.phase === 'rolling'; steps++) {
    if (steps % STEPS === 0) yield;
    lane.step();
    const { x, z } = ball.translation();
    if (z < 0.2 - physics.lane.length) return x;
    if (ball.linvel().z > -0.5 || Math.abs(x) > physics.lane.width / 2) return null;
  }
  return null;
}

/**
 * Finds out by rolling balls whether a course can be played: the ball has to be able to reach the
 * middle of the pins and both sides, so that no pin is ever out of reach. Every step is a part
 * of one roll and takes about a thousandth of a second, so the work can be spread over many frames.
 */
export function* checkCourse(course: Course): Generator<undefined, boolean> {
  const lane = new Bowling({ course: () => course });
  try {
    const open = new Set(TARGETS);
    for (const wanted of TRIALS) {
      // Time passes between throws, so a duck is somewhere else every time.
      for (let i = 0; i < 37; i++) lane.step();
      const copy = lane.copy();
      let x: number | null;
      try {
        x = yield* rollTo(copy, wanted);
      } finally {
        copy.dispose();
      }
      for (const target of open) {
        if (x !== null && x >= target[0] && x < target[1]) open.delete(target);
      }
      if (open.size === 0) return true;
      yield;
    }
    return false;
  } finally {
    lane.dispose();
  }
}
