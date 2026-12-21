import RAPIER, { type RigidBody, type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';

export function addBall(world: World): RigidBody {
  const { radius, mass, friction, restitution, start } = physics.ball;
  const body = world.createRigidBody(
    // Continuous detection keeps a fast ball from passing through a pin between two steps.
    RAPIER.RigidBodyDesc.dynamic().setTranslation(0, radius, start).setCcdEnabled(true),
  );
  world.createCollider(
    RAPIER.ColliderDesc.ball(radius)
      .setMass(mass)
      .setFriction(friction)
      .setRestitution(restitution),
    body,
  );
  return body;
}
