import { feel } from '../config/feel';
import type { Throw } from './ball';
import type { Bowling } from './bowling';
import { createClock } from './clock';
import { Forecast } from './forecast';
import { createImpacts, type Impact } from './impacts';
import type { News } from './obstacles';
import { paceAt } from './pace';
import { type Moment, readPoses, Recording } from './recording';

/** The copy runs this many steps for each real one. Enough to be done before the pins are hit. */
const AHEAD = 8;

export type Scene = 'ride' | 'pins';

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
  /** What obstacles did to the ball since the last frame, in a replay as well. */
  news: News[] = [];
  private readonly live: Moment;
  private readonly impactsOf: ReturnType<typeof createImpacts>;
  private readonly clock = createClock();
  private forecast: Forecast | null = null;
  private isSpecial: boolean | null = null;
  private readonly recording = new Recording();
  /** Every hit of this throw, with the seconds since it was let go. */
  private hits: (Impact & { time: number })[] = [];
  /** The same for the obstacles. */
  private deeds: (News & { time: number })[] = [];
  /** Seconds into the throw that the replay has reached, or null when there is none. */
  private replayAt: number | null = null;

  constructor(
    private readonly bowling: Bowling,
    private readonly wishes: Wishes,
  ) {
    this.impactsOf = createImpacts(bowling);
    const now = readPoses(bowling);
    this.live = { from: now, to: now, mix: 0, course: bowling.course };
  }

  /** What to draw. */
  get moment(): Moment {
    return (this.replayAt !== null && this.recording.at(this.replayAt)) || this.live;
  }

  get isReplaying(): boolean {
    return this.replayAt !== null;
  }

  /** Whether there is a finished throw to look at. */
  get canReplay(): boolean {
    return !this.isReplaying && this.bowling.phase !== 'rolling' && this.recording.length > 0;
  }

  /** Shows the last throw again, from letting go of the ball. */
  replay() {
    if (!this.canReplay) return;
    this.replayAt = 0;
    // It has been seen now, so it does not come by itself as well.
    this.isSpecial = false;
  }

  /** What a replay is showing: the ball on its way, or the pins from up close. */
  get scene(): Scene | null {
    if (this.replayAt === null) return null;
    return this.replayAt < this.closeUp ? 'ride' : 'pins';
  }

  throwBall(wanted: Throw) {
    if (!this.bowling.throwBall(wanted)) return;
    this.dispose();
    this.isSpecial = null;
    this.hits = [];
    this.deeds = [];
    this.forecast = new Forecast(this.bowling);
    this.recording.start(this.bowling);
  }

  /** Moves the lane forward by this much real time. */
  advance(seconds: number) {
    this.impacts = [];
    this.news = [];
    if (this.replayAt !== null) {
      const before = this.replayAt;
      this.replayAt += seconds * this.pace;
      const now = this.replayAt;
      const isNow = ({ time }: { time: number }) => time > before && time <= now;
      this.impacts = this.hits.filter(isNow);
      this.news = this.deeds.filter(isNow);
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
      for (const deed of bowling.news) {
        this.news.push(deed);
        this.deeds.push({ ...deed, time: bowling.time });
      }
      this.lookAhead();
      live.from = live.to;
      live.to = readPoses(bowling);
      if (live.course !== bowling.course) {
        // These are other things, so there is nothing to glide from.
        live.course = bowling.course;
        live.from = live.to;
      }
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
    if (this.isReplaying) return this.scene === 'ride' ? 1 : feel.replay.speed;
    if (!this.isSpecial || hitAt === null || this.bowling.phase !== 'rolling') return 1;
    return paceAt(this.bowling.time - hitAt);
  }

  dispose() {
    this.forecast?.dispose();
  }

  /** Seconds into the throw that a replay slows down for the pins. Never, if none were hit. */
  private get closeUp(): number {
    return Math.max(0, (this.forecast?.hitAt ?? Infinity) - feel.replay.before);
  }

  private get replayEnd(): number {
    const { hitAt = null } = this.forecast ?? {};
    return Math.min(this.recording.length, (hitAt ?? Infinity) + feel.replay.after);
  }

  private startReplay() {
    const { forecast, isSpecial, wishes } = this;
    if (!isSpecial || !forecast?.hitAt) return;
    // Once is enough.
    this.isSpecial = false;
    if (wishes.wantsReplay()) this.replayAt = this.closeUp;
  }

  private lookAhead() {
    if (!this.forecast || this.isSpecial !== null) return;
    this.forecast.step(AHEAD);
    if (this.forecast.standing) this.isSpecial = this.wishes.deserves(this.forecast.standing);
  }
}
