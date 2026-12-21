import { gameplay } from '../config/gameplay';
import { createPlayer, type Match } from '../rules/match';
import { element } from './element';

const { most, nameLength, colors } = gameplay.players;

/** One line of the form. The color is a position in the list of colors. */
interface Entry {
  name: string;
  color: number;
}

/** The form that asks who is bowling. */
export function createSetup(form: HTMLFormElement, start: (match: Match) => void) {
  const entries: Entry[] = [{ name: '', color: 0 }];
  const list = element('ol', 'players');
  const add = element('button', 'add', 'Add a player');
  add.type = 'button';
  form.append(
    element('h1', '', 'Bowling in the Park'),
    element(
      'div',
      'card',
      element('h2', '', 'Who is bowling?'),
      list,
      add,
      element('button', 'go', 'Start bowling'),
    ),
  );

  /** Moves a player to the next color. Whoever had it takes the old one, so no two match. */
  const recolor = (entry: Entry) => {
    const next = (entry.color + 1) % colors.length;
    const owner = entries.find(({ color }) => color === next);
    if (owner) owner.color = entry.color;
    entry.color = next;
  };

  const line = (entry: Entry, i: number) => {
    const fallback = `Player ${i + 1}`;
    const color = colors[entry.color] ?? { name: '', value: '' };
    const ball = element('button', 'ball');
    ball.type = 'button';
    ball.style.background = color.value;
    ball.setAttribute('aria-label', `Ball color for ${entry.name || fallback}: ${color.name}`);
    ball.onclick = () => {
      recolor(entry);
      draw();
      list.querySelectorAll<HTMLElement>('.ball')[i]?.focus();
    };

    const name = element('input');
    name.value = entry.name;
    name.maxLength = nameLength;
    name.placeholder = fallback;
    name.autocomplete = 'off';
    name.setAttribute('aria-label', `Name of player ${i + 1}`);
    name.oninput = () => (entry.name = name.value);

    const remove = element('button', 'remove');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove ${entry.name || fallback}`);
    remove.hidden = entries.length === 1;
    remove.onclick = () => {
      entries.splice(i, 1);
      draw();
      add.focus();
    };
    return element('li', '', ball, name, remove);
  };

  const draw = () => {
    list.replaceChildren(...entries.map(line));
    add.hidden = entries.length === most;
  };

  add.onclick = () => {
    const free = colors.findIndex((_, i) => entries.every(({ color }) => color !== i));
    entries.push({ name: '', color: free });
    draw();
    list.querySelector<HTMLElement>('li:last-child input')?.focus();
  };

  form.onsubmit = (event) => {
    event.preventDefault();
    start(
      entries.map(({ name, color }, i) =>
        createPlayer(name.trim() || `Player ${i + 1}`, colors[color]?.value ?? ''),
      ),
    );
  };
  draw();
}
