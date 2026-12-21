import { type Match, type Player, scoreOf } from '../rules/match';
import { marksFor, toFrames, totals } from '../rules/scoring';
import { element, part } from './element';

const FRAMES = 10;

const dot = ({ color }: Player) => {
  const made = element('i', 'dot');
  made.style.background = color;
  return made;
};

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

/** What was picked up on the way, which is why the total is more than the frames add up to. */
function bonusTag({ bonus }: Player) {
  const tag = element('b', 'bonus', `+${bonus}`);
  tag.title = 'Bonus points';
  return tag;
}

function row(player: Player, isTurn: boolean) {
  const name = part('rowheader', 'name', dot(player), element('span', '', player.name));
  if (player.bonus > 0) name.append(bonusTag(player));
  const frames = Array.from({ length: FRAMES }, (_, i) => frameCell(player, i));
  return part(
    'row',
    isTurn ? 'row turn' : 'row',
    name,
    element('div', 'frames', ...frames),
    part('cell', 'score', String(scoreOf(player))),
  );
}

/** Fills the scoreboard and marks whose turn it is. */
export function drawScoreboard(board: HTMLElement, match: Match, turn: number | null) {
  const numbers = Array.from({ length: FRAMES }, (_, i) =>
    part('columnheader', 'number', String(i + 1)),
  );
  const table = part(
    'table',
    'table',
    part(
      'row',
      'row head',
      part('columnheader', 'name', 'Name'),
      ...numbers,
      part('columnheader', 'score', 'Total'),
    ),
    ...match.map((player, i) => row(player, i === turn)),
  );
  table.setAttribute('aria-label', 'Scores');
  board.replaceChildren(table);
}
