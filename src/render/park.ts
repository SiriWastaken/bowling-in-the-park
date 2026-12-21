import { CircleGeometry, Group, Mesh } from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { toon } from './toon';

/** A stand-in for the park until its art direction is chosen. */
export function createPark(): Group {
  const grass = new Mesh(new CircleGeometry(140, 48), toon(graphics.grass));
  grass.rotation.x = -Math.PI / 2;
  const park = new Group().add(grass);
  park.position.y = -physics.pit.depth;
  return park;
}
