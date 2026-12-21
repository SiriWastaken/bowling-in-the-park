import {
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import { graphics } from '../config/graphics';
import { physics } from '../config/physics';
import { outlined } from './outline';
import { toon } from './toon';

/** Two fingers and a thumb, as distances from the top of the ball toward the player. */
const HOLES = [
  { across: -0.16, along: 0.45 },
  { across: 0.16, along: 0.45 },
  { across: 0, along: 0.95 },
];

export function createBall() {
  const { radius } = physics.ball;
  const paint = toon(graphics.ball.body);
  const body = outlined(new Mesh(new SphereGeometry(radius, 32, 24), paint));

  // The band is what makes the roll easy to see from behind.
  const band = new Mesh(
    new TorusGeometry(radius * 0.985, radius * 0.07, 8, 48),
    toon(graphics.ball.band),
  );
  band.rotation.y = 0.5;

  const holes = HOLES.map(({ across, along }) => {
    const hole = new Mesh(
      new CircleGeometry(radius * 0.13, 16),
      new MeshBasicMaterial({ color: graphics.ink }),
    );
    hole.position.set(across, 1, along).setLength(radius * 1.005);
    hole.lookAt(hole.position.clone().multiplyScalar(2));
    return hole;
  });

  return {
    group: new Group().add(body, band, ...holes),
    setColor: (color: string) => paint.color.set(color),
  };
}
