import { Mesh } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { outlined } from './outline';
import { toon } from './toon';

type Range = [number, number];

/** A soft-cornered box given the two ends of each side, like the boxes in `sim/lane.ts`. */
export function box(
  color: string,
  [x0, x1]: Range,
  [y0, y1]: Range,
  [z0, z1]: Range,
  corner = 0.03,
) {
  const mesh = new Mesh(new RoundedBoxGeometry(x1 - x0, y1 - y0, z1 - z0, 3, corner), toon(color));
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  return outlined(mesh);
}
