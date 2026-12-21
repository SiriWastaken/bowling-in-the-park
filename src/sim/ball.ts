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

/** Everything the player decides about a throw. */
export interface Throw {
  /** Sideways start position in meters, 0 in the middle. */
  x: number;
  /** 0 is the softest throw allowed, 1 the hardest. */
  power: number;
  /** Degrees off straight, positive to the right. */
  angle: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Keeps a throw inside the limits, whatever the input device came up with. */
export function limitThrow({ x, power, angle }: Throw): Throw {
  const { lane, ball, throw: limits } = physics;
  const edge = lane.width / 2 - ball.radius;
  return {
    x: clamp(x, -edge, edge),
    power: clamp(power, 0, 1),
    angle: clamp(angle, -limits.maxAngle, limits.maxAngle),
  };
}

/** Puts the ball on the approach and sends it down the lane. */
export function release(ball: RigidBody, wanted: Throw) {
  const { x, power, angle } = limitThrow(wanted);
  const { radius, start } = physics.ball;
  const { minSpeed, maxSpeed, roll } = physics.throw;
  const speed = minSpeed + power * (maxSpeed - minSpeed);
  const heading = (angle * Math.PI) / 180;
  const vx = Math.sin(heading) * speed;
  const vz = -Math.cos(heading) * speed;

  ball.setTranslation({ x, y: radius, z: start }, true);
  ball.setLinvel({ x: vx, y: 0, z: vz }, true);
  ball.setAngvel({ x: (vz / radius) * roll, y: 0, z: (-vx / radius) * roll }, true);
}
