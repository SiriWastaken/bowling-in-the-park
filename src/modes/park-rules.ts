import type { Course } from '../obstacles/course';
import { createPlan } from '../obstacles/plan';
import type { Match } from '../rules/match';
import { framesDone } from '../rules/scoring';
import { Classic } from './classic';

const LAST_FRAME = 9;
/** At most this many pieces of work in one drawn frame, and none is started after this many milliseconds. */
const PIECES = 3;
const TIME = 3;

/** Ordinary bowling with the park in the way. Every frame has its own course, the same for everybody. */
export class ParkRules extends Classic {
  private readonly plan: ReturnType<typeof createPlan>;

  /** The same seed gives the same ten courses. */
  constructor(
    match: Match,
    readonly seed: number,
  ) {
    super(match);
    this.plan = createPlan(seed);
  }

  /** A new game has new courses. */
  override again(): ParkRules {
    return new ParkRules(this.newPlayers(), this.seed + 1);
  }

  override get course(): Course {
    const frame = this.bowler ? framesDone(this.bowler.rolls) : LAST_FRAME;
    return this.plan.courseFor(frame);
  }

  /** Works on the coming courses for a moment. Call once per drawn frame. */
  prepare() {
    const start = performance.now();
    // One piece is all that a slow phone gets done. A fast computer has time for more.
    for (let i = 0; i < PIECES && performance.now() - start < TIME; i++) this.plan.work();
  }

  /** Has to be called when the game is left. */
  dispose() {
    this.plan.dispose();
  }
}
