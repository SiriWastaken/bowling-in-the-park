import { CircleGeometry, Group, Mesh, SphereGeometry } from 'three';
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

/** A stand-in for the park until its art direction is chosen. */
export function createPark(): Group {
  const grass = new Mesh(new CircleGeometry(140, 48), toon(graphics.grass));
  grass.rotation.x = -Math.PI / 2;
  const park = new Group().add(grass, ...HILLS.map(createHill));
  park.position.y = -physics.pit.depth;
  return park;
}
