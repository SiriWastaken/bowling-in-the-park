import {
  Color,
  DataTexture,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RepeatWrapping,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector2,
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

/** The foul line and the seven aiming arrows. */
function marks() {
  const ink = new MeshBasicMaterial({ color: graphics.lane.marks });
  const { width } = physics.lane;
  const foulLine = new Mesh(new PlaneGeometry(width, 0.04), ink);
  const dart = new Shape([new Vector2(-0.025, 0), new Vector2(0, 0.22), new Vector2(0.025, 0)]);
  const arrows = [-3, -2, -1, 0, 1, 2, 3].map((n) => {
    const arrow = new Mesh(new ShapeGeometry(dart), ink);
    // The middle arrow is furthest away and the rest fall back on both sides.
    arrow.position.set((n * width) / 8, 4.7 - Math.abs(n) * 0.25, 0);
    return arrow;
  });
  const group = new Group().add(foulLine, ...arrows);
  group.rotation.x = -Math.PI / 2;
  group.position.y = 0.002;
  return group;
}

/** Striped rails over the gutters. */
function rails(): Group {
  const { lane, gutter, bumpers } = physics;
  const { rail, stripe } = graphics.bumper;
  const half = lane.width / 2;
  const group = new Group();
  const pieces = 24;
  const length = lane.length / pieces;
  for (const side of [-1, 1]) {
    // A little narrower than the gutter, so it does not flicker against the edge of the lane.
    const [near = 0, far = 0] = [half, half + gutter.width - 0.01].map((x) => x * side);
    for (let i = 0; i < pieces; i++) {
      const across: [number, number] = [Math.min(near, far), Math.max(near, far)];
      const along: [number, number] = [-(i + 1) * length, -i * length];
      const color = i % 2 === 0 ? rail : stripe;
      group.add(box(color, across, [-gutter.depth, bumpers.height], along, 0.05));
    }
  }
  return group;
}

export function createLane(hasBumpers: boolean): Group {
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
  if (hasBumpers) group.add(rails());
  group.add(boards(lane.width, 0, laneEnd()), boards(edge * 2, lane.approach, 0), marks());
  return group;
}
