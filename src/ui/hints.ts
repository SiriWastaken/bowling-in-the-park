import type { Bindings } from '../input/gamepad';
import type { STAGES } from '../input/launch';
import type { Lesson } from '../modes/tutorial';
import { inputName } from './buttons';

export type Device = 'mouse' | 'touch' | 'keys' | 'pad';

export interface HintFor {
  device: Device;
  /** What a one-handed throw is setting, or null when playing with two hands. */
  stage: (typeof STAGES)[number] | null;
  lesson: Lesson | null;
  bindings: Bindings;
  isStandard: boolean;
}

/** Tells the player what to do next, for whatever they are holding. */
export function hintFor({ device, stage, lesson, bindings, isStandard }: HintFor): string {
  const name = (action: keyof Bindings) => inputName(bindings, action, isStandard);
  const byHand = device === 'mouse' || device === 'touch';
  if (stage && !byHand) {
    const press = device === 'keys' ? 'space' : `the ${name('throw')}`;
    return {
      slide: `Left or right to move the ball, then press ${press}`,
      aim: `Left or right to aim, then press ${press}`,
      spin: `Left or right to spin, then press ${press}`,
      power: `Press ${press} when the arrow is as long as you want`,
    }[stage];
  }
  const what = lesson ?? 'throw';
  if (device === 'keys') {
    return {
      slide: 'Press A and D to move the ball',
      throw: 'Hold space for power, then let go',
      aim: 'Aim with the left and right arrows, then throw',
      spin: 'Press Q or E to spin the ball, then throw',
    }[what];
  }
  if (device === 'pad') {
    return {
      slide: `Move the ball with the ${name('move')}`,
      throw: `Hold the ${name('throw')} for power, then let go`,
      aim: `Hold the ${name('throw')} and aim with the ${name('move')}`,
      spin: `Hold the ${name('spin')} to one side for spin while you throw`,
    }[what];
  }
  return {
    slide: device === 'touch' ? 'Touch where you want the ball' : 'Move the mouse to line up',
    throw: 'Pull back and let go',
    aim: 'Pull back and a little sideways to aim the other way',
    spin: 'Bend your pull to one side to make the ball hook',
  }[what];
}
