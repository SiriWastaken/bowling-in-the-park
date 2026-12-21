import {
  type BufferGeometry,
  CapsuleGeometry,
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { toon } from '../../render/toon';
import { createBackdrop } from './backdrop';
import type { Look } from './look';
import { noise, placeOnThing } from './noise';

const HILLS: [x: number, z: number, radius: number, color: string][] = [
  [-50, -112, 40, '#a9bf7a'],
  [44, -120, 46, '#b9c98a'],
  [-92, -90, 32, '#93b27c'],
  [88, -92, 36, '#93b27c'],
  [4, -150, 44, '#c9cfa0'],
];
const TREES: [x: number, z: number, height: number, kind: 'coil' | 'balls', color: string][] = [
  [-4.6, -9, 3, 'coil', '#6f9e6a'],
  [-8, -17, 4, 'balls', '#8bb06a'],
  [-4.2, -25, 3.8, 'balls', '#e39a5a'],
  [-13, -31, 5, 'coil', '#5f8f73'],
  [5, -13.5, 3.3, 'balls', '#8bb06a'],
  [9, -20, 4.6, 'coil', '#6f9e6a'],
  [4.2, -28, 4, 'coil', '#dd8a62'],
  [14.5, -34, 5.2, 'balls', '#6f9e6a'],
];
const CLOUDS: [x: number, y: number, z: number, size: number][] = [
  [-62, 31, -180, 6],
  [20, 27, -190, 5],
  [74, 33, -185, 7],
];

/** Presses a shape out of true, as if fingers had made it. The same every time. */
function squash<T extends BufferGeometry>(shape: T, amount: number, seed = 0): T {
  const spots = shape.getAttribute('position');
  const spot = new Vector3();
  for (let i = 0; i < spots.count; i++) {
    spot.fromBufferAttribute(spots, i);
    const { x, y, z } = spot.clone().normalize().multiplyScalar(3);
    const push = Math.sin(x * 1.9 + seed) + Math.sin(y * 2.3 + seed * 2) + Math.sin(z * 2.1 - seed);
    spot.multiplyScalar(1 + (push * amount) / 3);
    spots.setXYZ(i, spot.x, spot.y, spot.z);
  }
  shape.computeVertexNormals();
  return shape;
}

const lump = (color: string, radius: number, seed: number) =>
  new Mesh(squash(new SphereGeometry(radius, 40, 28), 0.07, seed), toon(color));

function createTree([x, z, height, kind, color]: (typeof TREES)[number], i: number) {
  const trunk = new Mesh(squash(new CapsuleGeometry(0.055, 0.36, 8, 20), 0.05, i), toon('#a5694a'));
  trunk.position.y = 0.16;
  const tree = new Group().add(trunk);
  if (kind === 'coil') {
    // One long roll wound up into a cone.
    for (let ring = 0; ring < 5; ring++) {
      const radius = 0.2 - ring * 0.042;
      const roll = new Mesh(new TorusGeometry(radius, 0.078, 16, 40), toon(color));
      roll.rotation.set(-Math.PI / 2 + 0.07 * Math.sin(ring * 2 + i), 0, 0);
      roll.position.set(0.012 * Math.sin(ring * 3 + i), 0.4 + ring * 0.115, 0);
      tree.add(roll);
    }
    const tip = lump(color, 0.075, i);
    tip.position.y = 0.97;
    tree.add(tip);
  } else {
    for (const [bx, by, r] of [
      [0, 0.52, 0.25],
      [-0.1, 0.76, 0.18],
      [0.09, 0.86, 0.13],
      [0.21, 0.6, 0.13],
    ] as const) {
      const ball = lump(color, r, i + r * 20);
      ball.position.set(bx, by, 0.02);
      tree.add(ball);
    }
  }
  tree.position.set(x, 0, z);
  tree.rotation.y = Math.sin(i) * 0.4;
  tree.scale.setScalar(height);
  return tree;
}

function createCloud([x, y, z, size]: (typeof CLOUDS)[number], i: number) {
  const cloud = new Group();
  for (const [cx, cy, r] of [
    [-0.95, 0, 0.6],
    [0, 0.28, 0.85],
    [0.95, 0.02, 0.62],
  ] as const) {
    const ball = lump('#fff4e4', r, i + cx);
    ball.position.set(cx, cy, 0);
    cloud.add(ball);
  }
  cloud.scale.set(size, size * 0.8, size * 0.4);
  cloud.position.set(x, y, z);
  return cloud;
}

/** A flower of five pressed balls. */
function createFlower(x: number, z: number, color: string) {
  const flower = new Group();
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2;
    const petal = new Mesh(new SphereGeometry(0.045, 16, 12), toon(color));
    petal.position.set(Math.cos(angle) * 0.055, 0.03, Math.sin(angle) * 0.055);
    petal.scale.y = 0.55;
    flower.add(petal);
  }
  const middle = new Mesh(new SphereGeometry(0.035, 16, 12), toon('#f0c25a'));
  middle.position.y = 0.05;
  flower.add(middle);
  flower.position.set(x, 0, z);
  return flower;
}

export const clay: Look = {
  settings: {
    ink: '#4a3140',
    outline: { color: '#4a3140', width: 0 },
    // The edge of the shadow glows, because light gets a little way into clay.
    ramp: {
      steps: ['#4d3a4a', '#5a3f4a', '#8d5a50', '#d59a7c', '#f3dcc4', '#ffffff', '#ffffff'],
      isSoft: true,
    },
    sky: '#cfe3df',
    lane: {
      boards: ['#e9bf8c', '#e2b27c'],
      body: '#b9735a',
      gutter: '#8a5a5c',
      marks: '#96523f',
    },
    ball: { body: '#4f86a8', band: '#f6e7cf' },
    pin: { body: '#f8ecd8', stripe: '#d8604c' },
    machine: { shell: '#df6b57', inside: '#6d4356', eye: '#fbf1df', ribbon: '#f0c25a' },
    light: {
      from: [-14, 11, 9],
      sun: '#ffe3bd',
      sunPower: 2.7,
      sky: '#dfeaf2',
      ground: '#e0b48c',
      fill: 1.3,
    },
  },
  finish: (shader) => {
    const { declare, compute } = placeOnThing;
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `${declare}void main() {`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${compute}`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `${declare}uniform mat3 normalMatrix;
         ${noise}
         float dents(vec3 p) {
           return bumps(p * 8.0) * 0.8 + bumps(p * 26.0) * 0.1 + bumps(p * 90.0) * 0.014;
         }
         void main() {`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
         // Far away the dents are smaller than a dot on the screen and would only flicker.
         float close = 1.0 - smoothstep(6.0, 40.0, vViewPosition.z);
         float here = dents(vPlace);
         const float tiny = 0.004;
         vec3 slope = vec3(dents(vPlace + vec3(tiny, 0, 0)), dents(vPlace + vec3(0, tiny, 0)),
                           dents(vPlace + vec3(0, 0, tiny))) - here;
         normal = normalize(normal - normalMatrix * slope / tiny * 0.034 * close);`,
      )
      .replace(
        '#include <opaque_fragment>',
        `vec3 toCamera = normalize(vViewPosition);
         float edge = pow(1.0 - clamp(dot(normal, toCamera), 0.0, 1.0), 3.0);
         outgoingLight += diffuseColor.rgb * vec3(1.0, 0.86, 0.72) * edge * 0.3;
         outgoingLight *= 0.95 + 0.1 * here;
         #if NUM_DIR_LIGHTS > 0
           vec3 between = normalize(directionalLights[0].direction + toCamera);
           outgoingLight += pow(clamp(dot(normal, between), 0.0, 1.0), 26.0) * 0.12;
         #endif
         #include <opaque_fragment>`,
      );
  },
  createPark: () => {
    const lawn = new PlaneGeometry(90, 90, 120, 120);
    const spots = lawn.getAttribute('position');
    for (let i = 0; i < spots.count; i++) {
      const [x, y] = [spots.getX(i), spots.getY(i)];
      // Flat next to the lane, so nothing sticks up through the boards.
      const share = Math.min(1, Math.max(0, (Math.abs(x) - 1.4) / 3));
      spots.setZ(i, share * 0.1 * (Math.sin(x * 1.3 + y * 0.4) + Math.sin(y * 1.1 - x * 0.5) - 1));
    }
    lawn.computeVertexNormals();
    const grass = new Mesh(lawn, toon('#b4c97a'));
    const far = new Mesh(new CircleGeometry(238, 64), toon('#b4c97a'));
    far.position.y = -0.35;
    grass.rotation.x = far.rotation.x = -Math.PI / 2;
    grass.position.z = -22;
    const hills = HILLS.map(([x, z, radius, color], i) => {
      const hill = lump(color, radius, i);
      hill.scale.y = 0.34;
      hill.position.set(x, 0, z);
      return hill;
    });
    const sun = lump('#f6c65e', 8, 2);
    sun.position.set(-23, 24, -200);
    sun.scale.z = 0.4;
    const flowers = Array.from({ length: 30 }, (_, i) =>
      createFlower(
        (i % 2 ? 1 : -1) * (1.5 + ((i * 2.37) % 6)),
        1.5 - ((i * 1.73) % 19),
        ['#f0a9a0', '#fbf1df', '#e8835f'][i % 3] ?? '',
      ),
    );
    const sky = createBackdrop(
      { top: '#9fcbd6', low: '#fbe3c6' },
      `return mix(low, top, smoothstep(0.0, 95.0, at.y));`,
    );
    return new Group().add(
      grass,
      far,
      sky,
      sun,
      ...hills,
      ...TREES.map(createTree),
      ...CLOUDS.map(createCloud),
      ...flowers,
    );
  },
  dressMachine: (_, front) => {
    // Little balls pressed on along the edge of the mouth.
    for (let i = 0; i < 9; i++) {
      const dot = new Mesh(new SphereGeometry(0.05, 20, 14), toon(i % 2 ? '#f0c25a' : '#fbf1df'));
      dot.scale.z = 0.5;
      dot.position.set((i - 4) * 0.19, 0.88, 0.085);
      if (i !== 4) front.add(dot);
    }
    for (const side of [-1, 1]) {
      const cheek = new Mesh(new SphereGeometry(0.09, 24, 16), toon('#f2a08c'));
      cheek.scale.z = 0.3;
      cheek.position.set(side * 0.66, 1.08, 0.08);
      const foot = new Mesh(new CylinderGeometry(0.1, 0.13, 0.16, 24), toon('#c9533f'));
      foot.position.set(side * 0.86, -0.27, 0.06);
      front.add(cheek, foot);
    }
  },
};
