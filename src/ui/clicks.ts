/**
 * Calls back when something in a menu is pressed, and says whether it leads back. A panel that
 * closes counts as going back, however it was closed.
 */
export function listenForPresses(pressed: (isBack: boolean) => void) {
  addEventListener('click', ({ target }) => {
    if (!(target instanceof Element)) return;
    const control = target.closest<HTMLElement>('button, select, input');
    if (!control) return;
    const panel = control.closest('dialog');
    // This runs after the button has done its job, so a panel that is closed was closed by it.
    if (!panel || panel.open) pressed(control.dataset.leads === 'back');
  });
  for (const panel of document.querySelectorAll('dialog')) {
    panel.addEventListener('close', () => pressed(true));
  }
}
