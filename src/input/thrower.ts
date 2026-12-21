import type { Settings } from '../settings';
import type { Throw } from '../sim/ball';
import { limitThrow } from '../sim/ball';
import type { listenToKeyboard } from './keyboard';
import { type Controls, newOneHanded, STAGES, stepLaunch, stepOneHanded } from './launch';
import { listenToPointer } from './pointer';
import type { Pull } from './pull';

/** What the player is holding. */
export type Device = 'mouse' | 'touch' | 'keys' | 'pad';

interface Parts {
  canvas: HTMLCanvasElement;
  keyboard: ReturnType<typeof listenToKeyboard>;
  /** The sideways lane position under a point on the screen. */
  laneXAt(clientX: number): number;
  settings(): Readonly<Settings>;
}

/** Whether the player is doing anything with these controls. */
const isBusy = ({ slide, aim, spin, spinTo, hold }: Controls) =>
  hold || Boolean(slide || aim || spin || spinTo);

/** Turns whatever the player is holding into throws. The last thing touched is the one in use. */
export function createThrower({ canvas, keyboard, laneXAt, settings }: Parts) {
  let launch = newOneHanded();
  let pull: Pull | null = null;
  let released: Pull | null = null;
  let device: Device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';

  const usePointer = (type: string) => (device = type === 'touch' ? 'touch' : 'mouse');

  listenToPointer(canvas, {
    slide: (clientX, type) => {
      if (launch.charging) return;
      usePointer(type);
      launch = { ...launch, x: laneXAt(clientX) };
    },
    pull: (now) => (pull = now),
    release: (now) => (released = now),
  });

  return {
    get device() {
      return device;
    },
    /** What is being set, when playing with one hand. */
    get stage() {
      return settings().oneHanded ? (STAGES[launch.stage] ?? null) : null;
    },
    /** Forgets the throw being lined up. */
    reset: () => {
      launch = newOneHanded();
      pull = released = null;
      keyboard.clear();
    },
    /** Call once per frame while no throw can be made, or the next one would go off by itself. */
    ignore: () => (released = null),
    /** Call once per frame while a throw can be made. */
    update: (pad: Controls | null, seconds: number) => {
      if (released) {
        const wanted = limitThrow({ x: launch.x, ...released });
        released = null;
        return { x: launch.x, aim: null, thrown: wanted };
      }
      const keys = keyboard.read();
      if (isBusy(keys)) device = 'keys';
      else if (pad && isBusy(pad)) device = 'pad';
      const controls = device === 'pad' && pad ? pad : keys;
      const { oneHanded, sensitivity } = settings();

      let thrown: boolean;
      if (oneHanded) ({ launch, thrown } = stepOneHanded(launch, controls, seconds, sensitivity));
      else {
        const next = stepLaunch(launch, controls, seconds, sensitivity);
        launch = { ...launch, ...next.launch };
        thrown = next.thrown;
      }
      const byHand = device === 'mouse' || device === 'touch';
      let aim: Throw | null = launch;
      if (byHand) aim = pull && limitThrow({ x: launch.x, ...pull });
      return { x: launch.x, aim, thrown: thrown ? limitThrow(launch) : null };
    },
  };
}
