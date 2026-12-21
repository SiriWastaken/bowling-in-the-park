import type { Course } from '../obstacles/course';
import {
  createPlayer,
  type Match,
  type Outcome,
  type Player,
  recordThrow,
  whoseTurn,
} from '../rules/match';

/** Ten frames of ordinary bowling, with players taking turns. */
export class Classic {
  /** The latest throw, or null before the first. */
  last: Outcome | null = null;

  /** Whether the bumpers are up. */
  readonly hasBumpers: boolean = false;

  constructor(public match: Match) {}

  /** The same mode with the same players and nothing scored yet. */
  again(): Classic {
    return new Classic(this.newPlayers());
  }

  protected newPlayers(): Match {
    return this.match.map(({ name, color }) => createPlayer(name, color));
  }

  /** What is in the way of whoever bowls next. */
  get course(): Course {
    return [];
  }

  /** Position of the player who bowls next, or null once the game is over. */
  get turn(): number | null {
    return whoseTurn(this.match);
  }

  get bowler(): Player | null {
    return this.turn === null ? null : (this.match[this.turn] ?? null);
  }

  /** What a throw that leaves these pins would count as. Nothing is scored. */
  preview(standing: boolean[], points = 0): Outcome {
    return recordThrow(this.match, standing, points);
  }

  /** Scores what a throw left standing, and says whether to set new pins. */
  judge(standing: boolean[], points = 0): boolean {
    this.last = this.preview(standing, points);
    this.match = this.last.match;
    return this.last.newPins;
  }
}
