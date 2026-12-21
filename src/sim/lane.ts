import RAPIER, { type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';
import { laneEnd } from './layout';
import { withSurface, type Surface } from './surface';

type Range = [number, number];

/** Adds a fixed box given the two ends of each side, which is easier to line up than centers. */
function addBox(world: World, surface: Surface, [x0, x1]: Range, [y0, y1]: Range, [z0, z1]: Range) {
  world.createCollider(
    withSurface(
      RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2),
      surface,
    ).setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
  );
}

/** Builds everything that never moves. */
export function addLane(world: World, hasBumpers: boolean) {
  const { lane, gutter, bumpers, pit, ground } = physics;
  const half = lane.width / 2;
  const outer = half + gutter.width;
  // One piece on purpose. A ball crossing from one box to the next trips on the seam and jumps.
  addBox(world, lane, [-half, half], [-pit.depth, 0], [laneEnd(), lane.approach]);

  for (const side of [-1, 1]) {
    const across = (a: number, b: number) => [a * side, b * side].sort((p, q) => p - q) as Range;
    addBox(world, lane, across(half, outer), [-pit.depth, -gutter.depth], [laneEnd(), 0]);
    addBox(world, lane, across(outer, outer + pit.wall), [-pit.depth, 0], [laneEnd(), 0]);
    // They stop at the head pin, so that pins can still fly off the side walls.
    if (hasBumpers) {
      addBox(
        world,
        bumpers,
        across(half, outer),
        [-gutter.depth, bumpers.height],
        [-lane.length, 0],
      );
    }
  }

  const front = -lane.length + pit.lead;
  const back = laneEnd() - pit.length;
  const width: Range = [-outer - pit.wall, outer + pit.wall];
  for (const x of [width[0], outer]) {
    addBox(world, pit.kickback, [x, x + pit.wall], [-pit.depth, pit.ceiling], [back, front]);
  }
  addBox(world, pit, width, [-pit.depth, pit.ceiling], [back - pit.wall, back]);
  addBox(world, pit, width, [pit.ceiling, pit.ceiling + pit.wall], [back - pit.wall, front]);

  const reach: Range = [-ground.reach, ground.reach];
  addBox(world, pit, reach, [-pit.depth - ground.thickness, -pit.depth], reach);
}
