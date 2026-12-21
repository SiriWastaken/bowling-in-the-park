import {
  CircleGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Shape,
  Vector2,
} from 'three';
import { outlined } from '../../render/outline';
import { toon } from '../../render/toon';
import { createBackdrop } from './backdrop';
import type { Look } from './look';
import { noise, placeOnThing } from './noise';

const EDGE = '#fff1da';

/** Sheets of hills, from the nearest to the farthest: distance, height, how wavy, and color. */
const HILLS: [z: number, height: number, wave: number, color: string][] = [
  [-62, 5.5, 0.09, '#4f7a62'],
  [-84, 10, 0.062, '#6f6f86'],
  [-112, 16.5, 0.045, '#a8687f'],
  [-146, 24, 0.034, '#d9786a'],
];
type Kind = 'round' | 'leaf' | 'fir';
const TREES: [x: number, z: number, height: number, kind: Kind, colors: string[]][] = [
  [-4.6, -9, 3.3, 'round', ['#2f6b5e', '#4b8c6c', '#7fb07a']],
  [-8.2, -17, 4.6, 'leaf', ['#8c3f56', '#c65b57', '#ee8a5c']],
  [-4.3, -25.5, 4, 'fir', ['#285a5c', '#3d7a6a', '#6ba377']],
  [-13, -31, 5.6, 'round', ['#a24a54', '#dc7352', '#f5a95f']],
  [5, -13.5, 3.6, 'fir', ['#285a5c', '#3d7a6a', '#6ba377']],
  [9.2, -21, 5, 'round', ['#2f6b5e', '#4b8c6c', '#7fb07a']],
  [4.3, -28.5, 4.2, 'leaf', ['#a24a54', '#dc7352', '#f5a95f']],
  [15, -35, 5.8, 'leaf', ['#2f6b5e', '#4b8c6c', '#7fb07a']],
];

/** A flat piece cut from a sheet, with a pale edge. */
function cut(points: [x: number, y: number][], color: string, thick = 0.02) {
  const shape = new Shape(points.map(([x, y]) => new Vector2(x, y)));
  const piece = new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  return new Mesh(piece, [toon(color), new MeshBasicMaterial({ color: EDGE })]);
}

/** A piece on a slightly bigger pale one, which is how the cut edge shows from the front. */
function rimmed(
  outline: (grow: number) => [number, number][],
  color: string,
  rim: number,
  gap = 0.004,
) {
  const front = cut(outline(0), color);
  const back = cut(outline(rim), EDGE);
  front.position.z = gap;
  return new Group().add(back, front);
}

const around = (count: number, reach: (angle: number) => number, squeeze = 1) =>
  Array.from({ length: count }, (_, i): [number, number] => {
    const angle = (i / count) * Math.PI * 2;
    return [Math.sin(angle) * reach(angle) * squeeze, Math.cos(angle) * reach(angle)];
  });

/** The crown of a tree as an outline around its middle. `size` is about half its height. */
const CROWNS: Record<Kind, (size: number) => [number, number][]> = {
  round: (size) => around(96, (a) => size * (1 + 0.055 * Math.sin(a * 9))),
  leaf: (size) => around(72, (a) => size * (0.8 + 0.32 * Math.abs(Math.cos(a / 2)) ** 3), 0.8),
  fir: (size) => [
    [0, size * 1.25],
    [size * 0.5, size * 0.45],
    [size * 0.27, size * 0.45],
    [size * 0.76, size * -0.25],
    [size * 0.45, size * -0.25],
    [size, size * -0.95],
    [-size, size * -0.95],
    [size * -0.45, size * -0.25],
    [size * -0.76, size * -0.25],
    [size * -0.27, size * 0.45],
    [size * -0.5, size * 0.45],
  ],
};

function createTree([x, z, height, kind, colors]: (typeof TREES)[number], i: number) {
  const trunk = cut(
    [
      [-0.05, 0],
      [-0.028, 0.5],
      [0.028, 0.5],
      [0.05, 0],
    ],
    '#6b3f4c',
  );
  const tree = new Group().add(trunk);
  // Three sheets in front of each other, each smaller and lighter.
  colors.forEach((color, sheet) => {
    const size = 0.31 - sheet * 0.085;
    const crown = rimmed((grow) => CROWNS[kind](size + grow), color, 0.008);
    crown.position.set(sheet * -0.018, 0.68 - sheet * 0.025, 0.03 + sheet * 0.05);
    tree.add(crown);
  });
  tree.position.set(x, 0, z);
  tree.rotation.y = Math.sin(i * 2.1) * 0.25;
  tree.scale.setScalar(height);
  return tree;
}

function createHill([z, height, wave, color]: (typeof HILLS)[number], i: number) {
  const width = 220;
  const ridge = (grow: number) => {
    const top = Array.from({ length: 121 }, (_, n): [number, number] => {
      const x = (n / 120 - 0.5) * width * 2;
      // Lower in the middle, to leave the sky behind the machine open.
      const dip = 1 - 0.5 * Math.exp(-((x / (34 + i * 12)) ** 2));
      const y = height * dip * (0.8 + 0.2 * Math.sin(x * wave + i * 1.9));
      return [x, y + 0.12 * Math.sin(x * 1.1 + i) + grow];
    });
    return [...top, [width, -2], [-width, -2]] as [number, number][];
  };
  const hill = rimmed(ridge, color, 0.16 + i * 0.05, 1);
  hill.position.z = z;
  return hill;
}

/** Flags on a string between two poles, across the grass next to the lane. */
function createBunting(side: number) {
  const colors = ['#e8604c', '#f6b45a', '#4b8c6c', '#8c5a7c'];
  const line = new Group();
  const [first, last, step] = [-1.5, -17.5, 4];
  for (let z = first; z >= last; z -= step) {
    const pole = outlined(new Mesh(new CylinderGeometry(0.03, 0.03, 1.5, 10), toon('#8a4f4e')));
    pole.position.set(side * 1.9, 0.75, z);
    line.add(pole);
    if (z === last) break;
    for (let i = 0; i < 8; i++) {
      const share = (i + 0.5) / 8;
      const flag = rimmed(
        (grow) => [
          [-0.16 - grow, grow],
          [0.16 + grow, grow],
          [0, -0.32 - grow * 2],
        ],
        colors[i % 4] ?? '',
        0.018,
      );
      flag.position.set(side * 1.9, 1.48 - Math.sin(share * Math.PI) * 0.34, z - share * step);
      flag.rotation.y = -side * (Math.PI / 2 - 0.35);
      line.add(flag);
    }
  }
  return line;
}

export const paper: Look = {
  settings: {
    ink: '#3b2440',
    outline: { color: EDGE, width: 0.0014 },
    ramp: { steps: ['#83708f', '#d9c4c4', '#ffffff', '#ffffff'], isSoft: false },
    sky: '#f6a868',
    lane: {
      boards: ['#f4c27f', '#edb26e'],
      body: '#a4505a',
      gutter: '#5b3558',
      marks: '#8c3f56',
    },
    ball: { body: '#3f7f97', band: EDGE },
    pin: { body: '#fff6e6', stripe: '#dd5548' },
    machine: { shell: '#dd5548', inside: '#4a2a4c', eye: '#fff6e6', ribbon: '#f7bd59' },
    light: {
      from: [-12, 10, 9],
      sun: '#ffd9a8',
      sunPower: 2.5,
      sky: '#ffd8c8',
      ground: '#c98a7a',
      fill: 1.45,
    },
  },
  finish: (shader) => {
    const { declare, compute } = placeOnThing;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${declare}void main() {`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${compute}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${declare}${noise}\nvoid main() {`)
      .replace(
        '#include <opaque_fragment>',
        `// Paper is never one even color: soft clouds in it, and short fibers.
         float near = 1.0 - smoothstep(4.0, 30.0, vViewPosition.z);
         float cloudy = bumps(vPlace * 5.0) - 0.5;
         float fibers = bumps(vPlace * vec3(60.0, 190.0, 60.0)) - 0.5;
         outgoingLight *= 1.0 + cloudy * 0.09 + fibers * 0.13 * near;
         #include <opaque_fragment>`,
      );
  },
  createPark: () => {
    const grass = new Mesh(new CircleGeometry(238, 64), toon('#6fa06c'));
    grass.rotation.x = -Math.PI / 2;
    const sky = createBackdrop(
      {
        c0: '#fff0c0',
        c1: '#ffd98a',
        c2: '#fdbd6c',
        c3: '#f79a62',
        c4: '#e97a66',
        c5: '#c4617a',
        c6: '#8d5585',
        rim: EDGE,
      },
      `// Sheets with a round hole, one behind the other, down to the sun.
       vec2 from = at - vec2(0.0, 19.0);
       float turn = atan(from.y, from.x);
       vec3 color = c6;
       vec3 sheets[6] = vec3[6](c5, c4, c3, c2, c1, c0);
       float shadow = 0.0;
       for (int i = 0; i < 6; i++) {
         float hole = 92.0 - float(i) * 15.5 + 0.9 * sin(turn * (7.0 + float(i)) + float(i) * 2.0);
         float away = length(from) - hole;
         if (away < 0.0) {
           color = sheets[i];
           // Each sheet throws a soft shadow on the one behind it, longer on the side of the light.
           shadow = i == 5 ? 0.0 : 1.0 - smoothstep(0.0, 4.5, -away);
           color = mix(color, color * vec3(0.72, 0.6, 0.7), shadow * 0.55);
         } else if (away < 0.42) {
           color = rim;
         }
       }
       return color;`,
    );
    return new Group().add(
      grass,
      sky,
      ...HILLS.map(createHill),
      ...TREES.map(createTree),
      createBunting(-1),
      createBunting(1),
    );
  },
  dressMachine: (_, front) => {
    // Stripes of wrapping paper, left and right of the ribbon.
    for (const side of [-1, 1]) {
      for (const x of [0.62, 0.78]) {
        const stripe = cut(
          [
            [-0.025, 0.86],
            [-0.025, 1.54],
            [0.025, 1.54],
            [0.025, 0.86],
          ],
          '#f08a6a',
          0.004,
        );
        stripe.position.set(side * x, 0, 0.082);
        front.add(stripe);
      }
    }
    // The tag it came with.
    const tag = rimmed(
      (grow) => [
        [-0.1 - grow, -0.2 - grow],
        [0.1 + grow, -0.2 - grow],
        [0.1 + grow, 0.02],
        [0, 0.1 + grow],
        [-0.1 - grow, 0.02],
      ],
      '#f7bd59',
      0.012,
    );
    tag.position.set(0.5, 1.6, 0.1);
    tag.rotation.z = -0.45;
    front.add(tag);
  },
};
