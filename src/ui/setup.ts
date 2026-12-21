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

/** The ways to play with a scoreboard. */
const MODES = {
  classic: { name: 'Classic', about: 'Ten frames, ten pins and nothing in the way.' },
  bumpers: { name: 'Bumpers', about: 'The gutters are closed. Good for small bowlers.' },
  park: {
    name: 'Park Rules',
    about: 'Ducks, mud and flower pots on the lane, and more of them every frame.',
  },
} as const;

export type Mode = keyof typeof MODES;

interface SetupActions {
  start(match: Match, mode: Mode): void;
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

  let mode: Mode = 'classic';
  const about = element('p', 'note');
  const modes = element('div', 'modes');
  modes.setAttribute('role', 'group');
  modes.setAttribute('aria-label', 'How to play');
  const choices = (Object.keys(MODES) as Mode[]).map((key) => {
    const button = menuButton(MODES[key].name, () => choose(key));
    modes.append(button);
    return { key, button };
  });
  const choose = (wanted: Mode) => {
    mode = wanted;
    about.textContent = MODES[wanted].about;
    for (const { key, button } of choices) {
      button.setAttribute('aria-pressed', String(key === wanted));
    }
  };
  choose(mode);

  form.append(
    element(
      'div',
      'card',
      element('h2', '', 'Who is bowling?'),
      list,
      add,
      modes,
      about,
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
      mode,
    );
  };
  draw();
  return { draw, goBack: () => leave.click() };
}
