import RAPIER, { type RigidBody, type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';
import { addBall, release, type Throw } from './ball';
import { addLane } from './lane';
import { addPins } from './pins';

/** Loads the physics engine. Await this once before making a `Bowling`. */
export const loadPhysics = () => RAPIER.init();

/** `ready` takes a throw, `rolling` is watching one, `settled` has a result to show. */
export type Phase = 'ready' | 'rolling' | 'settled';

/** One lane with a ball and ten pins. Knows nothing about players, frames or drawing. */
export class Bowling {
  readonly ball: RigidBody;
  readonly pins: RigidBody[];
  phase: Phase = 'ready';
  private readonly world: World;

  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -physics.gravity, z: 0 });
    this.world.timestep = physics.timestep;
    addLane(this.world);
    this.ball = addBall(this.world);
    this.pins = addPins(this.world);
  }

  /** Throws the ball. Returns false, and does nothing, while the last throw is still going. */
  throwBall(wanted: Throw): boolean {
    if (this.phase !== 'ready') return false;
    release(this.ball, wanted);
    this.phase = 'rolling';
    return true;
  }

  /** Moves everything forward by one `physics.timestep`. */
  step() {
    this.world.step();
  }

  /** Releases the physics memory. The object cannot be used afterwards. */
  dispose() {
    this.world.free();
  }
}
