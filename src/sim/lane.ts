import RAPIER, { type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';
import { laneEnd } from './layout';

interface Surface {
  friction: number;
  restitution: number;
}

type Range = [number, number];

/** Adds a fixed box given the two ends of each side, which is easier to line up than centers. */
function addBox(
  world: World,
  { friction, restitution }: Surface,
  [x0, x1]: Range,
  [y0, y1]: Range,
  [z0, z1]: Range,
) {
  world.createCollider(
    RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)
      .setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
      .setFriction(friction)
      .setRestitution(restitution),
  );
}

/** Builds everything that never moves. */
export function addLane(world: World) {
  const { lane, gutter, pit } = physics;
  const half = lane.width / 2;
  const outer = half + gutter.width;
  addBox(world, lane, [-half, half], [-lane.thickness, 0], [laneEnd(), lane.approach]);

  for (const side of [-1, 1]) {
    const across = (a: number, b: number) => [a * side, b * side].sort((p, q) => p - q) as Range;
    addBox(world, lane, across(half, outer), [-pit.depth, -gutter.depth], [laneEnd(), 0]);
    addBox(world, lane, across(outer, outer + pit.wall), [-pit.depth, 0], [laneEnd(), 0]);
  }

  const front = -lane.length + pit.lead;
  const back = laneEnd() - pit.length;
  const width: Range = [-outer - pit.wall, outer + pit.wall];
  for (const x of [width[0], outer]) {
    addBox(world, pit, [x, x + pit.wall], [-pit.depth, pit.ceiling], [back, front]);
  }
  addBox(world, pit, width, [-pit.depth, pit.ceiling], [back - pit.wall, back]);
  addBox(world, pit, width, [pit.ceiling, pit.ceiling + pit.wall], [back - pit.wall, front]);

  // The park. Reaches far enough to catch anything that leaves the lane.
  addBox(world, pit, [-50, 50], [-pit.depth - 1, -pit.depth], [-60, 40]);
}
