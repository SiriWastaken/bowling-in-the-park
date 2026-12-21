import { Group } from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { laneEnd } from '../sim/layout';
import { box } from './box';

/** Height of the part above the pins, where the face is. */
const HEAD = 0.8;

/** The bowling machine. The pins stand in its mouth. */
export function createMachine(): Group {
  const { lane, gutter, pit } = physics;
  const colors = graphics.machine;
  const outer = lane.width / 2 + gutter.width;
  const edge = outer + pit.wall;
  const front = -lane.length + pit.lead;
  const back = laneEnd() - pit.length - pit.wall;
  const top = pit.ceiling + HEAD;

  const shell = [
    box(colors.shell, [-edge, -outer], [-pit.depth, pit.ceiling + 0.1], [back, front]),
    box(colors.shell, [outer, edge], [-pit.depth, pit.ceiling + 0.1], [back, front]),
    box(colors.shell, [-edge - 0.06, edge + 0.06], [pit.ceiling, top], [back, front + 0.08], 0.16),
    box(colors.inside, [-outer, outer], [-pit.depth, pit.ceiling], [back, back + pit.wall]),
  ];
  return new Group().add(...shell);
}
