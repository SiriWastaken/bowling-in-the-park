import type { Vector } from '@dimforge/rapier3d-compat';
import { feel } from '../config/feel';
import type { Bowling } from './bowling';

/** A pin that something ran into. */
export interface Impact {
  /** How much its speed changed at once, in meters per second. */
  force: number;
  /** Where it is across the lane. */
  x: number;
}

/**
 * Notices pins being hit, from how suddenly their speed changes. Call the result once after every
 * step. It only looks at the lane and changes nothing.
 */
export function createImpacts({ pins }: Bowling) {
  let before: Vector[] | null = null;
  return (isRolling: boolean): Impact[] => {
    const now = pins.map((pin) => pin.linvel());
    const last = before;
    // The pinsetter moves pins too, but that is not a hit.
    before = isRolling ? now : null;
    if (!isRolling || !last) return [];
    return pins.flatMap((pin, i) => {
      const [a, b] = [last[i], now[i]];
      if (!pin.isEnabled() || !a || !b) return [];
      const force = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      return force > feel.impact.softest ? [{ force, x: pin.translation().x }] : [];
    });
  };
}
