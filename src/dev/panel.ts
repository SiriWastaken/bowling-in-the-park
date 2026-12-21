import GUI from 'lil-gui';
import { gameplay } from '../config/gameplay';
import { physics } from '../config/physics';

/** Adds a control for every number in a config object, with a folder for each group. */
function addControls(gui: GUI, config: object) {
  for (const [key, value] of Object.entries(config)) {
    if (typeof value === 'number') {
      // Never reaches zero, which would stop the clock or make a shape with no size.
      gui.add(config as Record<string, number>, key, value / 4, value * 4);
    } else if (typeof value === 'object' && value !== null) {
      addControls(gui.addFolder(key).close(), value);
    }
  }
}

/** The tuning panel, opened by adding `?dev` to the address. */
export function openPanel(rebuild: () => void) {
  const gui = new GUI({ title: 'Tuning' });
  addControls(gui.addFolder('physics'), physics);
  addControls(gui.addFolder('pull').close(), gameplay.pull);
  gui.onFinishChange(rebuild);
  // The panel forgets on reload. Paste what you copy back into `src/config`.
  gui.add(
    { copy: () => navigator.clipboard.writeText(JSON.stringify(gui.save(), null, 2)) },
    'copy',
  );
}
