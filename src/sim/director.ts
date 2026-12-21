import { feel } from '../config/feel';
import type { Throw } from './ball';
import type { Bowling } from './bowling';
import { createClock } from './clock';
import { Forecast } from './forecast';
import { createImpacts, type Impact } from './impacts';
import { paceAt } from './pace';
import { type Moment, readPoses, Recording } from './recording';

/** The copy runs this many steps for each real one. Enough to be done before the pins are hit. */
const AHEAD = 8;

/** Answers the director needs from the game. */
interface Wishes {
  /** Whether a throw that leaves these pins deserves slow motion. Asked before it is scored. */
  deserves(standing: boolean[]): boolean;
  /** Whether throws like that should be shown again. */
  wantsReplay(): boolean;
}

/**
 * Runs the lane in real time and decides how it is shown. It can slow the clock down, but every
 * step stays the same length, so slow motion never changes what a throw does. During a replay the
 * lane stands still and only the drawing moves.
 */
export class Director {
  /** Pins hit since the last frame, in a replay as well. */
  impacts: Impact[] = [];
  private readonly live: Moment;
  private readonly impactsOf: ReturnType<typeof createImpacts>;
  private readonly clock = createClock();
  private forecast: Forecast | null = null;
  private isSpecial: boolean | null = null;
  private readonly recording = new Recording();
  /** Every hit of this throw, with the seconds since it was let go. */
  private hits: (Impact & { time: number })[] = [];
  /** Seconds into the throw that the replay has reached, or null when there is none. */
  private replayAt: number | null = null;

  constructor(
    private readonly bowling: Bowling,
    private readonly wishes: Wishes,
  ) {
    this.impactsOf = createImpacts(bowling);
    const now = readPoses(bowling);
    this.live = { from: now, to: now, mix: 0 };
  }

  /** What to draw. */
  get moment(): Moment {
    return (this.replayAt !== null && this.recording.at(this.replayAt)) || this.live;
  }

  get isReplaying(): boolean {
    return this.replayAt !== null;
  }

  throwBall(wanted: Throw) {
    if (!this.bowling.throwBall(wanted)) return;
    this.dispose();
    this.isSpecial = null;
    this.hits = [];
    this.forecast = new Forecast(this.bowling);
    this.recording.start(readPoses(this.bowling));
  }

  /** Moves the lane forward by this much real time. */
  advance(seconds: number) {
    this.impacts = [];
    if (this.replayAt !== null) {
      const before = this.replayAt;
      this.replayAt += seconds * feel.replay.speed;
      const now = this.replayAt;
      this.impacts = this.hits.filter(({ time }) => time > before && time <= now);
      if (this.replayAt >= this.replayEnd) this.stopReplay();
      return;
    }
    const { bowling, clock, live } = this;
    for (let i = clock.stepsFor(seconds * this.pace); i > 0; i--) {
      bowling.step();
      for (const hit of this.impactsOf(bowling.phase === 'rolling')) {
        this.impacts.push(hit);
        this.hits.push({ ...hit, time: bowling.time });
      }
      this.lookAhead();
      live.from = live.to;
      live.to = readPoses(bowling);
      if (bowling.phase === 'rolling') this.recording.add(live.to);
    }
    live.mix = clock.part;
    if (bowling.phase === 'settled' && bowling.time >= feel.replay.wait) this.startReplay();
  }

  /** Goes back to the lane, which has been waiting. */
  stopReplay() {
    this.replayAt = null;
  }

  /** How fast time runs now. 1 is normal. */
  get pace(): number {
    const hitAt = this.forecast?.hitAt ?? null;
    if (this.isReplaying) return feel.replay.speed;
    if (!this.isSpecial || hitAt === null || this.bowling.phase !== 'rolling') return 1;
    return paceAt(this.bowling.time - hitAt);
  }

  dispose() {
    this.forecast?.dispose();
  }

  private get replayEnd(): number {
    return Math.min(this.recording.length, (this.forecast?.hitAt ?? 0) + feel.replay.after);
  }

  private startReplay() {
    const { forecast, isSpecial, wishes } = this;
    if (!isSpecial || !forecast?.hitAt) return;
    // Once is enough.
    this.isSpecial = false;
    if (wishes.wantsReplay()) this.replayAt = Math.max(0, forecast.hitAt - feel.replay.before);
  }

  private lookAhead() {
    if (!this.forecast || this.isSpecial !== null) return;
    this.forecast.step(AHEAD);
    if (this.forecast.standing) this.isSpecial = this.wishes.deserves(this.forecast.standing);
  }
}
