import type { BufferGeometry } from 'three';
import { graphics } from '../config/graphics';
import { around, join, type Outline, rimmed, sheet } from './sheet';

type Kind = 'round' | 'leaf' | 'fir';
type Tint = keyof typeof graphics.park.trees;

/** Placed by hand, to leave the lane, the pond and the path clear. */
const TREES: [x: number, z: number, height: number, kind: Kind, tint: Tint][] = [
  [-5.6, -10.5, 3.5, 'round', 'pink'],
  [-9.4, -17, 4.8, 'leaf', 'teal'],
  [-4.4, -20, 3.8, 'fir', 'green'],
  [-13, -26, 5.6, 'round', 'orange'],
  [-7, -31, 4.8, 'leaf', 'yellow'],
  [-18, -21, 5, 'fir', 'violet'],
  [4.5, -18.5, 3.7, 'fir', 'teal'],
  [11.4, -17.5, 4.8, 'round', 'yellow'],
  [5.6, -28, 4.5, 'round', 'violet'],
  [15.5, -29, 5.8, 'leaf', 'pink'],
  [9.6, -34, 5.2, 'fir', 'green'],
  [20, -23, 5, 'leaf', 'orange'],
];

/** The crown of a tree, around its middle. `size` is about half its height. */
const CROWNS: Record<Kind, (size: number) => Outline> = {
  round: (size) => around(96, (a) => size * (1 + 0.055 * Math.sin(a * 9))),
  leaf: (size) => around(72, (a) => size * (0.8 + 0.32 * Math.abs(Math.cos(a / 2)) ** 3), 0.8),
  fir: (size) => {
    const side = [
      [0.5, 0.45],
      [0.27, 0.45],
      [0.76, -0.25],
      [0.45, -0.25],
      [1, -0.95],
    ].map(([x = 0, y = 0]): [number, number] => [x * size, y * size]);
    const other = side.map(([x, y]): [number, number] => [-x, y]);
    return [[0, size * 1.25], ...side, ...other.toReversed()];
  },
};

const TRUNK: Outline = [
  [-0.05, 0],
  [-0.028, 0.5],
  [0.028, 0.5],
  [0.05, 0],
];

/** Three sheets in front of each other, each smaller and lighter than the one behind it. */
export const createTrees = (): BufferGeometry[] =>
  TREES.map(([x, z, height, kind, tint], i) => {
    const crown = graphics.park.trees[tint].map((color, n) =>
      rimmed((grow) => CROWNS[kind](0.31 - n * 0.085 + grow), color, 0.008).translate(
        n * -0.018,
        0.68 - n * 0.025,
        0.03 + n * 0.05,
      ),
    );
    return join(sheet(TRUNK, graphics.park.trunk), ...crown)
      .rotateY(Math.sin(i * 2.1) * 0.25)
      .scale(height, height, height)
      .translate(x, 0, z);
  });
