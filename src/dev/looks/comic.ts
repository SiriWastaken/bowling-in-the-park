import {
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { outlined } from '../../render/outline';
import { toon } from '../../render/toon';
import { createBackdrop } from './backdrop';
import type { Look } from './look';

const INK = '#241a33';
const HILLS: [x: number, z: number, radius: number, color: string][] = [
  [-52, -120, 44, '#57b0a0'],
  [46, -126, 50, '#57b0a0'],
  [-84, -92, 34, '#7cc05c'],
  [80, -96, 36, '#7cc05c'],
  [10, -140, 40, '#8ccbb4'],
];
const TREES: [x: number, z: number, height: number][] = [
  [-4.6, -9, 3.2],
  [-8.2, -17, 4.6],
  [-4.4, -26, 4],
  [-13, -31, 5.6],
  [5, -13.5, 3.7],
  [9.4, -21, 5],
  [4.4, -29, 4.4],
  [15, -35, 5.8],
];
const LEAVES = ['#4fae4a', '#8fc63d', '#f2912b'];
const CLOUDS: [x: number, y: number, z: number, size: number][] = [
  [-52, 34, -180, 9],
  [44, 46, -190, 11],
  [96, 26, -180, 8],
  [-104, 48, -190, 10],
];

const plain = (color: string) => new MeshBasicMaterial({ color });

/** A crown of puffs around a middle, all in one outline. */
function puffs(color: string, count: number) {
  const paint = toon(color);
  const crown = new Group().add(outlined(new Mesh(new SphereGeometry(0.3, 32, 20), paint)));
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const puff = outlined(new Mesh(new SphereGeometry(0.135, 24, 16), paint));
    puff.position.set(Math.cos(angle) * 0.265, Math.sin(angle) * 0.225, 0.03);
    crown.add(puff);
  }
  return crown;
}

/** A pen stroke that follows a curve, the way a cartoonist marks something round. */
function stroke(color: string, radius: number, width: number, from: number, length: number) {
  const line = new Mesh(new TorusGeometry(radius, width, 8, 24, length), plain(color));
  line.rotation.z = from;
  return line;
}

function createTree([x, z, height]: (typeof TREES)[number], i: number) {
  const trunk = outlined(new Mesh(new CylinderGeometry(0.035, 0.07, 0.5, 16), toon('#a8562f')));
  trunk.position.y = 0.25;
  const crown = puffs(LEAVES[i % LEAVES.length] ?? '', 9);
  const shine = stroke('#fff3cf', 0.2, 0.012, 1.75, 0.8);
  const fold = stroke(INK, 0.1, 0.006, 3.6, 1.7);
  shine.position.z = fold.position.z = 0.3;
  fold.position.set(0.1, -0.06, 0.3);
  crown.add(shine, fold);
  crown.position.y = 0.68;
  const tree = new Group().add(trunk, crown);
  tree.position.set(x, 0, z);
  tree.scale.setScalar(height);
  return tree;
}

function createCloud([x, y, z, size]: (typeof CLOUDS)[number]) {
  const paint = plain('#fffaf0');
  const cloud = new Group();
  for (const [cx, cy, r] of [
    [-1.1, 0, 0.6],
    [-0.35, 0.35, 0.85],
    [0.55, 0.2, 0.7],
    [1.25, -0.05, 0.5],
    [0.1, -0.15, 0.6],
  ] as const) {
    const puff = outlined(new Mesh(new SphereGeometry(r, 24, 16), paint));
    puff.position.set(cx, cy, 0);
    cloud.add(puff);
  }
  cloud.scale.set(size, size * 0.72, size * 0.2);
  cloud.position.set(x, y, z);
  return cloud;
}

/** Three quick blades of grass. */
function createTuft(x: number, z: number) {
  const tuft = new Group();
  for (const lean of [-0.45, 0, 0.45]) {
    const blade = new Mesh(new CylinderGeometry(0.002, 0.016, 0.24, 6), plain('#4b8b2c'));
    blade.position.set(lean * 0.12, 0.11, 0);
    blade.rotation.z = -lean;
    tuft.add(blade);
  }
  tuft.position.set(x, 0, z);
  return tuft;
}

export const comic: Look = {
  settings: {
    ink: INK,
    outline: { color: INK, width: 0.0031 },
    ramp: { steps: ['#6a6290', '#ffffff', '#ffffff'], isSoft: false },
    sky: '#8fd9d6',
    lane: { boards: ['#ffc966', '#f7b54a'], body: '#d9622b', gutter: '#7a3550', marks: INK },
    ball: { body: '#1b7fc4', band: '#fff3cf' },
    pin: { body: '#fffaf0', stripe: '#e8332c' },
    machine: {
      shell: '#ec3b30',
      inside: '#4a2350',
      eye: '#fffaf0',
      ribbon: '#ffcb2e',
    },
    light: {
      from: [-10, 15, 10],
      sun: '#fff6e0',
      sunPower: 2.6,
      sky: '#fff3e0',
      ground: '#e8c890',
      fill: 1.35,
    },
  },
  // The step from light to shadow turns into rows of printed dots.
  finish: (shader) => {
    const size = (7 * devicePixelRatio).toFixed(1);
    shader.fragmentShader = shader.fragmentShader.replace(
      'vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );',
      `vec2 cell = fract(mat2(0.707, -0.707, 0.707, 0.707) * gl_FragCoord.xy / ${size}) - 0.5;
       vec2 coord = vec2(clamp(dotNL * 0.5 + 0.5 + (0.36 - length(cell)) * 0.42 - 0.2, 0.0, 1.0), 0.0);`,
    );
  },
  createPark: () => {
    const grass = new Mesh(new CircleGeometry(238, 64), toon('#a5d84a'));
    grass.rotation.x = -Math.PI / 2;
    const hills = HILLS.map(([x, z, radius, color]) => {
      const hill = outlined(new Mesh(new SphereGeometry(radius, 64, 32), toon(color)));
      hill.scale.y = 0.36;
      hill.position.set(x, 0, z);
      return hill;
    });
    const tufts = Array.from({ length: 46 }, (_, i) =>
      createTuft((i % 2 ? 1 : -1) * (1.6 + ((i * 2.37) % 9)), 2 - ((i * 1.31) % 26)),
    );
    const sky = createBackdrop(
      { light: '#c9efe4', deep: '#86d5d3', warm: '#fff1c4' },
      `vec2 from = at - vec2(0.0, 6.0);
       float ray = step(0.5, fract(atan(from.y, from.x) / 6.28318 * 22.0));
       vec3 color = mix(deep, light, ray);
       vec2 cell = fract(mat2(0.707, -0.707, 0.707, 0.707) * at / 3.4) - 0.5;
       float near = 1.0 - smoothstep(20.0, 100.0, length(from * vec2(0.62, 1.0)));
       return mix(color, warm, step(length(cell), near * 0.72));`,
    );
    return new Group().add(
      grass,
      sky,
      ...hills,
      ...TREES.map(createTree),
      ...CLOUDS.map(createCloud),
      ...tufts,
    );
  },
  dressMachine: (machine, front) => {
    // Pupils with a slice cut out, as in the oldest cartoons.
    machine.traverse((part) => {
      if (!(part instanceof Mesh) || !(part.geometry instanceof SphereGeometry)) return;
      const { radius } = part.geometry.parameters;
      if (Math.abs(radius - 0.095) > 0.001) return;
      part.geometry = new CylinderGeometry(0.12, 0.12, 0.02, 40, 1, false, 0.95, 5.5).rotateX(
        Math.PI / 2,
      );
      part.position.z = 0.186;
    });
    for (const side of [-1, 1]) {
      const cheek = new Mesh(new CircleGeometry(0.085, 32), plain('#ff8f7a'));
      cheek.position.set(side * 0.66, 1.0, 0.085);
      front.add(cheek);
    }
    const shine = new Group();
    for (const [x, length] of [
      [0, 0.3],
      [0.09, 0.14],
    ] as const) {
      const line = new Mesh(new CircleGeometry(0.02, 16), plain('#fff3cf'));
      line.scale.set(1, length * 25, 1);
      line.position.set(x, 0, 0);
      shine.add(line);
    }
    shine.rotation.z = -0.5;
    shine.position.set(-0.74, 1.42, 0.09);
    front.add(shine);
  },
};
