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

/** Looks at the pins still up after a throw and says whether to set ten new ones. */
export type Judge = (standing: boolean[]) => boolean;

/** One lane with a ball and ten pins. Knows nothing about players, frames or drawing. */
export class Bowling {
  readonly ball: RigidBody;
  readonly pins: RigidBody[];
  phase: Phase = 'ready';
  private readonly world: World;
  private settle = startSettle();
  private phaseTime = 0;
  private newPins = true;

  /** Without a judge every throw gets ten new pins. Given another lane, it starts out as its twin. */
  constructor(
    private readonly judge: Judge = () => true,
    twin?: Bowling,
  ) {
    if (twin) {
      const world = RAPIER.World.restoreSnapshot(twin.world.takeSnapshot());
      this.world = world;
      this.ball = world.getRigidBody(twin.ball.handle);
      this.pins = twin.pins.map((pin) => world.getRigidBody(pin.handle));
      const { phase, settle, phaseTime, newPins } = twin;
      Object.assign(this, { phase, settle, phaseTime, newPins });
      return;
    }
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

  /** Seconds since this phase began. While the ball rolls, that is the time since it was let go. */
  get time(): number {
    return this.phaseTime;
  }

  /** Which pins are still up, in pin order. */
  get standing(): boolean[] {
    return this.pins.map((pin) => pin.isEnabled() && !isDown(pin.translation().y, pin.rotation()));
  }

  /** How many pins are down. */
  get fallen(): number {
    return this.standing.filter((up) => !up).length;
  }

  /**
   * A separate lane in exactly the same state. The same steps give it the same ending, so it can
   * run ahead and tell what is about to happen. It has no judge, so nothing on it is ever scored.
   */
  copy(): Bowling {
    return new Bowling(undefined, this);
  }

  /** Moves everything forward by one `physics.timestep`. */
  step() {
    oilBall(this.ball);
    catchGutterBall(this.ball);
    this.world.step();
    if (this.phase === 'rolling') {
      this.settle = trackSettle(this.settle, this.isBusy(), physics.timestep);
      if (hasSettled(this.settle)) {
        this.newPins = this.judge(this.standing);
        this.enter('settled');
      }
    }
    this.phaseTime += physics.timestep;
    if (this.phase === 'settled' && this.phaseTime >= physics.rack.pause) {
      placeBall(this.ball, 0);
      this.clearFallen();
      this.enter('racking');
    }
    if (this.phase === 'racking') this.setPins();
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.phaseTime = 0;
  }

  /** Takes the fallen pins away, or brings all ten back for a new rack. */
  private clearFallen() {
    const standing = this.standing;
    this.pins.forEach((pin, i) => pin.setEnabled(this.newPins || standing[i] === true));
  }

  private setPins() {
    const { lowerTime } = physics.rack;
    const done = Math.min(1, this.phaseTime / (this.newPins ? lowerTime : lowerTime * 2));
    const pins = this.pins.filter((pin) => pin.isEnabled());
    // New pins come down and slow as they land. Old ones go up and return to where they stood.
    if (this.newPins) holdPins(pins, pinSpots(), (1 - done) ** 2);
    else
      holdPins(
        pins,
        pins.map((pin) => pin.translation()),
        Math.sin(done * Math.PI) ** 2,
      );
    if (done < 1) return;
    dropPins(pins);
    this.enter('ready');
  }

  /** Whether anything that could still change the result is moving. */
  private isBusy(): boolean {
    const ballInPlay = this.ball.translation().z > laneEnd() && isMoving(this.ball);
    return (
      ballInPlay ||
      this.pins.some((pin) => pin.isEnabled() && !isOffLane(pin.translation().y) && isMoving(pin))
    );
  }

  /** Releases the physics memory. The object cannot be used afterwards. */
  dispose() {
    this.world.free();
  }
}
