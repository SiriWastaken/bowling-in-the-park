import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import type { Bowling } from '../sim/bowling';

/** Where the camera wants to be: behind the ball, but never too close to the pins. */
function targetZ({ phase, ball }: Bowling) {
  const { behind, pinGap } = graphics.camera;
  const closest = -physics.lane.length + pinGap;
  const watching = phase === 'rolling' || phase === 'settled';
  return watching ? Math.max(closest, ball.translation().z + behind) : physics.ball.start + behind;
}

/** Rides along behind the ball, then returns for the next throw. */
export function followBall(camera: PerspectiveCamera, bowling: Bowling) {
  const { height, tilt, ease } = graphics.camera;
  camera.rotation.x = MathUtils.degToRad(-tilt);
  camera.position.set(0, height, targetZ(bowling));
  return (seconds: number) => {
    camera.position.z = MathUtils.damp(camera.position.z, targetZ(bowling), ease, seconds);
  };
}

/** The sideways lane position under a point on the screen, measured where the ball waits. */
export function laneXAt(camera: PerspectiveCamera, clientX: number): number {
  const spot = new Vector3(0, physics.ball.radius, physics.ball.start).project(camera);
  spot.x = (clientX / innerWidth) * 2 - 1;
  return spot.unproject(camera).x;
}
