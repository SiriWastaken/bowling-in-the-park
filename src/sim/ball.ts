import RAPIER, { type RigidBody, type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';
import { HITS_EVERYTHING, MISSES_PINS, withSurface } from './surface';

export function addBall(world: World): RigidBody {
  const { radius, mass, start } = physics.ball;
  const body = world.createRigidBody(
    // Continuous detection keeps a fast ball from passing through a pin between two steps.
    RAPIER.RigidBodyDesc.dynamic().setTranslation(0, radius, start).setCcdEnabled(true),
  );
  world.createCollider(
    withSurface(RAPIER.ColliderDesc.ball(radius), physics.ball).setMass(mass),
    body,
  );
  return body;
}

/** Makes the ball slippery while it is on the oiled part of the lane. */
export function oilBall(ball: RigidBody) {
  const { z } = ball.translation();
  const { length, friction } = physics.lane.oil;
  const onOil = z < 0 && z > -length;
  ball.collider(0).setFriction(onOil ? friction : physics.ball.friction);
}

/** From here on the ball passes through pins. */
export const stopCounting = (ball: RigidBody) => ball.collider(0).setCollisionGroups(MISSES_PINS);

/** USBC rule 6b: once a ball leaves the lane ahead of the pins, nothing it knocks over counts. */
export function catchGutterBall(ball: RigidBody) {
  const { x, z } = ball.translation();
  const { width, length } = physics.lane;
  if (Math.abs(x) > width / 2 && z > -length) stopCounting(ball);
}

/** Everything the player decides about a throw. */
export interface Throw {
  /** Sideways start position in meters, 0 in the middle. */
  x: number;
  /** 0 is the softest throw allowed, 1 the hardest. */
  power: number;
  /** Degrees off straight, positive to the right. */
  angle: number;
  /** -1 hooks hard to the left, 1 hard to the right. Left out, the ball runs straight. */
  spin?: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Keeps a throw inside the limits, whatever the input device came up with. */
export function limitThrow({ x, power, angle, spin = 0 }: Throw): Required<Throw> {
  const { lane, ball, throw: limits } = physics;
  const edge = lane.width / 2 - ball.radius;
  return {
    x: clamp(x, -edge, edge),
    power: clamp(power, 0, 1),
    angle: clamp(angle, -limits.maxAngle, limits.maxAngle),
    spin: clamp(spin, -1, 1),
  };
}

/**
 * How much a ball really turns for the spin that was asked for, both -1 to 1. A little spin does much
 * less than its share, so a pull that was not quite straight does not ruin a throw.
 */
export const curlOf = (spin: number): number =>
  Math.sign(spin) * Math.abs(spin) ** physics.throw.spinCurve;

/** Sets the ball down on the approach, not moving. */
export function placeBall(ball: RigidBody, x: number) {
  const { radius, start } = physics.ball;
  ball.collider(0).setCollisionGroups(HITS_EVERYTHING);
  ball.setTranslation({ x: limitThrow({ x, power: 0, angle: 0 }).x, y: radius, z: start }, true);
  ball.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
  ball.setLinvel({ x: 0, y: 0, z: 0 }, true);
  ball.setAngvel({ x: 0, y: 0, z: 0 }, true);
}

/** Puts the ball on the approach and sends it down the lane. */
export function release(ball: RigidBody, wanted: Throw) {
  const { x, power, angle, spin } = limitThrow(wanted);
  const { radius } = physics.ball;
  const { minSpeed, maxSpeed, maxSpin, roll } = physics.throw;
  const speed = minSpeed + power * (maxSpeed - minSpeed);
  const heading = (angle * Math.PI) / 180;
  const vx = Math.sin(heading) * speed;
  const vz = -Math.cos(heading) * speed;

  placeBall(ball, x);
  ball.setLinvel({ x: vx, y: 0, z: vz }, true);
  // Turning around the direction of travel makes the bottom of the ball rub sideways on the lane.
  // Turning like a spinning top would not, so that would never hook.
  const turn = curlOf(spin) * maxSpin * 2 * Math.PI;
  ball.setAngvel(
    {
      x: (vz / radius) * roll + Math.sin(heading) * turn,
      y: 0,
      z: (-vx / radius) * roll - Math.cos(heading) * turn,
    },
    true,
  );
}
