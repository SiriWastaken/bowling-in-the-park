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
