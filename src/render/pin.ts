import { Group, LatheGeometry, Mesh, SplineCurve, Vector2 } from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { outlined } from './outline';
import { toon } from './toon';

/** Heights of the two stripes around the neck. */
const STRIPES: [number, number][] = [
  [0.235, 0.25],
  [0.265, 0.28],
];

export function createPin(): Group {
  const outline = new SplineCurve(physics.pins.profile.map(({ y, r }) => new Vector2(r, y)));
  const points = outline.getSpacedPoints(60);
  const body = new Mesh(new LatheGeometry(points, 24), toon(graphics.pin.body));

  const stripes = STRIPES.map(([low, high]) => {
    const band = points.filter(({ y }) => y >= low && y <= high);
    // A hair wider than the pin, so the stripe is not hidden inside it.
    const wider = band.map(({ x, y }) => new Vector2(x + 0.001, y));
    return new Mesh(new LatheGeometry(wider, 24), toon(graphics.pin.stripe));
  });

  return new Group().add(outlined(body), ...stripes);
}
