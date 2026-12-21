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
