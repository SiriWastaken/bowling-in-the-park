import { type Match, type Outcome, type Player, recordThrow, whoseTurn } from '../rules/match';

/** Ten frames of ordinary bowling, with players taking turns. */
export class Classic {
  /** The latest throw, or null before the first. */
  last: Outcome | null = null;

  constructor(public match: Match) {}

  /** Position of the player who bowls next, or null once the game is over. */
  get turn(): number | null {
    return whoseTurn(this.match);
  }

  get bowler(): Player | null {
    return this.turn === null ? null : (this.match[this.turn] ?? null);
  }

  /** What a throw that leaves these pins would count as. Nothing is scored. */
  preview(standing: boolean[]): Outcome {
    return recordThrow(this.match, standing);
  }

  /** Scores what a throw left standing, and says whether to set new pins. */
  judge(standing: boolean[]): boolean {
    this.last = this.preview(standing);
    this.match = this.last.match;
    return this.last.newPins;
  }
}
