import { gameplay } from '../config/gameplay';

export interface Pull {
  /** 0 to 1. */
  power: number;
  /** Degrees off straight, positive to the right. */
  angle: number;
}

/**
 * Reads a slingshot pull. `dx` and `dy` are pixels from where the pointer went down, with `dy`
 * growing downwards. Returns null while the pull is too short to be a throw.
 */
export function readPull(dx: number, dy: number, screenHeight: number): Pull | null {
  const { fullPower, cancel, aim } = gameplay.pull;
  const back = dy / screenHeight;
  if (back < cancel) return null;
  // Pulling left sends the ball right, as a slingshot does.
  return { power: Math.min(1, back / fullPower), angle: (-dx / screenHeight) * aim };
}
