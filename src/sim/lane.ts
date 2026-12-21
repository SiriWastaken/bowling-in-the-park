import RAPIER, { type World } from '@dimforge/rapier3d-compat';
import { physics } from '../config/physics';
import { laneEnd } from './layout';

interface Surface {
  friction: number;
  restitution: number;
}

/** Adds a fixed box given the two ends of each side, which is easier to line up than centers. */
function addBox(
  world: World,
  { friction, restitution }: Surface,
  [x0, x1]: [number, number],
  [y0, y1]: [number, number],
  [z0, z1]: [number, number],
) {
  world.createCollider(
    RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)
      .setTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
      .setFriction(friction)
      .setRestitution(restitution),
  );
}

/** Builds the lane surface, from the approach to the edge of the pit. */
export function addLane(world: World) {
  const { lane } = physics;
  const half = lane.width / 2;
  addBox(world, lane, [-half, half], [-lane.thickness, 0], [laneEnd(), lane.approach]);
}
