import { addRoll, framesDone, isGameOver, nextRack, totals, type Rolls } from './scoring';
import { isSplit } from './split';

export interface Player {
  name: string;
  color: string;
  rolls: Rolls;
  /** Which throws left a split, as positions in `rolls`. */
  splits: readonly number[];
  /** Points picked up on the way to the pins. They count on top of the ten frames. */
  bonus: number;
}

/** Everyone on the lane, in the order they bowl. */
export type Match = readonly Player[];

export const createPlayer = (name: string, color: string): Player => ({
  name,
  color,
  rolls: [],
  splits: [],
  bonus: 0,
});

/**
 * Whose turn it is, as a position in the match, or null when everybody has finished. Players take
 * turns by the frame, so it is the first one who is furthest behind.
 */
export function whoseTurn(match: Match): number | null {
  const done = match.map(({ rolls }) => framesDone(rolls));
  const turn = done.indexOf(Math.min(...done));
  const player = match[turn];
  return player && !isGameOver(player.rolls) ? turn : null;
}

/** What a throw is called. */
export type Call = 'strike' | 'spare' | 'split' | 'miss' | 'open';

export interface Outcome {
  match: Match;
  call: Call;
  /** Pins this throw knocked over. */
  pins: number;
  /** Bonus points it picked up. */
  points: number;
  /** Whether the pinsetter should bring ten new pins or leave the standing ones. */
  newPins: boolean;
}

/**
 * Scores a throw for whoever's turn it is.
 *
 * @param standing Which of the ten pins are still up, in pin order.
 * @param points Bonus points the ball picked up.
 */
export function recordThrow(match: Match, standing: readonly boolean[], points = 0): Outcome {
  const turn = whoseTurn(match);
  const player = turn === null ? undefined : match[turn];
  if (!player) throw new RangeError('The game is over');
  if (standing.length !== 10) throw new TypeError('A throw needs to know about all ten pins');

  const { up, fresh } = nextRack(player.rolls);
  const left = standing.filter(Boolean).length;
  const pins = up - left;
  const rolls = addRoll(player.rolls, pins);
  const split = fresh && isSplit(standing);
  const splits = split ? [...player.splits, player.rolls.length] : player.splits;

  let call: Call = 'open';
  if (left === 0) call = fresh ? 'strike' : 'spare';
  else if (pins === 0) call = 'miss';
  else if (split) call = 'split';

  const bonus = player.bonus + points;
  return {
    match: match.map((other) => (other === player ? { ...player, rolls, splits, bonus } : other)),
    call,
    pins,
    points,
    newPins: nextRack(rolls).fresh,
  };
}

/** A player's score so far, counting only frames whose total is known. */
export const scoreOf = ({ rolls, bonus }: Player): number =>
  (totals(rolls).findLast((total) => total !== null) ?? 0) + bonus;

/** Whoever has the highest score. More than one player when it is a tie. */
export function leaders(match: Match): Player[] {
  const best = Math.max(...match.map(scoreOf));
  return match.filter((player) => scoreOf(player) === best);
}
