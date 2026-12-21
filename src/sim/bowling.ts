import RAPIER, { type RigidBody, type Vector, type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';
import type { Course } from '../obstacles/course';
import {
  addBall,
  catchGutterBall,
  oilBall,
  placeBall,
  release,
  stopCounting,
  type Throw,
} from './ball';
import { isDown, isOffLane } from './fallen';
import { addLane } from './lane';
import { laneEnd, pinSpots } from './layout';
import { type News, Obstacles } from './obstacles';
import { addPins, dropPins, holdPins } from './pins';
import { hasSettled, startSettle, trackSettle } from './settle';

/** Loads the physics engine. Await this once before making a `Bowling`. */
export const loadPhysics = () => RAPIER.init();

/** `ready` takes a throw, `rolling` is watching one, `settled` has a result to show, `racking` sets new pins. */
export type Phase = 'ready' | 'rolling' | 'settled' | 'racking';

const size = ({ x, y, z }: Vector) => Math.hypot(x, y, z);

const isMoving = (body: RigidBody) =>
  size(body.linvel()) > physics.settle.speed || size(body.angvel()) > physics.settle.spin;

/** What a lane asks the game that is played on it. */
export interface House {
  /** Looks at the pins still up after a throw, and says whether to set ten new ones. */
  judge(standing: boolean[], points: number): boolean;
  /** What stands in the way of the next rack of ten pins. */
  course(): Course;
  /** Whether rails keep the ball out of the gutters. */
  hasBumpers: boolean;
}

/** Nothing in the way, and ten new pins every time. */
const EMPTY: House = { judge: () => true, course: () => [], hasBumpers: false };

/** One lane with a ball and ten pins. Knows nothing about players, frames or drawing. */
export class Bowling {
  readonly ball: RigidBody;
  readonly pins: RigidBody[];
  phase: Phase = 'ready';
  private readonly world: World;
  private settle = startSettle();
  private phaseTime = 0;
  private newPins = true;
  /** Seconds since the lane was built. The moving obstacles go by it. */
  private clock = 0;
  private obstacles: Obstacles;
  /** What the obstacles did in the last step. */
  news: News[] = [];
  /** Points collected during this throw. */
  points = 0;
  private readonly house: House;

  /** Given another lane, it starts out as its twin. */
  constructor(house: Partial<House> = {}, twin?: Bowling) {
    this.house = { ...EMPTY, ...house };
    if (twin) {
      const world = RAPIER.World.restoreSnapshot(twin.world.takeSnapshot());
      this.world = world;
      this.ball = world.getRigidBody(twin.ball.handle);
      this.pins = twin.pins.map((pin) => world.getRigidBody(pin.handle));
      this.obstacles = new Obstacles(world, twin.course, twin.obstacles);
      const { phase, settle, phaseTime, newPins, clock, points } = twin;
      Object.assign(this, { phase, settle, phaseTime, newPins, clock, points });
      return;
    }
    this.world = new RAPIER.World({ x: 0, y: -physics.gravity, z: 0 });
    this.world.timestep = physics.timestep;
    addLane(this.world, this.house.hasBumpers);
    this.ball = addBall(this.world);
    this.pins = addPins(this.world);
    this.obstacles = new Obstacles(this.world, this.house.course());
  }

  /** Whether the bumpers are up. */
  get hasBumpers(): boolean {
    return this.house.hasBumpers;
  }

  /** What is in the way now. */
  get course(): Course {
    return this.obstacles.course;
  }

  /** Everything that can move: the ball, the ten pins, and then the obstacles in order. */
  get bodies(): RigidBody[] {
    return [this.ball, ...this.pins, ...this.obstacles.bodies];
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
    this.points = 0;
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
    return new Bowling({}, this);
  }

  /** Moves everything forward by one `physics.timestep`. */
  step() {
    oilBall(this.ball);
    catchGutterBall(this.ball);
    this.clock += physics.timestep;
    this.news = this.obstacles.act(this.ball, this.clock);
    const before = this.ball.linvel();
    this.world.step();
    this.news.push(...this.obstacles.bumps(this.ball, before));
    for (const { points } of this.news) this.points += points;
    if (this.phase === 'rolling') {
      this.settle = trackSettle(this.settle, this.isBusy(), physics.timestep);
      if (hasSettled(this.settle)) {
        // If the ball did start rolling again now, the pins would not match the score.
        if (this.ball.translation().z > -physics.lane.length) stopCounting(this.ball);
        this.newPins = this.house.judge(this.standing, this.points);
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
    if (!this.newPins) return;
    this.obstacles.remove();
    this.obstacles = new Obstacles(this.world, this.house.course());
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

  /** Whether the ball can still get to the pins. Not once it bounced back or rolls through the grass. */
  private isBallComing(): boolean {
    const { y, z } = this.ball.translation();
    return (
      z > laneEnd() && y > -physics.gutter.depth && -this.ball.linvel().z > physics.settle.crawl
    );
  }

  /** Whether anything that could still change the result is moving. */
  private isBusy(): boolean {
    return (
      this.isBallComing() ||
      this.pins.some((pin) => pin.isEnabled() && !isOffLane(pin.translation().y) && isMoving(pin))
    );
  }

  /** Releases the physics memory. The object cannot be used afterwards. */
  dispose() {
    this.world.free();
  }
}
