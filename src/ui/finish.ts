import { leaders, type Match, scoreOf } from '../rules/match';
import { element } from './element';

function headline(match: Match): string {
  const [first, ...tied] = leaders(match);
  if (!first) return '';
  if (match.length === 1) return `You bowled ${scoreOf(first)}`;
  return tied.length > 0 ? `A tie at ${scoreOf(first)}` : `${first.name} wins!`;
}

/** The end of a game: who won, and what to do next. */
export function createFinish(panel: HTMLElement, again: () => void, change: () => void) {
  const title = element('h2');
  const rematch = element('button', 'go', 'Bowl again');
  const players = element('button', 'add', 'Change players');
  rematch.onclick = again;
  players.onclick = change;
  panel.append(title, element('div', 'buttons', rematch, players));

  return {
    show: (match: Match) => {
      title.textContent = headline(match);
      panel.hidden = false;
      rematch.focus();
    },
    hide: () => (panel.hidden = true),
  };
}
