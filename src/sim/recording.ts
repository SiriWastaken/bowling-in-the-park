import { physics } from '../config/physics';
import type { Course } from '../obstacles/course';
import type { Bowling } from './bowling';

/** Numbers kept for each body: three for its place and four for its rotation. */
export const POSE = 7;

/** The height written down for something that has been taken away. Nothing real gets that low. */
const AWAY = -50;

/** Where the ball, the ten pins and the obstacles are, `POSE` numbers each. */
export type Poses = Float32Array;

export function readPoses({ bodies }: Bowling): Poses {
  const poses = new Float32Array(bodies.length * POSE);
  bodies.forEach((body, i) => {
    const place = body.translation();
    const turn = body.rotation();
    poses.set(
      [place.x, body.isEnabled() ? place.y : AWAY, place.z, turn.x, turn.y, turn.z, turn.w],
      i * POSE,
    );
  });
  return poses;
}

/** Whether something was there at all. */
export const isPresent = (poses: Poses, body: number) => (poses[body * POSE + 1] ?? AWAY) > AWAY;

/** A moment between two steps. `mix` is how far it is from the first to the second, 0 to 1. */
export interface Moment {
  from: Poses;
  to: Poses;
  mix: number;
  /** The obstacles these places belong to. After the throw the lane may have others. */
  course: Course;
}

/** Everything that moved during one throw, step by step. */
export class Recording {
  private steps: Poses[] = [];
  private course: Course = [];

  /** Starts over with where things are when the ball is let go. */
  start(bowling: Bowling) {
    this.steps = [readPoses(bowling)];
    this.course = bowling.course;
  }

  add(poses: Poses) {
    this.steps.push(poses);
  }

  /** Seconds from letting go to the last step. */
  get length(): number {
    return Math.max(0, this.steps.length - 1) * physics.timestep;
  }

  /** The moment this many seconds after letting go, or null if nothing was recorded. */
  at(seconds: number): Moment | null {
    const place = Math.min(Math.max(0, seconds / physics.timestep), this.steps.length - 1);
    const from = this.steps[Math.floor(place)];
    const to = this.steps[Math.ceil(place)];
    return from && to ? { from, to, mix: place % 1, course: this.course } : null;
  }
}
