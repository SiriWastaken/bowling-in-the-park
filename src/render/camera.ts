import { MathUtils, type PerspectiveCamera, Vector3 } from 'three';
import { feel } from '../config/feel';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import type { Bowling } from '../sim/bowling';
import type { Impact } from '../sim/impacts';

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
  /** How much it shakes, 0 to 1, and for how long it has. */
  let shaking = 0;
  let time = 0;

  const shake = (seconds: number) => {
    const { move, turn, fade } = graphics.shake;
    time += seconds;
    shaking = Math.max(0, shaking - seconds / fade);
    // Squared, so small knocks barely show. The waves are out of step, which keeps it from swaying.
    const size = shaking ** 2;
    camera.position.x += Math.sin(time * 71) * move * size;
    camera.position.y += Math.sin(time * 83 + 1) * move * size;
    camera.rotateZ(MathUtils.degToRad(Math.sin(time * 59 + 2) * turn * size));
  };

  /** @param impacts Pins hit since the last frame. */
  return (
    bowling: Bowling,
    impacts: Impact[],
    isReplaying: boolean,
    seconds: number,
    still: boolean,
  ) => {
    const shot = shotFor(bowling, isReplaying, still);
    const next = viewOf(shot, bowling.ball.translation().z, camera.aspect);
    const isCut = still || last === null || (shot !== last && [shot, last].includes('replay'));
    const share = isCut ? 1 : 1 - Math.exp(-graphics.camera.ease * seconds);
    now.from.lerp(next.from, share);
    now.to.lerp(next.to, share);
    last = shot;
    camera.position.copy(now.from);
    camera.lookAt(now.to);
    for (const { force } of impacts)
      shaking = Math.max(shaking, Math.min(1, force / feel.impact.full));
    // While aiming, a shake would move the ball away from under the mouse.
    if (still || shot === 'aim') shaking = 0;
    shake(seconds);
  };
}

/** The sideways lane position under a point on the screen, measured where the ball waits. */
export function laneXAt(camera: PerspectiveCamera, clientX: number): number {
  const spot = new Vector3(0, physics.ball.radius, physics.ball.start).project(camera);
  spot.x = (clientX / innerWidth) * 2 - 1;
  return spot.unproject(camera).x;
}
