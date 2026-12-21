import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import type { Bowling } from '../sim/bowling';

/**
 * Where the camera wants to be: behind the ball, but never too close to the pins. When it should
 * hold still, it only has two places: the foul line, and the pins once the ball is halfway.
 */
function targetZ({ phase, ball }: Bowling, still: boolean) {
  const { behind, pinGap } = graphics.camera;
  const closest = -physics.lane.length + pinGap;
  const home = physics.ball.start + behind;
  if (phase !== 'rolling' && phase !== 'settled') return home;
  const { z } = ball.translation();
  if (still) return z < -physics.lane.length / 2 ? closest : home;
  return Math.max(closest, z + behind);
}

/**
 * Rides along behind the ball, then returns for the next throw. With reduced motion it cuts from
 * one place to the other and never glides.
 */
export function followBall(camera: PerspectiveCamera, bowling: Bowling) {
  const { height, tilt, ease } = graphics.camera;
  camera.rotation.x = MathUtils.degToRad(-tilt);
  camera.position.set(0, height, targetZ(bowling, false));
  return (seconds: number, still: boolean) => {
    const target = targetZ(bowling, still);
    camera.position.z = still ? target : MathUtils.damp(camera.position.z, target, ease, seconds);
  };
}

/** The sideways lane position under a point on the screen, measured where the ball waits. */
export function laneXAt(camera: PerspectiveCamera, clientX: number): number {
  const spot = new Vector3(0, physics.ball.radius, physics.ball.start).project(camera);
  spot.x = (clientX / innerWidth) * 2 - 1;
  return spot.unproject(camera).x;
}
