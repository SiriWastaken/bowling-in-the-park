import type { Throw } from './ball';
import type { Bowling } from './bowling';
import { createClock } from './clock';
import { Forecast } from './forecast';
import { paceAt } from './pace';
import { type Moment, readPoses } from './recording';

/** The copy runs this many steps for each real one. Enough to be done before the pins are hit. */
const AHEAD = 8;

/**
 * Runs the lane in real time and decides how it is shown. It can slow the clock down, but every
 * step stays the same length, so slow motion never changes what a throw does.
 */
export class Director {
  /** What to draw. */
  readonly moment: Moment;
  private readonly clock = createClock();
  private forecast: Forecast | null = null;
  private isSpecial: boolean | null = null;

  /**
   * @param deserves Whether a throw that leaves these pins deserves slow motion. Asked once for
   * each throw, before it is scored.
   */
  constructor(
    private readonly bowling: Bowling,
    private readonly deserves: (standing: boolean[]) => boolean,
  ) {
    const now = readPoses(bowling);
    this.moment = { from: now, to: now, mix: 0 };
  }

  throwBall(wanted: Throw) {
    if (!this.bowling.throwBall(wanted)) return;
    this.dispose();
    this.isSpecial = null;
    this.forecast = new Forecast(this.bowling);
  }

  /** Moves the lane forward by this much real time. */
  advance(seconds: number) {
    const { bowling, clock, moment } = this;
    for (let i = clock.stepsFor(seconds * this.pace); i > 0; i--) {
      bowling.step();
      this.lookAhead();
      moment.from = moment.to;
      moment.to = readPoses(bowling);
    }
    moment.mix = clock.part;
  }

  /** How fast time runs now. 1 is normal. */
  get pace(): number {
    const hitAt = this.forecast?.hitAt ?? null;
    if (!this.isSpecial || hitAt === null || this.bowling.phase !== 'rolling') return 1;
    return paceAt(this.bowling.time - hitAt);
  }

  dispose() {
    this.forecast?.dispose();
  }

  private lookAhead() {
    if (!this.forecast || this.isSpecial !== null) return;
    this.forecast.step(AHEAD);
    if (this.forecast.standing) this.isSpecial = this.deserves(this.forecast.standing);
  }
}
