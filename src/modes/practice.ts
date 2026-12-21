import { createPlayer, type Match, type Outcome, type Player, recordThrow } from '../rules/match';

/** Ten new pins for every throw. Nothing is scored and it never ends. */
export class Practice {
  last: Outcome | null = null;
  readonly turn = 0;

  constructor(public match: Match) {}

  get bowler(): Player | null {
    return this.match[0] ?? null;
  }

  /** Names the throw as if it were the first of a game, and always asks for new pins. */
  judge(standing: boolean[]): boolean {
    this.last = recordThrow(
      this.match.map(({ name, color }) => createPlayer(name, color)),
      standing,
    );
    return true;
  }
}
