import { gameplay } from '../config/gameplay';
import { limitThrow, type Throw } from '../sim/ball';

/** What the player is asking for right now. Directions go from -1 (left) to 1 (right). */
export interface Controls {
  slide: number;
  aim: number;
  /** Adds spin little by little, for keys. */
  spin: number;
  /** Sets the spin outright, for a stick. */
  spinTo: number | null;
  /** The throw button is down. */
  hold: boolean;
}

export const idle: Controls = { slide: 0, aim: 0, spin: 0, spinTo: null, hold: false };

/** A throw being lined up. */
export interface Launch extends Required<Throw> {
  /** Whether the button was down last time. */
  held: boolean;
  charging: boolean;
}

/** `held` starts true, so a button still down from the last throw has to be let go first. */
export const newLaunch = (x = 0): Launch => ({
  x,
  power: 0,
  angle: 0,
  spin: 0,
  held: true,
  charging: false,
});

/** Moves a launch forward. It is time to throw when `thrown` is true. */
export function stepLaunch(launch: Launch, controls: Controls, seconds: number, pace = 1) {
  const { slideSpeed, aimSpeed, spinSpeed, chargeTime } = gameplay.launch;
  const charging = controls.hold && (launch.charging || !launch.held);
  const limited = limitThrow({
    x: launch.x + controls.slide * slideSpeed * pace * seconds,
    angle: launch.angle + controls.aim * aimSpeed * pace * seconds,
    spin: controls.spinTo ?? launch.spin + controls.spin * spinSpeed * pace * seconds,
    power: charging ? launch.power + seconds / chargeTime : launch.power,
  });
  return {
    launch: { ...limited, held: controls.hold, charging },
    thrown: launch.charging && !controls.hold,
  };
}

/** The order things are set in when playing with one hand. */
export const STAGES = ['slide', 'aim', 'spin', 'power'] as const;

/** A throw lined up with one direction and one button, one thing at a time. */
export interface OneHanded extends Launch {
  /** Position in `STAGES`. */
  stage: number;
  /** Seconds the power meter has been swinging. */
  swing: number;
}

export const newOneHanded = (): OneHanded => ({ ...newLaunch(), stage: 0, swing: 0 });

/**
 * Moves a one-handed launch forward. Left and right change the current thing, whichever keys or stick
 * they come from. Each press moves on to the next, and the last one throws at the power showing.
 */
export function stepOneHanded(launch: OneHanded, controls: Controls, seconds: number, pace = 1) {
  const pressed = controls.hold && !launch.held;
  const turn = controls.slide || controls.aim || controls.spin || controls.spinTo || 0;
  const doing = STAGES[launch.stage];
  const moves: Controls = {
    ...idle,
    slide: doing === 'slide' ? turn : 0,
    aim: doing === 'aim' ? turn : 0,
    spin: doing === 'spin' ? turn : 0,
  };
  const { launch: moved } = stepLaunch(launch, moves, seconds, pace);
  const swing = doing === 'power' ? launch.swing + seconds : 0;
  const part = (swing / gameplay.launch.swingTime) % 1;
  return {
    launch: {
      ...moved,
      power: 1 - Math.abs(1 - part * 2),
      swing,
      held: controls.hold,
      stage: launch.stage + (pressed && doing !== 'power' ? 1 : 0),
    },
    thrown: pressed && doing === 'power',
  };
}
