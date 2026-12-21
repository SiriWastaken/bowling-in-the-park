import { type Match, type Player, whoseTurn } from '../rules/match';
import { marksFor, toFrames, totals } from '../rules/scoring';
import { element, part } from './element';

const FRAMES = 10;

const dot = ({ color }: Player) => {
  const made = element('i', 'dot');
  made.style.background = color;
  return made;
};

/** The score so far, counting only frames whose total is known. */
export const scoreOf = ({ rolls }: Player): number =>
  totals(rolls).findLast((n) => n !== null) ?? 0;

function frameCell(player: Player, index: number) {
  const frames = toFrames(player.rolls);
  const frame = frames[index] ?? [];
  const firstRoll = frames.slice(0, index).flat().length;
  const boxes = Array.from({ length: index === FRAMES - 1 ? 3 : 2 }, () => element('span'));
  marksFor(frame).forEach((mark, i) => {
    // A lone strike goes in the second box, as on paper.
    const box = boxes[mark === 'X' && index < FRAMES - 1 ? 1 : i];
    if (!box) return;
    box.textContent = mark;
    box.classList.toggle('split', player.splits.includes(firstRoll + i));
  });
  const total = totals(player.rolls)[index];
  return part(
    'cell',
    'frame',
    element('div', 'throws', ...boxes),
    element('div', 'total', total === null || total === undefined ? '' : String(total)),
  );
}

function row(player: Player, isTurn: boolean) {
  const name = part('rowheader', 'name', dot(player), element('span', '', player.name));
  const frames = Array.from({ length: FRAMES }, (_, i) => frameCell(player, i));
  return part('row', isTurn ? 'row turn' : 'row', name, ...frames);
}

/** Fills the scoreboard. */
export function drawScoreboard(board: HTMLElement, match: Match) {
  const turn = whoseTurn(match);
  const numbers = Array.from({ length: FRAMES }, (_, i) =>
    part('columnheader', 'number', String(i + 1)),
  );
  const table = part(
    'table',
    'table',
    part('row', 'row head', part('columnheader', 'name', 'Name'), ...numbers),
    ...match.map((player, i) => row(player, i === turn)),
  );
  table.setAttribute('aria-label', 'Scores');
  board.replaceChildren(table);
}
