import { gameplay } from '../config/gameplay';
import { createPlayer, type Match } from '../rules/match';
import { menuButton } from './dialog';
import { element } from './element';

const { most, nameLength } = gameplay.players;

/** One line of the form. The color is a position in the list of colors. */
interface Entry {
  name: string;
  color: number;
}

interface SetupActions {
  start(match: Match): void;
  back(): void;
  /** The ball colors to pick from. */
  colors(): readonly { name: string; value: string }[];
}

/** The form that asks who is bowling. */
export function createSetup(form: HTMLFormElement, { start, back, colors }: SetupActions) {
  const entries: Entry[] = [{ name: '', color: 0 }];
  const list = element('ol', 'players');
  const add = menuButton('Add a player', () => {
    const free = colors().findIndex((_, i) => entries.every(({ color }) => color !== i));
    entries.push({ name: '', color: free });
    draw();
    list.querySelector<HTMLElement>('li:last-child input')?.focus();
  });
  const leave = menuButton('Back', back);
  leave.dataset.leads = 'back';
  form.append(
    element(
      'div',
      'card',
      element('h2', '', 'Who is bowling?'),
      list,
      add,
      element('button', 'go', 'Start bowling'),
      leave,
    ),
  );

  /** Moves a player to the next color. Whoever had it takes the old one, so no two match. */
  const recolor = (entry: Entry) => {
    const next = (entry.color + 1) % colors().length;
    const owner = entries.find(({ color }) => color === next);
    if (owner) owner.color = entry.color;
    entry.color = next;
  };

  const line = (entry: Entry, i: number) => {
    const fallback = `Player ${i + 1}`;
    const color = colors()[entry.color] ?? { name: '', value: '' };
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

  form.onsubmit = (event) => {
    event.preventDefault();
    start(
      entries.map(({ name, color }, i) =>
        createPlayer(name.trim() || `Player ${i + 1}`, colors()[color]?.value ?? ''),
      ),
    );
  };
  draw();
  return { draw, goBack: () => leave.click() };
}
