import RAPIER, { type ColliderDesc, type RigidBody, type World } from '@dimforge/rapier3d-compat';
import { obstacles } from '../config/obstacles';
import { physics } from '../config/physics';
import { type Course, halfWidth, type Kind, type Obstacle, placeAt } from '../obstacles/course';
import { withSurface } from './surface';

/** What an obstacle just did to the ball. */
export type Deed = 'bump' | 'quack' | 'smash' | 'bonus' | 'boing' | 'boost' | 'squelch' | 'gust';

export interface News {
  deed: Deed;
  /** Where the ball was across the lane. */
  x: number;
  /** Points it was worth. */
  points: number;
}

const { ColliderDesc: Shape } = RAPIER;

/** A shape standing on the lane. */
const standing = (shape: ColliderDesc, height: number) => shape.setTranslation(0, height / 2, 0);

/** The solid parts of an obstacle. The rest work on the ball without touching it. */
function shapesOf(kind: Kind): ColliderDesc[] {
  const { pot, hedge, duck, roundabout, crate, fence, hoop } = obstacles;
  switch (kind) {
    case 'pot':
      return [standing(Shape.cylinder(pot.height / 2, pot.radius), pot.height)];
    case 'duck':
      return [standing(Shape.cylinder(duck.height / 2, duck.radius), duck.height)];
    case 'hedge': {
      const { width, height, depth } = hedge;
      const corner = 0.05;
      const [x = 0, y = 0, z = 0] = [width, height, depth].map((size) => size / 2 - corner);
      return [standing(Shape.roundCuboid(x, y, z, corner), height)];
    }
    case 'roundabout': {
      const { radius, height } = roundabout;
      const bars = [
        Shape.cuboid(radius, height / 2, 0.025),
        Shape.cuboid(0.025, height / 2, radius),
      ];
      return [...bars, Shape.cylinder(height / 2, 0.06)].map((part) => standing(part, height));
    }
    case 'crate': {
      const half = crate.width / 2;
      return [standing(Shape.cuboid(half, half, half), crate.width)];
    }
    case 'fence': {
      const { width, height, depth } = fence;
      return [standing(Shape.cuboid(width / 2, height / 2, depth / 2), height)];
    }
    case 'hoop': {
      const { width, height, post } = hoop;
      return [-1, 1].map((side) =>
        Shape.cylinder(height / 2, post).setTranslation((side * width) / 2, height / 2, 0),
      );
    }
    default:
      return [];
  }
}

const isMover = (kind: Kind) => kind === 'duck' || kind === 'roundabout';

/** A fan stands in the grass next to the lane and blows across it. The rest stand on the lane. */
function groundOf({ kind, x, side }: Obstacle) {
  if (kind !== 'fan') return { x, y: 0 };
  const { lane, gutter, pit } = physics;
  return { x: -side * (lane.width / 2 + gutter.width + pit.wall + 0.3), y: -pit.depth };
}

const upright = (turn: number) => ({ x: 0, y: Math.sin(turn / 2), z: 0, w: Math.cos(turn / 2) });

/** Something that breaks, with the size of its box and how fast a ball has to be. */
const breakableOf = (kind: Kind) => {
  if (kind === 'crate') return { ...obstacles.crate, depth: obstacles.crate.width };
  return kind === 'fence' ? obstacles.fence : null;
};

/**
 * The things in the way during one frame. One that broke or was collected is a disabled body, the same
 * as a pin that was taken away. Nothing else is remembered here, so a copy of the world is enough to
 * copy all of it.
 */
export class Obstacles {
  /** In the order of the course. */
  readonly bodies: RigidBody[];

  constructor(
    private readonly world: World,
    readonly course: Course,
    twin?: Obstacles,
  ) {
    this.bodies = twin
      ? twin.bodies.map(({ handle }) => world.getRigidBody(handle))
      : course.map((obstacle) => {
          const kindOf = isMover(obstacle.kind)
            ? RAPIER.RigidBodyDesc.kinematicPositionBased()
            : RAPIER.RigidBodyDesc.fixed();
          const { x, y } = groundOf(obstacle);
          const body = world.createRigidBody(kindOf.setTranslation(x, y, obstacle.z));
          for (const shape of shapesOf(obstacle.kind)) {
            world.createCollider(withSurface(shape, obstacles.surface), body);
          }
          return body;
        });
  }

  /** Takes everything off the lane. */
  remove() {
    for (const body of this.bodies) this.world.removeRigidBody(body);
  }

  /** Moves what moves and lets the rest act on the ball. Call right before every step. */
  act(ball: RigidBody, time: number): News[] {
    return this.course.flatMap((obstacle, i) => {
      const body = this.bodies[i];
      if (!body?.isEnabled()) return [];
      if (isMover(obstacle.kind)) {
        const { x, z, turn } = placeAt(obstacle, time);
        body.setNextKinematicTranslation({ x, y: 0, z });
        body.setNextKinematicRotation(upright(turn));
        return [];
      }
      const { x } = ball.translation();
      const deed = this.touch(obstacle, ball, body);
      return deed ? [{ x, points: 0, ...deed }] : [];
    });
  }

  /** What an obstacle that stays put does to a ball that has reached it. */
  private touch(
    { kind, x, z, side }: Obstacle,
    ball: RigidBody,
    body: RigidBody,
  ): (Pick<News, 'deed'> & Partial<News>) | null {
    const seconds = physics.timestep;
    const { radius } = physics.ball;
    const at = ball.translation();
    const speed = ball.linvel();
    const [across, along] = [at.x - x, at.z - z];
    /** Whether the ball is in a zone, and whether it only just got there. */
    const enter = (isIn: (across: number, along: number) => boolean) => {
      const now = isIn(across, along);
      return { now, isNew: now && !isIn(across - speed.x * seconds, along - speed.z * seconds) };
    };
    const isLow = at.y < radius + 0.02;

    const push = (sideways: number, ahead: number, share = 1) =>
      ball.setLinvel(
        {
          x: speed.x * share + sideways * seconds,
          y: speed.y,
          z: speed.z * share - ahead * seconds,
        },
        true,
      );

    const breakable = breakableOf(kind);
    if (breakable) {
      const { width, depth, need, keeps } = breakable;
      const pace = Math.hypot(speed.x, speed.z);
      const gap = Math.hypot(
        Math.max(0, Math.abs(across) - width / 2),
        Math.max(0, Math.abs(along) - depth / 2),
      );
      // It has to go right before the ball touches it, or the ball would bounce off first.
      const isHit = gap < radius + pace * seconds && at.y - radius < width;
      if (!isHit || pace < need) return null;
      body.setEnabled(false);
      push(0, 0, keeps);
      return { deed: 'smash' };
    }

    switch (kind) {
      case 'mud': {
        const { width, length, drag } = obstacles.mud;
        const zone = enter((a, b) => (2 * a) ** 2 / width ** 2 + (2 * b) ** 2 / length ** 2 < 1);
        if (!zone.now || !isLow) return null;
        push(0, 0, Math.exp(-drag * Math.hypot(speed.x, speed.z) * seconds));
        return zone.isNew ? { deed: 'squelch' } : null;
      }
      case 'trampoline': {
        const isOn = Math.hypot(across, along) < obstacles.trampoline.radius;
        if (!isOn || !isLow || speed.y > 0.5) return null;
        ball.setLinvel({ ...speed, y: obstacles.trampoline.kick }, true);
        return { deed: 'boing' };
      }
      case 'fan': {
        const zone = enter((_, b) => Math.abs(b) < obstacles.fan.length / 2);
        if (zone.now) push(obstacles.fan.push * side, 0);
        return zone.isNew ? { deed: 'gust' } : null;
      }
      case 'booster': {
        const { width, length, push: power, fastest } = obstacles.booster;
        const zone = enter((a, b) => Math.abs(a) < width / 2 && Math.abs(b) < length / 2);
        if (zone.now && isLow && -speed.z < fastest) push(0, power);
        return zone.isNew && isLow ? { deed: 'boost' } : null;
      }
      case 'star': {
        const { radius: size, points } = obstacles.star;
        if (Math.hypot(across, at.y - 0.16, along) > radius + size) return null;
        body.setEnabled(false);
        return { deed: 'bonus', points };
      }
      case 'hoop': {
        const { width, height, points } = obstacles.hoop;
        const isThrough = along > 0 && along + speed.z * seconds <= 0;
        if (!isThrough || Math.abs(across) > width / 2 || at.y > height) return null;
        body.setEnabled(false);
        return { deed: 'bonus', points };
      }
      default:
        return null;
    }
  }

  /** Notices the ball running into something. Call right after every step with its speed before. */
  bumps(ball: RigidBody, before: { x: number; z: number }): News[] {
    const now = ball.linvel();
    if (Math.hypot(now.x - before.x, now.z - before.z) < obstacles.bump) return [];
    const { x, z } = ball.translation();
    const hit = this.course.find(({ kind }, i) => {
      const body = this.bodies[i];
      if (!body?.isEnabled() || body.numColliders() === 0) return false;
      const place = body.translation();
      return Math.hypot(place.x - x, place.z - z) < halfWidth(kind) + physics.ball.radius + 0.05;
    });
    return hit ? [{ deed: hit.kind === 'duck' ? 'quack' : 'bump', x, points: 0 }] : [];
  }
}
