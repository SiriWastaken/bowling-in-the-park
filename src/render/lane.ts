import {
  DataTexture,
  Group,
  Mesh,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  Color,
} from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { laneEnd } from '../sim/layout';
import { box } from './box';
import { toon } from './toon';

/** Width of one floor board. */
const BOARD = 0.075;

/** One pixel per board color, repeated across the floor. */
function boardTexture(width: number) {
  const pixels = graphics.lane.boards.flatMap((color) => {
    const { r, g, b } = new Color(color).convertLinearToSRGB();
    return [r * 255, g * 255, b * 255, 255];
  });
  const texture = new DataTexture(new Uint8Array(pixels), pixels.length / 4, 1);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.repeat.x = width / BOARD / 2;
  texture.needsUpdate = true;
  return texture;
}

/** A flat wooden surface at lane height. */
function boards(width: number, front: number, back: number) {
  const material = toon('#ffffff');
  material.map = boardTexture(width);
  const floor = new Mesh(new PlaneGeometry(width, front - back), material);
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = (front + back) / 2;
  return floor;
}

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
  group.add(boards(lane.width, 0, laneEnd()), boards(edge * 2, lane.approach, 0));
  return group;
}
