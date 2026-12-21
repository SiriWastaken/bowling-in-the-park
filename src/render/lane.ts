import { Group } from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { laneEnd } from '../sim/layout';
import { box } from './box';

export function createLane(): Group {
  const { lane, gutter, pit } = physics;
  const colors = graphics.lane;
  const half = lane.width / 2;
  const outer = half + gutter.width;
  const edge = outer + pit.wall;
  const group = new Group();

  group.add(box(colors.body, [-half, half], [-pit.depth, -0.004], [laneEnd(), 0]));
  group.add(box(colors.body, [-edge, edge], [-pit.depth, -0.004], [0, lane.approach]));
  group.add(box(colors.gutter, [-outer, outer], [-pit.depth, -gutter.depth], [laneEnd(), 0]));
  group.add(box(colors.body, [-edge, -outer], [-pit.depth, 0], [laneEnd(), 0]));
  group.add(box(colors.body, [outer, edge], [-pit.depth, 0], [laneEnd(), 0]));
  return group;
}
