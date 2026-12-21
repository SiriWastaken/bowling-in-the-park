import RAPIER, { type RigidBody, type Vector, type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';
import { addBall, catchGutterBall, oilBall, placeBall, release, type Throw } from './ball';
import { isDown, isOffLane } from './fallen';
import { addLane } from './lane';
import { laneEnd, pinSpots } from './layout';
import { addPins, dropPins, holdPins } from './pins';
import { hasSettled, startSettle, trackSettle } from './settle';

/** Loads the physics engine. Await this once before making a `Bowling`. */
export const loadPhysics = () => RAPIER.init();

/** `ready` takes a throw, `rolling` is watching one, `settled` has a result to show, `racking` sets new pins. */
export type Phase = 'ready' | 'rolling' | 'settled' | 'racking';

const size = ({ x, y, z }: Vector) => Math.hypot(x, y, z);

const isMoving = (body: RigidBody) =>
  size(body.linvel()) > physics.settle.speed || size(body.angvel()) > physics.settle.spin;

/** One lane with a ball and ten pins. Knows nothing about players, frames or drawing. */
export class Bowling {
  readonly ball: RigidBody;
  readonly pins: RigidBody[];
  phase: Phase = 'ready';
  private readonly world: World;
  private settle = startSettle();
  private phaseTime = 0;

  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -physics.gravity, z: 0 });
    this.world.timestep = physics.timestep;
    addLane(this.world);
    this.ball = addBall(this.world);
    this.pins = addPins(this.world);
  }

  /** Slides the waiting ball sideways while the player lines up. */
  aimFrom(x: number) {
    if (this.phase === 'ready') placeBall(this.ball, x);
  }

  /** Throws the ball. Returns false, and does nothing, while the last throw is still going. */
  throwBall(wanted: Throw): boolean {
    if (this.phase !== 'ready') return false;
    release(this.ball, wanted);
    this.settle = startSettle();
    this.enter('rolling');
    return true;
  }

  /** Which pins are still up, in pin order. */
  get standing(): boolean[] {
    return this.pins.map((pin) => !isDown(pin.translation().y, pin.rotation()));
  }

  /** How many pins are down. */
  get fallen(): number {
    return this.standing.filter((up) => !up).length;
  }

  /** Moves everything forward by one `physics.timestep`. */
  step() {
    oilBall(this.ball);
    catchGutterBall(this.ball);
    this.world.step();
    if (this.phase === 'rolling') {
      this.settle = trackSettle(this.settle, this.isBusy(), physics.timestep);
      if (hasSettled(this.settle)) this.enter('settled');
    }
    this.phaseTime += physics.timestep;
    if (this.phase === 'settled' && this.phaseTime >= physics.rack.pause) {
      placeBall(this.ball, 0);
      this.enter('racking');
    }
    if (this.phase === 'racking') this.lowerPins();
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.phaseTime = 0;
  }

  private lowerPins() {
    const left = 1 - this.phaseTime / physics.rack.lowerTime;
    // Squaring makes the pins slow down as they reach the lane.
    holdPins(this.pins, pinSpots(), Math.max(0, left) ** 2);
    if (left > 0) return;
    dropPins(this.pins);
    this.enter('ready');
  }

  /** Whether anything that could still change the result is moving. */
  private isBusy(): boolean {
    const ballInPlay = this.ball.translation().z > laneEnd() && isMoving(this.ball);
    return ballInPlay || this.pins.some((pin) => !isOffLane(pin.translation().y) && isMoving(pin));
  }

  /** Releases the physics memory. The object cannot be used afterwards. */
  dispose() {
    this.world.free();
  }
}
