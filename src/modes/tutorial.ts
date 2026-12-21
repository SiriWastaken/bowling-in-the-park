import type { Throw } from '../sim/ball';
import { Practice } from './practice';

/** What the tutorial teaches, in order. */
export const LESSONS = ['slide', 'throw', 'aim', 'spin'] as const;
export type Lesson = (typeof LESSONS)[number];

/** Practice with one thing to try at a time. */
export class Tutorial extends Practice {
  private done = 0;

  /** The thing to try now, or null when everything has been tried. */
  get lesson(): Lesson | null {
    return LESSONS[this.done] ?? null;
  }

  /** The ball is being lined up this far from the middle. */
  slid(x: number) {
    if (this.lesson === 'slide' && Math.abs(x) > 0.1) this.done++;
  }

  threw({ angle, spin = 0 }: Throw) {
    // Throwing straight away shows that lining up is no mystery either.
    if (this.lesson === 'slide' || this.lesson === 'throw') this.done = LESSONS.indexOf('aim');
    else if (this.lesson === 'aim' && Math.abs(angle) > 0.3) this.done++;
    else if (this.lesson === 'spin' && Math.abs(spin) > 0.2) this.done++;
  }
}
