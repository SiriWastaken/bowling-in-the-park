import { element } from './element';

/** A panel over the game with a title and a way back. Escape closes it too. */
export function createDialog(dialog: HTMLDialogElement, title: string, close: string) {
  const heading = element('h2', '', title);
  heading.id = `${dialog.id}-title`;
  dialog.setAttribute('aria-labelledby', heading.id);
  const body = element('div', 'body');
  const done = element('button', 'go', close);
  done.onclick = () => dialog.close();
  dialog.append(heading, body, done);
  return { body, done };
}

/** A button for a menu. */
export function menuButton(text: string, onclick: () => void, className = '') {
  const button = element('button', className, text);
  button.type = 'button';
  button.onclick = onclick;
  return button;
}
