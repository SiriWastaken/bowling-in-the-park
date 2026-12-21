import { createDialog, menuButton } from './dialog';
import { element } from './element';

interface MenuActions {
  play(): void;
  practice(): void;
  settings(): void;
  about(): void;
}

/** The first thing you see. */
export function createMenu(screen: HTMLElement, actions: MenuActions) {
  screen.append(
    element('h1', '', 'Bowling in the Park'),
    element(
      'nav',
      'card',
      menuButton('Play', actions.play, 'go'),
      menuButton('Practice', actions.practice),
      menuButton('Settings', actions.settings),
      menuButton('About', actions.about),
    ),
  );
}

interface PauseActions {
  skip(): void;
  settings(): void;
  quit(): void;
}

/** The panel that stops the game. */
export function createPause(dialog: HTMLDialogElement, actions: PauseActions) {
  const { body, done } = createDialog(dialog, 'Paused', 'Keep bowling');
  done.autofocus = true;
  const skip = menuButton('Skip the tutorial', actions.skip);
  body.append(
    skip,
    menuButton('Settings', actions.settings),
    menuButton('Leave this game', actions.quit),
  );
  return { showSkip: (isShown: boolean) => (skip.hidden = !isShown) };
}

const SOURCE = 'https://github.com/SiriWastaken/bowling-in-the-park';

const link = (text: string, href: string) => {
  const made = element('a', '', text);
  made.href = href;
  made.target = '_blank';
  made.rel = 'noopener';
  return made;
};

/** Where the game comes from. */
export function createAbout(dialog: HTMLDialogElement, tutorial: () => void) {
  createDialog(dialog, 'About', 'Back').body.append(
    element('p', '', 'Somebody gave you a bowling machine and left it in the middle of a park.'),
    element(
      'p',
      '',
      'The game is free software under the GPL, version 3 or later. You can ',
      link('read and change its code', SOURCE),
      '.',
    ),
    element('p', '', 'It collects nothing about you. Your settings stay in this browser.'),
    element(
      'p',
      '',
      'The lettering is Titan One by Rodrigo Fuenzalida, under the ',
      link('SIL Open Font License', 'licenses/titan-one.txt'),
      '.',
    ),
    menuButton('Show me how to bowl', tutorial),
  );
}
