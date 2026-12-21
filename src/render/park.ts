import { CircleGeometry, CylinderGeometry, Group, Mesh, SphereGeometry } from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { outlined } from './outline';
import { toon } from './toon';

/** Far hills as x, z, radius. */
const HILLS: [number, number, number][] = [
  [-46, -92, 34],
  [30, -98, 40],
  [78, -84, 30],
  [-88, -78, 30],
];

function createHill([x, z, radius]: (typeof HILLS)[number], i: number) {
  const { hills } = graphics;
  const hill = new Mesh(
    new SphereGeometry(radius, 48, 24),
    toon(hills[i % hills.length] ?? graphics.grass),
  );
  hill.scale.y = 0.32;
  hill.position.set(x, 0, z);
  return outlined(hill);
}

/** Trees as x, z, height. Placed by hand to leave the lane and the machine clear. */
const TREES: [number, number, number][] = [
  [-4.6, -9, 3.4],
  [-7.5, -17, 4.6],
  [-3.9, -25, 4],
  [-12, -30, 5.4],
  [4.9, -13, 3.8],
  [8.6, -21, 5],
  [3.7, -28, 4.4],
  [13, -34, 5.6],
  [-18, -22, 5],
  [18, -26, 4.6],
];

/** Three round clumps of leaves on a trunk, as x, y and radius for a tree one unit tall. */
const CLUMPS: [number, number, number][] = [
  [0, 0.72, 0.27],
  [-0.19, 0.54, 0.2],
  [0.2, 0.56, 0.19],
];

function createTree([x, z, height]: (typeof TREES)[number], i: number) {
  const { trunk, leaves } = graphics.tree;
  const bark = outlined(new Mesh(new CylinderGeometry(0.035, 0.055, 0.6, 12), toon(trunk)));
  bark.position.y = 0.3;
  const green = toon(leaves[i % leaves.length] ?? graphics.grass);
  const clumps = CLUMPS.map(([cx, cy, radius]) => {
    const clump = outlined(new Mesh(new SphereGeometry(radius, 24, 16), green));
    clump.position.set(cx, cy, 0);
    return clump;
  });
  const tree = new Group().add(bark, ...clumps);
  tree.position.set(x, 0, z);
  // Turning each one differently hides that they share a shape.
  tree.rotation.y = i * 1.7;
  tree.scale.setScalar(height);
  return tree;
}

/** A stand-in for the park until its art direction is chosen. */
export function createPark(): Group {
  const grass = new Mesh(new CircleGeometry(140, 48), toon(graphics.grass));
  grass.rotation.x = -Math.PI / 2;
  const park = new Group().add(grass, ...HILLS.map(createHill), ...TREES.map(createTree));
  park.position.y = -physics.pit.depth;
  return park;
}
