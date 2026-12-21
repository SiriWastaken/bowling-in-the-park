import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import type { Bowling } from '../sim/bowling';

/** `aim` waits behind the ball, `follow` rides along, `deck` watches the pins. */
export type Shot = 'aim' | 'follow' | 'deck' | 'replay';

/**
 * Picks the camera for this moment. When it should hold still there is no riding along: it stays at
 * the foul line until the ball is halfway.
 */
export function shotFor({ phase, ball }: Bowling, isReplaying: boolean, still: boolean): Shot {
  if (isReplaying) return 'replay';
  if (phase !== 'rolling' && phase !== 'settled') return 'aim';
  const left = ball.translation().z + physics.lane.length;
  if (still) return left < physics.lane.length / 2 ? 'deck' : 'aim';
  return left < graphics.camera.leave ? 'deck' : 'follow';
}

/** Where a camera stands and what it looks at. */
interface View {
  from: Vector3;
  to: Vector3;
}

/** A place given from the head pin, as in the config. */
const fromHeadPin = ([x = 0, y = 0, z = 0]: number[]) => new Vector3(x, y, z - physics.lane.length);

function viewOf(shot: Shot, ballZ: number, aspect: number): View {
  const { height, behind, tilt, deck, replay, narrow } = graphics.camera;
  if (shot === 'deck' || shot === 'replay') {
    const { from, to } = shot === 'deck' ? deck : replay;
    const target = fromHeadPin(to);
    const distance = MathUtils.clamp(narrow.aspect / aspect, 1, narrow.farthest);
    return { from: fromHeadPin(from).sub(target).multiplyScalar(distance).add(target), to: target };
  }
  const from = new Vector3(0, height, (shot === 'aim' ? physics.ball.start : ballZ) + behind);
  // Far enough ahead that turning towards the pins is a gentle move.
  const ahead = 10;
  const down = Math.tan(MathUtils.degToRad(tilt)) * ahead;
  return { from, to: from.clone().add(new Vector3(0, -down, -ahead)) };
}

/**
 * Moves the camera from shot to shot. It glides, except to and from a replay, which are cuts like in
 * a film. With reduced motion every change is a cut.
 */
export function createCameraman(camera: PerspectiveCamera) {
  const now = viewOf('aim', 0, 1);
  let last: Shot | null = null;
  return (bowling: Bowling, isReplaying: boolean, seconds: number, still: boolean) => {
    const shot = shotFor(bowling, isReplaying, still);
    const next = viewOf(shot, bowling.ball.translation().z, camera.aspect);
    const isCut = still || last === null || (shot !== last && [shot, last].includes('replay'));
    const share = isCut ? 1 : 1 - Math.exp(-graphics.camera.ease * seconds);
    now.from.lerp(next.from, share);
    now.to.lerp(next.to, share);
    last = shot;
    camera.position.copy(now.from);
    camera.lookAt(now.to);
  };
}

/** The sideways lane position under a point on the screen, measured where the ball waits. */
export function laneXAt(camera: PerspectiveCamera, clientX: number): number {
  const spot = new Vector3(0, physics.ball.radius, physics.ball.start).project(camera);
  spot.x = (clientX / innerWidth) * 2 - 1;
  return spot.unproject(camera).x;
}
