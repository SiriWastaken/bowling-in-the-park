import { physics } from '../config/physics';
import type { Bowling } from './bowling';

/** A pin going faster than this, in meters per second, has been hit. */
const HIT = 0.2;

/**
 * Plays a throw to its end on a copy of the lane while the real ball is still on its way. Start one
 * right after the throw.
 */
export class Forecast {
  /** The pins that will be left standing, or null until the end is known. */
  standing: boolean[] | null = null;
  /** Seconds after the throw that the first pin is hit, or null if none is, or none has been yet. */
  hitAt: number | null = null;
  private lane: Bowling | null;

  constructor(bowling: Bowling) {
    this.lane = bowling.copy();
  }

  /** Runs the copy forward. Does nothing once the end is known. */
  step(steps: number) {
    for (let i = 0; i < steps && this.lane; i++) {
      const { lane } = this;
      const time = lane.time + physics.timestep;
      lane.step();
      if (this.hitAt === null && lane.pins.some(isHit)) this.hitAt = time;
      if (lane.phase === 'rolling') continue;
      this.standing = lane.standing;
      this.dispose();
    }
  }

  /** Gives the memory of the copy back. Has to be called if the end is never reached. */
  dispose() {
    this.lane?.dispose();
    this.lane = null;
  }
}

function isHit(pin: Bowling['ball']): boolean {
  const { x, y, z } = pin.linvel();
  return Math.hypot(x, y, z) > HIT;
}
