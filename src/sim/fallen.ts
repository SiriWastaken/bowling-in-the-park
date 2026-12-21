import { physics } from '../config/physics';

export interface Rotation {
  x: number;
  y: number;
  z: number;
  w: number;
}

/** Degrees between a pin's own up direction and straight up. */
export function tiltOf({ x, z }: Rotation): number {
  // The y part of the up direction (0, 1, 0) after a unit quaternion turns it.
  const up = 1 - 2 * (x * x + z * z);
  return (Math.acos(Math.min(1, Math.max(-1, up))) * 180) / Math.PI;
}

export const isOffLane = (baseHeight: number): boolean => baseHeight < -physics.fallen.drop;

export const isDown = (baseHeight: number, rotation: Rotation): boolean =>
  isOffLane(baseHeight) || tiltOf(rotation) > physics.fallen.tilt;
