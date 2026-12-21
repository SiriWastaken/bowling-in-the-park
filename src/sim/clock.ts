import { physics } from '../config/physics';

/**
 * Turns uneven frame times into a whole number of equal physics steps. Time that does not fill a
 * step is carried over to the next frame.
 */
export function createClock() {
  let leftover = 0;
  return {
    /** How many steps to run for this much time. */
    stepsFor: (frameTime: number): number => {
      leftover += Math.min(frameTime, physics.maxFrameTime);
      const steps = Math.floor(leftover / physics.timestep);
      leftover -= steps * physics.timestep;
      return steps;
    },
    /** How much of the next step has already gone by, 0 to 1. */
    get part(): number {
      return leftover / physics.timestep;
    },
  };
}
