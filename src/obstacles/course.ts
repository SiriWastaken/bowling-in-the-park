import { obstacles } from '../config/obstacles';

/** The families, with everything that belongs to them. */
export const FAMILIES = {
  static: ['pot', 'hedge'],
  moving: ['duck', 'roundabout'],
  surfaces: ['mud', 'trampoline'],
  forces: ['fan', 'booster'],
  breakable: ['crate', 'fence'],
  bonus: ['star', 'hoop'],
} as const;

export type Family = keyof typeof FAMILIES;
export type Kind = (typeof FAMILIES)[Family][number];

export const KINDS: readonly Kind[] = Object.values(FAMILIES).flat();

/** One thing on the lane, as plain data. */
export interface Obstacle {
  kind: Kind;
  /** Its middle, across and along the lane. */
  x: number;
  z: number;
  /** -1 or 1. Which way a fan blows, a duck sets off or a roundabout turns. */
  side: number;
  /** How far into its round something that moves starts, 0 to 1. */
  phase: number;
}

/** Everything on the lane during one frame. */
export type Course = readonly Obstacle[];

/** Half as wide as the room an obstacle takes up across the lane. */
export function halfWidth(kind: Kind): number {
  const size: { cost: number; width?: number; radius?: number } = obstacles[kind];
  return size.radius ?? (size.width ?? 0) / 2;
}

export interface Place {
  x: number;
  z: number;
  /** Turned around the upright axis, in radians. */
  turn: number;
}

/** Where something is after this many seconds. Only a duck and a roundabout ever move. */
export function placeAt({ kind, x, z, side, phase }: Obstacle, time: number): Place {
  if (kind === 'duck') {
    const { reach, period } = obstacles.duck;
    const angle = (time / period + phase) * 2 * Math.PI;
    // It faces the way it goes, and takes a moment to turn around at the ends.
    const facing = Math.tanh(4 * Math.cos(angle)) * side;
    return { x: x + Math.sin(angle) * reach * side, z, turn: (facing * Math.PI) / 2 };
  }
  if (kind === 'roundabout') {
    const { period } = obstacles.roundabout;
    return { x, z, turn: (time / period + phase) * 2 * Math.PI * side };
  }
  return { x, z, turn: 0 };
}
