import RAPIER, { type ColliderDesc } from '@dimforge/rapier3d-compat';

export interface Surface {
  friction: number;
  restitution: number;
}

/**
 * Sets how a shape slides and bounces. When two things touch, the more slippery one decides the
 * friction and the duller one decides the bounce. The engine's own rule is to average them, which
 * would make a pin hit by a ball about as bouncy as neither.
 */
export function withSurface(shape: ColliderDesc, { friction, restitution }: Surface): ColliderDesc {
  return shape
    .setFriction(friction)
    .setRestitution(restitution)
    .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
    .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Min);
}

/** Collision groups: which one a shape is in goes in the high half, which it can hit in the low. */
const PIN = 0b10;
const EVERYTHING = 0xffff;

/** Marks a shape as a pin, so the ball can be told to pass it by. */
export const PIN_GROUP = (PIN << 16) | EVERYTHING;
export const HITS_EVERYTHING = (1 << 16) | EVERYTHING;
export const MISSES_PINS = (1 << 16) | (EVERYTHING & ~PIN);
