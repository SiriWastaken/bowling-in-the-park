import RAPIER, { type RigidBody, type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';
import { addBall } from './ball';
import { addLane } from './lane';
import { addPins } from './pins';

/** Loads the physics engine. Await this once before making a `Bowling`. */
export const loadPhysics = () => RAPIER.init();

/** One lane with a ball and ten pins. Knows nothing about players, frames or drawing. */
export class Bowling {
  readonly ball: RigidBody;
  readonly pins: RigidBody[];
  private readonly world: World;

  constructor() {
    this.world = new RAPIER.World({ x: 0, y: -physics.gravity, z: 0 });
    this.world.timestep = physics.timestep;
    addLane(this.world);
    this.ball = addBall(this.world);
    this.pins = addPins(this.world);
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
