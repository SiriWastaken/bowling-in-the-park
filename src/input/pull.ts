import { gameplay } from '../config/gameplay';

export interface Pull {
  /** 0 to 1. */
  power: number;
  /** Degrees off straight, positive to the right. */
  angle: number;
  /** -1 to 1, positive hooks right. */
  spin: number;
}

interface Point {
  x: number;
  y: number;
}

/**
 * How far a pull bows out to one side of a straight line, as a share of its length. The ball
 * follows the same bend: a pull that bows out to the right makes it go right and curl back left.
 */
function bowOf(path: readonly Point[]): number {
  const start = path[0];
  const end = path.at(-1);
  if (!start || !end) return 0;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return 0;
  // Pulling down the screen, positive is to the right.
  const offsets = path.map((p) => ((p.x - start.x) * dy - (p.y - start.y) * dx) / length ** 2);
  return offsets.reduce((most, now) => (Math.abs(now) > Math.abs(most) ? now : most), 0);
}

/**
 * Reads a slingshot pull from the points the pointer went through, in pixels, with y growing
 * downwards. Returns null while the pull is too short to be a throw.
 */
export function readPull(path: readonly Point[], screenHeight: number): Pull | null {
  const start = path[0];
  const end = path.at(-1);
  if (!start || !end) return null;
  const { fullPower, cancel, aim, straight, fullSpin } = gameplay.pull;
  const back = (end.y - start.y) / screenHeight;
  if (back < cancel) return null;
  const bow = bowOf(path);
  const curve = Math.max(0, Math.abs(bow) - straight) / (fullSpin - straight);
  return {
    power: Math.min(1, back / fullPower),
    // Pulling left sends the ball right, as a slingshot does.
    angle: (-(end.x - start.x) / screenHeight) * aim,
    spin: curve === 0 ? 0 : -Math.sign(bow) * Math.min(1, curve),
  };
}
